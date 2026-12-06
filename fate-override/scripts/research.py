#!/usr/bin/env python3
"""Phase 2-3: research log helper. Research itself was done by web search (see sources.md, 'Research method').

This script parses sources.md, lists every claim table and URL, and (optionally, --check) tries to reach each URL
so a fact-checker can see which sources are still online. It never edits the claim log.
Usage: python scripts/research.py episode-001 [--check]
"""
import re, sys, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fo import episode as E

ep = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "episode-001"
d = Path(E.load(ep)["_dir"])
md = (d / "sources.md").read_text()
section = None
urls = {}
for line in md.splitlines():
    if line.startswith("## "):
        section = line[3:].strip()
    for u in re.findall(r"https?://[^\s)>|]+", line):
        urls.setdefault(u, section)
claims = len([l for l in md.splitlines() if l.startswith("|") and not set(l) <= set("|-: ")]) 
print(f"  {len(urls)} unique source URLs · ~{claims} claim-table rows")
for u, s in urls.items():
    status = ""
    if "--check" in sys.argv:
        try:
            req = urllib.request.Request(u, method="HEAD", headers={"User-Agent": "Mozilla/5.0 (fact-check)"})
            status = str(urllib.request.urlopen(req, timeout=10).status)
        except Exception as ex:  # noqa: BLE001
            status = f"unreachable ({type(ex).__name__})"
    print(f"  [{(s or '')[:28]:28}] {u} {status}")
