#!/usr/bin/env python3
"""Phase 5: narration per beat (Kokoro) + word timestamps (faster-whisper) -> assets/voiceover/.

Usage: python scripts/generate-voiceover.py episode-001 [--only N,M] [--force]
Beat audio is cached by text+voice hash, so re-running only re-voices beats whose text changed.
"""
import argparse, hashlib, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fo import REPO, episode as E, tts
sys.path.insert(0, str(REPO))
from pipeline import transcribe as W  # shared with the Shorts pipeline (align + whisper model)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    e = E.load(a.episode)
    d = Path(e["_dir"]) / "assets" / "voiceover"
    d.mkdir(parents=True, exist_ok=True)
    v = e["voice"]
    allb = list(E.beats(e))
    lex = d / "lexicon-extra.txt"
    oov = tts.ensure_lexicon([E.spoken(b["text"], e["say"]) for _, _, b in allb], lex)
    print(f"  {len(oov)} words via espeak fallback: {', '.join(oov[:40])}{' …' if len(oov) > 40 else ''}")
    cache = json.loads((d / "beats.json").read_text()) if (d / "beats.json").exists() else {}
    out = {}
    for i, ch, b in allb:
        say = E.spoken(b["text"], e["say"])
        speed = v["speed"] * b.get("speed", 1.0)
        key = hashlib.sha1(f"{say}|{v['sid']}|{speed:.3f}|{lex.read_text()}".encode()).hexdigest()[:12]
        wav = d / f"beat_{i:03d}.wav"
        prev = cache.get(str(i), {})
        if a.force or prev.get("key") != key or not wav.exists():
            tts.synth(say, v["sid"], speed, lex, wav)
            audio = W.load_audio16k(wav)
            segs, _ = W.model().transcribe(audio, language="en", word_timestamps=True, beam_size=5)
            ww = [{"word": w.word.strip(), "start": w.start, "end": w.end} for s in segs for w in s.words]
            words = W.align(say.split(), ww, len(audio) / 16000)
            prev = {"key": key, "say": say, "heard": " ".join(w["word"] for w in ww), "words": words,
                    "dur": round(len(audio) / 16000, 3)}
            print(f"  beat {i:3d} [{prev['dur']:5.2f}s] heard: {prev['heard']}")
        out[str(i)] = prev
    (d / "beats.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
    tot = sum(x["dur"] for x in out.values())
    print(f"  speech total {tot:.1f}s over {len(out)} beats")


if __name__ == "__main__":
    main()
