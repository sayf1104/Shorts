"""Editor (SRT), metadata, QC (afkeuren) en dashboard."""
import json
import subprocess

from conftest import good_script, good_sources
from studio import editor, metadata, projects, qc


def _project(tmp_studio, with_script=True):
    p = projects.create("Why the X-59 has no window", "how_it_works")
    if with_script:
        p.sources_path.write_text(json.dumps(good_sources()))
        p.script_path.write_text(json.dumps(good_script()))
    return p


def _tl():
    words = [{"word": w, "start": 0.5 + i * 0.4, "end": 0.8 + i * 0.4} for i, w in
             enumerate("This jet has no window. Pilots use a screen instead".split())]
    return {"duration": 40.0, "shots": [], "scenes": [{"id": 1, "words": words, "speech_start": 0.5, "speech_end": 4.5}]}


def test_srt_breaks_on_punctuation_and_orders(tmp_path):
    out = editor.write_srt(_tl(), tmp_path / "s.srt")
    txt = out.read_text()
    cues = [c for c in txt.strip().split("\n\n")]
    assert cues[0].splitlines()[2] == "This jet has no window."
    assert cues[1].splitlines()[2] == "Pilots use a screen instead"
    assert "00:00:00,500 --> " in cues[0]


def test_metadata_adds_sources_tags_and_ai_note(tmp_studio, tmp_path):
    p = _project(tmp_studio)
    tl = {"shots": [{"ai_generated": True}]}
    m = metadata.generate(p, tmp_path, [], tl)
    assert m["title"].endswith("#shorts") and len(m["title"]) <= 100
    assert "#aviation" in m["hashtags"] and len(m["hashtags"]) <= 5
    d = (tmp_path / "description.txt").read_text()
    assert "nasa.gov/a" in d and "lockheedmartin.com/b" in d       # bronnen van gebruikte bewering C1
    assert "wikipedia" not in d                                     # telt niet als bron
    assert "AI-generated" in d
    for f in ("title.txt", "hashtags.txt", "keywords.txt", "pinned_comment.txt", "metadata.json"):
        assert (tmp_path / f).read_text().strip()


def test_qc_rejects_wrong_size_and_short_video(tmp_studio, tmp_path):
    p = _project(tmp_studio)
    mp4 = tmp_path / f"{p.id}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=720x1280:r=30:d=10",
                    "-f", "lavfi", "-i", "sine=f=440:d=10", "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", str(mp4)], check=True)
    rep = qc.check(p, tmp_path, {"duration": 10.0, "scenes": [], "shots": []})
    assert not rep["passed"]
    txt = " ".join(rep["errors"])
    assert "720x1280" in txt and "Duur 10.0s" in txt and "cover.png" in txt
    assert (tmp_path / "qc_report.md").read_text().startswith("# Kwaliteitscontrole: ❌ AFGEKEURD")


def test_qc_rejects_missing_video(tmp_studio, tmp_path):
    p = _project(tmp_studio)
    rep = qc.check(p, tmp_path, {"duration": 40.0, "scenes": []})
    assert not rep["passed"] and "ontbreekt" in rep["errors"][0]


def test_publish_never_overwrites(tmp_studio):
    p = _project(tmp_studio)
    v = p.next_version_dir()
    (v / "x.txt").write_text("1")
    projects.publish(p, v)
    try:
        projects.publish(p, v)
        assert False, "had moeten weigeren"
    except projects.ProjectError:
        pass
    assert p.next_version_dir().name == "v2"


def test_dashboard_flow(tmp_studio):
    from studio.dashboard.app import app
    c = app.test_client()
    assert "Nieuwe Short" in c.get("/").get_data(as_text=True)
    r = c.post("/new", data={"category": "how_it_works", "topic": "Why are airplane windows round", "voice": ""})
    assert r.status_code == 302 and "/p/BTW-0001" in r.headers["Location"]
    page = c.get("/p/BTW-0001").get_data(as_text=True)
    assert "/make-short BTW-0001" in page            # zonder script: volgende stap = Claude Code
    st = c.get("/api/status/BTW-0001").get_json()
    assert st["has_script"] is False and st["running"] is False and len(st["steps"]) == 7
    r = c.post("/p/BTW-0001/import")
    assert "nog geen script.json" in r.headers["Location"].replace("+", " ")   # duidelijke melding, geen crash
    assert c.get("/p/BTW-9999").status_code == 404
    assert c.get("/video/BTW-0001").status_code == 404
