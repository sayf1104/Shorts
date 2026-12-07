"""SCRIPT-MODULE: schema, controle en leesbare weergave van een script.

Het script zelf schrijft Claude (via /make-short), op basis van research/sources.json. Deze module
controleert of het aan de regels voldoet en maakt er een leesbaar script.md van.

script.json (in de projectmap):
{
  "video_id": "BTW-0002", "title": "...", "headline": "HOOK OP HET SCHERM", "topic": "...",
  "category": "how_it_works", "voice": "(optioneel: am_michael ...)", "music": {"mood": "cinematic"},
  "cover_text": "...", "cover_time": 9.0, "series": "Episode 2",
  "scenes": [
    {"id": 1, "speaker": "narrator", "text": "Gesproken tekst met een *keyword*.",
     "visual": "Wat je ziet: beschrijving van het beeld (voor de shotlijst).",
     "claims": ["C1"],                       # welke beweringen uit sources.json deze scène gebruikt
     "label": "(optioneel datalabel)",
     "shots": [{"src": "nasa:<id>", "in": 12.0, "x": 0.5, "move": "push"}]   # of "search": "X-59 cockpit"
    }, ...,
    {"id": 8, "...": "...", "twist": true}
  ],
  "metadata": {"titles": ["..."], "description": "...", "hashtags": ["#aviation"], "keywords": ["..."],
               "pinned_comment": "..."}
}
"""
import re

from . import config, research

HOOK_WORDS = ["never", "no ", "secret", "why", "how", "what", "nobody", "only", "first", "most", "banned",
              "impossible", "can't", "cannot", "without", "?", "!"]


def spoken_words(text: str) -> list[str]:
    return [w for w in text.replace("*", "").split() if re.search(r"\w", w)]


def word_count(script: dict) -> int:
    return sum(len(spoken_words(s["text"])) for s in script.get("scenes", []))


def sentences(text: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", text.replace("*", "")) if s.strip()]


def validate(script: dict, sources: dict | None) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    R = config.RULES
    scenes = script.get("scenes", [])
    for f in ("video_id", "title", "headline", "topic", "category"):
        if not script.get(f):
            errors.append(f"Script mist het veld '{f}'.")
    if script.get("category") and script["category"] not in config.CATEGORIES:
        errors.append(f"Onbekende categorie '{script['category']}'.")
    if not 4 <= len(scenes) <= 10:
        errors.append(f"{len(scenes)} scènes; gebruik er 5–9.")
    n = word_count(script)
    if not R["min_words"] <= n <= R["max_words"]:
        errors.append(f"{n} gesproken woorden; moet tussen {R['min_words']} en {R['max_words']} liggen.")
    if scenes:
        first = sentences(scenes[0]["text"])[0] if sentences(scenes[0]["text"]) else ""
        if len(spoken_words(first)) > 14:
            warnings.append(f"Hook is lang ({len(spoken_words(first))} woorden): maak de eerste zin korter en sterker.")
        if not any(h in first.lower() for h in HOOK_WORDS) and not re.search(r"\d", first):
            warnings.append("Eerste zin lijkt geen sterke hook (geen vraag, getal, verbod, 'never', 'why'...).")
        if not scenes[-1].get("twist"):
            warnings.append("Laatste scène heeft geen \"twist\": true (geen sting/afsluitend accent).")
    claims = research.claim_index(sources or {})
    ids = set()
    for sc in scenes:
        sid = sc.get("id")
        if sid in ids:
            errors.append(f"Scène-id {sid} komt dubbel voor.")
        ids.add(sid)
        if not sc.get("text"):
            errors.append(f"Scène {sid}: geen tekst.")
            continue
        if not sc.get("visual"):
            errors.append(f"Scène {sid}: geen beeldinstructie ('visual').")
        if not sc.get("shots") and not sc.get("search"):
            errors.append(f"Scène {sid}: geen 'shots' en geen 'search' (beeld ontbreekt).")
        for s in sentences(sc["text"]):
            if len(spoken_words(s)) > 16:
                warnings.append(f"Scène {sid}: lange zin ({len(spoken_words(s))} woorden): '{s[:50]}...'")
        if "claims" not in sc:
            errors.append(f"Scène {sid}: veld 'claims' ontbreekt (gebruik [] als de scène geen feiten bevat).")
            continue
        for cid in sc["claims"]:
            c = claims.get(cid)
            if not c:
                errors.append(f"Scène {sid}: bewering {cid} staat niet in research/sources.json.")
            elif c.get("status") == "unverified":
                errors.append(f"Scène {sid}: bewering {cid} is 'unverified' en mag niet in het script.")
            elif c.get("status") in ("theory", "disputed") and not research.has_hedge(sc["text"]):
                errors.append(f"Scène {sid}: bewering {cid} is een {c['status']}, maar de tekst brengt het als feit. "
                              f"Gebruik woorden als 'may', 'some believe', 'one theory'.")
        if not sc["claims"] and re.search(r"\d", sc["text"].replace("*", "")):
            warnings.append(f"Scène {sid} bevat een getal maar verwijst naar geen bewering: klopt dat?")
    md = script.get("metadata", {})
    if not md.get("titles"):
        warnings.append("Geen titelsuggesties in metadata.titles (de metadata-module maakt er dan zelf een).")
    return errors, warnings


def to_markdown(script: dict, sources: dict | None = None) -> str:
    claims = research.claim_index(sources or {})
    out = [f"# {script.get('title', '')}", "",
           f"**Kopregel in beeld:** {script.get('headline', '')}  ",
           f"**Categorie:** {config.CATEGORIES.get(script.get('category', ''), script.get('category', ''))}  ",
           f"**Woorden:** {word_count(script)}", "", "| # | Tekst (verteller) | Beeld | Bronnen |", "|---|---|---|---|"]
    for sc in script.get("scenes", []):
        refs = ", ".join(f"{c} ({claims[c]['status']})" if c in claims else c for c in sc.get("claims", []))
        out.append(f"| {sc['id']} | {sc['text'].replace('|', '/')} | {sc.get('visual', '').replace('|', '/')} | {refs} |")
    md = script.get("metadata", {})
    if md.get("titles"):
        out += ["", "## Titelsuggesties", *[f"- {t}" for t in md["titles"]]]
    if md.get("description"):
        out += ["", "## Beschrijving", md["description"]]
    return "\n".join(out) + "\n"
