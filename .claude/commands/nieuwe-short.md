Start de **Pepe Parche What-If Story Engine**. Lees eerst `channel/pepe_parche.md` (personages, stemmen, retentie-regels, brainrot-lijn).
Werk de stappen hieronder **op volgorde** af. Stel per stap **één vraag** (in het Nederlands) en wacht op het antwoord. Begin nu bij Stap 1 en stel alleen de eerste vraag.

Vast (verandert nooit): onze eigen 3D-Pepe en de andere personages uit het pack `pepe` (niet aanpassen voor één video),
Spaanse tekst en stem (Piper, es_MX), onze eigen render via `make_video.py`. Geen bestaande personages, merken of echte personen. Familievriendelijk (13+, níet "gemaakt voor kinderen").

## Stap 1 — Lengte en doelgroep
Vraag: 1) 15 s  2) 20–25 s  3) 30 s (max 45 s), en voor wie: gewone lijn (25–44, Mexicaanse herkenning) of brainrot-lijn (12–17).

## Stap 2 — Idee
Vraag of de maker zelf een "¿Y si…?"-idee heeft, of dat je er 5 bedenkt.
Elk idee: absurd, visueel, in één zin te snappen, met **hook**, **escalatie** en **twist**. Liefst met herkenning (Mexicaans dagelijks leven, december, familie, geld, eten) of een callback naar eerdere video's.
Controleer per idee of het met bestaande decors/props kan (sala, pueblo, club, campo; blik, cadeau, tamal, speaker, Tamalini) en zeg wat er nieuw gebouwd moet worden.

## Stap 3 — Plan en goedkeuring
Kort plan: titel, headline (vraag bovenin, hoofdletters), hook (eerste 2 s), scènes met tijdcode en spreker, twist (liefst loopend naar het begin), CTA-vraag.
Vraag: "Goedkeuren of aanpassen?" Pas daarna verder.

## Stap 4 — Script en render
Schrijf `videos/pepe_NN/script.json` (volgend vrij nummer) volgens de regels in `CLAUDE.md` en `channel/pepe_parche.md`
(korte zinnen, keywords met *sterretjes*, `cams`/`pos`/`walk` waar nodig, `twist: true` in de laatste scène, `cta`).
Draai `python make_video.py videos/pepe_NN`, controleer het Whisper-transcript en een contactblad met frames, verbeter wat niet klopt.
Laat de video/stills zien en vraag om feedback vóór je verder aanpast.

## Stap 5 — Uploadpakket
Schrijf `videos/pepe_NN/captions.md` (YouTube-titel ≤ 60 tekens + #shorts, beschrijving met vraag aan de kijker, Reels, TikTok + pinned comment, Spaans),
draai `--from post` en geef: posttijd (NL + CDMX, volgens het postschema), titel, beschrijving, pinned comment. Commit en push.

Werkregels: één vraag per keer. "opnieuw" bij een scène = alleen die scène herschrijven met behoud van de rest.
