#!/usr/bin/env python3
"""FATE OVERRIDE episode builder.

  python pipeline/build.py ep001                 # everything
  python pipeline/build.py ep001 --from render   # reuse narration/timings
  python pipeline/build.py ep001 --from mix      # reuse rendered frames (audio/encode/deliver only)

Steps: voice (Kokoro) -> words (Whisper timings, script spelling) -> timeline (+caption groups, SRT)
       -> render (three.js frames: clean + captioned) -> mix (music, SFX, narration, -14 LUFS)
       -> deliver (SHORT, CLEAN, SRT, VOICE, COVER into output/shorts) -> validate (ffprobe)
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
PROJ = HERE.parent
ROOT = PROJ.parents[1]
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(ROOT))
import voice  # noqa: E402
import sound  # noqa: E402

SR = 48000
FPS = 30
LEAD_IN = 0.10       # narration starts at 0.10 s (brief: within 0.3 s)
STEPS = ["voice", "words", "timeline", "render", "mix", "deliver"]
OUT = ROOT / "output" / "shorts"


def read_wav(p):
    with wave.open(str(p)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768


def write_wav(p, x, ch=1):
    with wave.open(str(p), "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


# ------------------------------------------------------------------ words
def words(ep: Path):
    from pipeline import transcribe as tr   # repo's Whisper wrapper (local model, numpy audio)
    script = json.loads((ep / "script.json").read_text())
    m = tr.model()
    out, missing = {}, []
    for s in script["segments"]:
        audio = tr.load_audio16k(ep / "audio" / f"{s['id']}.wav")
        segs, _ = m.transcribe(audio, language="en", word_timestamps=True, beam_size=5)
        ww = [{"word": w.word.strip(), "start": w.start, "end": w.end} for sg in segs for w in sg.words]
        heard = " ".join(w["word"] for w in ww)
        script_words = s["text"].split()
        aligned = tr.align(script_words, ww, len(audio) / 16000)
        # check: every script word was actually heard (catches TTS dropping words)
        hs = {tr.norm(w["word"]) for w in ww}
        for sw in script_words:
            n = tr.norm(re.sub(r"[*~]", "", sw))
            if n and n not in hs:
                missing.append((s["id"], n))
        out[s["id"]] = {"heard": heard, "words": aligned}
        print(f"  {s['id']:6s} heard: {heard}")
    if missing:
        print("  WARNING words not recognised by Whisper:", missing)
    (ep / "audio" / "words.json").write_text(json.dumps({"segments": out, "unheard": missing}, indent=1))


# ------------------------------------------------------------------ timeline
def style_of(w):
    if w.startswith("~"):
        return "r"
    if w.startswith("*"):
        return "y"
    return ""


WEAK = {"a", "an", "the", "of", "to", "in", "on", "his", "her", "their", "and", "with", "at", "for", "so", "be", "being", "who", "that", "own"}


def caption_groups(all_words):
    """Clause-based groups: split at punctuation / segment / pause, then split long clauses into balanced
    chunks of 2-5 words (<= ~24 chars) that never end on a weak word ("of", "the", ...)."""
    clauses, cur = [], []
    for i, w in enumerate(all_words):
        cur.append(w)
        nxt = all_words[i + 1] if i + 1 < len(all_words) else None
        if nxt is None or nxt["seg"] != w["seg"] or nxt["start"] - w["end"] > 0.35 \
                or re.search(r"[.,!?…]$", w["text"]):
            clauses.append(cur)
            cur = []

    def chars(g):
        return sum(len(x["text"]) + 1 for x in g) - 1

    def split(c):
        """fewest chunks (<=5 words, <=30 chars), no weak word at a chunk end, then most balanced"""
        n = len(c)
        best = [(0, [])] + [(1e9, None)] * n
        for j in range(1, n + 1):
            for i in range(max(0, j - 5), j):
                g = c[i:j]
                if chars(g) > 30 and len(g) > 1:
                    continue
                cost = best[i][0] + 100 + (40 if j < n and g[-1]["text"].lower().strip(",.") in WEAK else 0) \
                    + (30 if len(g) == 1 and n > 1 else 0) + abs(chars(g) - 18) * 0.5
                if cost < best[j][0]:
                    best[j] = (cost, best[i][1] + [g])
        return best[n][1]

    res = []
    for c in clauses:
        for g in split(c):
            # glue a lone word onto the previous group of the same segment when that stays short
            if res and len(g) == 1 and res[-1][-1]["seg"] == g[0]["seg"] and len(res[-1]) < 5 \
                    and chars(res[-1] + g) <= 30 and not re.search(r"[.!?…]$", res[-1][-1]["text"]):
                res[-1] = res[-1] + g
            else:
                res.append(g)
    out = []
    for k, g in enumerate(res):
        start = g[0]["start"]
        end = g[-1]["end"] + 0.25
        if k + 1 < len(res):
            end = min(end, res[k + 1][0]["start"])
        out.append({"start": round(start, 3), "end": round(end, 3), "words": g})
    return out


def srt_time(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def timeline(ep: Path):
    script = json.loads((ep / "script.json").read_text())
    W = json.loads((ep / "audio" / "words.json").read_text())["segments"]
    parts, segs, t = [np.zeros(int(LEAD_IN * SR), np.float32)], [], LEAD_IN
    all_words = []
    for s in script["segments"]:
        a = read_wav(ep / "audio" / f"{s['id']}.wav")
        d = len(a) / SR
        ws = []
        for w in W[s["id"]]["words"]:
            txt = re.sub(r"[*~]", "", w["word"])
            item = {"text": txt, "style": style_of(w["word"]), "seg": s["id"],
                    "start": round(t + w["start"], 3), "end": round(t + w["end"], 3)}
            ws.append(item)
            all_words.append(item)
        segs.append({"id": s["id"], "beat": s["beat"], "text": re.sub(r"[*~]", "", s["text"]),
                     "start": round(t, 3), "end": round(t + d, 3), "words": ws})
        pause = s.get("pause", 0)
        parts += [a, np.zeros(int(pause * SR), np.float32)]
        t += d + pause
    parts.append(np.zeros(int(script.get("tail", 1.0) * SR), np.float32))
    vo = np.concatenate(parts)
    dur = round(len(vo) / SR, 3)
    write_wav(ep / "audio" / "voice.wav", vo)

    # beats: each runs from its first segment's start (minus a tiny J-cut) to the next beat
    beats = []
    for s in segs:
        if not beats or beats[-1]["id"] != s["beat"]:
            beats.append({"id": s["beat"], "start": 0.0 if not beats else round(s["start"] - 0.08, 3)})
    for i, b in enumerate(beats):
        b["end"] = beats[i + 1]["start"] if i + 1 < len(beats) else dur

    groups = caption_groups(all_words)
    # mouth envelope (RMS) per frame for the speaking character in reenactments (narrator is off-screen,
    # but on-screen characters "react" to the rhythm)
    hop = SR // FPS
    n = int(np.ceil(dur * FPS))
    rms = np.array([np.sqrt(np.mean(vo[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    ref = np.percentile(rms[rms > 0.01], 90)
    env = np.clip(rms / ref, 0, 1)

    tl = {"title": script["title"], "headline": script["headline"], "fps": FPS, "width": 1080, "height": 1920,
          "duration": dur, "frames": n, "segments": segs, "beats": beats, "captions": groups,
          "voice_env": [round(float(x), 3) for x in env]}
    (ep / "timeline.json").write_text(json.dumps(tl))
    # SRT from the same caption groups that are burned in
    srt = []
    for k, g in enumerate(groups, 1):
        srt.append(f"{k}\n{srt_time(g['start'])} --> {srt_time(g['end'])}\n{' '.join(w['text'] for w in g['words'])}\n")
    (ep / "captions.srt").write_text("\n".join(srt))
    print(f"  duration {dur:.2f}s, {n} frames, {len(segs)} segments, {len(groups)} caption groups")
    for b in beats:
        print(f"  beat {b['id']:5s} {b['start']:6.2f} -> {b['end']:6.2f}")
    return tl


# ------------------------------------------------------------------ render
def render(ep: Path, workers: int):
    frames = ep / "frames"
    shutil.rmtree(frames, ignore_errors=True)
    (frames / "clean").mkdir(parents=True)
    (frames / "cap").mkdir(parents=True)
    subprocess.run(["node", str(PROJ / "renderer" / "render.js"), str(ep / "timeline.json"), str(frames), str(workers)],
                   check=True)


# ------------------------------------------------------------------ mix
def loudnorm_filter(src: Path, extra=""):
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(src), "-af",
                           extra + "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    m = json.loads(meas[meas.rindex("{"):meas.rindex("}") + 1])
    return (f"{extra}loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
            f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")


def mix(ep: Path):
    tl = json.loads((ep / "timeline.json").read_text())
    events = json.loads((ep / "events.json").read_text())   # written by the renderer (shot-synchronised SFX)
    ad = ep / "audio"
    dur = tl["duration"]
    mus = sound.music(dur, events, tl)
    fx = sound.sfx_track(events, dur)
    write_wav(ad / "music.wav", mus)
    write_wav(ad / "sfx.wav", fx)
    # narration on top; music ducks under the voice (sidechain); SFX in between.
    fc = ("[0:a]aformat=channel_layouts=mono,asplit[v][sc];"
          "[1:a]volume=0.50,aformat=channel_layouts=mono[m];"
          "[m][sc]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=300[md];"
          "[2:a]volume=0.62,aformat=channel_layouts=mono[fx];"
          "[v][md][fx]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.9:level=disabled,"
          "aformat=channel_layouts=stereo[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(ad / "voice.wav"), "-i", str(ad / "music.wav"),
                    "-i", str(ad / "sfx.wav"), "-filter_complex", fc, "-map", "[a]", "-ar", "48000",
                    str(ad / "mix.wav")], check=True)
    ln = loudnorm_filter(ad / "mix.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(ad / "mix.wav"), "-af", ln + ",aresample=48000",
                    "-ar", "48000", "-c:a", "pcm_s16le", str(ad / "mix_norm.wav")], check=True)


# ------------------------------------------------------------------ deliver
def encode(frames_dir: Path, audio: Path, out: Path, dur: float):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-stats", "-framerate", str(FPS), "-i", str(frames_dir / "f_%05d.jpg"),
                    "-i", str(audio), "-map", "0:v", "-map", "1:a",
                    "-vf", "scale=in_range=full:out_range=tv,format=yuv420p",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-level", "4.2",
                    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
                    "-r", str(FPS), "-g", str(FPS * 2),
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                    "-movflags", "+faststart", "-t", f"{dur:.3f}", str(out)], check=True)


def deliver(ep: Path):
    tl = json.loads((ep / "timeline.json").read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    tag = "FATE_OVERRIDE_EP001"
    a = ep / "audio" / "mix_norm.wav"
    encode(ep / "frames" / "cap", a, OUT / f"{tag}_SHORT.mp4", tl["duration"])
    encode(ep / "frames" / "clean", a, OUT / f"{tag}_CLEAN.mp4", tl["duration"])
    shutil.copy(ep / "captions.srt", OUT / f"{tag}.srt")
    # narration stem, 48 kHz, normalised for reuse (dubbing/edits)
    v = ep / "audio" / "voice.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(v), "-af", loudnorm_filter(v), "-ar", "48000",
                    "-c:a", "pcm_s24le", str(OUT / f"{tag}_VOICE.wav")], check=True)
    if (ep / "cover.png").exists():
        shutil.copy(ep / "cover.png", OUT / f"{tag}_COVER.png")
    print(f"  delivered -> {OUT}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("--from", dest="start", default="voice", choices=STEPS)
    ap.add_argument("--only", action="store_true", help="run just the --from step")
    ap.add_argument("--workers", type=int, default=4)
    a = ap.parse_args()
    ep = (PROJ / a.episode).resolve()
    todo = STEPS[STEPS.index(a.start):]
    if a.only:
        todo = todo[:1]
    for step in todo:
        print(f"[{step}]")
        if step == "voice":
            voice.run(ep)
        elif step == "words":
            words(ep)
        elif step == "timeline":
            timeline(ep)
        elif step == "render":
            render(ep, a.workers)
        elif step == "mix":
            mix(ep)
        elif step == "deliver":
            deliver(ep)


if __name__ == "__main__":
    main()
