import pytest

from studio import projects


def test_create_structure_and_ids(tmp_studio):
    p1 = projects.create("Why the X-59 has no window", "how_it_works")
    p2 = projects.create("Second", "facts")
    assert p1.id == "BTW-0001" and p2.id == "BTW-0002"
    for sub in projects.SUBDIRS:
        assert (p1.path / sub).is_dir()
    assert p1.data["steps"]["research"]["state"] == "pending"
    assert projects.find("BTW-0002").path == p2.path


def test_bad_category(tmp_studio):
    with pytest.raises(projects.ProjectError):
        projects.create("x", "cooking")


def test_versions_never_overwrite(tmp_studio):
    p = projects.create("x", "facts")
    v1 = p.next_version_dir(); (v1 / "video.mp4").write_text("one")
    v2 = p.next_version_dir()
    assert (v1.name, v2.name) == ("v1", "v2")
    assert (v1 / "video.mp4").read_text() == "one"
    dst = projects.publish(p, v1)
    assert (dst / "video.mp4").exists()
    with pytest.raises(projects.ProjectError):
        projects.publish(p, v1)  # bestaat al: weigeren i.p.v. overschrijven


def test_step_status_and_log(tmp_studio):
    p = projects.create("x", "facts")
    p.set_step("voice", "done", "8 scènes")
    assert p.data["steps"]["voice"]["state"] == "done"
    assert "8 scènes" in (p.path / "log.txt").read_text()
