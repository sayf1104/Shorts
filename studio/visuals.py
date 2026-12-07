"""VISUAL-MODULE: shotlijst, beeldproviders, Viblo-workflow en import van eigen/AI-beelden.

Providers (vervangbaar; nieuwe provider = nieuwe entry in PROVIDERS + afhandeling in pipeline/footage.py):
  nasa      echte NASA-beelden, publiek domein, gratis, geen account          -> "src": "nasa:<id>"
  pexels    echte stockbeelden, gratis, vraagt gratis API-sleutel (.env)      -> "src": "pexels:<id>"
  commons   Wikimedia Commons, gratis, licentie per bestand (credits!)        -> "src": "commons:File:..."
  local     eigen bestanden in assets/footage/                                -> "src": "local:<bestand>"
  project   bestanden in de projectmap (o.a. geïmporteerde Viblo-clips)       -> "src": "project:visuals/clips/S03_1.mp4"
  viblo     HANDMATIG: Viblo heeft (voor zover bekend) geen openbare API. Het systeem schrijft prompts,
            jij maakt de beelden in Viblo, downloadt ze en zet ze in visuals/inbox/; daarna "Importeren".
Betaalde videogeneratoren (Runway, Luma, Veo, ...) zijn NIET ingebouwd. Ze kunnen later als provider worden
toegevoegd, alleen met ALLOW_PAID_PROVIDERS=true en jouw uitdrukkelijke toestemming.

AI-beelden krijgen altijd "ai_generated": true. De video toont dan het label "AI VISUALIZATION" en de
beschrijving vermeldt het: AI-beeld wordt nooit als echte footage gepresenteerd.
"""
import json
import re
import shutil
import subprocess
from pathlib import Path

from pipeline import footage

PROVIDERS = {
    "nasa": {"label": "NASA Image & Video Library", "cost": "free", "real_footage": True, "needs": "", "automatic": True},
    "pexels": {"label": "Pexels stock video", "cost": "free (API key)", "real_footage": True, "needs": "PEXELS_API_KEY", "automatic": True},
    "commons": {"label": "Wikimedia Commons", "cost": "free (credit required)", "real_footage": True, "needs": "", "automatic": True},
    "local": {"label": "Your own files (assets/footage)", "cost": "free", "real_footage": True, "needs": "", "automatic": False},
    "project": {"label": "Files in this project (visuals/)", "cost": "free", "real_footage": None, "needs": "", "automatic": False},
    "viblo": {"label": "Viblo (manual export/import)", "cost": "your Viblo plan", "real_footage": False, "needs": "manual steps", "automatic": False},
}
VIDEO_EXT = {".mp4", ".mov", ".m4v", ".webm", ".mkv"}
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp"}


# ---------------------------------------------------------------- shotlijst
def shot_list(script: dict, tl: dict | None = None) -> list[dict]:
    """Eén regel per shot: scène, tijd, beeldinstructie, bron, of het AI is en of het al klaar is."""
    rows, windows = [], (tl or {}).get("shots", [])
    k = 0
    for sc in script["scenes"]:
        shots = sc.get("shots") or [{"search": sc.get("search", ""), "provider": "nasa"}]
        for j, sh in enumerate(shots):
            w = windows[k] if k < len(windows) else {}
            k += 1
            src = sh.get("src", "")
            rows.append({"shot": f"S{sc['id']:02d}_{j + 1}", "scene": sc["id"], "visual": sc.get("visual", ""),
                         "text": sc["text"].replace("*", ""), "src": src, "provider": src.split(":", 1)[0] if src else sh.get("provider", "nasa"),
                         "prompt": sh.get("prompt", ""), "ai_generated": bool(sh.get("ai_generated")),
                         "start": w.get("start"), "end": w.get("end"), "ready": bool(src)})
    return rows


def write_shot_list(project, tl: dict | None = None) -> Path:
    rows = shot_list(project.script(), tl)
    out = ["# Shot list: " + project.data["title"], "",
           "| Shot | Tijd | Beeld (instructie) | Bron | AI? | Klaar? |", "|---|---|---|---|---|---|"]
    for r in rows:
        t = f"{r['start']:.1f}–{r['end']:.1f}s" if r["start"] is not None else ""
        out.append(f"| {r['shot']} | {t} | {r['visual']} | {r['src'] or r['provider']} | {'ja' if r['ai_generated'] else ''} | {'✅' if r['ready'] else '⏳'} |")
    p = project.path / "visuals" / "shotlist.md"
    p.write_text("\n".join(out) + "\n")
    return p


# ---------------------------------------------------------------- Viblo (handmatig)
def viblo_prompts(project) -> Path:
    """Schrijf prompts + stap-voor-stap instructies voor shots met "provider": "viblo"."""
    script = project.script()
    todo = []
    for sc in script["scenes"]:
        for j, sh in enumerate(sc.get("shots") or []):
            if sh.get("provider") == "viblo" and not sh.get("src"):
                todo.append((f"S{sc['id']:02d}_{j + 1}", sh.get("prompt") or sc.get("visual", ""), sh.get("seconds", 3)))
    d = project.path / "visuals" / "viblo"
    d.mkdir(parents=True, exist_ok=True)
    lines = [f"# Viblo-opdrachten voor {project.id}", "",
             "Viblo heeft geen openbare koppeling die dit systeem kan gebruiken. Daarom doe je dit stukje zelf:", "",
             "1. Open Viblo in je browser en log in.",
             "2. Maak per shot hieronder een nieuwe video (of afbeelding). Kies **staand 9:16** (1080x1920) als dat kan.",
             "3. Kopieer de prompt en gebruik de genoemde duur (of iets langer).",
             "4. Download het resultaat (MP4, of PNG/JPG voor een afbeelding).",
             "5. **Hernoem het bestand naar de shotcode**, bv. `S03_1.mp4` (de code staat vóór elke prompt).",
             f"6. Zet alle bestanden in de map: `{_rel(project.path / 'visuals' / 'inbox')}`",
             "7. Klik in het dashboard op **Importeren** (of: `python -m studio import " + project.id + "`).", "",
             "De video toont bij deze beelden automatisch het label **AI VISUALIZATION**.", ""]
    if not todo:
        lines.append("_Er zijn geen shots die op Viblo wachten._")
    for code, prompt, sec in todo:
        lines += [f"## {code}  ({sec} s, 9:16)", "```", f"{prompt}. Vertical 9:16, cinematic, realistic lighting, "
                  "documentary style, no text, no logos.", "```", ""]
    (d / "PROMPTS.md").write_text("\n".join(lines))
    (d / "prompts.csv").write_text("shot,seconds,prompt\n" + "".join(f'{c},{s},"{p.replace(chr(34), chr(39))}"\n' for c, p, s in todo))
    return d / "PROMPTS.md"


def _rel(p: Path) -> str:
    from . import config
    try:
        return str(p.relative_to(config.ROOT))
    except ValueError:
        return str(p)


def _valid_media(p: Path) -> tuple[bool, str]:
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,codec_name",
                        "-of", "json", str(p)], capture_output=True, text=True)
    try:
        st = json.loads(r.stdout)["streams"][0]
        if st["width"] < 480 or st["height"] < 480:
            return False, f"te kleine resolutie ({st['width']}x{st['height']})"
        return True, f"{st['width']}x{st['height']} {st['codec_name']}"
    except Exception:  # noqa: BLE001
        return False, "geen leesbaar beeld- of videobestand (beschadigd of verkeerd formaat)"


def import_inbox(project, source: str = "Viblo") -> dict:
    """Bestanden uit visuals/inbox/ controleren, hernoemen en aan het juiste shot koppelen.
    Koppeling via de shotcode in de bestandsnaam (S03_1.mp4). Bestanden zonder code worden niet geraden."""
    inbox = project.path / "visuals" / "inbox"
    script = project.script()
    shots = {f"S{sc['id']:02d}_{j + 1}": (sc, sh) for sc in script["scenes"] for j, sh in enumerate(sc.get("shots") or [])}
    report = {"imported": [], "rejected": [], "unmatched": []}
    for f in sorted(inbox.iterdir()) if inbox.exists() else []:
        if f.name.startswith(".") or f.is_dir():
            continue
        ext = f.suffix.lower()
        if ext not in VIDEO_EXT | IMAGE_EXT:
            report["rejected"].append(f"{f.name}: onbekend bestandstype ({ext})")
            continue
        m = re.search(r"S(\d{1,2})[_-](\d)", f.stem, re.I)
        code = f"S{int(m.group(1)):02d}_{m.group(2)}" if m else None
        if not code or code not in shots:
            report["unmatched"].append(f"{f.name}: geen geldige shotcode in de naam (verwacht bv. S03_1{ext})")
            continue
        ok, info = _valid_media(f)
        if not ok:
            report["rejected"].append(f"{f.name}: {info}")
            continue
        sub = "clips" if ext in VIDEO_EXT else "images"
        dst = project.path / "visuals" / sub / f"{code}{ext}"
        if dst.exists():  # nooit overschrijven: oude versie bewaren
            dst.rename(dst.with_name(f"{code}_old{len(list(dst.parent.glob(code + '_old*')))}{ext}"))
        shutil.move(str(f), dst)
        sc, sh = shots[code]
        meta = {"source": source, "title": sh.get("prompt") or sc.get("visual", code), "license": f"{source} (check your plan's terms)",
                "author": source, "url": "", "ai_generated": True}
        (dst.parent / (dst.name + ".json")).write_text(json.dumps(meta, indent=2, ensure_ascii=False))
        sh["src"] = f"project:visuals/{sub}/{dst.name}"
        sh["ai_generated"] = True
        report["imported"].append(f"{code} <- {f.name} ({info})")
    project.script_path.write_text(json.dumps(script, indent=2, ensure_ascii=False))
    project.log(f"import: {len(report['imported'])} geïmporteerd, {len(report['rejected'])} geweigerd, {len(report['unmatched'])} zonder code")
    return report


# ---------------------------------------------------------------- automatisch NASA-beeld kiezen
def _scene_cuts(p: Path, start: float, end: float) -> list[float]:
    out = subprocess.run(["ffmpeg", "-hide_banner", "-ss", str(start), "-to", str(end), "-i", str(p), "-an",
                          "-vf", "scale=320:-2,select='gt(scene,0.32)',showinfo", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return [start + float(m) for m in re.findall(r"pts_time:([\d.]+)", out)]


def _frame_stats(p: Path, t: float) -> dict:
    out = subprocess.run(["ffmpeg", "-hide_banner", "-ss", str(t), "-i", str(p), "-frames:v", "1", "-vf",
                          "scale=320:-2,signalstats,metadata=print", "-f", "null", "-"], capture_output=True, text=True).stderr
    g = lambda k: float(re.search(rf"lavfi.signalstats.{k}=([\d.]+)", out).group(1)) if re.search(rf"lavfi.signalstats.{k}=", out) else 0  # noqa: E731
    return {"y": g("YAVG"), "sat": g("SATAVG"), "ydif": g("YDIF")}


def auto_in_point(p: Path, need: float) -> float:
    """Kies een in-punt zonder cut erin: sla de eerste 20 s (titelkaart) en laatste 12 s (logo) over,
    zoek het langste stuk tussen twee cuts en controleer dat het beeld niet zwart/egaal is."""
    info = footage.probe(p)
    a, b = min(20.0, info["dur"] * 0.15), max(info["dur"] - 12.0, info["dur"] * 0.85)
    cuts = [a] + _scene_cuts(p, a, b) + [b]
    segs = sorted(((cuts[i + 1] - cuts[i], cuts[i]) for i in range(len(cuts) - 1)), reverse=True)
    for length, s in segs:
        if length < need + 0.4:
            break
        t = s + (length - need) / 2
        st = _frame_stats(p, t + need / 2)
        if 30 < st["y"] < 225 and st["sat"] > 4:
            return round(t, 2)
    return round(a + 2, 2)


def resolve_searches(project, prefer: str = "large") -> list[str]:
    """Scènes met alleen "search" krijgen automatisch NASA-beeld. Gemarkeerd met "auto": true (QC waarschuwt)."""
    script = project.script()
    msgs, used = [], set()
    for sc in script["scenes"]:
        if sc.get("shots") or not sc.get("search"):
            continue
        results = footage.search(sc["search"], "nasa", 6)
        if not results:
            raise RuntimeError(f"Scène {sc['id']}: geen NASA-beeld gevonden voor '{sc['search']}'. "
                               f"Kies een andere zoekterm, eigen beeld, of Viblo.")
        pick = next((r for r in results if r["src"] not in used), results[0])
        used.add(pick["src"])
        p, _ = footage.get(pick["src"], prefer=prefer)
        n_words = len(sc["text"].split())
        need = max(2.0, n_words / 2.6 / 2)
        shots = []
        for k in range(2):
            t = auto_in_point(p, need) + k * (need + 6)
            shots.append({"src": pick["src"], "in": t, "x": 0.5, "move": "push" if k == 0 else "pull", "auto": True})
        sc["shots"] = shots
        msgs.append(f"Scène {sc['id']}: automatisch '{pick['title'][:50]}' gekozen (controleer de stills!)")
    project.script_path.write_text(json.dumps(script, indent=2, ensure_ascii=False))
    return msgs


def missing_assets(project) -> list[str]:
    """Shots zonder bron of met een bestand dat niet (meer) bestaat."""
    footage.PROJECT_DIR = project.path.resolve()
    out = []
    for r in shot_list(project.script()):
        if not r["src"]:
            out.append(f"{r['shot']}: nog geen beeld ({r['provider']}{' – wacht op Viblo-import' if r['provider'] == 'viblo' else ''})")
            continue
        kind = r["src"].split(":", 1)[0]
        if kind in ("local", "project") and not footage.local_path(r["src"]).exists():
            out.append(f"{r['shot']}: bestand ontbreekt ({r['src']})")
    return out
