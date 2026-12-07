# Kanaal Beyond the Wings (@beyondthewings)

Geheugen van dit kanaal (studio-brede afspraken: `/CLAUDE.md`). Lees het vóór elke video en houd het bij
als de gebruiker iets aan stijl of werkwijze verandert. Bron van waarheid: `channels/beyondthewings/channel.json`.

## Kanaal
- **Onderwerp:** luchtvaart: vliegtuigen, techniek, piloten, records, geschiedenis, testvluchten.
- **Taal:** Engels (US). Scripts, ondertitels, labels en captions in het Engels.
- **Vorm:** faceless documentaire. Een verteller, echte beelden, dynamische ondertitels.
  **Geen** cartoonpersonages, **geen** speelgoed-/klei-3D, **geen** vaste personages.
- **Formaat:** 1080x1920, 30 fps, max 45 s (richtlijn 30–40 s), H.264 + AAC, -14 LUFS.

## Beeld
- **Alleen echte footage**, via `pipeline/footage.py`. Voorkeur: NASA (publiek domein, vaak 4K B-roll:
  lucht-tot-luchtopnames, cockpit/HUD, motoren, landingen). Daarna Wikimedia Commons (licentie checken, credits
  verplicht), Pexels (sleutel nodig), of eigen beeld in `assets/footage/` (`local:<bestand>`).
- Nooit beelden die iets anders tonen dan de tekst beweert (geen ander vliegtuigtype als "het" vliegtuig).
  Algemene sfeerbeelden (lucht, condensstrepen, landingsbaan) mogen.
- Montage (automatisch per shot): 9:16-uitsnede, langzame push-in/pull-out of pan langs de romp,
  documentaire-grade (meer contrast, koele schaduwen, warme lichten), vignet, fijne korrel, harde cuts.
  Shots van ~1,3–2,8 s, 2–3 per scène, cuts op woordgrenzen. Slow motion (`speed` 0.8–0.85) voor majestueuze shots.
- Origineel geluid van de footage (motoren, wind) loopt mee als ambience (`ambience_volume` 0.30, duikt onder de stem).
- Wat niet kan: zelf realistische 3D-animaties of cockpits genereren. Als een onderwerp geen passende echte beelden
  heeft, meld dat en stel een ander onderwerp of eigen beeld voor in plaats van iets te verzinnen.

## Shots kiezen (werkwijze)
```bash
python -m pipeline.footage search "X-59" --source nasa -n 20        # kandidaten
python -m pipeline.footage get "nasa:<id>"                          # download (cache: footage_cache/)
python -m pipeline.footage sheet "nasa:<id>" --every 8 --count 60   # contactsheet met tijdcodes + 9:16-hulplijnen
```
Bekijk de contactsheet, kies `in` (seconde) en `x` (horizontale positie van de uitsnede). NASA-B-roll begint vaak
met een tekstkaart (eerste ~20 s) en eindigt met een logo: niet gebruiken. Controleer na de render een raster
van de eindvideo (elke 1,2 s een frame) op zwakke shots, tekstkaarten en cuts midden in een shot.

## Stijl (niet per video veranderen)
- **Ondertitels:** woordgroepjes van max 3 woorden, Montserrat Black, wit met zwarte rand, actief woord licht amber
  `#FFD27A`, nog niet uitgesproken woorden 72% wit. `*keyword*` = zwarte tekst in amber kader `#FFB21A`
  (laatste keyword van de twist-scène: rood `#FF4A3D`) + diepe "hit". y=1290, max 820 px breed (tekst wordt gemeten).
- **Kopregel:** `"headline"`, Bebas Neue, wit + tweede regel amber, met kanaalnaam erboven, y=250, de hele video.
- **Datalabels:** `"label"` per scène (bv. `"Mach 1.1 · 43,400 ft"`), Bebas Neue in donker kader met amber streep, y≈1030.
- **Voortgangslijn:** dunne amber lijn bovenaan. Lichte witte flits + whoosh bij scènewissel.
- **Twist:** muziek valt 1 s vóór het laatste keyword weg, riser + sting, kort donker → flits.
- **Muziek:** zelf gegenereerd, mood `cinematic` (D-mineur, drone + ostinato + lage trommels), volume 0.16.
- **Stem:** Kokoro `am_michael`, speed 1.06 (natuurlijke Amerikaanse documentaireverteller). Eén engine voor het hele
  kanaal: altijd Kokoro (werkt lokaal én in de cloud). Alternatieven als de gebruiker een andere stem wil:
  `am_onyx` (dieper), `am_fenrir`, `bm_george` (Brits).
- **Uitspraak:** `pronunciation` in channel.json (X-59 → "X fifty-nine", Mach → "mock"). Nieuwe term? Test met Kokoro + Whisper.

## Scriptregels
- Hook in de eerste 2 s: een verrassend feit of verbod/record/gevaar. Eerste shot = het spectaculairste beeld.
- Korte zinnen (max ~10 woorden), 6–8 scènes, ~2,6 woorden/s (35 s ≈ 90 woorden).
- **Feiten kloppen altijd.** Gebruik de beschrijving bij de NASA-footage en betrouwbare bronnen; geen verzonnen
  getallen. Twijfel = weglaten of voorzichtiger formuleren. Eindig met een vraag die nieuwsgierig maakt (geen clickbait).
- `videos/bw_NN/script.json`:
  ```json
  {"video_id":"bw_02","title":"...","headline":"...","topic":"...","series":"Episode 2",
   "cover_text":"(standaard de headline)","cover_time":9.0,"music":{"mood":"cinematic"},
   "scenes":[{"id":1,"speaker":"narrator","text":"... *keyword* ...","label":"(optioneel)",
              "shots":[{"src":"nasa:<id>","in":12.4,"x":0.5,"move":"push|pull|pan_l|pan_r|still","speed":0.85}]},
             {"id":8,"speaker":"narrator","twist":true,"text":"...","shots":[...]}]}
  ```

## Captions
- `videos/bw_NN/captions.md`, zelfde codeblokvolgorde als Dorpsdrama (YouTube-titel, YouTube-beschrijving, Reels,
  TikTok, vast te pinnen reactie). Engels. Opbouw: hook → 1–2 zinnen context met feiten → vraag aan de kijker →
  "Follow for more stories from beyond the wings."
- **Footage-credits in de YouTube-beschrijving en Reels** (NASA: "Footage: NASA (public domain)"; Commons/Pexels:
  titel, maker, licentie, link uit `post/<id>/credits.txt`).
- Hashtags: YouTube 3–5, Reels 6–10, TikTok 4–5. Vast: #aviation #avgeek, plus per onderwerp (#nasa #x59 ...).
- Reeks: `"series": "Episode N"` (cover-label).

## Video's
| id | titel | duur | footage |
|---|---|---|---|
| bw_01 | The Jet Built to Kill the Sonic Boom (X-59) | 33,6 s | NASA X-59 B-roll (eerste vlucht, vluchten 7-9, eerste supersonische vlucht) |
