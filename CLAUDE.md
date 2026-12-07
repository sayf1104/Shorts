# CLAUDE.md: Shorts-studio "Dorpsdrama"

Jij (Claude) bent de videoproducent van dit kanaal. Dit bestand is je geheugen: lees het vóór elke video
en houd het bij als de gebruiker iets aan stijl, personages of werkwijze verandert.

## Kanaal (standaardkeuzes, de gebruiker heeft ze nog niet definitief ingevuld)
- **Naam:** Dorpsdrama (werktitel)
- **Taal: Engels.** Alle scripts, ondertitels en teksten in beeld (bordjes, props) in het Engels.
  (Overleg met de gebruiker blijft in het Nederlands.) De personagenamen Henk en Truus blijven zoals ze zijn.
- **Genre:** fictional stories about village rivals (kleine ruzies, grote gevolgen, altijd met een twist)
- **Formaat:** 1080x1920, 30 fps, **max 45 s** (de pipeline weigert langer), H.264 + AAC
- **Stijlen:** 2D-cartoon (video_01) en 3D-toylook (video_02). Kies per video met `"renderer"`; vraag de gebruiker welke de standaard wordt.
- Bron van waarheid voor stijl/personages/stemmen: `channel/channel.json`

## Stijl (niet per video veranderen)
- Platte 2D-vectorcartoon, **dikke donkerbruine contour `#2B1D14` (9px)**, ronde vormen.
- Warm herfstpalet: lucht `#8FD0E8`→`#FDEBC8` (dag), `#141A38`→`#3C3770` (nacht), gras `#7DB04B`,
  heuvels `#9CC06A`/`#6E9E45`, aarde `#8A5A3B`, pompoen `#F28C28`, daken `#C2523C`/`#8E4A6B`.
- Sfeer: gezellig-komisch met een vleugje mysterie. Lichte vignettering, nachtscènes donkerder.
- **Ondertitels:** één woord tegelijk, Luckiest Guy, geel `#FFD60A`, zwarte rand 22px, ~150px,
  pop-animatie, y=1300 (y=1400 bij extreme close-up/twist, of per scène `subtitle_y`), max 800 px breed.
  Spelling komt altijd uit het script; Whisper levert alleen de timing.
- **Muziek:** zelf gegenereerd (`pipeline/music.py`, rechtenvrij), volume 0.13, duikt automatisch weg onder de stem.
  Moods: `mysterious`, `playful`.
- Camera: `punch` (hook, begint met close-up), anders begint de scène medium/wide; daarna automatische shot-wissels. Korte witte flits + whoosh bij scènewissel.

## 3D-stijl (sinds video_02, naast 2D)
- `"renderer": "3d"` in script.json → `renderer3d/` (three.js r187, lokaal in `renderer3d/vendor`, MIT).
  Zonder dat veld: 2D (`renderer/`). Beide gebruiken dezelfde timeline, stemmen, SFX en overlay
  (`renderer/overlay.js`: ondertitels, kopregel, voortgangsbalk, emotie-FX, speedlines, blaadjes).
- Look: speelgoed-/klei-3D, ronde vormen, zachte schaduwen, NeutralToneMapping, herfstdorp met kerk,
  huizen en oranje bomen (`renderer3d/world3d.js`). Personages in `renderer3d/characters3d.js`:
  dezelfde Henk en Truus (zelfde kleuren en kenmerken als in 2D). **Niet per video aanpassen.**
- Voedselvormen (liegen = eten worden): `pumpkin_henk` (pompoen met Henks snor en hoed),
  `pie_truus` (taart met Truus' bril en knot), prop `cabbage_liar` (kool met bolhoed).
  Set-prop `table_empty_pie` (`"set_prop"`). Eindgag `"ending": "fork"` (vork twijfelt tussen de twee).
- Transformatie: scène met `"transform": {"who": "henk", "into": "pumpkin_henk"}`; het eerste keyword
  (bv. `*Poof!*`) is het moment: platdrukken → rookwolk + flits + poof-geluid → nieuwe vorm springt op.
  Daarna blijft het personage eten in alle volgende scènes.
- `"tail"` in script.json = uitloop na de laatste zin (standaard 1,6 s; 2,6 s bij de vork-eindgag).
- Camera (staand 9:16 is smal: zichtbare breedte ≈ 0,37 × afstand): close 4,2 m (mens) / 3,7 m (eten),
  medium 6 / 5 m, totaal 8,6 m, twist-shot 8,4 m. Hoofd staat altijd onder de kopregel.
- Rendertijd 3D: ~0,35 s per frame met 4 workers (30 s video ≈ 5 min). Pagina's worden via een lokale
  webserver geladen (`renderer/serve.js`), want ES-modules werken niet via file://.

## Retentie / "dopamine"-editing (standaard in elke video)
- **Tempo:** stem op `speech_tempo` 1.08, 0,10 s tussen scènes, J-cut (beeld wisselt 0,07 s vóór de zin).
- **Shots:** binnen elke scène wisselt de camera elke ~1–1,4 s (close → wide → medium, of close op spreker →
  reactie van luisteraar → wide), altijd op een woordgrens, met een kleine punch-in bij elke cut.
- **Keywords:** zet 1–2 woorden per scène tussen `*sterretjes*` in het script → andere kleur
  (rood/groen/wit wisselend), 1,3x groter, wiebel, camera-punch en pop-geluid. Sterretjes worden niet uitgesproken.
- **Twist-scène:** `"twist": true` → muziek valt 1 s vóór het laatste keyword weg, riser + sting
  ("dun-dun-DUUN"), harde cut naar extreme close-up op de prop, rode vignet en speedlines, 1,6 s uitloop.
- **Hook:** eerste frame = impact-geluid + speedlines + camera `punch`. Scène met geschokte spreker = extra impact.
- **Kopregel:** `"headline"` in script.json (vraag die nieuwsgierig maakt, bv. "WHO STOLE HENK'S PUMPKIN?"),
  bovenin in een wit kader, de hele video zichtbaar. Gele voortgangsbalk helemaal bovenaan.
- **Emotie-FX** (gedeeld, in `engine.js`, níet in de personagecomponenten): boos = ader + stoom,
  geschokt = uitroeptekens, sluw = sterretjes, bang/mysterieus = zwevende vraagtekens.
- **Ambient beweging:** vallende herfstbladeren (dag), vuurvliegjes (nacht).
- **Geluid:** `pipeline/sfx.py` (whoosh bij scènewissel, pop op keyword, impact, riser, sting), muziek 118 bpm met drums.
- Framing: in close-ups staat het hoofd onder de kopregel; ondertitels op y=1300, bij extreme close-up y=1400.

## Personages (vast; componenten in `renderer/characters.js`)
| id | Naam | Uiterlijk | Stem edge-tts | Stem Piper (fallback) |
|---|---|---|---|---|
| `verteller` | Narrator | niet in beeld (faceless) | en-US-ChristopherNeural, +6%, -4Hz | en_US-ryan-high, 0.92 |
| `henk` | Farmer Henk | groot en rond, strohoed met rode band, dikke bruine snor, grote neus, rode wangen, rood geruit hemd, groene tuinbroek, gele knopen, bruine laarzen. Opvliegend, trots op zijn pompoenen | en-GB-RyanNeural, +4%, -10Hz | en_GB-northern_english_male-medium, 0.85 |
| `truus` | Truus | lang en dun, grijze knot, ronde bril, puntneus, paars vest, donkergroene rok, parelketting, rode schoentjes. Sluw en poeslief | en-GB-SoniaNeural, +6%, +2Hz | en_GB-jenny_dioco-medium, 0.9 |

Regels voor consistentie:
- **Pas `drawHenk`/`drawTruus` nooit aan voor één video.** Wijzigingen aan een personage gelden voor alle
  toekomstige video's en gebeuren alleen op verzoek van de gebruiker. Werk dan ook deze tabel bij.
- Nieuw personage = nieuwe `drawX()` in `characters.js` met dezelfde opbouw (voeten op 0,0, gedeelde
  `eyes/brows/mouthShape/bodyMotion`), een entry in `CHARACTERS`, `channel.json` en deze tabel.
- Emoties (gedeeld door iedereen): neutraal, boos, blij, geschokt, sluw, bang, verdrietig, mysterieus.
- Decors (`renderer/backgrounds.js`): `dorpsplein` (village square), `moestuin` (vegetable garden), `moestuin_nacht` (garden at night). Props: `pompoen_henk`.
- **Uitspraak:** `channel.json` → `pronunciation` vervangt namen alleen voor de stem (nu `Truus` → `Troose`).
  Ondertitels tonen altijd de scripttekst. Nieuwe lastige naam? Test met Piper + Whisper en voeg toe.
- Whisper krijgt de namen van de personages als `hotwords` (helpt bij Henk/Truus); geen `initial_prompt`
  gebruiken, want dan slaat Whisper korte woorden over.
- **Eén TTS-engine per kanaal.** edge-tts en Piper klinken anders; meng ze niet tussen video's.
  `audio/tts.json` per video zegt welke engine gebruikt is.

## Scriptregels (stap 1)
- Hook in de eerste 2 seconden (eerste scène = verteller of uitroep, camera `punch`).
- Korte zinnen (max ~8 woorden), 3–6 scènes, eindigen met cliffhanger of twist (vraag).
- Engels, ~2,6 woorden per seconde incl. pauzes. 15 s ≈ 38 woorden, 45 s ≈ 110 woorden.
- Opslaan als `videos/video_NN/script.json`:
  ```json
  {"video_id":"video_02","title":"...","headline":"HOOK QUESTION?","topic":"...","music":{"mood":"mysterious"},
   "scenes":[{"id":1,"speaker":"verteller|henk|truus","emotion":"geschokt","text":"...",
              "background":"moestuin_nacht","cast":["henk"],"cast_emotion":{"henk":"geschokt"},
              "camera":"punch","prop":"(optioneel)","twist":"(laatste scène: true)","subtitle_y":"(optioneel)"}]}
  ```

## Captions (bij elke video)
- Schrijf `videos/video_NN/captions.md` met: YouTube Shorts (titel ≤100 tekens met `#shorts` + beschrijving),
  Instagram Reels (caption met regelafbrekingen) en TikTok (één korte regel + vast te pinnen reactie).
- Engels. Opbouw: hook-vraag (de twist als vraag) → 1–2 zinnen context → vraag aan de kijker
  (comment-bait, bv. "Team Henk or Team Truus?") → "Follow for Part N+1".
- Reeksnaam: **Village Feud**, genummerd: YouTube `Village Feud #N`, Reels `Part N`, TikTok `pt. N`.
- Hashtags: YouTube 3–5, Reels 6–10, TikTok 4–5. Vast: #animation #storytime #plottwist, aangevuld per onderwerp.
- Geen clickbait die de video niet waarmaakt; de caption verklapt de twist niet volledig.

## Post-klaar (automatisch na elke render → `output/post/video_NN/`)
- `video_NN.mp4`: H.264 High, 1080x1920, 30 fps, AAC 192k 48 kHz stereo, faststart,
  **audio -14 LUFS / -1 dBTP** (twee-pass loudnorm, de norm van TikTok/YouTube/Instagram).
- `cover.png`: schoon frame (geen ondertitels/kopregel) + grote titel (geel/rood, Luckiest Guy) + reekslabel.
  Script-velden: `"cover_time"` (seconden; standaard 1 s na de eerste transformatie), `"cover_text"`
  (standaard de headline), `"series"` (bv. "Village Feud #2"). Kies een frame dat het concept toont
  zonder de twist te verklappen; titel bovenin, label op y≈1540 (binnen de 3:4-uitsnede van het TikTok-raster).
- Captions als losse bestanden uit `captions.md` (codeblokken in vaste volgorde): `youtube_title.txt`,
  `youtube_description.txt`, `reels_caption.txt`, `tiktok_caption.txt`, `tiktok_pinned_comment.txt`.
- **Veilige zones** (UI van de apps): boven 0–200 px, onder vanaf y=1500, rechts vanaf x=940 (y 700–1500).
  Ondertitels max 800 px breed, y=1300 (twist/extreme close-up y=1400), kopregel y=300.
- Alleen post-map opnieuw (cover/captions aangepast): `python make_video.py videos/video_NN --from post`.

## Pipeline
```bash
./setup.sh                                  # eenmalig: pakketten + stemmodellen + Whisper
python make_video.py videos/video_01        # TTS -> Whisper -> tijdlijn -> render -> mp4 + 3 stills
python make_video.py videos/video_01 --from render    # alleen beeld opnieuw (na stijlwijziging)
python make_video.py videos/video_01 --from timeline  # na handmatig aanpassen van words.json
python make_video.py videos/video_01 --tts piper      # engine forceren (auto|edge|piper)
node renderer/preview.js videos/video_01/timeline.json /tmp/prev 30 200   # losse frames checken
```
| Stap | Bestand | Wat |
|---|---|---|
| 2 | `pipeline/tts.py` | edge-tts (primair), anders Piper lokaal → `audio/scene_NN.wav` (48 kHz, loudnorm) |
| 3 | `pipeline/transcribe.py` | faster-whisper small, woord-timestamps → `audio/words.json` (uitgelijnd op scripttekst) |
| 4 | `make_video.py` `build_timeline` | scènetijden, `voice.wav`, mond-envelop per frame → `timeline.json` |
| 4 | `renderer/*.js` + `render.js` | HTML/SVG-scènes, frame-voor-frame screenshots met Playwright (4 workers) |
| 5 | ffmpeg in `make_video.py` | x264 CRF 18 + stem + muziek (sidechain-ducking) → `output/video_NN.mp4` |
| 6 | `stills()` | 3 frames (hook, midden, twist) → `output/video_NN_stills/` |

## Werkafspraak
1. Gebruiker geeft onderwerp → schrijf script.json volgens de regels hierboven.
2. Draai `make_video.py`, controleer de log (Whisper-transcript, duur ≤ 45 s).
3. **Laat de 3 stills zien en vraag om feedback vóór je iets aanpast.**
4. Feedback over stijl/personages → aanpassen in componenten én in dit bestand vastleggen.

## Omgevingsnotities
- Alleen gratis tools: edge-tts, Piper, faster-whisper, Playwright/Chromium, ffmpeg, numpy, Fontsource-fonts (OFL).
- In de Claude-cloudomgeving is `speech.platform.bing.com` geblokkeerd (en de proxy doet geen WebSockets),
  dus daar valt edge-tts automatisch terug op Piper. Op een eigen computer werkt edge-tts gewoon.
- Hugging Face is in de cloudomgeving ook geblokkeerd: Piper-stemmen komen van de GitHub-releases van
  k2-fsa/sherpa-onnx, het Whisper-model via `setup.sh --whisper-npm-mirror` (CTranslate2-kopie van
  Whisper small op npm, sha256 gecontroleerd). Op een normale verbinding downloadt faster-whisper zelf het officiële model.
- `models/` staat niet in git (te groot); `./setup.sh` haalt alles opnieuw op.
- PyAV-versieconflict: faster-whisper krijgt audio als numpy-array (via ffmpeg), niet als bestandspad.

## Apart project: `fate-override/` (long-form YouTube, 16:9)
- Separate pipeline for the FATE OVERRIDE documentary channel (episode 001: "5 Robbers Who Practically Arrested Themselves").
  It has its own renderer, characters and audio; it does **not** use Henk/Truus or the Shorts rules above.
- One command: `python3 fate-override/scripts/produce.py episode-001` (see `fate-override/README.md`).
  Full render ≈ 3 h on 4 CPUs; masters (mp4/wav) are not in git.
- Audio mastering: loudnorm -14 LUFS + true-peak limiter at -3 dBTP (AAC adds ~1.5 dB overshoot).
