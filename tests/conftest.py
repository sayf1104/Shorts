import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))


@pytest.fixture
def tmp_studio(tmp_path, monkeypatch):
    """Projecten en ready-to-upload in een tijdelijke map: tests raken je echte projecten nooit."""
    from studio import config
    monkeypatch.setattr(config, "PROJECTS", tmp_path / "projects")
    monkeypatch.setattr(config, "READY", tmp_path / "ready")
    monkeypatch.setattr(config, "REJECTED", tmp_path / "rejected")
    return tmp_path


def good_sources():
    return {"topic": "t", "researched_at": "2026-12-07",
            "sources": [
                {"id": "S1", "url": "https://www.nasa.gov/a", "title": "A", "publisher": "NASA", "published": "2025-01-01", "accessed": "2026-12-07", "type": "official"},
                {"id": "S2", "url": "https://www.lockheedmartin.com/b", "title": "B", "publisher": "Lockheed Martin", "published": "unknown", "accessed": "2026-12-07", "type": "manufacturer"},
                {"id": "S3", "url": "https://en.wikipedia.org/wiki/X", "title": "W", "publisher": "Wikipedia", "published": "unknown", "accessed": "2026-12-07", "type": "other"}],
            "claims": [
                {"id": "C1", "text": "Fact one", "status": "confirmed", "importance": "key", "sources": ["S1", "S2"]},
                {"id": "C2", "text": "A theory", "status": "theory", "importance": "minor", "sources": ["S1"]}]}


def good_script(words_per_scene=12, scenes=8):
    sc = []
    for i in range(1, scenes + 1):
        txt = " ".join(["word"] * (words_per_scene - 1)) + " end."
        sc.append({"id": i, "speaker": "narrator", "text": txt, "visual": "jet in flight",
                   "claims": ["C1"] if i == 2 else [], "shots": [{"src": "nasa:x", "in": 1}]})
    sc[0]["text"] = "Why does this jet have no window? " + " ".join(["word"] * (words_per_scene - 7)) + "."
    sc[-1]["twist"] = True
    return {"video_id": "BTW-0001", "title": "T", "headline": "H", "topic": "t", "category": "facts", "scenes": sc,
            "metadata": {"titles": ["T"]}}
