"""Welk kanaal hoort bij een video? script.json -> "channel": "<slug>" laadt channel/<slug>.json.
Zonder dat veld: channel/channel.json (Dorpsdrama)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_channel(video_dir: Path) -> dict:
    script = json.loads((Path(video_dir) / "script.json").read_text())
    slug = script.get("channel")
    path = ROOT / "channel" / (f"{slug}.json" if slug else "channel.json")
    return json.loads(path.read_text())
