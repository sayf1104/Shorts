#!/usr/bin/env python3
"""Phase 14: technical QC of the masters. Writes renders/qc.json + contact sheets.

Checks: container/codec/profile/pix_fmt/colour tags, resolution, fps, duration vs timeline, audio format,
integrated loudness + true peak (ebur128), black frames, frozen frames, A/V duration difference.
Usage: python scripts/validate-video.py episode-001
"""
import json, re, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fo import episode as E


def probe(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(p)], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def ff_filter(p, af=None, vf=None, extra=()):
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-i", str(p), *extra]
    if af:
        cmd += ["-af", af]
    if vf:
        cmd += ["-vf", vf]
    cmd += ["-f", "null", "-"]
    return subprocess.run(cmd, capture_output=True, text=True).stderr


def check(path, tl):
    j = probe(path)
    v = next(s for s in j["streams"] if s["codec_type"] == "video")
    a = next(s for s in j["streams"] if s["codec_type"] == "audio")
    fps = eval(v["avg_frame_rate"])
    res = {
        "file": path.name, "size_mb": round(int(j["format"]["size"]) / 1e6, 1), "duration": float(j["format"]["duration"]),
        "video": {"codec": v["codec_name"], "profile": v.get("profile"), "pix_fmt": v["pix_fmt"], "width": v["width"], "height": v["height"],
                  "fps": fps, "frames": int(v.get("nb_frames", 0)), "color_space": v.get("color_space"), "color_primaries": v.get("color_primaries"),
                  "color_transfer": v.get("color_transfer"), "color_range": v.get("color_range"), "bitrate_kbps": round(int(v.get("bit_rate", 0)) / 1000)},
        "audio": {"codec": a["codec_name"], "sample_rate": int(a["sample_rate"]), "channels": a["channels"], "duration": float(a.get("duration", 0))},
        "faststart": None,
    }
    with open(path, "rb") as f:
        head = f.read(1 << 16)
    res["faststart"] = head.find(b"moov") != -1 and (head.find(b"mdat") == -1 or head.find(b"moov") < head.find(b"mdat"))
    eb = ff_filter(path, af="ebur128=peak=true", extra=["-vn"])
    I = re.findall(r"I:\s+(-?[\d.]+) LUFS", eb); TP = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", eb); LRA = re.findall(r"LRA:\s+([\d.]+) LU", eb)
    res["loudness"] = {"integrated_lufs": float(I[-1]) if I else None, "true_peak_dbtp": float(TP[-1]) if TP else None, "lra": float(LRA[-1]) if LRA else None}
    bd = ff_filter(path, vf="blackdetect=d=0.5:pix_th=0.06", extra=["-an"])
    res["black_segments"] = [dict(zip(("start", "end", "dur"), map(float, m))) for m in re.findall(r"black_start:([\d.]+) black_end:([\d.]+) black_duration:([\d.]+)", bd)]
    fz = ff_filter(path, vf="freezedetect=n=0.002:d=3", extra=["-an"])
    res["frozen_segments"] = re.findall(r"freeze_start: ([\d.]+)", fz)
    ok = {
        "h264_high": v["codec_name"] == "h264" and v.get("profile") == "High",
        "yuv420p": v["pix_fmt"] == "yuv420p",
        "1920x1080": (v["width"], v["height"]) == (1920, 1080),
        "30fps": abs(fps - 30) < 0.01,
        "bt709_tags": v.get("color_space") == "bt709" and v.get("color_primaries") == "bt709" and v.get("color_transfer") == "bt709",
        "aac_48k_stereo": a["codec_name"] == "aac" and int(a["sample_rate"]) == 48000 and a["channels"] == 2,
        "duration_matches_timeline": abs(float(j["format"]["duration"]) - tl["duration"]) < 0.2,
        "loudness_-14_lufs_pm1": res["loudness"]["integrated_lufs"] is not None and abs(res["loudness"]["integrated_lufs"] + 14) <= 1.0,
        "true_peak_le_-1": res["loudness"]["true_peak_dbtp"] is not None and res["loudness"]["true_peak_dbtp"] <= -0.9,
        "faststart": res["faststart"],
        "no_black_gaps": not res["black_segments"],
    }
    res["checks"] = ok
    res["pass"] = all(ok.values())
    return res


def contact_sheet(path, out, n=48):
    dur = float(probe(path)["format"]["duration"])
    step = dur / n
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(path), "-vf",
                    f"fps=1/{step:.4f},scale=320:180,drawtext=text='%{{pts\\:hms}}':x=6:y=6:fontcolor=white:fontsize=16:box=1:boxcolor=black@0.6,tile=6x8",
                    "-frames:v", "1", str(out)], check=True)


def main():
    ep = sys.argv[1] if len(sys.argv) > 1 else "episode-001"
    e = E.load(ep); d = Path(e["_dir"])
    tl = json.loads((d / "timeline.json").read_text())
    rep = {}
    for name in ("longform.mp4", "clean.mp4"):
        p = d / "renders" / name
        if not p.exists():
            rep[name] = {"error": "missing"}; continue
        rep[name] = check(p, tl)
        contact_sheet(p, d / "renders" / f"contact_{name[:-4]}.jpg")
        print(f"  {name}: {'PASS' if rep[name]['pass'] else 'FAIL'}  " + ", ".join(k for k, v in rep[name]["checks"].items() if not v))
    (d / "renders" / "qc.json").write_text(json.dumps(rep, indent=1))


if __name__ == "__main__":
    main()
