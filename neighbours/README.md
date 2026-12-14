# THE NEIGHBOURS (kanaal, sinds 12 dec 2026)

Engels, wereldwijd. 2D-cartoon. Absurde mini-verhalen: twee buren willen elkaar overtreffen in iets alledaags,
het escaleert, eindigt met een twist. Los van Dorpsdrama en Pepe Parche (eigen code in deze map).

## Vorm
Verteller vertelt het verhaal in de derde persoon (zoals bij story-shorts); Gary en Doug zeggen hun eigen korte zinnen ertussen.
Keywords van de verteller zijn geel, van Gary rood, van Doug blauw.

## Personages (vast, niet per aflevering aanpassen)
| id | Naam | Uiterlijk | Stem (Kokoro) |
|---|---|---|---|
| `narrator` | Verteller | niet in beeld; vertelt in de derde persoon, buren spreken alleen korte eigen zinnen | `am_michael` |
| `gary` | Gary | klein, rond, kaal, gember hoefijzerkrans + enorme snor, oranje Hawaii-shirt, cargoshort, witte sokken in sandalen. Luid, opschepperig | `am_fenrir` |
| `doug` | Doug | lang, dun, keurige bruine scheiding, navy pullover-vestje met ruitjes, wit hemd, kaki broek, instappers. Beleefd-zelfvoldaan | `bm_lewis` (0.95) |

Decor: twee huizen naast elkaar met een hek in het midden (links Gary: geel/rood, rommelig gazon; rechts Doug: mint/blauw, gemaaid).

## Maken
```bash
python neighbours/make.py neighbours/episodes/ep01               # stem -> timing -> tijdlijn -> beeld -> mix
python neighbours/make.py neighbours/episodes/ep01 --from render  # alleen beeld + mix opnieuw
```
Uitvoer: `neighbours/out/epNN/` (mp4 1080x1920 30 fps, -14 LUFS / -1 dBTP, cover.png, teksten).

## script.json
- `lines`: `{who, emo, text ("*woord*" = keyword), cam (wide|gary|doug|cord|medium|house), react {wie: emo}, pause, do [...]}`
- `do`-acties: `set` (key/value in de wereld), `cam`, `emo`, `reveal`, `unplug`, `music_stop`, `fx`; `at`: start|end|kwN, `dt`, `sound`, `shake`.
- `start_state`: begintoestand (bv. nacht, lampjes, emoties).
- `loops`: welke vragen open gaan en wanneer ze dicht gaan.

## Reeks 1 (ep02-ep21): voorwerpen + twists
- `python3 series1.py` schrijft `episodes/epNN/{script.json,captions.md}` uit één compacte opzet per aflevering.
  Vaste opbouw (11 regels): Doug heeft X → "Gary took that *personally*." → Gary's voorwerp groeit in 3 stappen →
  "But Doug just smiled. He knew something Gary *didn't*." → Dougs aanwijzing → twist → Gary's laatste zin.
- `start_state.layout: "props"`: personages iets naar binnen, voorwerpen naast de huizen (`renderer/props.js`).
  State: `g_prop`/`g_level` (Gary, groeit 1 → 1,85 → 3x), `d_prop`/`d_level` (Doug, klein en netjes), `snow`, `night`, `d_shade`.
- Twist-event `{"type":"twist","kind":...,"dur":s}`, kinds: soak, geyser, melt, collapse, deflate, flyaway, launch, pop,
  runaway, sink, bury, blast, crush, lobster, roll, birds (mode eat/splat), rain, domino.
- Cover: `"cover_line": 7, "cover_dt": 0.25` = wide shot net nadat het reuzenvoorwerp verschijnt.
- Alleen stemmen/tijdlijn: `python3 make.py episodes/epNN --to timeline`.

## Social-regels (sinds de herziening, voor elke aflevering)
- **Cold open:** `"cold_open": {"line": N, "force": {...}}` zet regel N (Gary's reuzenmoment) vooraan, met de toestand
  vastgezet op het hoogtepunt (`g_level: 3` of bij ep01 `gary_lights: 3`). Frame 1 toont meteen het concept.
  Daarna 0,4 s terugspoelen (VHS-strepen + ◀◀ + spoelgeluid) naar het begin van het verhaal.
- **Kort:** geen "Hm. Cute."-regel meer, pauzes 0,25 s, `"speed": 1.07`. Twist rond 75% van de video.
- **Loop:** laatste regel is altijd de verteller: "Gary took that *personally*." (`tail` 0,35 s). Die loopt naadloos over in
  de cold open, waar Gary alweer overdrijft. Geen voortgangsbalk (die verraadt waar de loop begint).
- **Postvolgorde:** `series1.POST_ORDER`; het deelnummer in de captions volgt de postvolgorde (zie `out/POSTPLAN.md`).
