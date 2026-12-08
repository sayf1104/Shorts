"""Stap 3: woord-timestamps met lokaal Whisper (faster-whisper).

Whisper levert de timing; de spelling komt uit het script (zodat namen als 'Truus' altijd goed staan).
"""
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

from pipeline.channel import load_channel

ROOT = Path(__file__).resolve().parent.parent
LOCAL_MODEL = ROOT / "models" / "faster-whisper-small"

_model = None


def model():
    global _model
    if _model is None:
        from faster_whisper import WhisperModel
        # Lokale kopie als die er is, anders downloadt faster-whisper het officiële model zelf.
        src = str(LOCAL_MODEL) if (LOCAL_MODEL / "model.bin").exists() else "small"
        _model = WhisperModel(src, device="cpu", compute_type="int8")
    return _model


def load_audio16k(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def norm(w: str) -> str:
    return re.sub(r"[^\w]", "", w.lower().replace("’", "").replace("\'", ""))


def align(script_words: list[str], whisper_words: list[dict], duration: float) -> list[dict]:
    """Koppel scriptwoorden aan Whisper-timings (difflib); gaten worden lineair verdeeld."""
    a = [norm(w) for w in script_words]
    b = [norm(w["word"]) for w in whisper_words]
    times: list = [None] * len(script_words)
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                ww = whisper_words[j1 + k]
                times[i1 + k] = (ww["start"], ww["end"])
        elif tag == "replace" and j2 > j1:
            s, e = whisper_words[j1]["start"], whisper_words[j2 - 1]["end"]
            n = i2 - i1
            lens = [max(1, len(a[i])) for i in range(i1, i2)]
            tot, acc = sum(lens), 0
            for k in range(n):
                t0 = s + (e - s) * acc / tot
                acc += lens[k]
                times[i1 + k] = (t0, s + (e - s) * acc / tot)
    # Vul ontbrekende woorden tussen de buren in.
    for i in range(len(times)):
        if times[i] is None:
            prev_end = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
            nxt = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), duration)
            gap_words = [j for j in range(i, len(times)) if times[j] is None]
            run = []
            for j in gap_words:
                if j != (run[-1] + 1 if run else i):
                    break
                run.append(j)
            step = (nxt - prev_end) / len(run)
            for k, j in enumerate(run):
                times[j] = (prev_end + k * step, prev_end + (k + 1) * step)
    # Vangnet: elk woord minstens 0.12s zichtbaar (leen tijd van de buurman).
    times = [list(t) for t in times]
    for i in range(len(times)):
        if times[i][1] - times[i][0] < 0.12:
            times[i][1] = times[i][0] + 0.12
            if i + 1 < len(times) and times[i + 1][0] < times[i][1]:
                times[i + 1][0] = min(times[i][1], times[i + 1][1] - 0.05)
    return [{"word": w, "start": round(t[0], 3), "end": round(t[1], 3)} for w, t in zip(script_words, times)]


def transcribe(video_dir: Path) -> dict:
    script = json.loads((video_dir / "script.json").read_text())
    channel = load_channel(video_dir)
    lang = channel["channel"]["language"]
    # Namen van personages als hotwords: helpt Whisper bij niet-Engelse namen (Henk, Truus).
    hot = " ".join(c["display"].split()[-1] for k, c in channel["characters"].items() if c.get("on_screen"))
    out = {}
    m = model()
    for sc in script["scenes"]:
        wav = video_dir / "audio" / f"scene_{sc['id']:02d}.wav"
        audio = load_audio16k(wav)
        # Geen initial_prompt: die laat Whisper soms korte woorden ('Ik?') overslaan.
        # De spelling komt toch uit het script via align().
        kws = " ".join(w.strip("*¡!¿?.,") for w in sc["text"].split() if w.startswith("*") or "*" in w)
        segs, _ = m.transcribe(audio, language=lang, word_timestamps=True, beam_size=5,
                               hotwords=(hot + " " + kws).strip())   # namen + keywords van de scène: betere timing
        ww = [{"word": w.word.strip(), "start": w.start, "end": w.end} for s in segs for w in s.words]
        heard = " ".join(w["word"] for w in ww)
        words = align(sc["text"].split(), ww, len(audio) / 16000)
        out[str(sc["id"])] = {"heard": heard, "words": words}
        print(f"  scène {sc['id']}: Whisper hoorde: {heard}")
    (video_dir / "audio" / "words.json").write_text(json.dumps(out, indent=2, ensure_ascii=False))
    return out


if __name__ == "__main__":
    transcribe(Path(sys.argv[1]))
