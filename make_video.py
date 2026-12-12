#!/usr/bin/env python3
"""Volledige pipeline: script.json -> output/<video_id>.mp4 + 3 stills.

Gebruik:
  python make_video.py videos/video_01            # alles
  python make_video.py videos/video_01 --from render   # alleen opnieuw renderen (stem/timing hergebruiken)
  python make_video.py videos/video_01 --tts piper     # forceer Piper i.p.v. edge-tts
"""
import argparse
import json
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from pipeline import music, sfx, transcribe, tts  # noqa: E402
from pipeline.channel import load_channel  # noqa: E402

LEAD_IN = 0.08   # seconden stilte vóór de eerste zin (hook direct)
GAP = 0.10       # pauze tussen scènes: strak, geen dode lucht
JCUT = 0.07      # beeld wisselt net vóór de nieuwe zin begint (J-cut)
TAIL = 1.6       # uitloop na de twist (sting laten landen)
SR = 48000
STEPS = ["tts", "whisper", "timeline", "render", "post"]


def read_wav(p: Path) -> np.ndarray:
    with wave.open(str(p)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768


def write_wav(p: Path, x: np.ndarray) -> None:
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


RHUBARB = ROOT / "models" / "rhubarb" / "Rhubarb-Lip-Sync-1.14.0-Linux" / "rhubarb"


def lipsync(video_dir: Path, scenes: list, n_frames: int, fps: int) -> str:
    """Rhubarb Lip Sync (MIT): mondvorm per frame als één tekst ("X" = rust, A-H = Preston Blair-vormen).
    'phonetic' herkenning werkt voor elke taal (ook Pepe's Engels met accent). Zonder Rhubarb: lege string (oude mond)."""
    if not RHUBARB.exists():
        print("  (geen Rhubarb: mond volgt alleen het volume; draai ./setup.sh)")
        return ""
    vis = ["X"] * n_frames
    for sc in scenes:
        wav = video_dir / "audio" / f"scene_{sc['id']:02d}.wav"
        dlg = video_dir / "audio" / f"scene_{sc['id']:02d}.txt"
        dlg.write_text(sc["text"].replace("*", ""))
        r = subprocess.run([str(RHUBARB), "-f", "json", "-r", "phonetic", "--extendedShapes", "GHX", "-d", str(dlg), str(wav)],
                           capture_output=True, text=True)
        dlg.unlink(missing_ok=True)
        if r.returncode != 0:
            continue
        for c in json.loads(r.stdout)["mouthCues"]:
            a, b = int((sc["speech_start"] + c["start"]) * fps), int((sc["speech_start"] + c["end"]) * fps)
            for f in range(max(0, a), min(n_frames, b + 1)):
                vis[f] = c["value"]
    return "".join(vis)


def build_timeline(video_dir: Path) -> dict:
    channel = load_channel(video_dir)
    script = json.loads((video_dir / "script.json").read_text())
    words = json.loads((video_dir / "audio" / "words.json").read_text())
    fmt = channel["channel"]["format"]
    fps = fmt["fps"]

    # uitloop na de laatste zin; langer bij een eindgag (vork) of een vraag aan de kijker ("cta")
    tail = script.get("tail", 3.0 if script.get("cta") else TAIL)
    lead = script.get("lead_in", LEAD_IN)   # "lead_in": eerst even kijken (beeld uitleggen) vóór de eerste zin
    parts, scenes, t = [np.zeros(int(lead * SR))], [], lead
    for i, sc in enumerate(script["scenes"]):
        a = read_wav(video_dir / "audio" / f"scene_{sc['id']:02d}.wav")
        dur = len(a) / SR
        start = t - (lead if i == 0 else JCUT)
        speech_start = t
        t += dur
        gap = GAP + sc.get("pause", 0)   # "pause": extra stilte na de zin (komische timing)
        end = t + (tail if i == len(script["scenes"]) - 1 else gap - JCUT)
        parts += [a, np.zeros(int((tail if i == len(script["scenes"]) - 1 else gap) * SR))]
        # *woord* in het script = keyword (andere kleur, punch-in, pop-geluid)
        sw = [{"word": w["word"].replace("*", ""), "kw": w["word"].startswith("*"),
               "start": round(speech_start + w["start"], 3), "end": round(speech_start + w["end"], 3)}
              for w in words[str(sc["id"])]["words"]]
        scenes.append({**sc, "start": round(max(0, start), 3), "end": round(end, 3),
                       "speech_start": round(speech_start, 3), "speech_end": round(t, 3), "words": sw})
        t += gap
    voice = np.concatenate(parts)
    duration = len(voice) / SR
    if duration > fmt["max_seconds"]:
        raise SystemExit(f"Video is {duration:.1f}s, max is {fmt['max_seconds']}s. Kort het script in.")
    write_wav(video_dir / "audio" / "voice.wav", voice)

    # Mond-envelop per frame (RMS), genormaliseerd en licht gladgestreken.
    hop = SR // fps
    n_frames = int(np.ceil(duration * fps))
    rms = np.array([np.sqrt(np.mean(voice[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n_frames)])
    ref = np.percentile(rms[rms > 0.01], 90) if np.any(rms > 0.01) else 1
    mouth = np.clip(rms / ref, 0, 1)
    mouth[mouth < 0.12] = 0
    mouth = np.convolve(mouth, [0.25, 0.5, 0.25], mode="same")

    events, mutes = make_events(scenes, duration, channel["style"].get("motion") == "motivated")
    visemes = lipsync(video_dir, scenes, n_frames, fps)

    tl = {"video_id": script["video_id"], "title": script["title"], "headline": script.get("headline", ""),
          "renderer": script.get("renderer", "2d"), "ending": script.get("ending"),
          "pack": channel["channel"].get("pack", "dorp"), "gag": script.get("gag"),
          "cta": script.get("cta"), "cta_start": round(scenes[-1]["speech_end"] + 0.9, 3),
          "events": events, "music_mutes": mutes, "fps": fps,
          "width": fmt["width"], "height": fmt["height"], "duration": round(duration, 3),
          "frames": n_frames, "scenes": scenes, "mouth": [round(float(m), 3) for m in mouth], "visemes": visemes,
          "style": channel["style"], "characters": channel["characters"]}
    (video_dir / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False))
    print(f"  duur {duration:.2f}s, {n_frames} frames, {len(scenes)} scènes")
    return tl


def build_trend_timeline(video_dir: Path) -> dict:
    """Trend-video op de beat ("mode": "trend"): geen stem, scènes duren een aantal maten ("bars") op "bpm".
    Tel 1 valt op t=0. "rap": [van_tel, tot_tel] = de spreker beweegt zijn mond op de beat (playback op het nummer).
    "pops": [[tel, "WOORD"], ...] = grote woorden in beeld op de tel (eigen tekst, geen songtekst).
    "fx": [{"type": "sparkle", "beat": 2}] = geluid/effect op een tel binnen de scène."""
    channel = load_channel(video_dir)
    script = json.loads((video_dir / "script.json").read_text())
    fmt = channel["channel"]["format"]
    fps = fmt["fps"]
    bpm = script.get("bpm", 118)
    beat = 60 / bpm
    tail = script.get("tail", 3.0 if script.get("cta") else TAIL)
    scenes, t = [], 0.0
    rng = np.random.default_rng(4)
    n_total = None
    mouth_on = []
    for i, sc in enumerate(script["scenes"]):
        dur = sc["secs"] if "secs" in sc else sc["bars"] * 4 * beat   # "secs": vrije duur (stille video, nummer in de app)
        start, end = t, t + dur
        last = i == len(script["scenes"]) - 1
        words = [{"word": w, "kw": True, "start": round(start + b * beat, 3), "end": round(start + b * beat + 0.45, 3)}
                 for b, w in sc.get("pops", [])]
        rap = sc.get("rap")
        ss, se = (start + rap[0] * beat, start + rap[1] * beat) if rap else (-1, -1)
        if rap:
            mouth_on.append((ss, se))
        scenes.append({**sc, "speaker": sc.get("speaker", "pepe" if rap else "none"), "emotion": sc.get("emotion", "neutraal"),
                       "text": "", "start": round(start, 3), "end": round(end + (tail if last else 0), 3),
                       "speech_start": round(ss, 3), "speech_end": round(se, 3), "words": words})
        t = end
    music_end = t
    duration = t + tail
    if duration > fmt["max_seconds"]:
        raise SystemExit(f"Video is {duration:.1f}s, max is {fmt['max_seconds']}s.")
    n_frames = int(np.ceil(duration * fps))
    (video_dir / "audio").mkdir(exist_ok=True)
    write_wav(video_dir / "audio" / "voice.wav", np.zeros(int(duration * SR)))
    # mond op de beat: lettergrepen op zestienden, af en toe een rust (klinkt als rappen op het nummer)
    mouth = np.zeros(n_frames)
    syl = []
    k = 0.0
    while k * beat / 4 < duration:
        ts = k * beat / 4
        if any(a <= ts < b for a, b in mouth_on) and rng.random() < (0.85 if int(k) % 16 < 13 else 0.2):
            syl.append((ts, 0.55 + 0.45 * rng.random()))
        k += 1
    for ts, amp in syl:
        for f in range(int(ts * fps), min(n_frames, int((ts + beat / 4) * fps) + 1)):
            u = (f / fps - ts) / (beat / 4)
            mouth[f] = max(mouth[f], amp * np.sin(np.pi * np.clip(u, 0, 1)))
    events = [{"t": 0.0, "type": "impact"}]
    for i, sc in enumerate(scenes):
        if i > 0:
            events.append({"t": sc["start"], "type": "whoosh"})
        for f in sc.get("fx", []):
            events.append({**f, "t": round(sc["start"] + f.get("beat", 0) * beat, 3)})
        for w in sc["words"]:
            events.append({"t": w["start"], "type": "pop"})
    mutes = [(music_end, duration + 1)] + [(e["t"], duration + 1) for e in events if e.get("mute")]
    for k2, w in enumerate([w for sc in scenes for w in sc["words"]]):
        w["kwIndex"] = k2
    tl = {"video_id": script["video_id"], "title": script["title"], "headline": script.get("headline", ""),
          "renderer": "3d", "ending": None, "mode": "trend", "bpm": bpm, "silent": bool(script.get("silent")),
          "pack": channel["channel"].get("pack", "dorp"), "gag": None,
          "cta": script.get("cta"), "cta_start": round(music_end + 0.3, 3),
          "events": sorted(events, key=lambda e: e["t"]), "music_mutes": mutes, "fps": fps,
          "width": fmt["width"], "height": fmt["height"], "duration": round(duration, 3),
          "frames": n_frames, "scenes": scenes, "mouth": [round(float(m), 3) for m in mouth],
          "style": channel["style"], "characters": channel["characters"]}
    (video_dir / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False))
    print(f"  trend: {bpm} bpm, duur {duration:.2f}s, {n_frames} frames, {len(scenes)} scènes")
    return tl


def make_events(scenes: list, duration: float, motivated: bool = False):
    """Dopamine-momenten: geluid + beeld op dezelfde tijdstippen.
    motivated: alleen effecten met een reden (whoosh/flits alleen bij een andere plek, anders een gewone cut)."""
    ev, mutes = [{"t": 0.0, "type": "impact"}], []
    for i, sc in enumerate(scenes):
        if i > 0 and not (motivated and sc.get("background") == scenes[i - 1].get("background")):
            ev.append({"t": sc["start"], "type": "whoosh"})
        shocked = sc["emotion"] == "geschokt" and sc["speaker"] != "verteller"
        if i > 0 and shocked:
            ev.append({"t": sc["start"] + 0.02, "type": "impact"})
        kws = [w for w in sc["words"] if w["kw"]]
        # extra geluid/beeld op een keyword: "fx": [{"type": "crash", "kw": 0, "dt": 1.0}]
        # "at": "start" = begin van de scène, "end" = einde van de zin; "mute": true = muziek weg vanaf dit moment
        for f in sc.get("fx", []):
            base = {"start": sc["start"], "end": sc["speech_end"]}.get(f.get("at"))
            if base is None:
                base = kws[f.get("kw", 0)]["start"] if kws else sc["speech_start"]
            at = max(0.0, base + f.get("dt", 0))
            ev.append({**f, "t": round(at, 3)})
            if f.get("mute"):
                mutes.append((at, duration + 1))
        tf = sc.get("transform")  # {"who": "henk", "into": "pumpkin_henk"}: liegen = eten worden
        if tf:
            at = kws[0]["start"] if kws else sc["speech_start"]
            ev.append({"t": at, "type": "poof", "who": tf["who"], "into": tf["into"]})
            kws = kws[1:]  # het 'Poof'-woord krijgt geen extra pop
        for k, w in enumerate(kws):
            if sc.get("twist") and k == len(kws) - 1:
                ev.append({"t": w["start"], "type": "riser"})
                ev.append({"t": w["start"], "type": "sting"})
                mutes.append((max(0, w["start"] - 1.0), duration + 1))  # muziek valt weg: spanning
            elif not (i == 0 and w["start"] < 0.3):
                ev.append({"t": w["start"], "type": "pop"})
    return sorted(ev, key=lambda e: e["t"]), mutes


def render(video_dir: Path, workers: int) -> Path:
    tl = json.loads((video_dir / "timeline.json").read_text())
    vid = tl["video_id"]
    frames = video_dir / "frames"
    shutil.rmtree(frames, ignore_errors=True)
    frames.mkdir()
    subprocess.run(["node", str(ROOT / "renderer" / "render.js"), str(video_dir / "timeline.json"), str(frames),
                    str(workers)], check=True)

    mus = video_dir / "audio" / "music.wav"
    mood = json.loads((video_dir / "script.json").read_text()).get("music", {}).get("mood", "mysterious")
    music.generate(tl["duration"], mood, mus, energy=True, mutes=tl.get("music_mutes", []))
    fx = video_dir / "audio" / "sfx.wav"
    fx_track = sfx.build_track(tl.get("events", []), tl["duration"])
    if tl["style"].get("ambience", True):   # sfeergeluid per decor (diner, vliegveld, klas, buiten...)
        fx_track = fx_track + sfx.ambience_track(tl["scenes"], tl["duration"])
    write_wav(fx, fx_track)
    if tl.get("silent"):   # "silent": true = helemaal stil (geen beat, geen effecten); het nummer komt er in de app onder
        write_wav(mus, np.zeros(int(tl["duration"] * SR)))
        write_wav(fx, np.zeros(int(tl["duration"] * SR)))
    vol = tl["style"]["music"]["volume"]
    out_dir = ROOT / "output"
    out_dir.mkdir(exist_ok=True)
    out = out_dir / f"{vid}.mp4"
    # Muziek laag + automatisch 'ducken' onder de stem (sidechain), daarna licht limiter.
    fc = (f"[0:a]aformat=channel_layouts=mono,asplit[v][sc];"
          f"[1:a]volume={vol},aformat=channel_layouts=mono[m];"
          f"[m][sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=350[md];"
          f"[2:a]volume=0.55,aformat=channel_layouts=mono[fx];"
          f"[v][md][fx]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95,"
          f"aformat=channel_layouts=stereo[a]")
    mix = video_dir / "audio" / "mix.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(video_dir / "audio" / "voice.wav"), "-i", str(mus),
                    "-i", str(fx), "-filter_complex", fc, "-map", "[a]", "-ar", "48000", str(mix)], check=True)
    # Loudness voor social: -14 LUFS, true peak -1 dBTP (twee passes: meten, dan lineair corrigeren).
    if tl.get("silent"):
        ln = "anull"   # stilte kun je niet normaliseren
    else:
        meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(mix), "-af",
                               "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"],
                              capture_output=True, text=True).stderr
        m = json.loads(meas[meas.rindex("{"):meas.rindex("}") + 1])
        ln = (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
              f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-stats",
                    "-framerate", str(tl["fps"]), "-i", str(frames / "f_%05d.jpg"), "-i", str(mix),
                    "-map", "0:v", "-map", "1:a", "-af", ln + ",aresample=48000",
                    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                    "-profile:v", "high", "-r", str(tl["fps"]), "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                    "-movflags", "+faststart", "-t", str(tl["duration"]), str(out)], check=True)
    stills(tl, out, out_dir / f"{vid}_stills")
    shutil.rmtree(frames, ignore_errors=True)
    make_post(video_dir, tl, out)
    return out


def speed_up(src: Path, dst: Path, speed: float, fps: int) -> None:
    """Versnelde kopie, opnieuw op -14 LUFS / -1 dBTP gezet (twee passes)."""
    af = f"atempo={speed}"
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(src), "-af",
                           af + ",loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    m = json.loads(meas[meas.rindex("{"):meas.rindex("}") + 1])
    ln = (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-vf", f"setpts=PTS/{speed}", "-r", str(fps),
                    "-af", af + "," + ln + ",aresample=48000",
                    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-profile:v", "high",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", str(dst)],
                   check=True)


def make_post(video_dir: Path, tl: dict, mp4: Path) -> Path:
    """Upload-klare map: video, cover (thumbnail) en captions per platform als losse tekstbestanden."""
    script = json.loads((video_dir / "script.json").read_text())
    post = ROOT / "output" / "post" / tl["video_id"]
    shutil.rmtree(post, ignore_errors=True)
    post.mkdir(parents=True)
    speed = float(script.get("speed", 1.0))
    if speed != 1.0:   # "speed": 1.25 = hele video sneller afspelen (beeld + geluid, toonhoogte blijft gelijk)
        speed_up(mp4, post / f"{tl['video_id']}.mp4", speed, tl["fps"])
    else:
        shutil.copy(mp4, post / f"{tl['video_id']}.mp4")
    if tl.get("mode") == "trend" and not tl.get("silent"):
        # zelfde video met alleen geluidseffecten (geen beat): hierop zet je in TikTok/Reels/Shorts het originele nummer
        fx = video_dir / "audio" / "sfx.wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(mp4), "-i", str(fx), "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-af", "volume=0.5,aresample=48000", "-ac", "2", "-c:a", "aac", "-b:a", "192k",
                        "-movflags", "+faststart", "-t", str(tl["duration"]), str(post / f"{tl['video_id']}_sin_musica.mp4")],
                       check=True)
    # Cover: schoon frame (zonder ondertitels) + grote titel. Standaard 1 s na de eerste transformatie, anders de hook.
    poof = next((e for e in tl.get("events", []) if e["type"] == "poof"), None)
    t_cover = script.get("cover_time", poof["t"] + 1.0 if poof else tl["scenes"][0]["speech_end"] - 0.3)
    thumb = script.get("thumb")   # clickbait-thumbnail: inzoomen, 1-3 grote regels, rode cirkel/pijl, vollere kleuren
    if thumb: t_cover = thumb.get("time", t_cover)
    subprocess.run(["node", str(ROOT / "renderer" / "cover.js"), str(video_dir / "timeline.json"), str(post / "cover.png"),
                    str(int(t_cover * tl["fps"])), script.get("cover_text", tl.get("headline", tl["title"])),
                    script.get("series", ""), json.dumps(thumb) if thumb else ""], check=True)
    cap = video_dir / "captions.md"
    if cap.exists():
        import re
        blocks = re.findall(r"```\n(.*?)\n```", cap.read_text(), re.S)
        names = ["youtube_title.txt", "youtube_description.txt", "reels_caption.txt", "tiktok_caption.txt", "tiktok_pinned_comment.txt"]
        for name, text in zip(names, blocks):
            (post / name).write_text(text.strip() + "\n")
        if len(blocks) >= 1 and len(blocks[0]) > 100:
            print(f"  LET OP: YouTube-titel is {len(blocks[0])} tekens (max 100)")
    print(f"  post-map -> {post}")
    return post


def stills(tl: dict, mp4: Path, dst: Path) -> None:
    """3 stilstaande frames: de hook, het midden, en de twist aan het eind."""
    shutil.rmtree(dst, ignore_errors=True)
    dst.mkdir()
    sc = tl["scenes"]

    def mid_word(s):
        w = s["words"][len(s["words"]) // 2] if s["words"] else None
        return (w["start"] + w["end"]) / 2 if w else (s["start"] + s["end"]) / 2

    kws = [w for w in sc[-1]["words"] if w.get("kw")]
    twist_t = kws[-1]["start"] + 0.35 if kws else mid_word(sc[-1])  # óp de onthulling
    picks = [("1_hook", mid_word(sc[0])), ("2_midden", mid_word(sc[len(sc) // 2])), ("3_twist", twist_t)]
    for name, t in picks:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(mp4), "-frames:v", "1",
                        str(dst / f"{name}_{t:.1f}s.png")], check=True)
    print(f"  stills -> {dst}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video_dir")
    ap.add_argument("--tts", default="auto", choices=["auto", "edge", "piper"])
    ap.add_argument("--from", dest="start", default="tts", choices=STEPS)
    ap.add_argument("--workers", type=int, default=4)
    a = ap.parse_args()
    vd = Path(a.video_dir).resolve()
    todo = STEPS[STEPS.index(a.start):]
    if json.loads((vd / "script.json").read_text()).get("mode") == "trend":   # geen stem: tijdlijn op de beat
        todo = [x for x in todo if x not in ("tts", "whisper")]
        if "timeline" in todo:
            print("[4a] Tijdlijn (trend, op de beat)")
            (vd / "audio").mkdir(exist_ok=True)
            build_trend_timeline(vd)
            todo = [x for x in todo if x != "timeline"]
    if "tts" in todo:  # noqa
        print("[2] Stem (TTS)")
        tts.synthesize(vd, a.tts)
    if "whisper" in todo:
        print("[3] Woord-timestamps (Whisper)")
        transcribe.transcribe(vd)
    if "timeline" in todo:
        print("[4a] Tijdlijn")
        build_timeline(vd)
    if a.start == "post":  # alleen de post-map opnieuw (cover/captions), video blijft
        tl = json.loads((vd / "timeline.json").read_text())
        make_post(vd, tl, ROOT / "output" / f"{tl['video_id']}.mp4")
        return
    print("[4b+5] Render + ffmpeg")
    out = render(vd, a.workers)
    print(f"Klaar: {out}")


if __name__ == "__main__":
    main()
