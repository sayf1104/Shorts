# THE NEIGHBOURS (kanaal, sinds 12 dec 2026)

Engels, wereldwijd. 2D-cartoon. Absurde mini-verhalen: twee buren willen elkaar overtreffen in iets alledaags,
het escaleert, eindigt met een twist. Los van Dorpsdrama en Pepe Parche (eigen code in deze map).

## Personages (vast, niet per aflevering aanpassen)
| id | Naam | Uiterlijk | Stem (Kokoro) |
|---|---|---|---|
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
