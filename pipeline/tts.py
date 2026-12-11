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

from pipeline.channel import load_channel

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
    for k, flag in (("noise_scale", "--noise-scale"), ("noise_w", "--noise-w"), ("sentence_silence", "--sentence-silence")):
        if k in cfg:  # expressie: meer variatie in toon (noise_scale) en ritme (noise_w), pauze tussen zinnen
            cmd += [flag, str(cfg[k])]
    if "speaker" in cfg:  # modellen met meerdere sprekers (bv. es_ES-sharvard: 0=M, 1=F)
        cmd += ["--speaker", str(cfg["speaker"])]
    subprocess.run(cmd, input=text.encode("utf-8"), check=True, capture_output=True)
    _post(out_wav, cfg)


_KOKORO = None


def _kokoro(text: str, cfg: dict, out_wav: Path) -> None:
    """Kokoro (open source, Apache-2.0; model van de GitHub-releases van thewh1teagle/kokoro-onnx).
    Veel natuurlijker dan Piper. cfg: {"voice": "em_alex", "lang": "es"|"en-us"|"en-gb", "speed": 1.0}.
    Spaanse stem + lang "es" + fonetische Spaanse spelling ("say") = Engels met Mexicaans accent."""
    global _KOKORO
    import soundfile as sf
    from kokoro_onnx import Kokoro
    if _KOKORO is None:
        d = MODELS / "kokoro"
        if not (d / "kokoro-v1.0.onnx").exists():
            raise FileNotFoundError(f"Kokoro-model ontbreekt in {d} (draai ./setup.sh --kokoro)")
        _KOKORO = Kokoro(str(d / "kokoro-v1.0.onnx"), str(d / "voices-v1.0.bin"))
    a, sr = _KOKORO.create(text, voice=cfg["voice"], speed=cfg.get("speed", 1.0), lang=cfg.get("lang", "en-us"))
    sf.write(str(out_wav), a, sr)
    _post(out_wav, cfg)


def _post(out_wav: Path, cfg: dict) -> None:
    """Karakterfilters na de stem: toonhoogte, robot (telefoon), warm."""
    if cfg.get("pitch", 1.0) != 1.0:  # toonhoogte (factor) zonder tempo te veranderen: karakterstem
        f = cfg["pitch"]
        raw = out_wav.with_suffix(".raw.wav")
        out_wav.rename(raw)
        sr = int(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=sample_rate", "-of", "csv=p=0", str(raw)],
                                capture_output=True, text=True, check=True).stdout.strip())
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af",
                        f"asetrate={sr * f:.0f},aresample={sr},atempo={1 / f:.4f}", str(out_wav)], check=True)
        raw.unlink()
    if cfg.get("robot"):  # slimme speaker: telefoon-band, kleine metalen echo
        raw = out_wav.with_suffix(".raw.wav")
        out_wav.rename(raw)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af",
                        "highpass=f=350,lowpass=f=5200,aecho=0.8:0.6:9:0.35,acompressor=threshold=0.1:ratio=4",
                        str(out_wav)], check=True)
        raw.unlink()
    if cfg.get("warm"):  # minder 'robot': wat lage warmte, scherpe 4-8 kHz zachter, heel kleine kamer-echo
        raw = out_wav.with_suffix(".raw.wav")
        out_wav.rename(raw)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af",
                        "equalizer=f=180:t=q:w=1:g=2.5,equalizer=f=5500:t=q:w=1.2:g=-3,aecho=0.85:0.5:28|46:0.10|0.06",
                        str(out_wav)], check=True)
        raw.unlink()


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


def _clarity(wav: Path, text: str, lang: str) -> float:
    """Hoeveel van de scriptwoorden Whisper verstaat (0..1), zonder hulp: zo hoort een kijker het ook."""
    import difflib
    import numpy as np
    from pipeline import transcribe
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(wav), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    segs, _ = transcribe.model().transcribe(np.frombuffer(pcm, np.float32), language=lang, beam_size=5)
    heard = [transcribe.norm(w) for s in segs for w in s.text.split()]
    want = [transcribe.norm(w) for w in text.split()]
    return difflib.SequenceMatcher(a=want, b=heard, autojunk=False).ratio()


def synthesize(video_dir: Path, engine: str = "auto") -> list[dict]:
    channel = load_channel(video_dir)
    script = json.loads((video_dir / "script.json").read_text())
    global TEMPO
    TEMPO = channel["style"].get("speech_tempo", 1.0)
    audio_dir = video_dir / "audio"
    audio_dir.mkdir(exist_ok=True)
    results = []
    edge_ok = engine in ("auto", "edge")
    for sc in script["scenes"]:
        # "voice": andere stem dan de spreker (bv. dezelfde man, nu in het Spaans); "say": tekst alleen voor de stem
        voice = channel["characters"][sc.get("voice", sc["speaker"])]["voice"]
        spoken = sc.get("say") or apply_pronunciation(sc["text"].replace("*", ""), channel.get("pronunciation", {}))
        out = audio_dir / f"scene_{sc['id']:02d}.wav"
        used = None
        if edge_ok and "kokoro" not in voice:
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
        if used is None and "kokoro" in voice:   # Kokoro heeft voorrang (ook als edge-tts werkt): één engine per reeks
            tmp = audio_dir / f"scene_{sc['id']:02d}.kokoro.wav"
            _kokoro(spoken, voice["kokoro"], tmp)
            to_wav48(tmp, out)
            tmp.unlink(missing_ok=True)
            used = "kokoro:" + voice["kokoro"]["voice"]
        if used is None:
            tmp = audio_dir / f"scene_{sc['id']:02d}.piper.wav"
            cfg = voice["piper"]
            # Expressieve stemmen (noise) klinken elke keer anders: maak een paar takes en kies de verstaanbaarste.
            takes = cfg.get("takes", 4 if "noise_scale" in cfg else 1)
            best, best_score = None, -1.0
            for k in range(takes):
                _piper(spoken, cfg, tmp)
                score = _clarity(tmp, sc["text"].replace("*", ""), channel["channel"]["language"]) if takes > 1 else 1.0
                if score > best_score:
                    best, best_score = tmp.read_bytes(), score
                if score >= 0.999:
                    break
            tmp.write_bytes(best)
            to_wav48(tmp, out)
            tmp.unlink(missing_ok=True)
            used = "piper:" + cfg["model"] + (f" (beste van {k + 1}, {best_score:.0%})" if takes > 1 else "")
        print(f"  scène {sc['id']}: {used}")
        results.append({"id": sc["id"], "file": str(out.relative_to(video_dir)), "engine": used})
    (audio_dir / "tts.json").write_text(json.dumps(results, indent=2))
    return results


if __name__ == "__main__":
    synthesize(Path(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "auto")
