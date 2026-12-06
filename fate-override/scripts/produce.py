#!/usr/bin/env python3
"""One command that reproduces the whole episode from episode.json:

    python scripts/produce.py episode-001            # everything (voice -> timeline -> audio -> frames -> encode -> QC -> package)
    python scripts/produce.py episode-001 --from render
    python scripts/produce.py episode-001 --only thumbnails

Steps (in order): validate, voiceover, timeline, assets, audio, thumbnails, render, encode, qc, package.
The frame render is resumable: re-running continues where it stopped.
"""
import subprocess, sys
from pathlib import Path

S = Path(__file__).resolve().parent
STEPS = [
    ("validate", ["python3", S / "validate-script.py"]),
    ("voiceover", ["python3", S / "generate-voiceover.py"]),
    ("timeline", ["python3", S / "build-timeline.py"]),
    ("assets", ["python3", S / "generate-assets.py"]),
    ("audio", ["python3", S / "generate-audio.py"]),
    ("thumbnails", ["node", S / "generate-thumbnails.js"]),
    ("render", ["bash", S / "render-final.sh"]),
    ("encode", ["python3", S / "encode.py"]),
    ("qc", ["python3", S / "validate-video.py"]),
    ("package", ["python3", S / "package.py"]),
]


def main():
    args = sys.argv[1:]
    ep = next((a for a in args if not a.startswith("--") and (args.index(a) == 0 or not args[args.index(a) - 1].startswith("--"))), "episode-001")
    names = [n for n, _ in STEPS]
    if "--only" in args:
        run = [args[args.index("--only") + 1]]
    elif "--from" in args:
        run = names[names.index(args[args.index("--from") + 1]):]
    else:
        run = names
    for name, cmd in STEPS:
        if name in run:
            print(f"\n=== {name} ===", flush=True)
            subprocess.run([str(c) for c in cmd] + [ep], check=True)


if __name__ == "__main__":
    main()
