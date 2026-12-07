# Kanaal BeyondTheWings (@beyondthewings)

Geheugen van dit kanaal (studio-brede afspraken: `/CLAUDE.md`). Lees het vóór elke video en houd het bij
als de gebruiker iets aan stijl of werkwijze verandert. Bron van waarheid: `channels/beyondthewings/channel.json`
en `studio/config.py` (merk, categorieën, productieregels).

**Werkwijze: `/make-short`** (`.claude/skills/make-short/SKILL.md`) of het dashboard (`python -m studio dashboard`).
De gebruiker is beginner: jij doet het technische werk en rapporteert in het Nederlands.

## Kanaal
- **Merk:** BeyondTheWings. Tagline: *"There's more to aviation than meets the eye."*
- **Taal:** Engels (US). Scripts, ondertitels, labels, titels en beschrijvingen in het Engels.
- **Vorm:** faceless documentaire, één verteller, echte beelden, dynamische ondertitels, sterke hook, geen intro.
  **Geen** cartoonpersonages, **geen** speelgoed-/klei-3D, **geen** vaste personages.
- **Categorieën:** `mysteries` (raadsels en ongewone gebeurtenissen), `how_it_works` (hoe vliegtuigen en systemen
  werken), `relatable` (herkenbare momenten van passagiers, piloten, cabinepersoneel), `facts` (onbekende feiten).
- **Formaat:** 1080x1920, 30 fps, **35–50 s**, **85–105 woorden**, H.264 High + AAC 192k, -14 LUFS.

## Studio (`studio/`)
```
python -m studio dashboard | new | list | discover | check | produce | viblo | import | status | voices
channels/beyondthewings/projects/BTW-NNNN-<slug>/   project.json, research/, script.json, audio/, visuals/, export/vN/
output/ready-to-upload/BTW-NNNN-<slug>_vN/            alleen goedgekeurde versies: mp4, cover, srt, metadata, qc-rapport
```
- Elke productie wordt een nieuwe versie `export/vN`. Een afgemaakte versie wordt nooit overschreven.
- QC (`studio/qc.py`) keurt af bij: verkeerd formaat, afmeting, fps of codec; een duur buiten 35–50 s; beschadigde
  frames; geluid buiten -14 ± 1,5 LUFS; Whisper die iets anders hoort dan het script (< 80%); ondertitels die niet
  synchroon lopen; ontbrekend beeld, cover, srt of metadata; bron- of scriptfouten; AI-beeld zonder melding.
  Bij afkeuring gaat er niets naar ready-to-upload.
- Oudere video `videos/bw_01` (33,6 s) is van vóór de studio en de 35 s-regel.

## Research (regels, afgedwongen door `studio/research.py`)
- `research/sources.json`: bronnen (url, titel, uitgever, publicatiedatum, datum van raadplegen) en beweringen
  met een status: confirmed, theory, disputed of unverified.
- Een belangrijke, bevestigde bewering heeft minstens 2 betrouwbare bronnen van **verschillende organisaties**.
  Wikipedia, Reddit en YouTube tellen niet als bron.
- Nooit feiten verzinnen. Bronnen die elkaar tegenspreken: `disputed`, en het getal weglaten.
  Voorbeeld: de neuslengte van de X-59 is volgens de ene bron 38 ft en volgens NASA ~30 ft vóór de cockpit.
  bw_01 noemde nog "thirty-eight feet"; BTW-0001 laat het getal weg.
- In de cloud werkt WebFetch vaak niet. Gebruik dan WebSearch met `allowed_domains` en noteer dat bij `"method"`.

## Beeld
- **Echte footage eerst**, via `pipeline/footage.py`: NASA (publiek domein, vaak 4K B-roll), dan Wikimedia
  Commons (licentie per bestand, credits automatisch), dan Pexels (gratis sleutel nodig), of eigen beeld (`local:`).
- Nooit beelden die iets anders tonen dan de tekst beweert (geen ander vliegtuigtype als "het" vliegtuig).
  Algemene sfeerbeelden (lucht, condensstrepen, landingsbaan) mogen.
- **AI-beeld (Viblo, handmatig)** alleen voor wat niet te filmen is. Viblo heeft geen API en wordt niet gescraped.
  Werkwijze: `"provider": "viblo"` met een prompt → `python -m studio viblo` → de gebruiker volgt
  `visuals/viblo/PROMPTS.md` → bestanden in `visuals/inbox/` → `python -m studio import`.
  AI-shots krijgen in beeld het label "AI VISUALIZATION" en in de beschrijving een melding.
- NASA-footage is mager voor `relatable` (cabine, passagiers): daarvoor zijn Pexels, Commons of AI-beeld nodig.
- Montage (automatisch per shot): 9:16-uitsnede, langzame push-in, pull-out of pan, documentaire-grade, vignet,
  fijne korrel, harde cuts. Shots van ~1,3–2,8 s, 2–3 per scène, cuts op woordgrenzen. `speed` 0.8–0.85 voor
  majestueuze shots.
- Shots kiezen:
  ```bash
  python -m pipeline.footage search "X-59" --source nasa -n 20
  python -m pipeline.footage get "nasa:<id>"
  python -m pipeline.footage sheet "nasa:<id>" --every 8 --count 60   # contactsheet met tijdcodes
  ```
  NASA-B-roll begint vaak met een tekstkaart (eerste ~20 s) en eindigt met een logo: niet gebruiken.
  Controleer na de render een raster van de eindvideo (elke ~1,2 s een frame).
  Pas op met HUD- of tekstbeelden achter de kopregel bovenin.

## Stijl (merk: donker navy, wit, subtiel rood)
- Kleuren: navy `#0B1A33`, navy-licht `#1C2E52`, wit, rood `#D7263D`.
- **Ondertitels:** max 3 woorden per groep, Montserrat Black, wit met navy rand. Het gesproken woord krijgt een rode
  onderstreping; nog niet uitgesproken woorden zijn 62% wit.
  `*keyword*` wordt witte tekst in een rood kader, met een "hit". Het keyword van de twist wordt rood in een wit kader.
- **Kopregel:** `"headline"` (max ~30 tekens), Bebas Neue, wit, met kanaalnaam en een rood streepje, de hele video.
- **Datalabels:** `"label"` per scène, in een navy kader met rode streep, y≈1030.
- **Voortgangslijn:** rood. Eindkaart van 2,2 s: navy, BEYONDTHEWINGS, rode lijn, tagline.
- **Cover:** navy verloop, witte titel (Bebas), rode balk, serielabel, tagline.
- **Muziek:** zelf gegenereerd, mood `cinematic`, volume 0.16. De ambience van de footage duikt onder de stem.
- **Stem (Kokoro, gratis, lokaal), per categorie** (`studio/data/voices.json`): mysteries → `am_fenrir`,
  how_it_works → `am_michael`, relatable → `af_heart`, facts → `af_bella`. Extra: `am_puck`, `bm_george` (Brits).
  Een andere stem kies je in het dashboard of met `--voice`.
- **Uitspraak:** `pronunciation` in channel.json (X-59 → "X fifty-nine", Mach → "mock"). Nieuwe term? Test met Kokoro + Whisper.

## Scriptregels
- Hook in de eerste zin: een verrassend feit, een vraag, of iets wat verboden of gevaarlijk is.
  Eerste shot = het spectaculairste beeld.
- Korte zinnen (≤ 12 woorden), 6–8 scènes, eenvoudige woorden. Elk feit verwijst naar een claim.
- Eindig met `"twist": true`: een inzicht of vraag die nieuwsgierig maakt, geen clickbait.
- Titels, beschrijving, hashtags (3–5, vast #aviation #avgeek), zoekwoorden en vast te pinnen reactie in
  `"metadata"`. De studio voegt bronnen, footage-credits en de AI-melding automatisch toe.
- Duur dicht bij 35 s? Iets meer woorden (~95+). BTW-0001 (101 woorden) werd 35,1 s.

## Video's
| id | titel | duur | footage |
|---|---|---|---|
| bw_01 | The Jet Built to Kill the Sonic Boom (X-59) | 33,6 s | NASA X-59 B-roll (vóór de studio) |
| BTW-0001 | This NASA Jet Has No Front Window | 35,1 s | NASA X-59 B-roll (eerste vlucht, vluchten 7-9 en 17, XVS) |
| BTW-0002 | NASA Crashed a Passenger Jet on Purpose | 35,4 s | NASA-foto's van de Controlled Impact Demonstration (1984), `nasa-image:` |

- Echte NASA-foto's werken goed (`nasa-image:<id>`, push-in/pan). Kies de x-positie per foto zó dat het onderwerp in
  het midden van de 9:16-uitsnede valt en niet achter de kopregel bovenin.
