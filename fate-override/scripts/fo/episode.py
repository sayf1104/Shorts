"""Load an episode config and expose its beats in a flat list."""
import json, re
from pathlib import Path
from . import FO


def episode_dir(ep: str) -> Path:
    p = Path(ep)
    return p.resolve() if p.exists() else (FO / "episodes" / ep)


def load(ep: str) -> dict:
    d = episode_dir(ep)
    e = json.loads((d / "episode.json").read_text())
    e["_dir"] = str(d)
    return e


def beats(e: dict):
    """Yield (global_index, chapter, beat) in story order."""
    i = 0
    for ch in e["chapters"]:
        for b in ch["beats"]:
            yield i, ch, b
            i += 1


def spoken(text: str, say: dict) -> str:
    """Display text -> text the narrator actually says (numbers, names)."""
    out = text
    for k in sorted(say, key=len, reverse=True):
        out = re.sub(rf"(?<![\w$£]){re.escape(k)}(?!\w)", say[k], out)
    return out.replace("—", ", ")


def sentences(text: str):
    return [s for s in re.split(r"(?<=[.?!])\s+", text.strip()) if s]


def dump(o, ind=0) -> str:
    """Readable JSON: short objects stay on one line (one shot per line)."""
    sp = "  " * ind
    if isinstance(o, dict) and any(isinstance(v, (dict, list)) and len(json.dumps(v)) > 110 for v in o.values()):
        items = [f'{sp}  {json.dumps(k)}: {dump(v, ind + 1).lstrip()}' for k, v in o.items()]
        return sp + "{\n" + ",\n".join(items) + "\n" + sp + "}"
    if isinstance(o, list) and len(json.dumps(o, ensure_ascii=False)) > 110:
        return sp + "[\n" + ",\n".join(dump(v, ind + 1) for v in o) + "\n" + sp + "]"
    return sp + json.dumps(o, ensure_ascii=False)


def save(e: dict, path: Path):
    e = {k: v for k, v in e.items() if not k.startswith("_")}
    path.write_text(dump(e) + "\n")
