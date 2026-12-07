"""Projectbeheer: één map per Short, vaste submappen, status per stap, genummerde exports.

projects/BTW-0003-no-front-window/
  project.json          status van elke stap, versies, categorie, stem
  research/             sources.json (bronnen + beweringen), notes.md
  script.json           het script (invoer voor de productie)
  audio/                stem per scène, muziek, mix
  visuals/clips|images  eigen of geïmporteerde beelden
  visuals/inbox/        hier zet je geëxporteerde Viblo-bestanden neer
  visuals/viblo/        prompts om in Viblo te gebruiken
  build/                tijdelijke bestanden (mag weg)
  export/v1, v2, ...    elke render een nieuwe versie: nooit overschreven
"""
import datetime as dt
import json
import re
import shutil
from pathlib import Path

from . import config

SUBDIRS = ["research", "audio", "visuals/clips", "visuals/images", "visuals/inbox", "visuals/viblo", "build", "export"]


class ProjectError(Exception):
    pass


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:40].rstrip("-") or "short"


def now() -> str:
    return dt.datetime.now().isoformat(timespec="seconds")


class Project:
    def __init__(self, path: Path):
        self.path = Path(path)
        if not (self.path / "project.json").exists():
            raise ProjectError(f"Geen project gevonden in {self.path}")

    # ---------------------------------------------------------------- data
    @property
    def data(self) -> dict:
        return json.loads((self.path / "project.json").read_text())

    def save(self, d: dict) -> None:
        tmp = self.path / "project.json.tmp"
        tmp.write_text(json.dumps(d, indent=2, ensure_ascii=False))
        tmp.replace(self.path / "project.json")

    @property
    def id(self) -> str:
        return self.data["id"]

    def update(self, **kw) -> None:
        d = self.data
        d.update(kw)
        self.save(d)

    def set_step(self, step: str, state: str, message: str = "") -> None:
        """state: pending | running | done | failed | warning"""
        d = self.data
        d["steps"][step] = {"state": state, "message": message, "at": now()}
        self.save(d)
        self.log(f"[{step}] {state} {message}")

    def log(self, msg: str) -> None:
        with open(self.path / "log.txt", "a") as f:
            f.write(f"{now()} {msg}\n")

    # ---------------------------------------------------------------- files
    @property
    def script_path(self) -> Path:
        return self.path / "script.json"

    def script(self) -> dict:
        if not self.script_path.exists():
            raise ProjectError("Dit project heeft nog geen script.json. Laat Claude het schrijven: /make-short " + self.id)
        return json.loads(self.script_path.read_text())

    @property
    def sources_path(self) -> Path:
        return self.path / "research" / "sources.json"

    def sources(self) -> dict:
        if not self.sources_path.exists():
            raise ProjectError("research/sources.json ontbreekt: zonder bronnen geen video.")
        return json.loads(self.sources_path.read_text())

    def next_version_dir(self) -> Path:
        """export/vN: altijd een nieuwe, bestaande versies blijven onaangeroerd."""
        exp = self.path / "export"
        exp.mkdir(exist_ok=True)
        nums = [int(p.name[1:]) for p in exp.glob("v*") if p.name[1:].isdigit()]
        d = exp / f"v{max(nums, default=0) + 1}"
        d.mkdir()
        return d

    def latest_export(self) -> Path | None:
        vs = sorted((p for p in (self.path / "export").glob("v*") if p.name[1:].isdigit()), key=lambda p: int(p.name[1:]))
        return vs[-1] if vs else None


def create(topic: str, category: str, title: str = "", voice: str = "") -> Project:
    if category not in config.CATEGORIES:
        raise ProjectError(f"Onbekende categorie '{category}'. Kies uit: {', '.join(config.CATEGORIES)}")
    config.PROJECTS.mkdir(parents=True, exist_ok=True)
    nums = [int(m.group(1)) for p in config.PROJECTS.iterdir() if (m := re.match(r"BTW-(\d{4})", p.name))]
    pid = f"BTW-{max(nums, default=0) + 1:04d}"
    path = config.PROJECTS / f"{pid}-{slugify(title or topic)}"
    path.mkdir()
    for s in SUBDIRS:
        (path / s).mkdir(parents=True, exist_ok=True)
    d = {"id": pid, "folder": path.name, "title": title or topic, "topic": topic, "category": category,
         "voice": voice, "created": now(), "steps": {s: {"state": "pending", "message": "", "at": ""} for s in config.STEPS},
         "versions": [], "ready": None}
    (path / "project.json").write_text(json.dumps(d, indent=2, ensure_ascii=False))
    p = Project(path)
    p.log(f"project aangemaakt: {topic} [{category}]")
    return p


def all_projects() -> list[Project]:
    if not config.PROJECTS.exists():
        return []
    out = []
    for p in sorted(config.PROJECTS.iterdir()):
        if (p / "project.json").exists():
            out.append(Project(p))
    return out


def find(ref: str) -> Project:
    """Zoek op id (BTW-0003), mapnaam of pad."""
    p = Path(ref)
    if (p / "project.json").exists():
        return Project(p)
    for pr in all_projects():
        if pr.path.name == ref or pr.path.name.startswith(ref + "-") or pr.id == ref:
            return pr
    raise ProjectError(f"Project '{ref}' niet gevonden. Bestaande projecten: "
                       + (", ".join(x.path.name for x in all_projects()) or "(geen)"))


def publish(project: Project, version_dir: Path) -> Path:
    """Kopieer een goedgekeurde versie naar output/ready-to-upload/<id>_vN/ (nooit overschrijven)."""
    config.READY.mkdir(parents=True, exist_ok=True)
    dst = config.READY / f"{project.path.name}_{version_dir.name}"
    if dst.exists():
        raise ProjectError(f"{dst} bestaat al; die wordt niet overschreven.")
    shutil.copytree(version_dir, dst, ignore=shutil.ignore_patterns("qc_frames"))
    return dst
