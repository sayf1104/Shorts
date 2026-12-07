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
from pipeline import channel as chan, footage, music, sfx, transcribe, tts  # noqa: E402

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


def build_timeline(video_dir: Path) -> dict:
    channel = chan.load(video_dir)
    script = json.loads((video_dir / "script.json").read_text())
    words = json.loads((video_dir / "audio" / "words.json").read_text())
    fmt = channel["channel"]["format"]
    fps = fmt["fps"]

    end_card = channel.get("style", {}).get("end_card", {}).get("seconds", 0)
    tail = script.get("tail", end_card + 0.6 if end_card else TAIL)  # uitloop: eindgag / eindkaart
    parts, scenes, t = [np.zeros(int(LEAD_IN * SR))], [], LEAD_IN
    for i, sc in enumerate(script["scenes"]):
        a = read_wav(video_dir / "audio" / f"scene_{sc['id']:02d}.wav")
        dur = len(a) / SR
        start = t - (LEAD_IN if i == 0 else JCUT)
        speech_start = t
        t += dur
        end = t + (tail if i == len(script["scenes"]) - 1 else GAP - JCUT)
        parts += [a, np.zeros(int((tail if i == len(script["scenes"]) - 1 else GAP) * SR))]
        # *woord* in het script = keyword (andere kleur, punch-in, pop-geluid)
        sw = [{"word": w["word"].replace("*", ""), "kw": w["word"].startswith("*"),
               "start": round(speech_start + w["start"], 3), "end": round(speech_start + w["end"], 3)}
              for w in words[str(sc["id"])]["words"]]
        scenes.append({**sc, "start": round(max(0, start), 3), "end": round(end, 3),
                       "speech_start": round(speech_start, 3), "speech_end": round(t, 3), "words": sw})
        t += GAP
    voice = np.concatenate(parts)
    duration = len(voice) / SR
    if duration > fmt["max_seconds"]:
        raise SystemExit(f"Video is {duration:.1f}s, max is {fmt['max_seconds']}s. Kort het script in.")
    if duration < fmt.get("min_seconds", 0):
        raise SystemExit(f"Video is {duration:.1f}s, minimum is {fmt['min_seconds']}s. Maak het script iets langer.")
    write_wav(video_dir / "audio" / "voice.wav", voice)

    # Mond-envelop per frame (RMS), genormaliseerd en licht gladgestreken.
    hop = SR // fps
    n_frames = int(np.ceil(duration * fps))
    rms = np.array([np.sqrt(np.mean(voice[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n_frames)])
    ref = np.percentile(rms[rms > 0.01], 90) if np.any(rms > 0.01) else 1
    mouth = np.clip(rms / ref, 0, 1)
    mouth[mouth < 0.12] = 0
    mouth = np.convolve(mouth, [0.25, 0.5, 0.25], mode="same")

    renderer = script.get("renderer", channel.get("renderer", "2d"))
    events, mutes = make_events(scenes, duration, documentary=renderer == "documentary")

    tl = {"video_id": script["video_id"], "title": script["title"], "headline": script.get("headline", ""),
          "renderer": renderer, "ending": script.get("ending"), "channel_name": channel["channel"]["name"],
          "tagline": channel["channel"].get("tagline", ""),
          "fonts": ["900 100px Montserrat", "100px 'Bebas Neue'"] if renderer == "documentary" else None,
          "events": events, "music_mutes": mutes, "fps": fps,
          "width": fmt["width"], "height": fmt["height"], "duration": round(duration, 3),
          "frames": n_frames, "scenes": scenes, "mouth": [round(float(m), 3) for m in mouth],
          "style": channel["style"], "characters": channel["characters"]}
    (video_dir / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False))
    print(f"  duur {duration:.2f}s, {n_frames} frames, {len(scenes)} scènes")
    return tl


def make_events(scenes: list, duration: float, documentary: bool = False):
    """Dopamine-momenten: geluid + beeld op dezelfde tijdstippen.
    Documentaire: keywords krijgen een diepe 'hit' in plaats van een cartoon-'pop'."""
    ev, mutes = [{"t": 0.0, "type": "impact"}], []
    for i, sc in enumerate(scenes):
        if i > 0:
            ev.append({"t": sc["start"], "type": "whoosh"})
        shocked = sc.get("emotion") == "geschokt" and sc["speaker"] != "verteller"
        if i > 0 and shocked:
            ev.append({"t": sc["start"] + 0.02, "type": "impact"})
        kws = [w for w in sc["words"] if w["kw"]]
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
                ev.append({"t": w["start"], "type": "hit" if documentary else "pop"})
    return sorted(ev, key=lambda e: e["t"]), mutes


def mix_audio(video_dir: Path, tl: dict, ambience: Path | None = None) -> Path:
    """Stem + muziek (duikt weg onder de stem) + SFX (+ origineel footage-geluid, ook geduckt) -> mix.wav."""
    mus = video_dir / "audio" / "music.wav"
    mood = json.loads((video_dir / "script.json").read_text()).get("music", {}).get("mood", "mysterious")
    music.generate(tl["duration"], mood, mus, energy=True, mutes=tl.get("music_mutes", []))
    fx = video_dir / "audio" / "sfx.wav"
    write_wav(fx, sfx.build_track(tl.get("events", []), tl["duration"]))
    vol = tl["style"]["music"]["volume"]
    ins = ["-i", str(video_dir / "audio" / "voice.wav"), "-i", str(mus), "-i", str(fx)]
    fc = (f"[0:a]aformat=channel_layouts=mono,asplit=3[v][sc][sc2];"
          f"[1:a]volume={vol},aformat=channel_layouts=mono[m];"
          f"[m][sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=350[md];"
          f"[2:a]volume=0.55,aformat=channel_layouts=mono[fx];")
    if ambience:
        ins += ["-i", str(ambience)]
        av = tl["style"].get("ambience_volume", 0.3)
        fc += (f"[3:a]volume={av},aformat=channel_layouts=mono[am];"
               f"[am][sc2]sidechaincompress=threshold=0.03:ratio=4:attack=30:release=500[amd];"
               f"[v][md][fx][amd]amix=inputs=4:duration=first:normalize=0,")
    else:
        fc += "[sc2]anullsink;[v][md][fx]amix=inputs=3:duration=first:normalize=0,"
    fc += "alimiter=limit=0.95,aformat=channel_layouts=stereo[a]"
    mix = video_dir / "audio" / "mix.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", fc, "-map", "[a]", "-ar", "48000",
                    str(mix)], check=True)
    return mix


def loudnorm_filter(mix: Path) -> str:
    """Loudness voor social: -14 LUFS, true peak -1 dBTP (twee passes: meten, dan lineair corrigeren)."""
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(mix), "-af",
                           "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    m = json.loads(meas[meas.rindex("{"):meas.rindex("}") + 1])
    return (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
            f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")


def render(video_dir: Path, workers: int) -> Path:
    tl = json.loads((video_dir / "timeline.json").read_text())
    if tl["renderer"] == "documentary":
        return render_documentary(video_dir, tl, workers)
    vid = tl["video_id"]
    frames = video_dir / "frames"
    shutil.rmtree(frames, ignore_errors=True)
    frames.mkdir()
    subprocess.run(["node", str(ROOT / "renderer" / "render.js"), str(video_dir / "timeline.json"), str(frames),
                    str(workers)], check=True)
    mix = mix_audio(video_dir, tl)
    ln = loudnorm_filter(mix)
    out_dir = chan.output_dir(video_dir)
    out = out_dir / f"{vid}.mp4"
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


def work_dir(video_dir: Path) -> Path:
    """Tijdelijke bestanden: build/ in studio-projecten, anders de videomap zelf."""
    d = video_dir / "build" if (video_dir / "project.json").exists() else video_dir
    d.mkdir(exist_ok=True)
    return d


def render_documentary(video_dir: Path, tl: dict, workers: int, out: Path | None = None) -> Path:
    """Echte footage (base.mp4) + transparante overlay (ondertitels/titel/labels) + mix met footage-geluid.
    out: doelbestand (studio-projecten); zonder out -> output/<kanaal>/<id>.mp4 + stills + post-map."""
    vid = tl["video_id"]
    print("  footage monteren (9:16, grade, push-ins)")
    base, amb, credits = footage.build_base(video_dir, tl)
    frames = work_dir(video_dir) / "overlay"
    shutil.rmtree(frames, ignore_errors=True)
    frames.mkdir()
    subprocess.run(["node", str(ROOT / "renderer" / "render.js"), str(video_dir / "timeline.json"), str(frames),
                    str(workers)], check=True)
    mix = mix_audio(video_dir, tl, ambience=amb)
    ln = loudnorm_filter(mix)
    studio = out is not None
    out_dir = chan.output_dir(video_dir)
    out = out or out_dir / f"{vid}.mp4"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-stats", "-i", str(base),
                    "-framerate", str(tl["fps"]), "-i", str(frames / "f_%05d.png"), "-i", str(mix),
                    "-filter_complex", "[0:v][1:v]overlay=0:0:format=auto,format=yuv420p[v]",
                    "-map", "[v]", "-map", "2:a", "-af", ln + ",aresample=48000",
                    # Korrel kost veel bits: CRF 19 met plafond 14 Mbit/s (platforms hercomprimeren toch).
                    "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-maxrate", "14M", "-bufsize", "28M",
                    "-profile:v", "high",
                    "-r", str(tl["fps"]), "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                    "-movflags", "+faststart", "-t", str(tl["duration"]), str(out)], check=True)
    shutil.rmtree(frames, ignore_errors=True)
    if studio:
        return out
    stills(tl, out, out_dir / f"{vid}_stills")
    make_post(video_dir, tl, out)
    return out


def make_cover(video_dir: Path, tl: dict, dst: Path) -> Path:
    """Cover/thumbnail: schoon frame (zonder ondertitels) + grote titel in kanaalstijl."""
    script = json.loads((video_dir / "script.json").read_text())
    poof = next((e for e in tl.get("events", []) if e["type"] == "poof"), None)
    t_cover = script.get("cover_time", poof["t"] + 1.0 if poof else tl["scenes"][0]["speech_end"] - 0.3)
    bg = ""
    if tl["renderer"] == "documentary":  # schoon footage-frame (zonder overlay) als achtergrond
        bgp = work_dir(video_dir) / "cover_bg.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t_cover:.3f}", "-i", str(work_dir(video_dir) / "base.mp4"),
                        "-frames:v", "1", str(bgp)], check=True)
        bg = "/" + str(bgp.relative_to(ROOT))
    subprocess.run(["node", str(ROOT / "renderer" / "cover.js"), str(video_dir / "timeline.json"), str(dst),
                    str(int(t_cover * tl["fps"])), script.get("cover_text", tl.get("headline", tl["title"])),
                    script.get("series", ""), bg], check=True)
    return dst


def make_post(video_dir: Path, tl: dict, mp4: Path) -> Path:
    """Upload-klare map: video, cover (thumbnail) en captions per platform als losse tekstbestanden."""
    script = json.loads((video_dir / "script.json").read_text())
    post = chan.output_dir(video_dir) / "post" / tl["video_id"]
    shutil.rmtree(post, ignore_errors=True)
    post.mkdir(parents=True)
    shutil.copy(mp4, post / f"{tl['video_id']}.mp4")
    make_cover(video_dir, tl, post / "cover.png")
    cj = video_dir / "credits.json"
    if cj.exists():
        (post / "credits.txt").write_text(footage.credits_text(json.loads(cj.read_text())) + "\n")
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
    ap.add_argument("--tts", default="auto", choices=["auto", "edge", "piper", "kokoro"])
    ap.add_argument("--from", dest="start", default="tts", choices=STEPS)
    ap.add_argument("--workers", type=int, default=4)
    a = ap.parse_args()
    vd = Path(a.video_dir).resolve()
    todo = STEPS[STEPS.index(a.start):]
    if "tts" in todo:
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
        make_post(vd, tl, chan.output_dir(vd) / f"{tl['video_id']}.mp4")
        return
    print("[4b+5] Render + ffmpeg")
    out = render(vd, a.workers)
    print(f"Klaar: {out}")


if __name__ == "__main__":
    main()
