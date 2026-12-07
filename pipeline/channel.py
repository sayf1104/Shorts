"""Kanaal bij een video vinden: loop omhoog vanaf de videomap tot een map met channel.json.

Structuur: channels/<kanaal>/channel.json  +  channels/<kanaal>/videos/<video_id>/script.json
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def channel_dir(video_dir: Path) -> Path:
    for d in [video_dir, *video_dir.resolve().parents]:
        if (d / "channel.json").exists():
            return d
        if d == ROOT:
            break
    raise SystemExit(f"Geen channel.json gevonden boven {video_dir} (verwacht channels/<kanaal>/videos/<id>)")


def load(video_dir: Path) -> dict:
    d = channel_dir(video_dir)
    ch = json.loads((d / "channel.json").read_text())
    ch["_id"] = d.name
    ch["_dir"] = str(d)
    return ch


def output_dir(video_dir: Path) -> Path:
    out = ROOT / "output" / channel_dir(video_dir).name
    out.mkdir(parents=True, exist_ok=True)
    return out
