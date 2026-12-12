# Kanaal 2: Pepe Parche (Spaans, 3D)

Lees dit vóór elke Pepe-video. Algemene pipeline, retentie-editing, captions- en post-regels staan in
`CLAUDE.md` en gelden hier ook; dit bestand beschrijft alleen wat anders is.

## Merk
- **Naam:** Pepe Parche · handle `@PepeParche` · slogan *"Lo arreglo yo."*
  (Dec 2026 gezocht: geen kanaal of creator met deze naam gevonden. Controleer de handle zelf bij aanmaken.)
- **Niche:** 3D-sitcomshorts over alledaagse problemen met absurde "geniale" oplossingen.
  Ragebait zit in de logica: de oplossing is lui/omslachtig/verspillend, de kijker ziet de echte oplossing
  meteen (bv. de afstandsbediening ligt gewoon naast hem) en móét reageren. Altijd met een twist die het erger maakt.
- **Waarom deze niche:** Spaanstalige Shorts met een terugkerend 3D-personage + absurde lifehacks zijn
  nauwelijks bezet (wel 2D/stock "life hacks" en Engelstalige 3D-kanalen). Groot publiek (LatAm + Spanje).
- **Taal:** neutraal Latijns-Amerikaans Spaans ("control remoto", geen vosotros/vos). Overleg met de gebruiker in het Nederlands.
- **Profielfoto:** `node renderer3d/avatar.js pepe pepe sluw output/pepe_parche/profielfoto.png`
  (Pepe op gele zonnestralen, 1080x1080, geschikt voor ronde uitsnede).
- **Reeks:** `Lo Arreglo Yo #N` (YouTube), `Parte N` (Reels), `pt. N` (TikTok).
  Captions in het Spaans; vaste hashtags `#animacion #humor #plottwist`, aangevuld per onderwerp.
  Comment-bait: "¿Genio o desastre?", "¿Equipo Pepe o Equipo Lola?".

## Formule per video (20–30 s)
1. Hook (verteller, `punch`): het probleem + een detail waar de kijker zich aan ergert.
2. Pepe: "¡Se acabó! Lo arreglo yo / tengo la solución perfecta."
3. De absurde oplossing in beeld (gag in `world.js`), Pepe trots ("¡Genio!").
4. Lola geeft de normale oplossing. Pepe wuift het weg en maakt het nog extremer.
5. Twist (verteller, `twist: true`): het loopt uit de hand. Bij voorkeur een callback naar een eerdere zin (loop).

## Personages (vast; `renderer3d/packs/pepe/characters.js`, nooit per video aanpassen)
| id | Naam | Uiterlijk | Stem Piper | Stem edge-tts |
|---|---|---|---|---|
| `verteller` | Narrador | niet in beeld | es_MX-claude-high, 0.9 | es-MX-JorgeNeural |
| `pepe` | Pepe Parche | klein en rond, kaal met donker zijhaar, borstelige wenkbrauwen, dun snorretje, grote neus, **wit pleister-kruis op zijn hoofd**, mosterdgeel hemdje, blauwe short, witte sokken in bruine sandalen, gereedschapsriem met ducttape en moersleutel. Lui, trots, denkt dat hij een genie is | **sinds video 6: es_MX-ald-medium** (Mexicaans, gekozen door de gebruiker als 'B2'): length 0.97, noise 0.9, noise_w 1.1, pitch 1.03, warm. Daarvoor es_ES-sharvard (Spanje) | es-MX-JorgeNeural +6Hz |
| `lola` | Lola | slank, grote donkerrode krullenbos, gouden oorringen, koraalrood topje, spijkerbroek, witte sneakers. Pepe's vrouw, nuchter, snel geïrriteerd (handen in de zij / wijsvinger) | es_ES-sharvard-medium (speaker 1 = F), 0.92 (sinds video 3; es_AR-daniela was onverstaanbaar bij 'llegó', 'helado') | es-MX-DaliaNeural |
| `rosa` | Rosa | slank, lang zwart haar met een roze bloem, geel zomerjurkje met witte ceintuur, rode schoentjes, wimpers, rode lippen. Pepe's grote liefde (`extras.js`, sinds video 5) | (nog niet gesproken) | - |
| `rafa` | Rafa | lang, brede schouders (V-vorm), glanzende zwarte kuif, sterke kaak, wit open overhemd met gouden kettinkje, donkerblauwe broek, stralende witte glimlach. De knappe rivaal (`extras.js`, sinds video 5) | (nog niet gesproken) | - |
- Eén TTS-engine per kanaal: in de cloud is dat Piper (edge-tts geblokkeerd). Blijf bij Piper, tenzij de gebruiker
  besluit alles opnieuw met edge-tts te doen.
- Pepe zit meestal op de bank: `"cast_pose": {"pepe": "sit"}`, `"cast_x": {"pepe": 0, "lola": 1.6}`.

## Decor en gags (`renderer3d/packs/pepe/world.js`)
- Woonkamer: perzik muren, petrolblauwe bank in het midden (x=0), salontafel, rood vloerkleed, raam links achter
  met het roze huis van de buren erachter, plafondventilator, staande lamp, plant, ducttape-"kunst".
- Gag per video met `"gag"` in script.json. Bestaand: `fan_remote` (scène `"fan": "attach"` = afstandsbediening aan
  de ventilator op het eerste keyword, `"fan": "max"` = turbo; event `crash` = touwtje knapt, door het raam).
- Nieuwe gag = nieuwe functie in `world.js`, aangestuurd vanuit scènevelden + `fx`-events.
- `"fx": [{"type": "crash|whirr|cam", "kw": 0, "dt": 1.4, "shot": "wide", "lead": 0.05, "hold": 2}]` in een scène:
  geluid op keyword + dt; `shot`/`hold` houdt de camera even in totaal zodat de gag goed te zien is.
- Geen vallende blaadjes binnen (`style.ambient: "none"`). Kopregel geel kader.

## Kanaalbeschrijvingen (Spaans)
YouTube:
```
¿Un problema? Pepe tiene la solución. La peor. 🔧

Pepe Parche no lee instrucciones, no llama a nadie y nunca se levanta del sofá. Cada problema de todos los días (el control remoto, la ropa, la cocina, el wifi…) lo arregla a su manera: con cinta, con ingenio y con un desastre garantizado. Lola, su esposa, ya no puede más.

🎬 Nuevos Shorts animados en 3D cada semana.
💬 ¿Genio o desastre? Tú decides en los comentarios.

Lo arreglo yo.
```
TikTok-bio (max 80):
```
Lo arreglo yo 🔧 Soluciones geniales. Bueno… casi. 🤦
```
Instagram-bio (max 150):
```
🔧 Lo arreglo yo.
Problemas de todos los días, soluciones absurdas.
Animación 3D · ¿Genio o desastre? 👇
```

## Sinds video 2
- Gag `tin`: blauw koekjesblik (eigen generiek ontwerp, géén merk), inhoud `hilos`/`galletas`, ducttape-etiket "COSTURA",
  deksel `open`: `kw0|start|slow|true`, `glow` = schatgloed. Vasthouden: `"hold": {"pepe": "tin"}`, Lola eet: `"hold": {"lola": "cookie"}`.
- `"background": "sala_noche"` = nacht (donker, maanlicht, alleen de lamp aan).
- Insert-shot: fx `{"type": "cam", "shot": "insert", "focus": "tin|label", "angle": "front|high|top", "at": "start", "hold": 1.5}`.
- Geluiden: `scratch` (plaatkras, met `"mute": true` stopt de muziek = onderbroken resultaat), `clink`, `crunch`, `sparkle`.
- Formule die werkt: herkenbare gedeelde ervaring uit de Spaanstalige wereld als hook → Pepe's plan → opbouw (nacht, gloed,
  sparkle) → plaatkras → twist die "verklaart" waarom iets overal zo is.
- **Vraag aan de kijker aan het eind (standaard sinds video 2):** `"cta": "¿Qué hay en|tu lata?|¡Comenta!"` in script.json
  (`|` = nieuwe regel). Geel blok + stuiterende pijl na de laatste zin; uitloop wordt dan 3,0 s. Kies een vraag over de kijker
  zelf of een vraag waar mensen het oneens over zijn (video 1 kreeg 0 reacties zonder vraag).

## Sinds video 3
- Gag `plastic`: scène met `"wrap": true` pakt bank, tafel, lamp en plant in op het eerste keyword (krimpt strak, `crinkle`).
  Koffievlek op de bank; `"cast_pose": {"pepe": "stuck"}` = vastgeplakt (probeert op te staan, `squelch`);
  `"age": {"pepe": "old"}` = witte baard + spinnenwebben; `"hold": {"lola": "icecream"}`.
- `"background": "sala_calor"` + `"hot": true` = hittegolf (oranje licht, zweetdruppels, trillende lucht, thermometer 40°). `jingle` = eigen ijscodeuntje.
- Lola heeft sinds video 3 de stem es_ES-sharvard F (video 2 is daarmee ook opnieuw gerenderd; video 1 staat al online met de oude stem).

## Sinds video 3 ("Cada mentira, un pelo"), formaat "En este pueblo..."
- Format: verteller opent met een absurde dorpsregel ("En este pueblo, cada mentira te arranca un pelo."),
  dan meteen het bewijs ("Por eso Pepe está calvo."), flashback, en een twist die de regel omdraait.
- Decor `pueblo` (`renderer3d/packs/pepe/pueblo.js`): plein met gekleurde gevels, kerk, jacaranda's, bankje
  (zithoogte 0,43), wapperend papel picado. Buiten = daglicht, woonkamer wordt verborgen.
- Haar-gag (`hair.js`): scène `"hair": "full"` = Pepe met kuif (7 plukken). Elk fx-event `pluck` laat één
  pluk wegvliegen; pleister zichtbaar zodra ≤ 2 plukken over. fx `wig` = Lola's pruik vliegt eraf (blijft weg).
- `"flashback": true` = sepia-filter; `"sticker": "Hace 20 años"` = papieren briefje linksboven.
- `"pause": s` = extra stilte na een zin (komische timing). Tempo nu `speech_tempo` 1.0 (video 1–2: 1.08).
- **Cold open (standaard vanaf video 3):** het eerste frame toont al het absurde moment, nooit een rustig shot.
  Video 3: Pepe met één lange haar (`"hair": "one"`, model.lone) roept "¡Yo nunca miento!" en de haar vliegt eraf
  na 1,2 s, dwarrelt daarna als een veertje omlaag. Pas dán legt de verteller de regel uit.
- Cover: `"cover_text"` met twee zinnen ("¡Cada mentira! ¡Un pelo!") = twee regels groot (geel/rood), leesbaarder dan de headline.
- Analytics video 1 (28 dgn): 38% bleef kijken (hook = zwakke punt), maar gem. 16 van 21 s gekeken (verhaal werkt).

## Sinds video 4: trend-video's op de beat ("mode": "trend")
- Na-maken van een virale trend met Pepe en Lola. Geen stem: scènes duren `"bars"` maten op `"bpm"` (tel 1 op t=0).
  `"rap": [van, tot]` = mond beweegt op zestienden (playback), `"pops": [[tel, "WOORD"]]` = eigen tekst in beeld,
  `"fx": [{"type": "...", "beat": n, "mute": true}]`. Muziek `"mood": "dembow"` = eigen rechtenvrije beat (118 BPM).
- **Het originele nummer zit NIET in onze video** (auteursrecht, en Content ID zou hem claimen/dempen). De gebruiker zet het
  in de app eronder (TikTok/Reels/Shorts-geluidsbibliotheek): daarvoor `output/post/<id>/<id>_sin_musica.mp4` (alleen SFX).
  Ook geen songteksten in beeld of in de captions.
- Decor `club` (`club.js`): rode club-ingang "LA RUMBA", loper, gouden paaltjes, 4 bodyguards, publiek met telefoons.
  `"stage": push|meet|party|end`, `"cams": [[tel, "pov|ots|pepe|pepe_close|low|two|wide|guard|final"]]`,
  `"dance": {"pepe": "cool|rap|dance|shades", "lola": "push|hype|dance"}`, `"outfit": {"pepe": "star"}` (zonnebril + ketting),
  `"hold": {"lola": "speaker"}` (speaker + telefoon). Personages zelf ongewijzigd (alleen `parts` blootgesteld voor dansen).
- **Herkenbaarheid van een trend** (video 4): kopieer de *compositie* en de *bewegingsvolgorde* van het origineel, niet alleen de sfeer.
  Origineel = één doorlopend handheld-shot achter de schouder van de fan (`"cams": [[0, "fan_ots"]]`), artiest op een trede
  (stage `main`), bodyguards erachter op de trap. Pepe-modus `"bulin"` doet de 7 bewegingen op volgorde per 4 tellen:
  rappen met open hand → naar de telefoon buigen → hand op het hoofd → lachend wijzen → schouders ("dame hombro") →
  opzij naar het oor → lachen met hand op de schouder. Lola-modi `fan_push` / `fan` (`"hold": {"lola": "fan"}`: telefoon met
  scherm naar de camera, speaker laag). Eind: stage `exit` = ster loopt weg, fan draait zich om naar de camera (`end_lola`).
  `"filmer": [van, tot]` = iemand uit het publiek houdt een telefoon omhoog. `"outfit": {"pepe": "star"}` = zonnebril, ketting, roze mesh-overhemd.

## Sinds video 5: stil verhaal ("Todo por ella", sound "Golden Brown" in de app)
- `"mode": "trend"` + `"silent": true` + `"bpm": 60` (dan is 1 tel = 1 seconde) en per scène `"secs"` i.p.v. `"bars"`.
  Geen beat, geen SFX: `output/post/<id>/<id>.mp4` heeft een stil audiospoor, de gebruiker zet de sound er in de app onder.
- Nieuwe personages Rosa en Rafa (zie tabel). Emotie `verliefd` (grote pupillen, zachte glimlach, zwevende hartjes) voor iedereen.
- Decor `campo` (`campo.js`): bloemenveld met honderden bloemen, heuvels, boom, hek, een steen (x 1,2) en modderplas (x 1,9);
  het pad (z −0,45…1,0) is vrij om over te lopen. `"background": "pueblo_tarde"` = dorpsplein in de schemering (paarse lucht).
- Verhaalacties in `story.js` (scènevelden, tijden in s vanaf het begin van de scène):
  `"pos": {"pepe": [x, z, rotY]}`, `"walk": {"pepe": {"from", "to", "t": [a, b], "tired", "face"}}`,
  `"acts": [{"who", "do": "pick|show|fall|wind|freeze|slump", "t": [a, b], "tired", "drop"}]`,
  `"bouquet": {"pepe": {"n": [van, tot], "per": 3, "state": "scatter|wind|wilt", "at": t}, "rafa": {"big": true}}`,
  `"dirty": true` (modder), `"thought": true` (denkwolkje met Rosa), `"raincloud": true`, `"wind": t`, `"dust": t`,
  `"emo_at": {"pepe": [[t, "geschokt"]]}` (emotie wisselt binnen de scène), `"sticker": "Intento 1"`.
- Camera's: `"cams": [[t, "close|med|wide|low|pull|track|side|high|ots|two", {"ang": -0.5, "at": "rosa", "a": .., "b": ..}]]`.
  close/med/wide/low/pull staan vóór het personage; `ang` draait de camera om hem heen (nodig als hij van de camera
  wegkijkt: anders zie je zijn achterhoofd, of staat de camera in een boom). `two` kiest zelf een afstand waarop beide passen.
- Les: in 9:16 is profiel = "achterkant" (Pepe's zijhaar en achterhoofd domineren). Reactieshots altijd ≤ 30° van voren.

## Publiek en postschema (YouTube-analytics, december 2026)
- Landen: Mexico 40%, Argentinië 14%, Peru 10%. Leeftijd: 25–34 = 42%, 35–44 = 30%, 18–24 = 17%. Man/vrouw 49/50.
  Schrijf dus voor volwassenen in Latijns-Amerika (Mexicaans Spaans; relatie-/huishoudhumor werkt), niet voor kinderen.
- Best bekeken tot nu toe: het koekjesblik met naaigerei (2,0K) en de afstandsbediening (1,9K): herkenbare situatie uit het huishouden + nieuwsgierige vraag in de kopregel.
- **Vanaf 9 december: 2 video's per dag.** Ingepland voor Mexico-Stad (UTC−6, geen zomertijd):
  12:30 CDMX (lunchpauze; 19:30 NL in de winter) en 19:30 CDMX (avond; 02:30 NL, dus inplannen in YouTube Studio / TikTok Studio).
  Vanaf eind maart (zomertijd NL) wordt het 20:30 en 03:30 NL.

## Retentie-regels (vanaf video 6, verplicht bij elk script)
1. **Frame 1 = het spannendste moment** (cold open met de climax of een schreeuw), nooit een intro. Daarna "X tiempo antes".
2. **Open lus binnen 2 s**: een vraag die pas op het eind beantwoord wordt (kopregel = die vraag).
3. **Elke 3–5 s een nieuwe kleine lus** (nieuwe verdachte, nieuw plan, nieuw probleem) zodat er altijd iets onbeantwoord is.
4. **15–25 s.** Elke zin max ~8 woorden, geen opvulling. Schrappen tot het pijn doet.
5. **Laatste zin loopt naadloos over in de eerste** (Shorts telt herhalingen): eind van #8 "estaba buenísimo" → begin "¡¿Quién se comió el último tamal?!".
6. **Inzet die iedereen kent**: geld, eten, liefde, schoonmoeder, december. Herkenning > absurditeit.
7. **Callbacks naar eerdere video's** (de naailatrommel, de afstandsbediening): vaste kijkers voelen zich slim, nieuwe kijkers gaan terugkijken.
8. **Eindig met iets waar mensen over gaan ruziën** in de reacties (wie was het, team Pepe of Lola).

## Sinds video 6: stem en props
- Pepe praat Mexicaans (es_MX-ald, zie tabel). Lola blijft es_ES-sharvard (geen gratis Mexicaanse vrouwenstem in Piper).
  Nieuwe stem `ia` (slimme speaker): es_MX-claude, pitch 1.18, `robot` (telefoonband + metalen echo).
- TTS maakt per zin meerdere takes (`"takes"`, standaard 4 bij expressieve stemmen) en kiest de take die Whisper het best verstaat.
  Opties per stem: `noise_scale`, `noise_w`, `sentence_silence`, `warm`, `robot`.
- Props (`props.js`): `"hold": {"pepe": "gift"}` + `"gift": {"open": "kw0"}` (cadeau met de verloren afstandsbediening),
  `"set_prop": "tamal_plate"`, `"set_prop": "ia_speaker"` (ring licht op als `ia` praat). Blik: `"tin": {"contents": "billetes"}`.
- SFX: `burp`, `cash`.

## Sinds video 10: brainrot-lijn (doelgroep 12–17)
- **Lengte Pepe Parche:** max 60 s (`max_seconds` in `channel/pepe_parche.json`; Dorpsdrama blijft 45 s).
- **Doelgroep:** 12–17 (Roblox-generatie), níet jonger dan 13: dan moet YouTube "Gemaakt voor kinderen" aan en gaan reacties/meldingen uit.
  Eén van de twee dagelijkse video's wordt een brainrot/gamevideo, de andere blijft het gewone formaat (testen via de statistieken).
- **Regels:** eigen figuurtjes en eigen spelparodieën; geen namen, logo's of geluiden van bestaande spellen of bestaande brainrot-figuren.
  Kort (±15 s), snel tempo, absurde naam als hook, eindigen met een vraag ("¿Cuál es tu brainrot favorito?").
- **Tamalini Tamalón** (`props.js`): tamal met sneakers, gouden ketting, grijns. Vast figuurtje van het kanaal, niet per video aanpassen.
  `"tamalini": {"at": "table"}` | `{"hold": "pepe", "grab": t}` | `{"pos": [x,z,rotY], "y": 0.08, "walk": {...}}` (rent met trappelende beentjes).
- **Spelkaartje** boven Tamalini: `"card": {"name", "rarity", "cash", "t", "swap": {"kw": 0, "rarity": "COMÚN", "cash": "$1/s"}}`
  (regenboog bij SECRETO, grijs na de wissel, "+$" die opstijgen). Alleen zichtbaar als Tamalini goed in beeld is.
- **Basis-gags:** `"lasers": true` (rode lasers om de salontafel), `"alarm": t` (rood knipperen + `fx` `alarm`),
  `"base": {"pos": [x,z]}` (plateau "BASE DE PEPE" op het plein). Camera `"prop"` in `cams` = op Tamalini (`d`, `y`, `dx`).
- `walk` met `"run": true` = rennen (sneller, voorover). Nieuwe geluiden: `alarm`, `wahwah`.
- **Uitspraak:** `brainrot` → "breinrot" (`pronunciation`). Een keyword met leestekens: zet de sterretjes eromheen (`*¡ahora!*`).
- **Posttijd:** maakt niet uit (gebruikerseis sinds 11 dec 2026): ochtend, middag, avond en dag van de week doen er niet toe. Geen posttijden meer adviseren.

## What-If Story Engine (`/nieuwe-short`)
- Werkwijze voor nieuwe video's: lengte/doelgroep → 5 "¿Y si…?"-ideeën → plan + akkoord → script + render → uploadpakket. Eén vraag per stap.
- Formaat "¿Y si…?": één magische regel draagt de hele video (bewezen met video 3 "Cada mentira, un pelo"). Hook, escalatie, twist.
- Blijft altijd: onze 3D-Pepe, Spaanse stem, eigen render (geen externe AI-videotools, geen ander Pepe-uiterlijk).

## Sinds video 11: "¿Y si…?"-reeks (verteller vertelt, Pepe zwijgt)
- Opbouw: "Imagina que…" (hook) → El primer día / Al segundo día / Al tercer día… (elke dag een nieuw probleem, nieuwe personages) → twist → vraag aan de kijker. ±45–55 s.
- **Uitspraak:** "Día uno." aan het begin van een zin wordt slecht uitgesproken; gebruik "El primer día, …" / "Al tercer día, …".
  Vermijd ook "¿Dejarías…?" en "un día invisible" (onduidelijk); test twijfelzinnen met Piper + `_clarity`.
- Nieuwe scènevelden (`props.js`): `held` (voorwerp in de hand dat op tijd/keyword wisselt met een poef: remote, phone, tamal, bills, leaves;
  tijden mogen `"kw1"` zijn), `ghost` (half doorzichtige Pepe), `labels` (tekst in beeld boven iemand of op een plek),
  `money_trees` / `money_rain` (plein). `thought_text` = tekst in het gedachtewolkje (regels met `|`). Acts: `wave`, `shrug`, `hug`.
- Stickers "Día N" linksboven; niet in een scène met het kaartje van Tamalini (overlapt).

## Sinds video 11: afspeelsnelheid 1,25x
- Gebruiker wil de ¿Y si…?-video's "iets te snel": `"speed": 1.25` in script.json.
- Alleen de post-video (`output/post/<id>/<id>.mp4`) wordt versneld (beeld + stem/muziek via atempo, toonhoogte gelijk,
  opnieuw -14 LUFS). `output/<id>.mp4` blijft op normale snelheid. Na wijziging: `--from post` (geen nieuwe render).
- max_seconds (60) geldt voor de ruwe tijdlijn, dus bij 1,25x is de eindvideo max 48 s.

## Sinds video 16: "Pepe Learns English" (Engels, voor Engelstaligen + Latino's)
- `"channel": "pepe_english"` → `channel/pepe_english.json`: zelfde pack/personages, maar taal `en` (Whisper),
  verteller `en_US-ryan-high`. Nieuwe stemmen: `examiner` + `officer` (en_GB-northern, lagere pitch), `peggy` (en_US-kristin),
  `app` (kristin + robot-filter, buiten beeld), `voz_mx` (alleen stem, es_MX-claude: iemand die ineens Mexicaans blijkt).
- **Pepe en Lola spreken Engels met Mexicaans accent**: hun Spaanse stem + scèneveld `"say"` = fonetische Spaanse spelling
  (alleen voor TTS, ondertitels tonen `text`). Voorbeelden die werken: "Ai am véri embárrast", "Iés! Ai diclér! Ai lav dis guúman!",
  "Uát fáaader" (NIET "Uat fáder": klonk als "What the f***"), Lola: "Pépe, dís is nat ínglich."
  Test elke nieuwe zin met Whisper; zwakke scènes los opnieuw met `gen/redo.py`-aanpak (max 12 takes, stop bij ≥90%).
- `"voice": "<id>"` in een scène = andere stem dan de spreker (mond beweegt bij de spreker).
- Nieuwe bijrollen (`extras2.js`): `examiner` (Mr. Brown), `officer` (Officer Jones), `peggy` (serveerster).
- Nieuwe decors (`usa.js`): `escuela` (examenlokaal), `aeropuerto` (aankomsthal + douanebalie), `diner`.
  Koffer met 40 tamales: scène `"suitcase": "closed|open"` (open op kw0, `suitcase_at`, `suitcase_pos`).
- Labels (`labels`) krimpen en schuiven nu zelf zodat lange tekst altijd in beeld past.
- Formule: verteller-hook → Pepe's foute Engels (letterlijke vertaling / valse vriend) met label "SPAANS = BETEKENIS" →
  reactie → twist → vraag. Captions Engels met één Spaanse regel tussen haakjes. Reeks `Pepe Learns English #N`.

## Sinds 11 dec 2026: Kokoro-stemmen voor "Pepe Learns English"
- Gebruiker vond Pepe's Piper-stem te robotachtig en koos **Kokoro** (open source, `models/kokoro`, via `./setup.sh`).
- In `channel/pepe_english.json` heeft elk personage een `"kokoro"`-stem; die heeft voorrang op edge-tts en Piper
  (één engine per reeks). Kokoro is deterministisch: geen meerdere takes, een zwakke zin los herschrijven.
- Stemmen: verteller `am_michael` (en-us) · **Pepe `em_alex` (lang `es`) + `say` = Engels met Mexicaans accent (gekozen: optie B)** ·
  Lola `ef_dora` (es) · examinator `bm_george` (en-gb) · douanier `am_onyx` · Peggy `af_heart` · app `af_nicole` + robot ·
  `voz_mx` `em_santa` (es) · Rosa `ef_dora` · Rafa `em_santa`.
- Korte uitroepjes worden slecht verstaan; zet er een woord bij ("What father, Lola!" i.p.v. "What father!").
- Spaanse video's (`pepe_parche`) gebruiken nog Piper; vraag de gebruiker voordat die ook naar Kokoro gaan.

## Sinds 11 dec 2026: upgrade beeld/geluid + clickbait-thumbnails
- **Lipsync:** Rhubarb Lip Sync (MIT, `models/rhubarb`, via `setup.sh`) maakt per frame een mondvorm (A–H, X) →
  `timeline.json` `"visemes"`; `buildFace` toont die mondvormen (tanden/tong). Zonder Rhubarb: oude mond-envelop.
- **Toon-contouren:** OutlineEffect (three.js addon) om alles; uitzetten met `style.outline: false`.
- **Animatie:** handheld-camera (sterker in close-ups), spreker veert (squash & stretch) op elk keyword.
- **Sfeergeluid per decor** (`pipeline/sfx.py` → `ambience_track`): diner (geroezemoes + bestek), aeropuerto (hal + gong),
  escuela (klas + klok), pueblo (wind + vogeltjes), sala_noche (krekels), anders zachte kamertoon. Uit: `style.ambience: false`.
- **Clickbait-thumbnail:** script-veld `"thumb"`: `time`, `zoom {x,y,s}`, `text` (1–3 korte regels), `text_y`,
  `circle {x,y,r,ry}`, `arrow {x,y,angle,s}` (punt op x,y), `no_labels`. Coördinaten in het eindbeeld (na zoom).
  Regel: nieuwsgierig makend maar **waar** (de video moet het waarmaken).

## VASTE REGEL (sinds 11 dec 2026): format dat kijkers in 1 seconde begrijpen
Gebruikerswens: elke nieuwe video heeft een format dat je **in 1 seconde** snapt, ook zonder geluid.
- **Frame 1 = het hele concept.** Geen opbouw ("Pepe vond een trucje…"), meteen de situatie.
- **Kopregel max. 4–5 woorden**, zelfde sjabloon elke aflevering (herkenbare reeks).
- **Beeld vertelt het, niet de verteller:** het contrast/de grap is zichtbaar zonder tekst te lezen.
- **Werkt met geluid uit:** tekst in beeld draagt het verhaal.
- Eén premisse per video, einde loopt terug naar het begin (loop).
- Thumbnail = hetzelfde beeld als frame 1.

### Gekozen format: "MÉXICO vs USA" (split-screen)
- Scherm horizontaal in tweeën: **boven MÉXICO, onder USA**, groot label in elke helft. Kopregel = de situatie
  (bv. "PARTY AT 8PM", "1 TAMAL", "AHORITA").
- Dezelfde situatie twee keer naast elkaar, telkens om de beurt een beat (boven → onder → boven…), eindigt met een punchline.
- Tweetalig begrijpelijk: weinig dialoog, korte woorden, tekst in beeld in het Engels én Spaans waar nodig.
- Reeks: **Mexico vs USA #N**. Geen vlaggen of logo's: alleen tekstlabels en kleuren (groen-wit-rood vs blauw-rood als kleurvlak).

### DE TWEE VRAGEN (belangrijkste regel, gebruikerseis)
Kijker ziet de eerste frames **zonder geluid** en moet op allebei "ja" kunnen zeggen:
1. **What is going on?** (wat gebeurt hier?)
2. **Why is it strange?** (wat is hier raar/onmogelijk/overdreven?)
Eén "nee" = slechte video: idee schrappen. "Raar" moet je **zien** (overdreven, onmogelijk, verkeerde schaal,
verkeerde plek), niet horen of lezen. Iets dat alleen herkenbaar of normaal is (gewoon een slipper, gewoon een taart) is niet raar.

### Het gekste moment eerst (gebruikerseis)
Het **gekste moment van het verhaal staat aan het begin** van de video (frame 1 = dat moment, midden in de actie).
Opbouw: 1) gekste moment (1–2 s, beantwoordt de twee vragen) → 2) snelle terugspoel-wipe + "how?" / "¿cómo?"
→ 3) escalatie ernaartoe → 4) het gekste moment komt terug (loop naar het begin) **of** wordt nog overtroffen
door een laatste twist. Nooit het beste bewaren voor het eind: wie het begin niet raar vindt, is al weg.

### Ideetoets (vóór elk script, alle 5 moeten "ja" zijn; anders idee schrappen)
De eerste ~1000 kijkers beslissen of een Short verder gaat (wegswipen in de eerste seconde, % bekeken, herhalingen, delen).
1. **1 seconde, eerste frame, zonder geluid:** zie je aan het allereerste frame waar het over gaat en wat het is?
   Zo niet: idee is **klaar** (schrappen, niet repareren met tekst of verteller). Frame 1 = de kern al in beeld,
   midden in de actie (de chancla vliegt al, de taart staat al voor zijn gezicht), nooit een opbouw of een leeg decor.
   Test: maak eerst alleen frame 1 en beoordeel dat zonder context, pas daarna het hele script.
2. **Open lus:** is er een vraag die pas aan het eind beantwoord wordt? (Snappen ≠ uitgekeken: anders swipen ze omdat ze het al weten.)
3. **Escalatie:** wordt elke beat erger/groter dan de vorige (geen herhaling op hetzelfde niveau)?
4. **Onverwachte laatste beat** (twist) in de laatste 2 s, en het einde loopt terug naar het begin.
5. **Herkenbaar/deelbaar:** zou iemand het naar een vriend/familielid sturen ("dit is mijn moeder")?
Geen idee herhalen dat al een video was.

### Lengte (gebruikerseis): zo lang als het verhaal nodig heeft, geen seconde langer
- Geen streeflengte. Elke scène/zin die het verhaal niet vooruit helpt: schrappen.
- Geen afsluitende vraag-scène ("¿Y tú…?", "What would you…?") in de video: die vraag gaat in de caption/vastgepinde reactie.
- Geen uitloop na de punchline: `"tail"` kort (± 0,4 s), geen lege pauzes, geen intro/verteller-opbouw.
- De 45 s-grens van de pipeline blijft alleen een technisch maximum, geen doel.
- **Anything extra kills retention and your chances of going viral.** Alles wat niet nodig is voor het verhaal (intro, uitleg, slotvraag, uitloop, herhaling) eruit.

## VASTE REGEL (sinds 12 dec 2026): edit, animatie en stem kloppen met elkaar, geen onnodige beweging
Gebruikerseis: montagestijl, animatie en stem horen bij elkaar; elke beweging heeft een reden.
Aan via `"style": {"motion": "motivated"}` in `channel/pepe_parche.json` en `pepe_english.json`:
- **Camera:** statief (geen handheld-drift), geen zoom-tik op elk keyword, geen zijwaartse verschuiving per shot.
  Schudden alleen bij een echte klap (impact/crash/poof/sting). Punch-in alleen op de hook en de twist.
- **Cuts:** alleen na een zin/komma, minstens 2 s uit elkaar, en alleen naar een reactie (luisteraar met een emotie)
  en terug naar de spreker. Geen willekeurige close→wide→medium-wissels meer.
- **Overgangen:** whoosh + witte flits alleen als de plek verandert; zelfde decor = gewone cut.
- **Personage volgt de stem:** hoofd beweegt mee met hoe luid de stem is (niet een vaste wiebel);
  veren op een keyword alleen bij een uitroep ("!") of een boze/geschokte zin.
- **Ondertitels:** keyword-kleur en pop-in blijven, het trillen is weg.
- Emotie-FX en emotiehoudingen blijven: die hebben een reden (de emotie in stem en script).
- Script schrijven: kies de emotie die je in de stem hoort; zet `*keyword*` alleen op woorden die de stem ook benadrukt.

## Mexico vs USA: techniek (sinds pepe_22, Engels kanaal `pepe_english`)
- **Split-screen in script.json:** per scène `"split": {"top": {...}, "bottom": {...}}`. Elke helft is een halve scène met
  eigen `background`, `cast`, `cast_emotion`, `hold`, `layers`, `snow`, `label` (bv. `["MEXICO","59°F"]`), optioneel
  `label_color`, `cam_d`, `cam_y`. Tekst/stem/`speaker` horen bij de scène; de spreker staat in één helft.
  Renderer: twee keer tekenen per frame (viewport/scissor), vaste kadrering per helft, rustige push-in alleen in de
  helft van wie praat. Ondertitel in de helft van de spreker (boven y=660, onder y=1420). Witte scheidingslijn,
  labels links bij de naad, rode "VS"-badge in het midden. Geen vlaggen.
- Een scène zonder `split` (bv. de twist) is gewoon schermvullend.
- **Decor `usa_nieve`:** besneeuwde voortuin (houten huis, wit hekje, dennen, sneeuwpop), vallende sneeuw; `"snow": "heavy"` = meer.
- **`"layers": {"pepe": n}`** of `[van, naar, "kw0"]`: winterjassen over elkaar (elke jas een kleur, muts + sjaal),
  nieuwe jas ploft erover op het keyword. Armen om zichzelf heen + bibberen (kou = reden voor de beweging).
- **Transformatie `pepe_ice`:** Pepe (3 jassen) bevroren in een ijsblok.
- **Brad** (Amerikaanse buurman, vast bijpersonage): groot, rozig verbrand, blond flat-top, wit hemdje, rode zwembroek,
  slippers, zonnebril op het voorhoofd. Altijd ontspannen. Kokoro `am_puck`. `"hold": {"brad": "icecream"}`.
- pepe_22 = Mexico vs USA #1 (kou): 7,1 s, Pepe 4→6→8 jassen bij 59°F, Brad ijsje bij 5°F, twist: Chicago = ijsblok.

## Tempo en verbinding (gebruikersfeedback op pepe_22 v1, 12 dec 2026)
"Mensen moeten gelijk zien waar de video over gaat, het gaat iets te snel, ik voel nog geen verbinding." Daarom:
- **Geen versnelling** (`speed` weg, 1.0) bij dit format. Na elke zin `"pause": 0.5–0.6` zodat het beeld (nieuwe jas, reactie) kan landen.
- **`"lead_in": 0.6`** (script): eerst even kijken; frame 1 legt het uit (grote labels), dan pas de eerste zin.
- **Het kernidee groot in beeld:** de temperaturen zijn het grootste op het scherm (label 104 px), niet de kopregel.
- **Gezicht altijd zichtbaar:** geen kostuum/prop over het gezicht; verbinding = ogen en uitdrukking kunnen lezen.
- **Herkenbaar menselijk moment:** iemand die zorgt/zeurt (Lola: "One more jacket!"), en één emotioneel moment met
  push-in op het gezicht (`"push": 0.3` in de helft) voordat de twist komt.
- Ondertitels boven in het split-screen staan rechts naast het label (y 830), niet over de gezichten.

## VASTE REGEL (12 dec 2026): open en close loops in elk verhaal (gebruikerseis: "anders gaat het niet viraal")
Een open loop = een vraag die de kijker in zijn hoofd krijgt en die pas later beantwoord wordt. Een close loop = het antwoord.
Regels:
- **Frame 1 opent de grote loop (A)** met het gekste moment zonder uitleg (bv. Pepe in een ijsblok + "How did this happen?").
- **Daarna terug in de tijd** (`"rewind": "3 DAYS EARLIER"` in de scène: terugspoel-strepen + tijdlabel).
- **Kleine loops tussendoor (B, C…)**: elke 3–5 s een nieuwe vraag openen vóór de vorige dicht gaat
  (wat doet Pepe bij 59 graden? → jassen; gaat hij naar Brad? → ...). Nooit een moment zonder open vraag.
- **Close loops met escalatie**: elk antwoord is groter/erger dan verwacht.
- **Laatste beat sluit loop A** (zo werd hij een ijsblok) en **het eindbeeld = het beginbeeld**: de video loopt naadloos rond.
- Titel/caption herhalen loop A als vraag ("How did Pepe turn into an ICE CUBE?"), zonder het antwoord te verklappen.
- Schrijf per script de loops op in `topic` (A open/dicht, B open/dicht, ...) en check: is er op elk moment één open?
