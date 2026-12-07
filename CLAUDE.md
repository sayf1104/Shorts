# CLAUDE.md: Shorts-studio (meerdere kanalen)

Jij (Claude) bent de videoproducent van deze studio. Eén pipeline, meerdere kanalen.
**Lees vóór elke video de CLAUDE.md van het kanaal** en houd die bij als de gebruiker iets verandert.
Overleg met de gebruiker gaat in het Nederlands; de video's zelf zijn Engels.

| Kanaal | Map | Stijl | Geheugen |
|---|---|---|---|
| **Dorpsdrama** (Village Feud) | `channels/dorpsdrama/` | 2D-cartoon / 3D-toylook, vaste personages Henk en Truus | `channels/dorpsdrama/CLAUDE.md` |
| **BeyondTheWings** | `channels/beyondthewings/` | faceless luchtvaartdocumentaire, echte footage, studio met dashboard | `channels/beyondthewings/CLAUDE.md` |

Weet je niet voor welk kanaal een onderwerp is? Vraag het.

**BeyondTheWings werkt met de studio** (`studio/`, Python): projectmappen `channels/beyondthewings/projects/BTW-NNNN-*`,
research met bronnen, QC, en goedgekeurde video's in `output/ready-to-upload/`. Start met **`/make-short`**
(`.claude/skills/make-short/SKILL.md`) of het dashboard (`python -m studio dashboard`). Tests: `python -m pytest -q tests`.

## Structuur
```
channels/<kanaal>/channel.json          stijl, stemmen, renderer, uitspraak (bron van waarheid)
channels/<kanaal>/CLAUDE.md             afspraken van dat kanaal
channels/<kanaal>/videos/<id>/          script.json, captions.md, audio/, timeline.json
output/<kanaal>/<id>.mp4                eindvideo  (+ <id>_stills/, post/<id>/ = upload-klaar)
footage_cache/                          gedownloade bronfootage (niet in git)
models/                                 stem- en Whisper-modellen (niet in git; ./setup.sh)
```
De pipeline vindt het kanaal door vanaf de videomap omhoog te zoeken naar `channel.json` (`pipeline/channel.py`).
Nieuw kanaal = nieuwe map onder `channels/` met `channel.json` + `CLAUDE.md`, en een regel in de tabel hierboven.

## Pipeline (gedeeld)
```bash
./setup.sh --whisper-npm-mirror                          # eenmalig (in de cloud met de npm-mirror voor Whisper)
python make_video.py channels/<kanaal>/videos/<id>       # TTS -> Whisper -> tijdlijn -> render -> mp4 + stills + post
python make_video.py <videomap> --from timeline|render|post
python make_video.py <videomap> --tts auto|edge|piper|kokoro
```
| Stap | Bestand | Wat |
|---|---|---|
| 2 | `pipeline/tts.py` | stem per scène. Engine per kanaal (`tts_engine` in channel.json): edge-tts→Piper, of Kokoro |
| 3 | `pipeline/transcribe.py` | faster-whisper small, woord-timings (spelling altijd uit het script) |
| 4 | `make_video.py build_timeline` | scènetijden, J-cuts, events (whoosh/hit/pop/riser/sting) → `timeline.json` |
| 4 | renderer | `renderer/` (2D), `renderer3d/` (3D) of `renderer/documentary.*` (overlay op footage) |
| 4 | `pipeline/footage.py` | alleen documentaire: shots knippen, 9:16, grade, push-ins → `base.mp4` + `ambience.wav` |
| 5 | ffmpeg | mix (muziek + ambience ducken onder de stem), -14 LUFS / -1 dBTP, H.264 High + AAC 192k |
| 6 | `stills()` + `make_post()` | 3 stills, cover, captions als losse bestanden (+ `credits.txt` bij footage) |

Gedeelde regels: 1080x1920, 30 fps, max 45 s (BeyondTheWings: 35–50 s), J-cut 0,07 s, 0,10 s tussen scènes, `*keyword*` in het script,
`"twist": true` op de laatste scène. Werkafspraak: script → render → **3 stills laten zien en om feedback vragen
vóór je iets aanpast** → feedback over stijl vastleggen in de CLAUDE.md van het kanaal.

## Omgevingsnotities
- Alleen gratis tools: edge-tts, Piper, Kokoro (Apache-2.0), faster-whisper, Playwright/Chromium, ffmpeg, numpy,
  Fontsource-fonts (OFL). Footage: NASA (publiek domein), Wikimedia Commons (licentie per bestand), Pexels (gratis licentie).
- Cloudomgeving "Shorts" laat naast pakketregisters alleen deze beeldbronnen toe: images-api.nasa.gov,
  images-assets.nasa.gov, commons.wikimedia.org, upload.wikimedia.org, api/videos/images.pexels.com, pixabay.com, cdn.pixabay.com.
- `speech.platform.bing.com` is in de cloud geblokkeerd (en de proxy doet geen WebSockets): edge-tts valt daar terug op Piper.
  Kokoro draait lokaal en klinkt overal hetzelfde.
- Hugging Face is in de cloud geblokkeerd: Piper-stemmen komen van de GitHub-releases van k2-fsa/sherpa-onnx, Kokoro van
  de GitHub-releases van thewh1teagle/kokoro-onnx, Whisper via `setup.sh --whisper-npm-mirror` (sha256 gecontroleerd).
- Wikimedia Commons geeft op het gedeelde cloud-IP soms een rate limit ("too many requests"): later opnieuw proberen.
- Pexels vraagt een gratis API-sleutel: `PEXELS_API_KEY` als omgevingsvariabele op je eigen computer, of in de cloud als
  netwerksecret op api.pexels.com (header `Authorization`, zonder voorvoegsel) in de instellingen van de omgeving.
  Pixabay is (nog) niet ingebouwd: die API wil de sleutel in de URL, en dat kan de proxy niet invullen.
- PyAV-versieconflict: faster-whisper krijgt audio als numpy-array (via ffmpeg), niet als bestandspad.
