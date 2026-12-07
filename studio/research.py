"""RESEARCH-MODULE: onderwerpen vinden en bronnen vastleggen en controleren.

Regels (de validator dwingt ze af):
- Elke bron heeft een URL, titel, uitgever, publicatiedatum (of "unknown") en datum van raadplegen.
- Elke BELANGRIJKE bewering ("importance": "key") heeft minstens 2 betrouwbare bronnen van verschillende
  websites. Wikipedia mag als startpunt, maar telt niet als bron.
- Elke bewering heeft een status: confirmed (bevestigd), theory (theorie/vermoeden), disputed (betwist)
  of unverified (niet bevestigd). Alleen confirmed mag in het script als feit; theory/disputed alleen
  met voorzichtige woorden ("may", "some believe", ...). Unverified mag niet in het script.
- Feiten worden nooit verzonnen: wat niet in sources.json staat, hoort niet in het script.

research/sources.json:
{
  "topic": "...", "researched_at": "2026-12-07",
  "sources": [{"id": "S1", "url": "https://www.nasa.gov/...", "title": "...", "publisher": "NASA",
               "published": "2025-10-28", "accessed": "2026-12-07", "type": "official"}],
  "claims":  [{"id": "C1", "text": "The X-59 has no forward-facing window.", "status": "confirmed",
               "importance": "key", "sources": ["S1", "S2"]}]
}
"""
import json
import random
import re
import urllib.parse
import urllib.request

from . import config

# Betrouwbare domeinen per soort. Andere domeinen zijn toegestaan als extra bron, maar tellen niet mee
# voor de "minstens 2 betrouwbare bronnen"-regel.
CREDIBLE = {
    "official": ["nasa.gov", "faa.gov", "ntsb.gov", "easa.europa.eu", "icao.int", "bea.aero", "caa.co.uk",
                 "atsb.gov.au", "tsb.gc.ca", "transportation.gov", "dot.gov", "noaa.gov", "weather.gov",
                 "af.mil", "navy.mil", "history.navy.mil", "army.mil", "archives.gov", "fbi.gov", "loc.gov",
                 "eurocontrol.int", "dutchsafetyboard.nl", "onderzoeksraad.nl"],
    "manufacturer": ["boeing.com", "airbus.com", "lockheedmartin.com", "embraer.com", "rolls-royce.com",
                     "geaerospace.com", "prattwhitney.com", "safran-group.com", "bombardier.com"],
    "reference": ["skybrary.aero", "iata.org", "flightsafety.org", "aopa.org", "aerosociety.com", "si.edu",
                  "airandspace.si.edu", "britannica.com", "aiaa.org", "sae.org", "nationalgeographic.com",
                  "smithsonianmag.com", "scientificamerican.com"],
    "news": ["reuters.com", "apnews.com", "bbc.com", "bbc.co.uk", "nytimes.com", "washingtonpost.com",
             "theguardian.com", "npr.org", "cnn.com", "wsj.com", "aviationweek.com", "flightglobal.com",
             "avherald.com", "theaircurrent.com", "airandspaceforces.com", "defensenews.com", "popularmechanics.com"],
}
NOT_A_SOURCE = ["wikipedia.org", "reddit.com", "quora.com", "youtube.com", "tiktok.com", "facebook.com",
                "x.com", "twitter.com", "instagram.com"]
STATUSES = {"confirmed", "theory", "disputed", "unverified"}
HEDGES = ["may", "might", "could", "possibly", "perhaps", "theory", "theories", "believe", "believed", "suggest",
          "suggests", "reportedly", "allegedly", "some say", "unclear", "unknown", "no one knows", "likely",
          "unproven", "claim", "claims", "rumor", "legend", "speculat"]


def domain(url: str) -> str:
    host = urllib.parse.urlparse(url).hostname or ""
    return host.lower().removeprefix("www.")


def organisation(url: str) -> str:
    """Organisatie achter een URL: spinoff.nasa.gov en www.nasa.gov zijn allebei 'nasa.gov' (= één bron)."""
    d = domain(url)
    for doms in CREDIBLE.values():
        for x in doms:
            if d == x or d.endswith("." + x):
                return x
    parts = d.split(".")
    return ".".join(parts[-3:]) if len(parts) >= 3 and parts[-2] in ("co", "com", "gov", "ac", "org") else ".".join(parts[-2:])


def credibility(url: str) -> str | None:
    """'official' | 'manufacturer' | 'reference' | 'news' | None (niet in de lijst) | 'not_a_source'"""
    d = domain(url)
    if any(d == x or d.endswith("." + x) for x in NOT_A_SOURCE):
        return "not_a_source"
    for kind, doms in CREDIBLE.items():
        if any(d == x or d.endswith("." + x) for x in doms):
            return kind
    return None


def validate(data: dict) -> tuple[list[str], list[str]]:
    """-> (fouten, waarschuwingen). Fouten = video wordt geweigerd."""
    errors, warnings = [], []
    srcs = {s.get("id"): s for s in data.get("sources", [])}
    if not srcs:
        errors.append("Geen bronnen in sources.json.")
    for sid, s in srcs.items():
        for f in ("url", "title", "publisher", "published", "accessed"):
            if not s.get(f):
                errors.append(f"Bron {sid}: veld '{f}' ontbreekt (gebruik 'unknown' als de datum echt onbekend is).")
        if s.get("url") and not s["url"].startswith(("https://", "http://")):
            errors.append(f"Bron {sid}: ongeldige URL '{s['url']}'.")
        cred = credibility(s.get("url", ""))
        if cred == "not_a_source":
            warnings.append(f"Bron {sid} ({domain(s['url'])}) telt niet als bron (alleen als startpunt gebruiken).")
        elif cred is None:
            warnings.append(f"Bron {sid} ({domain(s.get('url', ''))}) staat niet op de lijst van betrouwbare domeinen; "
                            f"telt niet mee voor de 2-bronnenregel.")
    claims = data.get("claims", [])
    if not claims:
        errors.append("Geen beweringen (claims) vastgelegd.")
    need = config.RULES["min_sources_per_claim"]
    for c in claims:
        cid = c.get("id", "?")
        if c.get("status") not in STATUSES:
            errors.append(f"Bewering {cid}: status moet een van {sorted(STATUSES)} zijn.")
        missing = [x for x in c.get("sources", []) if x not in srcs]
        if missing:
            errors.append(f"Bewering {cid}: verwijst naar onbekende bron(nen) {missing}.")
        good_domains = {organisation(srcs[x]["url"]) for x in c.get("sources", []) if x in srcs
                        and credibility(srcs[x].get("url", "")) not in (None, "not_a_source")}
        if c.get("importance", "key") == "key" and c.get("status") == "confirmed" and len(good_domains) < need:
            errors.append(f"Bewering {cid} ('{c.get('text', '')[:60]}'): belangrijk en 'confirmed', maar maar "
                          f"{len(good_domains)} betrouwbare bron(nen) van verschillende websites (minimaal {need}).")
        elif c.get("status") == "confirmed" and len(good_domains) < 1:
            errors.append(f"Bewering {cid}: 'confirmed' zonder één betrouwbare bron.")
    return errors, warnings


def check_project(project) -> tuple[list[str], list[str]]:
    try:
        data = project.sources()
    except Exception as e:  # noqa: BLE001
        return [str(e)], []
    return validate(data)


def claim_index(data: dict) -> dict:
    return {c["id"]: c for c in data.get("claims", [])}


def has_hedge(text: str) -> bool:
    t = text.lower()
    return any(re.search(rf"\b{re.escape(h)}", t) for h in HEDGES)


# ---------------------------------------------------------------- onderwerpen vinden
def topic_bank() -> list[dict]:
    return json.loads((config.DATA / "topic_bank.json").read_text())["topics"]


def nasa_footage_count(query: str) -> int:
    """Hoeveel NASA-video's er zijn voor een zoekterm (gratis, publiek domein). -1 = niet bereikbaar."""
    if not query:
        return 0
    try:
        q = urllib.parse.urlencode({"q": query, "media_type": "video"})
        req = urllib.request.Request(f"https://images-api.nasa.gov/search?{q}", headers={"User-Agent": "BeyondTheWings/1.0"})
        with urllib.request.urlopen(req, timeout=15) as r:
            return int(json.load(r)["collection"]["metadata"]["total_hits"])
    except Exception:  # noqa: BLE001
        return -1


def discover(category: str | None = None, n: int = 5, check_footage: bool = True, used: set[str] | None = None) -> list[dict]:
    """Onderwerp-ideeën uit de bank, nog niet gebruikt, gesorteerd op beschikbaarheid van gratis NASA-beeld."""
    used = {u.lower() for u in (used or set())}
    pool = [t for t in topic_bank() if (not category or t["category"] == category) and t["topic"].lower() not in used]
    out = []
    for t in pool:
        cnt = nasa_footage_count(t.get("nasa_query", "")) if check_footage else None
        out.append({**t, "nasa_videos": cnt})
    if check_footage:
        out.sort(key=lambda t: -(t["nasa_videos"] or 0))
    return out[:n]


def ai_choose(category: str, used: set[str]) -> dict:
    """'Laat AI kiezen': het beste onderwerp-idee (meeste gratis beeld), met een beetje variatie."""
    opts = discover(category, n=3, used=used)
    if not opts:
        raise ValueError(f"Alle onderwerpen in de categorie '{category}' zijn al gebruikt. Typ zelf een onderwerp.")
    top = [o for o in opts if (o["nasa_videos"] or 0) > 0] or opts
    return random.choice(top[:2])
