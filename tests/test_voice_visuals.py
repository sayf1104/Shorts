import json
import subprocess

import pytest

from conftest import good_script
from studio import projects, visuals, voice


def _media(path, kind="video", size="1080x1920"):
    if kind == "video":
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"testsrc2=s={size}:d=2", "-pix_fmt", "yuv420p", str(path)], check=True)
    else:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"testsrc2=s={size}", "-frames:v", "1", str(path)], check=True)


def test_voice_selection():
    assert voice.select("mysteries") == "am_fenrir"
    assert voice.select("relatable") == "af_heart"
    assert voice.select("facts", "bm_george") == "bm_george"
    with pytest.raises(ValueError):
        voice.select("facts", "nobody")


def test_viblo_prompts_and_import(tmp_studio):
    p = projects.create("Why window shades are open", "relatable")
    s = good_script()
    s["scenes"][2]["shots"] = [{"provider": "viblo", "prompt": "Cabin window shade being raised at sunrise", "seconds": 3},
                               {"provider": "viblo", "prompt": "Flight attendant checking window shades"}]
    p.script_path.write_text(json.dumps(s))
    md = visuals.viblo_prompts(p).read_text()
    assert "S03_1" in md and "S03_2" in md and "9:16" in md
    inbox = p.path / "visuals" / "inbox"
    _media(inbox / "S03_1.mp4")
    _media(inbox / "s3-2 viblo export.png", "image")
    (inbox / "broken_S03_1.mp4").write_text("not a video")
    _media(inbox / "random.mp4")
    rep = visuals.import_inbox(p)
    assert len(rep["imported"]) == 2, rep
    assert any("random.mp4" in u for u in rep["unmatched"])
    assert any("broken" in r for r in rep["rejected"])
    sh = json.loads(p.script_path.read_text())["scenes"][2]["shots"]
    assert sh[0]["src"] == "project:visuals/clips/S03_1.mp4" and sh[0]["ai_generated"]
    assert sh[1]["src"] == "project:visuals/images/S03_2.png"
    side = json.loads((p.path / "visuals/clips/S03_1.mp4.json").read_text())
    assert side["ai_generated"] and side["source"] == "Viblo"
    assert visuals.missing_assets(p) == []


def test_missing_assets_detected(tmp_studio):
    p = projects.create("x", "facts")
    s = good_script()
    s["scenes"][0]["shots"] = [{"src": "project:visuals/clips/nope.mp4"}]
    s["scenes"][1]["shots"] = [{"provider": "viblo", "prompt": "x"}]
    p.script_path.write_text(json.dumps(s))
    miss = visuals.missing_assets(p)
    assert any("nope.mp4" in m for m in miss) and any("Viblo" in m for m in miss)


def test_image_shot_renders(tmp_studio, tmp_path):
    from pipeline import footage
    p = projects.create("x", "facts")
    _media(p.path / "visuals/images/S01_1.png", "image", "1920x1080")
    footage.PROJECT_DIR = p.path
    out = tmp_path / "shot.mp4"
    footage.render_shot({"src": "project:visuals/images/S01_1.png", "move": "push"}, 1.5, out)
    info = footage.probe(out)
    assert (info["w"], info["h"]) == (1080, 1920) and 1.4 < info["dur"] < 1.7


def test_nasa_image_source_is_jpg():
    from pipeline import footage
    assert footage.local_path("nasa-image:EC84-31809").suffix == ".jpg"
    assert footage.local_path("nasa:AFRC-1").suffix == ".mp4"
