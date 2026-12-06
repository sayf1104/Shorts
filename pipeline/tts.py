"""Stap 2: één audiobestand per scène.

Primair: edge-tts (gratis Microsoft Neural-stemmen, vereist internet naar speech.platform.bing.com).
Fallback: Piper (gratis, volledig lokaal, modellen in models/).
"""
import asyncio
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "models"


def _edge(text: str, cfg: dict, out_mp3: Path) -> None:
    import edge_tts

    async def run():
        comm = edge_tts.Communicate(text, cfg["voice"], rate=cfg.get("rate", "+0%"), pitch=cfg.get("pitch", "+0Hz"))
        await comm.save(str(out_mp3))

    asyncio.run(asyncio.wait_for(run(), timeout=30))
    if not out_mp3.exists() or out_mp3.stat().st_size < 1000:
        raise RuntimeError("edge-tts gaf geen audio terug")


def _piper(text: str, cfg: dict, out_wav: Path) -> None:
    name = cfg["model"]
    model = MODELS / f"vits-piper-{name}" / f"{name}.onnx"
    if not model.exists():
        raise FileNotFoundError(f"Piper-model ontbreekt: {model} (draai ./setup.sh)")
    cmd = [sys.executable, "-m", "piper", "-m", str(model), "-f", str(out_wav),
           "--length-scale", str(cfg.get("length_scale", 1.0))]
    subprocess.run(cmd, input=text.encode("utf-8"), check=True, capture_output=True)


TEMPO = 1.0  # wordt gezet uit channel.json -> style.speech_tempo


def to_wav48(src: Path, dst: Path) -> None:
    """Normaliseer naar 48 kHz mono wav met een klein beetje stilte-trim aan de randen."""
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", str(src),
        "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
               "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
               f"atempo={TEMPO},loudnorm=I=-16:TP=-1.5:LRA=11",
        "-ar", "48000", "-ac", "1", str(dst)], check=True)


def apply_pronunciation(text: str, lexicon: dict) -> str:
    """Vervang namen door een fonetische spelling, alleen voor de stem (bv. Truus -> Troose)."""
    for word, say in lexicon.items():
        if not word.startswith("_"):
            text = re.sub(rf"\b{re.escape(word)}\b", say, text)
    return text


def synthesize(video_dir: Path, engine: str = "auto") -> list[dict]:
    channel = json.loads((ROOT / "channel" / "channel.json").read_text())
    script = json.loads((video_dir / "script.json").read_text())
    global TEMPO
    TEMPO = channel["style"].get("speech_tempo", 1.0)
    audio_dir = video_dir / "audio"
    audio_dir.mkdir(exist_ok=True)
    results = []
    edge_ok = engine in ("auto", "edge")
    for sc in script["scenes"]:
        voice = channel["characters"][sc["speaker"]]["voice"]
        spoken = apply_pronunciation(sc["text"].replace("*", ""), channel.get("pronunciation", {}))
        out = audio_dir / f"scene_{sc['id']:02d}.wav"
        used = None
        if edge_ok:
            tmp = audio_dir / f"scene_{sc['id']:02d}.edge.mp3"
            try:
                _edge(spoken, voice["edge"], tmp)
                to_wav48(tmp, out)
                used = "edge-tts:" + voice["edge"]["voice"]
            except Exception as e:  # netwerk geblokkeerd/offline -> Piper
                if engine == "edge":
                    raise
                print(f"  edge-tts niet beschikbaar ({type(e).__name__}); val terug op Piper voor de rest.")
                edge_ok = False
            finally:
                tmp.unlink(missing_ok=True)
        if used is None:
            tmp = audio_dir / f"scene_{sc['id']:02d}.piper.wav"
            _piper(spoken, voice["piper"], tmp)
            to_wav48(tmp, out)
            tmp.unlink(missing_ok=True)
            used = "piper:" + voice["piper"]["model"]
        print(f"  scène {sc['id']}: {used}")
        results.append({"id": sc["id"], "file": str(out.relative_to(video_dir)), "engine": used})
    (audio_dir / "tts.json").write_text(json.dumps(results, indent=2))
    return results


if __name__ == "__main__":
    synthesize(Path(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "auto")
