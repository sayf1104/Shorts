"""Narration with Kokoro-82M (Apache-2.0) through sherpa-onnx, fully local and free.

The sherpa-onnx Kokoro front-end needs every word in its lexicon. Words it does not know are
phonemised with espeak-ng (espeakng-loader) and mapped to Kokoro's phoneme set in an extra lexicon file.
"""
import re, subprocess
from pathlib import Path
import numpy as np
from . import MODELS

KDIR = MODELS / "kokoro-multi-lang-v1_0"
_tts = None
_lex = None


def _base_lexicon():
    global _lex
    if _lex is None:
        _lex = set()
        for f in ("lexicon-us-en.txt",):
            for line in (KDIR / f).open(encoding="utf-8"):
                _lex.add(line.split(" ", 1)[0])
    return _lex


def _tokens():
    return {l.rsplit(" ", 1)[0] for l in (KDIR / "tokens.txt").read_text(encoding="utf-8").splitlines() if l.strip()}


# Words whose dictionary entry sounds wrong in running speech (weak forms).
OVERRIDES = {"a": "ə"}

MAP = [("eɪ", "A"), ("aɪ", "I"), ("oʊ", "O"), ("aʊ", "W"), ("ɔɪ", "Y"), ("ɝ", "ɜɹ"), ("ɚ", "əɹ"),
       ("tʃ", "ʧ"), ("dʒ", "ʤ"), ("ː", ""), ("ᵻ", "ɪ"), ("r", "ɹ"), ("ʔ", ""), ("ɐ", "ə"), ("ɬ", "l"), ("e", "A")]


def _espeak(words):
    import espeakng_loader
    from phonemizer.backend.espeak.wrapper import EspeakWrapper
    EspeakWrapper.set_library(espeakng_loader.get_library_path())
    EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
    from phonemizer import phonemize
    return phonemize(words, language="en-us", backend="espeak", with_stress=True, strip=True)


def words_of(text):
    return re.findall(r"[A-Za-z][A-Za-z'’\-]*", text)


def ensure_lexicon(texts, extra: Path):
    lex, toks = _base_lexicon(), _tokens()
    need = sorted({w.lower().replace("’", "'") for t in texts for w in words_of(t)} - lex)
    need = [w for w in need if w not in lex]
    lines = [f"{w} {p}" for w, p in OVERRIDES.items()]
    if need:
        for w, ipa in zip(need, _espeak(need)):
            p = ipa.replace(" ", "")
            for a, b in MAP:
                p = p.replace(a, b)
            syms = [c for c in p if c in toks]
            if syms:
                lines.append(w + " " + " ".join(syms))
    extra.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return need


def engine(extra_lex: Path):
    global _tts
    if _tts is None:
        import sherpa_onnx
        k = sherpa_onnx.OfflineTtsKokoroModelConfig(
            model=str(KDIR / "model.onnx"), voices=str(KDIR / "voices.bin"), tokens=str(KDIR / "tokens.txt"),
            data_dir=str(KDIR / "espeak-ng-data"), dict_dir=str(KDIR / "dict"),
            lexicon=f"{extra_lex},{KDIR / 'lexicon-us-en.txt'}")
        cfg = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=k, num_threads=4),
                                           max_num_sentences=1)
        _tts = sherpa_onnx.OfflineTts(cfg)
    return _tts


def synth(text: str, sid: int, speed: float, extra_lex: Path, out_wav: Path):
    """Synthesise one beat; trim edges, 48 kHz mono float wav."""
    a = engine(extra_lex).generate(text, sid=sid, speed=speed)
    x = np.asarray(a.samples, np.float32)
    raw = out_wav.with_suffix(".24k.raw")
    raw.write_bytes(x.tobytes())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(a.sample_rate), "-ac", "1", "-i", str(raw),
                    "-af", "silenceremove=start_periods=1:start_threshold=-50dB,areverse,"
                           "silenceremove=start_periods=1:start_threshold=-50dB,areverse,"
                           "highpass=f=70,equalizer=f=3000:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120",
                    "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(out_wav)], check=True)
    raw.unlink()
