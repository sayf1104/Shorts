"""QUALITY-CONTROL-MODULE: controleert een export vóór die naar ready-to-upload mag.

Fouten (= AFGEKEURD, niet exporteren): verkeerd formaat/afmeting/fps/codec, duur buiten 35–50 s,
beschadigd bestand, geen of te zacht/hard geluid, ondertitels niet synchroon, ontbrekende beelden,
script- of bronfouten, ontbrekende cover/metadata.
Waarschuwingen (wel exporteren, maar lees ze): automatisch gekozen beeld, zwarte stukken, lange zinnen, ...
Resultaat: qc_report.json + qc_report.md in de versiemap.
"""
import difflib
import json
import re
import subprocess
import wave
from pathlib import Path

import numpy as np

from . import config, research, script as script_mod, visuals


def _ffprobe(p: Path) -> dict:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(p)],
                       capture_output=True, text=True)
    if r.returncode != 0:
        raise ValueError(r.stderr.strip() or "ffprobe kon het bestand niet lezen")
    return json.loads(r.stdout)


def _loudness(p: Path) -> tuple[float, float]:
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(p), "-map", "0:a:0", "-af", "ebur128=peak=true",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    summ = out[out.rfind("Summary:"):]
    i = float(re.search(r"I:\s+(-?[\d.]+) LUFS", summ).group(1))
    tp = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", summ).group(1))
    return i, tp


def _decode_errors(p: Path) -> str:
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "null", "-"], capture_output=True, text=True)
    return r.stderr.strip()


def _black_segments(p: Path) -> list[tuple[float, float]]:
    out = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(p), "-vf", "blackdetect=d=0.5:pix_th=0.06", "-an", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return [(float(a), float(b)) for a, b in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", out)]


def _voice_activity(wav: Path, times: list[float]) -> float:
    """Aandeel woord-middens waar de stem echt klinkt (controle op ondertitel-sync)."""
    with wave.open(str(wav)) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    win = int(0.06 * sr)
    rms = lambda t: float(np.sqrt(np.mean(x[max(0, int(t * sr) - win):int(t * sr) + win] ** 2) + 1e-12))  # noqa: E731
    ref = np.percentile(np.abs(x[x != 0]), 90) if np.any(x) else 1
    hits = [rms(t) > 0.06 * ref for t in times]
    return sum(hits) / max(1, len(hits))


def check(project, version_dir: Path, tl: dict) -> dict:
    R = config.RULES
    errors, warnings, info = [], [], {}
    mp4 = version_dir / f"{project.id}.mp4"

    # --- bestand, formaat, codec ------------------------------------------------
    if not mp4.exists() or mp4.stat().st_size < 100_000:
        errors.append(f"Video ontbreekt of is (bijna) leeg: {mp4.name}")
        return _report(version_dir, errors, warnings, info)
    try:
        pr = _ffprobe(mp4)
    except ValueError as e:
        errors.append(f"Beschadigd videobestand: {e}")
        return _report(version_dir, errors, warnings, info)
    v = next((s for s in pr["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in pr["streams"] if s["codec_type"] == "audio"), None)
    fmt = pr["format"]
    dur = float(fmt.get("duration", 0))
    info.update(duration=round(dur, 2), size_mb=round(int(fmt.get("size", 0)) / 1e6, 1))
    if "mp4" not in fmt.get("format_name", ""):
        errors.append(f"Geen MP4-container ({fmt.get('format_name')}).")
    if not v:
        errors.append("Geen videospoor.")
    else:
        info.update(resolution=f"{v['width']}x{v['height']}", codec=v["codec_name"], fps=v.get("r_frame_rate"))
        if (v["width"], v["height"]) != (R["width"], R["height"]):
            errors.append(f"Afmeting {v['width']}x{v['height']}, moet {R['width']}x{R['height']} zijn.")
        if v["codec_name"] != "h264" or v.get("pix_fmt") != "yuv420p":
            errors.append(f"Videocodec {v['codec_name']}/{v.get('pix_fmt')}, moet h264/yuv420p zijn.")
        num, den = (int(x) for x in v.get("r_frame_rate", "0/1").split("/"))
        if abs(num / max(den, 1) - R["fps"]) > 0.01:
            errors.append(f"Framerate {v.get('r_frame_rate')}, moet {R['fps']} zijn.")
        frames = int(v.get("nb_frames", 0) or 0)
        if frames and abs(frames - dur * R["fps"]) > 3:
            errors.append(f"Aantal frames ({frames}) klopt niet met de duur ({dur:.2f}s): mogelijk beschadigd.")
    if not R["min_seconds"] <= dur <= R["max_seconds"]:
        errors.append(f"Duur {dur:.1f}s, moet tussen {R['min_seconds']:.0f} en {R['max_seconds']:.0f} s liggen.")
    if abs(dur - tl["duration"]) > 0.2:
        errors.append(f"Duur ({dur:.2f}s) wijkt af van de tijdlijn ({tl['duration']:.2f}s).")
    dec = _decode_errors(mp4)
    if dec:
        errors.append(f"Decodeerfouten (beschadigde frames): {dec[:200]}")

    # --- geluid -----------------------------------------------------------------
    if not a:
        errors.append("Geen audiospoor.")
    else:
        info.update(audio=f"{a['codec_name']} {a.get('sample_rate')} Hz {a.get('channels')}ch")
        if a["codec_name"] != "aac":
            errors.append(f"Audiocodec {a['codec_name']}, moet aac zijn.")
        try:
            lufs, tp = _loudness(mp4)
            info.update(lufs=lufs, true_peak=tp)
            if lufs < -40:
                errors.append("Audio is (bijna) stil.")
            elif abs(lufs - R["lufs_target"]) > R["lufs_tolerance"]:
                errors.append(f"Loudness {lufs} LUFS, doel {R['lufs_target']} ± {R['lufs_tolerance']}.")
            if tp > R["max_true_peak"]:
                warnings.append(f"True peak {tp} dB (liefst ≤ {R['max_true_peak']}); kan licht vervormen na hercompressie.")
        except Exception as e:  # noqa: BLE001
            errors.append(f"Loudness meten mislukt: {e}")

    # --- ondertitel-sync -----------------------------------------------------------
    words_p = project.path / "audio" / "words.json"
    if not words_p.exists():
        errors.append("audio/words.json ontbreekt: geen woord-timings voor de ondertitels.")
    else:
        words = json.loads(words_p.read_text())
        sims = []
        for sc in tl["scenes"]:
            heard = words.get(str(sc["id"]), {}).get("heard", "")
            want = " ".join(script_mod.spoken_words(sc["text"]))
            norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("-", " "))  # noqa: E731
            sim = difflib.SequenceMatcher(None, norm(want), norm(heard)).ratio()
            sims.append(sim)
            if sim < 0.8:
                errors.append(f"Scène {sc['id']}: Whisper hoorde iets anders dan het script ({sim:.0%}): '{heard[:60]}'. "
                              f"Uitspraak of stem controleren.")
            ws = sc["words"]
            if any(ws[i]["start"] > ws[i + 1]["start"] for i in range(len(ws) - 1)):
                errors.append(f"Scène {sc['id']}: woord-timings niet op volgorde.")
            if ws and (ws[0]["start"] < sc["speech_start"] - 0.3 or ws[-1]["end"] > sc["speech_end"] + 0.5):
                errors.append(f"Scène {sc['id']}: ondertitels vallen buiten de gesproken tekst.")
        info["transcript_match"] = round(min(sims), 3) if sims else 0
        voice = project.path / "audio" / "voice.wav"
        if voice.exists():
            mids = [(w["start"] + w["end"]) / 2 for sc in tl["scenes"] for w in sc["words"]]
            act = _voice_activity(voice, mids)
            info["words_on_voice"] = round(act, 3)
            if act < 0.85:
                errors.append(f"Maar {act:.0%} van de ondertitelwoorden valt op hoorbare stem: ondertitels lopen niet synchroon.")

    # --- beeld & assets ------------------------------------------------------------
    for m in visuals.missing_assets(project):
        errors.append("Ontbrekend beeld: " + m)
    sc_json = project.script()
    auto = [f"S{sc['id']:02d}" for sc in sc_json["scenes"] for sh in sc.get("shots", []) if sh.get("auto")]
    if auto:
        warnings.append(f"Automatisch gekozen beeld in scène(s) {sorted(set(auto))}: bekijk de stills.")
    ai = [s for s in tl.get("shots", []) if s.get("ai_generated")]
    info["ai_shots"] = len(ai)
    end_card = config.channel()["style"].get("end_card", {}).get("seconds", 0)
    for s, e in _black_segments(mp4):
        if s < dur - end_card - 0.8:
            warnings.append(f"Zwart beeld van {s:.1f} tot {e:.1f}s.")
    if not (version_dir / "cover.png").exists():
        errors.append("cover.png ontbreekt.")
    if not (version_dir / "subtitles.srt").exists():
        errors.append("subtitles.srt ontbreekt.")

    # --- script & bronnen ----------------------------------------------------------
    r_err, r_warn = research.check_project(project)
    errors += ["Bronnen: " + e for e in r_err]
    warnings += ["Bronnen: " + w for w in r_warn]
    try:
        s_err, s_warn = script_mod.validate(sc_json, project.sources())
    except Exception as e:  # noqa: BLE001
        s_err, s_warn = [str(e)], []
    errors += ["Script: " + e for e in s_err]
    warnings += ["Script: " + w for w in s_warn]

    # --- metadata --------------------------------------------------------------------
    for f in ("title.txt", "description.txt", "hashtags.txt", "keywords.txt", "pinned_comment.txt"):
        if not (version_dir / f).exists() or not (version_dir / f).read_text().strip():
            errors.append(f"Metadata ontbreekt: {f}")
    if ai and (version_dir / "description.txt").exists() and "AI-generated" not in (version_dir / "description.txt").read_text():
        errors.append("Video bevat AI-beelden maar de beschrijving meldt dat niet.")
    return _report(version_dir, errors, warnings, info)


def _report(version_dir: Path, errors: list, warnings: list, info: dict) -> dict:
    rep = {"passed": not errors, "errors": errors, "warnings": warnings, "info": info}
    (version_dir / "qc_report.json").write_text(json.dumps(rep, indent=2, ensure_ascii=False))
    md = [f"# Kwaliteitscontrole: {'✅ GOEDGEKEURD' if rep['passed'] else '❌ AFGEKEURD'}", ""]
    md += ["## Gegevens", *[f"- {k}: {v}" for k, v in info.items()], ""]
    md += ["## Fouten (moeten opgelost)", *([f"- ❌ {e}" for e in errors] or ["- geen"]), ""]
    md += ["## Waarschuwingen", *([f"- ⚠️ {w}" for w in warnings] or ["- geen"])]
    (version_dir / "qc_report.md").write_text("\n".join(md) + "\n")
    return rep
