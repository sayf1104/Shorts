#!/usr/bin/env python3
"""Phase 6/9: episode.json + voiceover timings -> timeline.json, storyboard.json, voiceover WAV, SRT, chapters.

The edit is built around the real narration: every cut, graphic and sound cue is placed on a word
time from Whisper. Usage: python scripts/build-timeline.py episode-001
"""
import json, re, sys, wave
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fo import SR, episode as E

LEAD_IN = 0.15     # first word starts here (hook immediately)
JCUT = 0.12        # picture changes slightly before the beat's first word
CUT_LEAD = 0.04    # cut slightly before the word it is keyed to
FX_VISUAL = {"countdown_hit": ("flash", 0.22), "dye_pop": ("red", 0.9), "boom": ("flash", 0.18), "reveal": ("flash", 0.12)}


def norm(w):
    return re.sub(r"[^\w£$]", "", w.lower())


def word_map(text, say):
    """display token index -> first spoken token index"""
    toks = text.split()
    idx, k = [], 0
    for t in toks:
        idx.append(k)
        k += max(1, len(E.spoken(t, say).split()))
    return toks, idx, k


def read_wav(p):
    with wave.open(str(p)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768


def write_wav(p, x):
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def srt_time(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def wrap2(s, n=46):
    if len(s) <= n:
        return s
    words, best = s.split(), None
    for i in range(1, len(words)):
        a, b = " ".join(words[:i]), " ".join(words[i:])
        sc = max(len(a), len(b))
        if best is None or sc < best[0]:
            best = (sc, a + "\n" + b)
    return best[1]


def main():
    ep = sys.argv[1] if len(sys.argv) > 1 else "episode-001"
    e = E.load(ep)
    d = Path(e["_dir"])
    vo = json.loads((d / "assets" / "voiceover" / "beats.json").read_text())
    fps = e["format"]["fps"]
    say = e["say"]
    t = LEAD_IN
    beats, shots, graphics, sfx, fx, music, chapters, cues = [], [], [], [], [], [], [], []
    for i, ch, b in E.beats(e):
        v = vo[str(i)]
        toks, idx, nsp = word_map(b["text"], say)
        words = v["words"]
        if nsp != len(words):
            print(f"  ! beat {i}: token mismatch {nsp} vs {len(words)} (proportional fallback)")
        def wt(j, key="start"):
            j = min(len(words) - 1, int(round(j * len(words) / max(1, nsp)))) if nsp != len(words) else min(j, len(words) - 1)
            return t + words[j][key]

        def resolve(at):
            if at is None:
                return t
            if isinstance(at, (int, float)):
                return t + float(at)
            target = norm(at)
            for k, tok in enumerate(toks):
                if norm(tok) == target or (target and norm(tok).startswith(target)):
                    return wt(idx[k])
            print(f"  ! beat {i}: word '{at}' not found in: {b['text']}")
            return t
        if not chapters or chapters[-1]["id"] != ch["id"]:
            chapters.append({k: ch.get(k) for k in ("id", "title", "num", "name", "mood", "grade")} | {"start": 0.0 if not chapters else round(max(0, t - JCUT), 3)})
        start, end = t, t + v["dur"]
        beats.append({"i": i, "chapter": ch["id"], "text": b["text"], "start": round(start, 3), "end": round(end, 3),
                      "words": [{"w": w["word"], "start": round(t + w["start"], 3), "end": round(t + w["end"], 3)} for w in words]})
        for k, s in enumerate(b["shots"]):
            st = max(0.0, (start - JCUT) if k == 0 and "at" not in s else resolve(s.get("at")) - CUT_LEAD)
            if i == 0 and k == 0:
                st = 0.0
            shots.append({"start": round(st, 3), "set": s["set"], "cam": s["cam"], "mv": s.get("mv", "drift"), "p": s.get("p", {}),
                          "cast": s.get("cast", {}), "grade": ch.get("grade", "noir"), "chapter": ch["id"], "beat": i})
        for g in b.get("g", []):
            gs = resolve(g.get("at"))
            graphics.append({**{k: v2 for k, v2 in g.items() if k not in ("at", "dur")}, "start": round(gs, 3), "end": round(gs + g.get("dur", 2.0), 3)})
        for s in b.get("sfx", []):
            ts = resolve(s.get("at"))
            sfx.append({"t": round(ts, 3), "type": s["type"]})
            if s["type"] in FX_VISUAL:
                kind, dur = FX_VISUAL[s["type"]]
                fx.append({"t": round(ts, 3), "type": kind, "dur": dur})
        if b.get("music"):
            music.append({"t": round(start, 3), "end": round(end, 3), "cue": b["music"], "chapter": ch["id"]})
        # subtitle cues: one per sentence (spelling from the script, timing from Whisper)
        pos = 0
        for sent in E.sentences(b["text"]):
            n = len(sent.split())
            cues.append({"start": round(wt(idx[pos]), 3), "end": round(wt(min(len(idx) - 1, pos + n - 1), "end") if pos + n - 1 < len(idx) else end, 3), "text": sent})
            pos += n
        t = end + b.get("pause", 0.35)
    duration = round(t, 3)
    for k, c in enumerate(chapters):
        c["end"] = chapters[k + 1]["start"] if k + 1 < len(chapters) else duration
    # shots: monotonic, end = next start; drop zero-length
    shots.sort(key=lambda s: s["start"])
    clean = []
    for s in shots:
        if clean and s["start"] - clean[-1]["start"] < 0.35:   # too short to read: the later, word-keyed shot wins
            clean[-1] = {**s, "start": clean[-1]["start"]}
        else:
            clean.append(s)
    for k, s in enumerate(clean):
        s["end"] = round(clean[k + 1]["start"] if k + 1 < len(clean) else duration, 3)
    for g in graphics:
        g["end"] = min(g["end"], duration)
    frames = int(np.ceil(duration * fps))
    tl = {"episode": e["id"], "title": e["title"], "fps": fps, "width": e["format"]["width"], "height": e["format"]["height"],
          "duration": duration, "frames": frames, "chapters": chapters, "shots": clean, "graphics": graphics, "fx": fx}
    (d / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False))
    (d / "audio-cues.json").write_text(json.dumps({"duration": duration, "sfx": sfx, "music": music, "chapters": chapters,
                                                   "beats": [{k: b[k] for k in ("i", "chapter", "start", "end")} for b in beats]}, indent=1))
    # storyboard / shot list (human readable + machine readable)
    sb = [{"n": k + 1, "tc": f"{int(s['start'] // 60):02d}:{s['start'] % 60:05.2f}", "dur": round(s["end"] - s["start"], 2), "chapter": s["chapter"],
           "set": s["set"], "camera": s["cam"], "move": s["mv"], "cast": s["cast"], "params": s["p"],
           "narration": next(b["text"] for b in beats if b["i"] == s["beat"])} for k, s in enumerate(clean)]
    (d / "storyboard.json").write_text(json.dumps(sb, indent=1, ensure_ascii=False))
    # voiceover master
    voice = np.zeros(int(duration * SR) + SR, np.float32)
    for b in beats:
        a = read_wav(d / "assets" / "voiceover" / f"beat_{b['i']:03d}.wav")
        s0 = int(b["start"] * SR); voice[s0:s0 + len(a)] += a
    voice = voice[:int(duration * SR)]
    write_wav(d / "assets" / "voiceover" / "voiceover.wav", voice)
    # SRT
    srt = []
    for k, c in enumerate(cues):
        endt = min(c["end"] + 0.25, cues[k + 1]["start"] - 0.02) if k + 1 < len(cues) else c["end"] + 0.5
        srt.append(f"{k + 1}\n{srt_time(c['start'])} --> {srt_time(max(endt, c['start'] + 0.7))}\n{wrap2(c['text'])}\n")
    (d / "renders").mkdir(exist_ok=True)
    (d / "renders" / "subtitles.srt").write_text("\n".join(srt))
    # chapters (YouTube format, from the real timeline)
    lines = []
    names = {"cold_open": "Intro", "countdown": "The countdown", "ending": "The verdict + what's next"}
    for c in chapters:
        if c["id"] == "countdown":
            continue
        tt = 0 if c["id"] == "cold_open" else c["start"]
        lines.append(f"{int(tt // 60):d}:{int(tt % 60):02d} {names.get(c['id'], c['title'])}")
    (d / "renders" / "chapters.txt").write_text("\n".join(lines) + "\n")
    print(f"  duration {duration:.2f}s ({duration / 60:.2f} min), {frames} frames, {len(clean)} shots, {len(graphics)} graphics, {len(sfx)} sfx")
    for c in chapters:
        print(f"   {c['start']:7.2f}–{c['end']:7.2f}  {c['title']}")


if __name__ == "__main__":
    main()
