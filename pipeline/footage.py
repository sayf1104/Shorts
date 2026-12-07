"""Echte (rechtenvrije) footage voor documentaire-kanalen: zoeken, downloaden, kiezen en monteren.

Bronnen (in volgorde van voorkeur):
  nasa:<nasa_id>        NASA Image and Video Library. Publiek domein, geen sleutel nodig.
  nasa-image:<nasa_id>  NASA-foto (publiek domein), gemonteerd met push-in/pan.
  commons:<File:...>    Wikimedia Commons. Licentie per bestand (CC0/PD/CC BY/CC BY-SA): credits verplicht.
  pexels:<id>           Pexels (gratis licentie). Sleutel: env PEXELS_API_KEY, of netwerksecret op api.pexels.com.
  local:<pad>           Eigen beeld in assets/footage/ (zelf gefilmd of gekocht).

CLI (voor het kiezen van shots; bekijk de contactsheet en kies een 'in'-punt):
  python -m pipeline.footage search "X-59 supersonic" [--source nasa|commons|pexels] [-n 10]
  python -m pipeline.footage get nasa:AFRC-2026-14622-X-59_Flt17_FSS_B-ROLL_6-5-26_YT
  python -m pipeline.footage sheet nasa:<id> [--every 2] [--start 0] [--count 24]   -> PNG met tijdcodes

In script.json per scène:
  "shots": [{"src": "nasa:<id>", "in": 12.4, "x": 0.5, "move": "push", "speed": 0.8}]
    in     startpunt in de bron (s)
    x      horizontale positie van de 9:16-uitsnede (0 = links, 0.5 = midden, 1 = rechts)
    y      verticaal idem (alleen bij staande bronnen), standaard 0.5
    move   push (langzaam inzoomen) | pull (uitzoomen) | pan_l | pan_r | still   (standaard push)
    speed  <1 = slow motion (0.5–1), standaard 1
    zoom   extra uitsnede (1 = hele hoogte; 1.3 = strakker kader), standaard 1
    audio  false = geen origineel geluid van deze shot gebruiken
  De shots van een scène verdelen de scènetijd, cuts vallen op woordgrenzen.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "footage_cache"
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp"}
PROJECT_DIR: Path | None = None  # gezet door build_base: bron "project:<pad>" is relatief aan de projectmap
UA = "ShortsStudio/1.0 (documentary shorts pipeline; python-urllib)"
W, H, FPS = 1080, 1920, 30

# Documentaire-grade: iets meer contrast, koele schaduwen / warme lichten, zachte vignet, fijne korrel.
GRADE = ("eq=contrast=1.10:saturation=1.08:gamma=0.97,"
         "colorbalance=rs=-0.035:gs=-0.01:bs=0.045:rh=0.045:gh=0.01:bh=-0.035,"
         "unsharp=5:5:0.35,vignette=angle=PI/4.6,noise=alls=3:allf=t")


# ---------------------------------------------------------------- HTTP
def _q(url: str) -> str:
    """Spaties e.d. in paden (NASA-ids bevatten ze soms) veilig coderen."""
    u = urllib.parse.urlsplit(url)
    return urllib.parse.urlunsplit(u._replace(path=urllib.parse.quote(urllib.parse.unquote(u.path))))


def _get(url: str, headers: dict | None = None, timeout=60) -> bytes:
    req = urllib.request.Request(_q(url), headers={"User-Agent": UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def _json(url: str, headers: dict | None = None) -> dict:
    return json.loads(_get(url, headers))


def _download(url: str, dst: Path, headers: dict | None = None) -> Path:
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp = dst.with_suffix(dst.suffix + ".part")
    req = urllib.request.Request(_q(url), headers={"User-Agent": UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=120) as r, open(tmp, "wb") as f:
        total = int(r.headers.get("Content-Length") or 0)
        done = 0
        while chunk := r.read(1 << 20):
            f.write(chunk)
            done += len(chunk)
            if total:
                print(f"  download {done / 1e6:.0f}/{total / 1e6:.0f} MB", end="\r")
    tmp.rename(dst)
    print(f"  download klaar: {dst.name} ({dst.stat().st_size / 1e6:.0f} MB)")
    return dst


def _size(url: str) -> int:
    try:
        req = urllib.request.Request(_q(url), method="HEAD", headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=30) as r:
            return int(r.headers.get("Content-Length") or 0)
    except Exception:
        return 0


# ---------------------------------------------------------------- bronnen
def search(query: str, source: str = "nasa", n: int = 10) -> list[dict]:
    if source == "nasa":
        q = urllib.parse.urlencode({"q": query, "media_type": "video"})
        items = _json(f"https://images-api.nasa.gov/search?{q}")["collection"]["items"]
        return [{"src": "nasa:" + i["data"][0]["nasa_id"], "title": i["data"][0]["title"],
                 "date": i["data"][0].get("date_created", "")[:10]} for i in items[:n]]
    if source == "commons":
        q = urllib.parse.urlencode({"action": "query", "list": "search", "srsearch": f"{query} filetype:video",
                                    "srnamespace": 6, "format": "json", "srlimit": n})
        res = _json(f"https://commons.wikimedia.org/w/api.php?{q}")["query"]["search"]
        return [{"src": "commons:" + r["title"], "title": r["title"], "date": r.get("timestamp", "")[:10]} for r in res]
    if source == "pexels":
        q = urllib.parse.urlencode({"query": query, "per_page": n, "orientation": "portrait"})
        res = _json(f"https://api.pexels.com/videos/search?{q}", _pexels_headers())["videos"]
        return [{"src": f"pexels:{v['id']}", "title": v["url"].rstrip("/").split("/")[-1],
                 "date": f"{v['width']}x{v['height']} {v['duration']}s"} for v in res]
    raise ValueError(source)


def _pexels_headers() -> dict:
    key = os.environ.get("PEXELS_API_KEY")
    return {"Authorization": key} if key else {}  # zonder env: netwerksecret van de omgeving (proxy)


def _resolve(src: str, prefer: str = "orig") -> tuple[str, dict]:
    """-> (download-url, credits-metadata)"""
    kind, ident = src.split(":", 1)
    if kind == "nasa":
        files = [i["href"] for i in _json("https://images-api.nasa.gov/asset/" + urllib.parse.quote(ident))
                 ["collection"]["items"]]
        meta = _json("https://images-api.nasa.gov/search?nasa_id=" + urllib.parse.quote(ident))
        d = meta["collection"]["items"][0]["data"][0]
        mp4 = {re.search(r"~(\w+)\.mp4$", f).group(1): f.replace("http://", "https://")
               for f in files if re.search(r"~\w+\.mp4$", f)}
        # Origineel als het niet absurd groot is (4K-bronnen = scherpste 9:16-uitsnede), anders 'large'.
        url = mp4.get(prefer) or mp4.get("orig")
        if not url or _size(url) > 2_500_000_000:
            url = mp4.get("large") or mp4.get("medium") or next(iter(mp4.values()))
        return url, {"source": "NASA", "title": d["title"], "id": ident, "license": "Public domain (NASA)",
                     "author": d.get("photographer") or d.get("center", "NASA"),
                     "url": "https://images.nasa.gov/details/" + urllib.parse.quote(ident)}
    if kind == "nasa-image":  # NASA-foto (publiek domein); het beeld krijgt in de montage een camerabeweging
        files = [i["href"].replace("http://", "https://") for i in
                 _json("https://images-api.nasa.gov/asset/" + urllib.parse.quote(ident))["collection"]["items"]]
        meta = _json("https://images-api.nasa.gov/search?nasa_id=" + urllib.parse.quote(ident))
        d = meta["collection"]["items"][0]["data"][0]
        jpg = {m.group(1): f for f in files if (m := re.search(r"~(\w+)\.jpe?g$", f, re.I))}
        url = jpg.get("orig") or jpg.get("large") or next(iter(jpg.values()), None)
        if not url:
            raise ValueError(f"Geen foto gevonden voor NASA-id {ident}")
        return url, {"source": "NASA", "title": d.get("title", ident), "id": ident, "license": "Public domain (NASA)",
                     "author": d.get("photographer") or d.get("center", "NASA"),
                     "url": "https://images.nasa.gov/details/" + urllib.parse.quote(ident)}
    if kind == "commons":
        q = urllib.parse.urlencode({"action": "query", "titles": ident, "prop": "imageinfo",
                                    "iiprop": "url|extmetadata", "format": "json"})
        page = next(iter(_json(f"https://commons.wikimedia.org/w/api.php?{q}")["query"]["pages"].values()))
        ii = page["imageinfo"][0]
        em = ii.get("extmetadata", {})
        strip = lambda s: re.sub(r"<[^>]+>", "", s or "").strip()  # noqa: E731
        return ii["url"], {"source": "Wikimedia Commons", "title": ident, "id": ident,
                           "license": strip(em.get("LicenseShortName", {}).get("value")),
                           "author": strip(em.get("Artist", {}).get("value")), "url": ii["descriptionurl"]}
    if kind == "pexels":
        v = _json(f"https://api.pexels.com/videos/videos/{ident}", _pexels_headers())
        best = max((f for f in v["video_files"] if f.get("height")), key=lambda f: f["height"] * (f["height"] <= 2160))
        return best["link"], {"source": "Pexels", "title": v["url"], "id": ident, "license": "Pexels License",
                              "author": v["user"]["name"], "url": v["url"]}
    raise ValueError(f"Onbekende bron: {src}")


def local_path(src: str) -> Path:
    kind, ident = src.split(":", 1)
    if kind == "local":
        return (ROOT / "assets" / "footage" / ident).resolve()
    if kind == "project":
        if PROJECT_DIR is None:
            raise ValueError("bron 'project:' kan alleen binnen een project gebruikt worden")
        return (PROJECT_DIR / ident).resolve()
    safe = re.sub(r"[^\w.-]+", "_", ident)[:150]
    ext = (Path(urllib.parse.urlparse(ident).path).suffix if kind == "commons"
           else ".jpg" if kind == "nasa-image" else ".mp4")
    return CACHE / kind / (safe if safe.endswith(ext) else safe + (ext or ".mp4"))


def get(src: str, prefer: str = "orig") -> tuple[Path, dict]:
    """Download (één keer, daarna uit de cache) en geef pad + credits terug."""
    p = local_path(src)
    meta_p = p.with_suffix(".json")
    if src.startswith(("local:", "project:")):
        if not p.exists():
            raise FileNotFoundError(f"Beeldbestand ontbreekt: {p} (bron {src})")
        side = p.parent / (p.name + ".json")  # herkomst, geschreven door de import (bv. Viblo)
        meta = json.loads(side.read_text()) if side.exists() else {
            "source": "Own footage", "title": p.name, "license": "own", "author": "", "url": ""}
        return p, {"id": src, **meta}
    if p.exists() and meta_p.exists():
        return p, json.loads(meta_p.read_text())
    url, meta = _resolve(src, prefer)
    _download(url, p, _pexels_headers() if src.startswith("pexels:") else None)
    meta_p.write_text(json.dumps(meta, indent=2, ensure_ascii=False))
    return p, meta


def probe(p: Path) -> dict:
    if p.suffix.lower() in IMAGE_EXT:  # stilstaand beeld: 'oneindig' lang (camerabeweging maakt het levend)
        out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                              "stream=width,height", "-of", "json", str(p)], capture_output=True, text=True, check=True).stdout
        st = json.loads(out)["streams"][0]
        return {"w": st["width"], "h": st["height"], "dur": 1e6, "image": True}
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height:format=duration", "-of", "json", str(p)],
                         capture_output=True, text=True, check=True).stdout
    d = json.loads(out)
    return {"w": d["streams"][0]["width"], "h": d["streams"][0]["height"], "dur": float(d["format"]["duration"])}


def has_audio(p: Path) -> bool:
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index",
                          "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout
    return bool(out.strip())


def sheet(src: str, out: Path, every: float = 2.0, start: float = 0.0, count: int = 24) -> Path:
    """Contactsheet: raster van frames met tijdcode, om in-punten te kiezen. 9:16-hulplijnen tonen de uitsnede."""
    p, _ = get(src)
    info = probe(p)
    count = min(count, int((info["dur"] - start) / every))
    cw = max(2, round(info["h"] * 9 / 16 / info["w"] * 320)) if info["w"] > info["h"] else 0
    vf = (f"select='isnan(prev_selected_t)+gte(t-prev_selected_t\\,{every})',scale=320:-2,"
          f"drawtext=text='%{{pts\\:hms}}':x=6:y=6:fontsize=20:fontcolor=yellow:box=1:boxcolor=black@0.6,")
    if cw:
        vf += f"drawbox=x=(iw-{cw})/2:y=0:w={cw}:h=ih:color=white@0.5:t=2,"
    vf += f"tile=4x{max(1, (count + 3) // 4)}"
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(start), "-i", str(p), "-vf", vf,
                    "-frames:v", "1", "-vsync", "vfr", "-copyts", str(out)], check=True)
    print(f"  {src}: {info['w']}x{info['h']}, {info['dur']:.1f}s -> {out}")
    return out


# ---------------------------------------------------------------- montage
def shot_times(scene: dict, n: int) -> list[float]:
    """Verdeel de scène over n shots; elke cut op de dichtstbijzijnde woordgrens."""
    s, e = scene["start"], scene["end"]
    cuts = [s]
    starts = [w["start"] for w in scene["words"][1:]]
    for k in range(1, n):
        target = s + (e - s) * k / n
        c = min(starts, key=lambda x: abs(x - target)) if starts else target
        cuts.append(c - 0.04 if c - 0.04 > cuts[-1] + 0.5 else target)
    return cuts + [e]


def render_shot(shot: dict, dur: float, dst: Path) -> dict:
    p, meta = get(shot["src"])
    info = probe(p)
    speed = float(shot.get("speed", 1.0))
    src_in = float(shot.get("in", 0.0))
    need = dur * speed
    if src_in + need > info["dur"]:
        print(f"  LET OP: {shot['src']} is maar {info['dur']:.1f}s; in-punt {src_in} schuift naar voren")
        src_in = max(0.0, info["dur"] - need - 0.05)
    zoom = float(shot.get("zoom", 1.0))
    move = shot.get("move", "push")
    # Bronhoogte die de 1920 vult (+ marge voor de beweging), daarna bewegende 1080x1920-uitsnede.
    base = max(H / info["h"], W / info["w"]) * zoom
    amt = {"push": 0.10, "pull": 0.10, "pan_l": 0.0, "pan_r": 0.0, "still": 0.0}.get(move, 0.08)
    u = f"(t/{dur:.3f})"
    ez = f"({u}*{u}*(3-2*{u}))"  # smoothstep: rustig begin en einde
    if move == "push":
        f = f"(1.02+{amt}*{ez})"
    elif move == "pull":
        f = f"(1.02+{amt}*(1-{ez}))"
    else:
        f = "1.06"
    sw = f"2*trunc({info['w']}*{base:.5f}*{f}/2)"
    sh = f"2*trunc({info['h']}*{base:.5f}*{f}/2)"
    x = float(shot.get("x", 0.5))
    y = float(shot.get("y", 0.5))
    if move in ("pan_l", "pan_r"):
        x0, x1 = (min(1, x + 0.18), max(0, x - 0.18)) if move == "pan_l" else (max(0, x - 0.18), min(1, x + 0.18))
        xe = f"(iw-{W})*({x0}+({x1}-{x0})*{ez})"
    else:
        xe = f"(iw-{W})*{x}"
    vf = (f"setpts=(PTS-STARTPTS)/{speed},fps={FPS},"
          f"scale=w='{sw}':h='{sh}':eval=frame:flags=lanczos,"
          f"crop={W}:{H}:x='{xe}':y='(ih-{H})*{y}',setsar=1,{GRADE},format=yuv420p")
    dst.parent.mkdir(parents=True, exist_ok=True)
    if info.get("image"):
        src_args = ["-loop", "1", "-framerate", str(FPS), "-t", f"{dur + 0.2:.3f}", "-i", str(p)]
        vf = vf.replace(f"setpts=(PTS-STARTPTS)/{speed},", "")
        src_in = 0.0
    else:
        src_args = ["-ss", f"{src_in:.3f}", "-t", f"{need + 0.2:.3f}", "-i", str(p)]
    subprocess.run(["ffmpeg", "-y", "-v", "error", *src_args,
                    "-vf", vf, "-t", f"{dur:.3f}", "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "14",
                    "-r", str(FPS), str(dst)], check=True)
    # Origineel geluid (motoren, wind) als ambience; slow motion -> toonhoogte mee omlaag (klinkt zwaarder).
    wav = dst.with_suffix(".wav")
    if shot.get("audio", True) and not info.get("image") and has_audio(p):
        af = f"asetrate=48000*{speed},aresample=48000," if speed != 1 else ""
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{src_in:.3f}", "-t", f"{need + 0.2:.3f}", "-i", str(p),
                        "-af", f"aformat=channel_layouts=mono,aresample=48000,{af}apad",
                        "-t", f"{dur:.3f}", "-ar", "48000", "-ac", "1", str(wav)], check=True)
    else:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
                        "-t", f"{dur:.3f}", str(wav)], check=True)
    return {**meta, "src": shot["src"], "in": round(src_in, 2)}


def build_base(video_dir: Path, tl: dict) -> tuple[Path, Path, list]:
    """Alle shots -> base.mp4 (beeld, exact de videoduur) + ambience.wav (origineel geluid) + credits."""
    global PROJECT_DIR
    import shutil
    PROJECT_DIR = video_dir.resolve()
    # Projecten (BeyondTheWings Studio) houden tijdelijke bestanden in build/
    build = video_dir / "build" if (video_dir / "project.json").exists() else video_dir
    work = build / "shots"
    shutil.rmtree(work, ignore_errors=True)
    parts, credits, windows = [], [], []
    scenes = tl["scenes"]
    for i, sc in enumerate(scenes):
        shots = sc.get("shots") or []
        if not shots:
            raise SystemExit(f"Scène {sc['id']} heeft geen 'shots'")
        cuts = shot_times(sc, len(shots))
        # Scènes sluiten naadloos aan: elke scène loopt tot de start van de volgende.
        if i + 1 < len(scenes):
            cuts[-1] = scenes[i + 1]["start"]
        if i == 0:
            cuts[0] = 0.0
        for k, shot in enumerate(shots):
            dur = round(cuts[k + 1] - cuts[k], 3)
            dst = work / f"s{sc['id']:02d}_{k}.mp4"
            print(f"  shot {sc['id']}.{k}: {shot['src'].split(':', 1)[1][:48]} @ {shot.get('in', 0)}s, {dur:.2f}s")
            credits.append(render_shot(shot, dur, dst))
            parts.append(dst)
            windows.append({"start": round(cuts[k], 3), "end": round(cuts[k + 1], 3), "src": shot["src"],
                            "ai_generated": bool(shot.get("ai_generated"))})
    # Shotvensters in de tijdlijn: de overlay zet "AI VISUALIZATION" over AI-shots.
    tl["shots"] = windows
    (video_dir / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False))
    lst = work / "list.txt"
    lst.write_text("".join(f"file '{p.name}'\n" for p in parts))
    base = build / "base.mp4"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
                    "-c", "copy", "-t", str(tl["duration"]), str(base)], check=True)
    alst = work / "alist.txt"
    alst.write_text("".join(f"file '{p.with_suffix('.wav').name}'\n" for p in parts))
    amb = video_dir / "audio" / "ambience.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(alst),
                    "-af", "highpass=f=40,lowpass=f=12000,loudnorm=I=-20:TP=-3", "-ar", "48000", "-ac", "1",
                    "-t", str(tl["duration"]), str(amb)], check=True)
    # Unieke credits (per bronbestand)
    seen, uniq = set(), []
    for c in credits:
        if c["id"] not in seen:
            seen.add(c["id"])
            uniq.append({k: v for k, v in c.items() if k != "in"})
    (video_dir / "credits.json").write_text(json.dumps(uniq, indent=2, ensure_ascii=False))
    return base, amb, uniq


def credits_text(credits: list) -> str:
    lines = ["Footage:"]
    for c in credits:
        if c["source"] == "NASA":
            lines.append(f"- {c['title']} (NASA, public domain)")
        elif c["source"] == "Own footage":
            continue
        elif c.get("ai_generated"):
            lines.append(f"- {c['title']}: AI-generated visualization ({c['source']}), not real footage")
        else:
            lines.append(f"- {c['title']} by {c['author']} ({c['source']}, {c['license']}) {c['url']}")
    return "\n".join(lines) if len(lines) > 1 else ""


# ---------------------------------------------------------------- CLI
def main():
    ap = argparse.ArgumentParser(prog="python -m pipeline.footage")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("search")
    s.add_argument("query")
    s.add_argument("--source", default="nasa", choices=["nasa", "commons", "pexels"])
    s.add_argument("-n", type=int, default=10)
    g = sub.add_parser("get")
    g.add_argument("src")
    c = sub.add_parser("sheet")
    c.add_argument("src")
    c.add_argument("--every", type=float, default=2.0)
    c.add_argument("--start", type=float, default=0.0)
    c.add_argument("--count", type=int, default=24)
    c.add_argument("--out", default=None)
    a = ap.parse_args()
    if a.cmd == "search":
        for r in search(a.query, a.source, a.n):
            print(f"{r['src']}\n    {r['title']}  [{r['date']}]")
    elif a.cmd == "get":
        p, meta = get(a.src)
        print(p, json.dumps(meta, ensure_ascii=False), probe(p))
    elif a.cmd == "sheet":
        out = Path(a.out) if a.out else CACHE / "sheets" / (local_path(a.src).stem + f"_{int(a.start)}.png")
        sheet(a.src, out, a.every, a.start, a.count)


if __name__ == "__main__":
    sys.path.insert(0, str(ROOT))
    main()
