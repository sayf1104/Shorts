"""VOICE-MODULE: stemkeuze en voice-over (Kokoro, gratis en lokaal).

- Catalogus in studio/data/voices.json (configureerbaar: labels, snelheid, standaard per categorie).
- Keuze: 1) stem in script.json ("voice"), 2) stem in project.json, 3) standaard voor de categorie.
- Audio wordt per scène lokaal opgeslagen in <project>/audio/scene_NN.wav (48 kHz, loudness-genormaliseerd).
"""
import json
from pathlib import Path

from . import config


def catalogue() -> dict:
    return json.loads((config.DATA / "voices.json").read_text())["voices"]


def select(category: str, override: str = "") -> str:
    voices = catalogue()
    if override:
        if override not in voices:
            raise ValueError(f"Onbekende stem '{override}'. Kies uit: {', '.join(voices)}")
        return override
    for vid, v in voices.items():
        if category in v.get("default_for", []):
            return vid
    return "am_michael"


def synthesize(project) -> list[dict]:
    """Zet de gekozen stem in het script en maak de voice-over (via pipeline/tts.py)."""
    from pipeline import tts
    script = project.script()
    vid = select(script.get("category", project.data["category"]), script.get("voice") or project.data.get("voice", ""))
    v = catalogue()[vid]
    if script.get("voice") != vid or "voice_speed" not in script:
        script["voice"], script["voice_speed"] = vid, script.get("voice_speed", v["speed"])
        project.script_path.write_text(json.dumps(script, indent=2, ensure_ascii=False))
    project.update(voice=vid)
    res = tts.synthesize(project.path, "kokoro")
    missing = [r for r in res if not (project.path / r["file"]).exists()]
    if missing:
        raise RuntimeError(f"Voice-over mislukt voor scène(s) {[r['id'] for r in missing]}")
    return res


def sample(voice_id: str, text: str, out: Path) -> Path:
    """Proefzin met een stem (om stemmen te vergelijken)."""
    from pipeline import tts
    v = catalogue()[voice_id]
    tmp = out.with_suffix(".raw.wav")
    tts._kokoro(text, {"voice": voice_id, "speed": v["speed"], "lang": "en-gb" if v["accent"] == "UK" else "en-us"}, tmp)
    tts.TEMPO = 1.0
    tts.to_wav48(tmp, out)
    tmp.unlink(missing_ok=True)
    return out
