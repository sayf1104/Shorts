"""METADATA-MODULE: YouTube-titel, beschrijving, hashtags, zoekwoorden en een vast te pinnen reactie.

Claude schrijft voorstellen in script.json → "metadata". Deze module vult aan, controleert en voegt
altijd toe: bronnen (uit research/sources.json), footage-credits, een AI-melding als er AI-beelden in
zitten, en de tagline. Uitvoer als losse tekstbestanden om te kopiëren bij het uploaden.
"""
import json
from pathlib import Path

from . import config, research

FIXED_TAGS = ["#aviation", "#avgeek"]
BASE_KEYWORDS = ["aviation", "airplanes", "aviation facts", "aviation documentary", "pilots", "avgeek"]


def _used_sources(script: dict, sources: dict) -> list[dict]:
    claims = research.claim_index(sources)
    ids = []
    for sc in script["scenes"]:
        for cid in sc.get("claims", []):
            for sid in claims.get(cid, {}).get("sources", []):
                if sid not in ids:
                    ids.append(sid)
    by_id = {s["id"]: s for s in sources.get("sources", [])}
    return [by_id[i] for i in ids if i in by_id and research.credibility(by_id[i]["url"]) != "not_a_source"]


def generate(project, version_dir: Path, credits: list | None = None, tl: dict | None = None) -> dict:
    from pipeline import footage
    script = project.script()
    sources = project.sources()
    md = script.get("metadata", {})
    warnings = []

    title = (md.get("titles") or [script.get("title") or script["headline"]])[0].strip()
    if "#shorts" not in title.lower():
        title = f"{title} #shorts"
    if len(title) > 100:
        warnings.append(f"Titel is {len(title)} tekens; ingekort tot 100.")
        title = title[:100].rsplit(" ", 1)[0]

    tags = [t if t.startswith("#") else "#" + t for t in md.get("hashtags", [])]
    tags = list(dict.fromkeys([t.lower().replace(" ", "") for t in tags + FIXED_TAGS]))[:5]

    kws = list(dict.fromkeys([k.strip().lower() for k in md.get("keywords", []) + BASE_KEYWORDS if k.strip()]))
    while len(", ".join(kws)) > 480:
        kws.pop()

    ai = any(s.get("ai_generated") for s in (tl or {}).get("shots", []))
    desc = [md.get("description") or script.get("topic", "")]
    desc += ["", f"{config.BRAND['name']}: {config.BRAND['tagline']}", ""]
    used = _used_sources(script, sources)
    if used:
        desc.append("Sources:")
        desc += [f"- {s['publisher']}: {s['title']} ({s['url']})" for s in used]
        desc.append("")
    ct = footage.credits_text(credits or [])
    if ct:
        desc += [ct, ""]
    if ai:
        desc += ["Note: some visuals in this video are AI-generated visualizations (labelled on screen), not real footage.", ""]
    desc.append(" ".join(tags))
    description = "\n".join(desc).strip() + "\n"
    if len(description) > 5000:
        warnings.append("Beschrijving langer dan 5000 tekens (YouTube-limiet).")

    pinned = (md.get("pinned_comment") or f"What should we explain next? Drop your aviation question below! ✈️").strip()
    if len(pinned) > 300:
        warnings.append("Vast te pinnen reactie is langer dan 300 tekens.")

    out = {"title": title, "description": description, "hashtags": tags, "keywords": kws,
           "pinned_comment": pinned, "title_options": md.get("titles", []), "warnings": warnings}
    (version_dir / "title.txt").write_text(title + "\n")
    (version_dir / "description.txt").write_text(description)
    (version_dir / "hashtags.txt").write_text(" ".join(tags) + "\n")
    (version_dir / "keywords.txt").write_text(", ".join(kws) + "\n")
    (version_dir / "pinned_comment.txt").write_text(pinned + "\n")
    (version_dir / "metadata.json").write_text(json.dumps(out, indent=2, ensure_ascii=False))
    return out
