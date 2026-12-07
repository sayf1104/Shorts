"""VIDEO-EDITING-MODULE: automatische montage met FFmpeg.

Gebruikt de bestaande pipeline (make_video.py + pipeline/footage.py + renderer/documentary.*):
  1. tijdlijn: scènes in volgorde, J-cuts, woord-timings (Whisper) → timeline.json
  2. beeld: elke shot 9:16 bijgesneden, kleurcorrectie, langzame camerabeweging → build/base.mp4
  3. overlay: ondertitels (ingebrand), kopregel, labels, AI-label, eindkaart → transparante PNG's
  4. FFmpeg: footage + overlay + stem + muziek (duikt weg onder de stem) + geluidseffecten + origineel
     footage-geluid → H.264/AAC MP4, 1080x1920, 30 fps, -14 LUFS
  5. extra's: cover.png, subtitles.srt (voor YouTube-ondertiteling), 3 stills, shotlijst
Elke render komt in een NIEUWE map export/vN: eerdere versies worden nooit overschreven.
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

from . import config

sys.path.insert(0, str(config.ROOT))
import make_video  # noqa: E402


def timeline(project) -> dict:
    return make_video.build_timeline(project.path)


def srt_time(t: float) -> str:
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def write_srt(tl: dict, out: Path, max_words: int = 7) -> Path:
    """Ondertitelbestand: korte regels (max 7 woorden, breekt op leestekens), timing van Whisper."""
    cues = []
    for sc in tl["scenes"]:
        cur = []
        for w in sc["words"]:
            cur.append(w)
            if len(cur) >= max_words or w["word"].rstrip().endswith((".", "!", "?", ",")):
                cues.append(cur)
                cur = []
        if cur:
            cues.append(cur)
    lines = []
    for i, c in enumerate(cues, 1):
        end = min(c[-1]["end"] + 0.25, cues[i][0]["start"] - 0.02) if i < len(cues) else c[-1]["end"] + 0.4
        lines += [str(i), f"{srt_time(c[0]['start'])} --> {srt_time(max(end, c[0]['start'] + 0.3))}",
                  " ".join(w["word"] for w in c), ""]
    out.write_text("\n".join(lines))
    return out


def render(project, workers: int = 4) -> tuple[Path, dict]:
    """Render een nieuwe versie. -> (versiemap, tijdlijn)"""
    tl = json.loads((project.path / "timeline.json").read_text())
    vdir = project.next_version_dir()
    mp4 = vdir / f"{project.id}.mp4"
    try:
        make_video.render_documentary(project.path, tl, workers, out=mp4)
        tl = json.loads((project.path / "timeline.json").read_text())  # nu met shotvensters
        make_video.make_cover(project.path, tl, vdir / "cover.png")
        write_srt(tl, vdir / "subtitles.srt")
        make_video.stills(tl, mp4, vdir / "stills")
        cj = project.path / "credits.json"
        if cj.exists():
            shutil.copy(cj, vdir / "credits.json")
        shutil.copy(project.script_path, vdir / "script.json")
    except subprocess.CalledProcessError as e:
        (vdir / "RENDER_FAILED.txt").write_text(f"Render mislukt: {e}\n")
        raise RuntimeError(f"Render mislukt ({e.cmd[0]} gaf foutcode {e.returncode}). Zie log.txt en {vdir}") from e
    return vdir, tl
