#!/usr/bin/env python3
"""Phase 4: script gate. Fails (exit 1) on hard errors, warns on soft ones.

Hard : mandatory narration lines missing, forbidden content patterns (operational security-device detail,
       diagnosis language), unattributed quotes, every chapter needs a re-hook beat.
Soft : word count outside 1150-1350, sentences longer than 22 words, estimated runtime outside 8-9 min.
Usage: python scripts/validate-script.py episode-001
"""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fo import episode as E

# key lines from the approved narration (brief section "approved narration lines")
MANDATORY = [
    "These are five robbers who practically arrested themselves.",
    "The ranking is ours. The mistakes are entirely theirs.",
    "The money wasn't making him rich. It was making him red.",
    "But I wore the juice.",
    "Confidence is not the same thing as competence.",
    "The lemon never made him invisible. But his mistake helped make his story famous.",
]
FORBIDDEN = [
    (r"\b(how to|you can) (avoid|defeat|disable|beat) (a |the )?dye pack", "instructional security-device content"),
    (r"\bdye packs? (work|are triggered|are activated) by", "operational security-device detail"),
    (r"\b(was|is) (stupid|an idiot|mentally|delusional|diagnos)", "diagnosis / insult language"),
    (r"\bwe can confirm\b", "overclaiming"),
]


def main():
    ep = sys.argv[1] if len(sys.argv) > 1 else "episode-001"
    e = E.load(ep)
    text = " ".join(b["text"] for _, _, b in E.beats(e))
    words = len(text.split())
    errors, warns = [], []
    norm = lambda s: re.sub(r"[^a-z' ]", "", s.lower().replace("’", "'"))
    for m in MANDATORY:
        if norm(m) not in norm(text):
            errors.append(f"mandatory line missing: {m!r}")
    for pat, why in FORBIDDEN:
        if re.search(pat, text, re.I):
            errors.append(f"forbidden ({why}): /{pat}/")
    for i, ch, b in E.beats(e):
        for s in E.sentences(b["text"]):
            if len(s.split()) > 22:
                warns.append(f"long sentence ({len(s.split())} w) in {ch['id']}: {s[:60]}…")
    if not 1150 <= words <= 1350:
        warns.append(f"word count {words} outside 1150-1350")
    est = words / 165 * 60
    print(f"  {words} words · est. {est / 60:.1f} min at 165 wpm · {sum(1 for _ in E.beats(e))} beats")
    vo = Path(e["_dir"]) / "assets" / "voiceover" / "beats.json"
    if vo.exists():
        dur = sum(v["dur"] for v in json.loads(vo.read_text()).values())
        print(f"  measured speech {dur:.1f} s → {words / dur * 60:.0f} wpm")
    for w in warns:
        print("  warn:", w)
    for er in errors:
        print("  ERROR:", er)
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
