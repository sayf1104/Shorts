#!/usr/bin/env python3
"""Phase 12b: frames + mix -> final masters.

  LONGFORM : graphics frames + full mix          (H.264 High, yuv420p, BT.709 SDR, 30 fps, AAC 48 kHz, faststart)
  CLEAN    : textless frames + full mix          (for re-edits / localisation)
Usage: python scripts/encode.py episode-001 [longform|clean|audio]
VBV-capped at 24 Mbps (High@4.1 compliant, keeps grain from ballooning the file).
"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fo import episode as E

BT709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]


def encode(frames_dir, audio, out, fps, nframes):
    missing = [n for n in range(nframes) if not (frames_dir / f"f_{n:05d}.jpg").exists()]
    if missing:
        raise SystemExit(f"  ! {len(missing)} frames missing in {frames_dir} (first: {missing[:5]}) - run scripts/render-final.sh again")
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-stats", "-y",
           "-framerate", str(fps), "-i", str(frames_dir / "f_%05d.jpg"), "-i", str(audio),
           "-map", "0:v", "-map", "1:a",
           "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
           "-c:v", "libx264", "-profile:v", "high", "-level", "4.1", "-preset", "slow", "-crf", "17", "-maxrate", "24M", "-bufsize", "48M",
           "-g", str(fps * 2), "-bf", "2", "-pix_fmt", "yuv420p", *BT709,
           "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2",
           "-shortest", "-movflags", "+faststart", str(out)]
    subprocess.run(cmd, check=True)


def remux_audio(mp4, audio):
    """replace only the audio of an existing master (video stream copied bit-exact)"""
    tmp = mp4.with_suffix(".tmp.mp4")
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(mp4), "-i", str(audio), "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2", "-shortest", "-movflags", "+faststart", str(tmp)], check=True)
    tmp.replace(mp4)


def main():
    ep = sys.argv[1] if len(sys.argv) > 1 else "episode-001"
    e = E.load(ep); d = Path(e["_dir"])
    tl = json.loads((d / "timeline.json").read_text())
    fr = d / "renders" / "frames"
    mix = d / "renders" / "mix.wav"
    out = d / "renders"
    which = sys.argv[2:] or ["longform", "clean"]   # optional: encode only one master
    if "audio" in which:                              # new mix only: keep the encoded video
        for m in ("longform", "clean"):
            print(f"  remux audio → {m}.mp4"); remux_audio(out / f"{m}.mp4", mix)
        return
    if "longform" in which:
        print("  LONGFORM…"); encode(fr / "full", mix, out / "longform.mp4", tl["fps"], tl["frames"])
    if "clean" in which:
        print("  CLEAN…"); encode(fr / "clean", mix, out / "clean.mp4", tl["fps"], tl["frames"])


if __name__ == "__main__":
    main()
