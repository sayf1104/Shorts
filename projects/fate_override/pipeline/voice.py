"""Narration: Kokoro TTS (Apache-2.0, runs locally via sherpa-onnx) -> one 48 kHz wav per segment.

No paid services. Model: models/kokoro-en-v0_19 (GitHub releases of k2-fsa/sherpa-onnx).
Markup (*emphasis*, ~mistake~) is stripped before speaking.
"""
import json
import re
import subprocess
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[3]
MODEL_DIR = ROOT / "models" / "kokoro-multi-lang-v1_0"

# Pronunciation fixes for the voice only (captions always show the script text).
SAY = {}


def spoken(text: str) -> str:
    t = re.sub(r"[*~]", "", text)
    for k, v in SAY.items():
        t = re.sub(rf"\b{re.escape(k)}\b", v, t)
    return t


_tts = None
VOICELESS = set("p t k f θ s ʃ ʧ tʃ".split())
SIBILANT = set("s z ʃ ʒ ʧ ʤ tʃ dʒ".split())


def load_lexicon(path: Path) -> dict:
    lex = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        parts = line.split()
        if parts and parts[0] not in lex:
            lex[parts[0]] = parts[1:]
    return lex


def inflect(word: str, lex: dict):
    """Pronunciation for an inflected word whose base form is in the lexicon (-'s, -s, -es, -ed, -d)."""
    def plural(base):
        ph = lex[base]
        last = ph[-1]
        return ph + (["ɪ", "z"] if last in SIBILANT else ["s"] if last in VOICELESS else ["z"])
    if word.endswith("'s") and word[:-2] in lex:
        return plural(word[:-2])
    if word.endswith("s") and word[:-1] in lex:
        return plural(word[:-1])
    if word.endswith("es") and word[:-2] in lex:
        return plural(word[:-2])
    for base in (word[:-2], word[:-1]):   # demanded -> demand, believed -> believe
        if word.endswith("ed") and base in lex:
            ph = lex[base]
            last = ph[-1]
            return ph + (["ɪ", "d"] if last in ("t", "d") else ["t"] if last in VOICELESS else ["d"])
    return None


def build_lexicon(texts: list, out: Path) -> Path:
    """Copy of the US lexicon plus entries for every script word Kokoro would otherwise SKIP (it drops OOV words)."""
    base = MODEL_DIR / "lexicon-us-en.txt"
    lex = load_lexicon(base)
    extra = {}
    for t in texts:
        for w in re.findall(r"[A-Za-z']+", spoken(t)):
            w = w.lower().strip("'")
            if w and w not in lex and w not in extra:
                ph = inflect(w, lex)
                if ph is None:
                    raise SystemExit(f"Word '{w}' is not in the Kokoro lexicon and cannot be derived: add it to EXTRA_LEX")
                extra[w] = ph
    extra.update(EXTRA_LEX)
    out.write_text(base.read_text(encoding="utf-8") + "".join(f"{w} {' '.join(p)}\n" for w, p in extra.items()),
                   encoding="utf-8")
    for w, p in extra.items():
        print(f"  lexicon+ {w}: {' '.join(p)}")
    return out


EXTRA_LEX = {}   # manual entries: word -> list of phonemes
LEXICON = None   # set by run()


def engine():
    global _tts
    if _tts is None:
        import sherpa_onnx
        cfg = sherpa_onnx.OfflineTtsConfig(
            model=sherpa_onnx.OfflineTtsModelConfig(
                kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
                    model=str(MODEL_DIR / "model.onnx"), voices=str(MODEL_DIR / "voices.bin"),
                    tokens=str(MODEL_DIR / "tokens.txt"), data_dir=str(MODEL_DIR / "espeak-ng-data"), lexicon=str(LEXICON or MODEL_DIR / "lexicon-us-en.txt"), lang="en-us"),
                num_threads=4),
            max_num_sentences=1)
        _tts = sherpa_onnx.OfflineTts(cfg)
    return _tts


def synth(text: str, sid: int, speed: float, out: Path) -> float:
    a = engine().generate(spoken(text), sid=sid, speed=speed)
    x = np.asarray(a.samples, np.float32)
    raw = out.with_suffix(".raw.wav")
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(a.sample_rate)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    # trim edge silence, gentle presence EQ + compression (broadcast narration), 48 kHz mono
    af = ("silenceremove=start_periods=1:start_threshold=-48dB,areverse,"
          "silenceremove=start_periods=1:start_threshold=-48dB,areverse,"
          "highpass=f=70,equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=3200:t=q:w=1.2:g=2.5,"
          "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2,"
          "loudnorm=I=-16:TP=-1.5:LRA=7")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", af, "-ar", "48000", "-ac", "1", str(out)],
                   check=True)
    raw.unlink()
    with wave.open(str(out)) as w:
        return w.getnframes() / w.getframerate()


def run(ep: Path) -> list:
    script = json.loads((ep / "script.json").read_text())
    v = script["voice"]
    ad = ep / "audio"
    ad.mkdir(exist_ok=True)
    global LEXICON
    LEXICON = build_lexicon([s["text"] for s in script["segments"]], ad / "lexicon-us-en-plus.txt")
    res, total = [], 0.0
    for s in script["segments"]:
        d = synth(s["text"], v["sid"], s.get("speed", v["speed"]), ad / f"{s['id']}.wav")
        total += d + s.get("pause", 0)
        res.append({"id": s["id"], "dur": round(d, 3)})
        print(f"  {s['id']:6s} {d:5.2f}s  {spoken(s['text'])}")
    print(f"  narration total incl. pauses: {total:.2f}s")
    (ad / "voice_meta.json").write_text(json.dumps({"engine": f"kokoro:{v['model']}:{v['speaker']}", "segments": res}, indent=1))
    return res
