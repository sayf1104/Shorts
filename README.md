# BeyondTheWings Studio

*"There's more to aviation than meets the eye."*

Een lokale studio die complete YouTube Shorts over luchtvaart maakt: van onderwerp tot een goedgekeurde MP4
met ondertitels, stem, muziek, cover, titel, beschrijving en bronnen.

**Kosten: €0.** Alles draait op je eigen computer met gratis software:
- Kokoro-stem, Whisper en FFmpeg;
- beeld van NASA (publiek domein).

Er zit niets betaalds in. Betaalde diensten staan standaard uit en worden nooit zonder jouw toestemming gebruikt.

> In deze map staat ook het kanaal **Dorpsdrama** (`channels/dorpsdrama`). Dat werkt los van de studio, zie `CLAUDE.md`.

---

## 1. Eenmalig installeren

Je hebt nodig:

| Wat | Waarom | Waar te krijgen |
|---|---|---|
| **Python 3.10+** | de studio zelf | python.org/downloads (Windows: vink *"Add Python to PATH"* aan) |
| **FFmpeg** | video monteren | Mac: `brew install ffmpeg` · Linux: `sudo apt install ffmpeg` · Windows: `winget install ffmpeg` |
| **Node.js 18+** | ondertitels en overlay tekenen | nodejs.org |
| **Claude Code** | onderzoek doen en scripts schrijven | claude.com/claude-code |

Open daarna een terminal in deze map en typ:

```bash
./setup.sh
```

Dit installeert de Python-pakketten, Chromium (voor de overlay) en de gratis stem- en spraakherkenningsmodellen
(ongeveer 1 GB, eenmalig). In een omgeving zonder Hugging Face gebruik je `./setup.sh --whisper-npm-mirror`.

- **Windows:** gebruik WSL (Ubuntu in Windows): `wsl --install`, en voer de stappen daarin uit.
  `start_dashboard.bat` werkt als Python en FFmpeg in Windows zelf geïnstalleerd zijn.
- **Melding "externally-managed-environment"?** Maak eerst een eigen Python-omgeving:
  `python3 -m venv .venv && source .venv/bin/activate`, en voer dan opnieuw `./setup.sh` uit.

Controleren of alles werkt:
```bash
python3 -m pytest -q tests        # moet eindigen met "passed"
```

## 2. Een Short maken (de makkelijke weg)

1. **Start het dashboard:** dubbelklik `start_dashboard.bat` (Windows), of typ `./start_dashboard.sh`.
   Je browser opent `http://127.0.0.1:8765`. Het dashboard is alleen op je eigen computer te zien.
2. **Nieuwe Short:** kies een categorie (Mysteries, How it works, Relatable, Facts). Typ een onderwerp, of vink
   *"Laat AI een onderwerp kiezen"* aan. Klik **Maak project**. Je krijgt een nummer, bijvoorbeeld `BTW-0002`.
3. **Onderzoek en script:** open Claude Code in deze map en typ:
   ```
   /make-short BTW-0002
   ```
   Claude zoekt betrouwbare bronnen (minstens 2 per belangrijk feit), schrijft het script (85–105 woorden),
   kiest de beelden, start de productie en laat je stills zien. Dit kost niets extra.
4. **Bekijken:** in het dashboard zie je per stap de status, en daarna de video.
   Klik **Open exportmap** voor alle bestanden.

> Waarom schrijft het dashboard het script niet zelf? Daarvoor zou een betaalde AI-dienst nodig zijn.
> Claude Code doet het onderzoek en het script, en vraagt niets extra.

## 3. Wat je krijgt

Elke goedgekeurde video komt in `output/ready-to-upload/BTW-0002-<onderwerp>_v1/`:

| Bestand | Gebruik |
|---|---|
| `BTW-0002.mp4` | de Short (1080x1920, 35–50 s): upload deze |
| `cover.png` | miniatuur |
| `title.txt` / `description.txt` / `hashtags.txt` / `keywords.txt` | kopiëren bij het uploaden |
| `pinned_comment.txt` | plaats als reactie en zet hem vast |
| `subtitles.srt` | optioneel apart ondertitelbestand |
| `qc_report.md` | uitslag van de kwaliteitscontrole |
| `stills/` | 3 voorbeeldbeelden |

**Kwaliteitscontrole:** een video die niet aan de eisen voldoet, komt hier **niet** terecht. Denk aan:
- verkeerd formaat of verkeerde duur;
- stil of te hard geluid;
- ondertitels die niet synchroon lopen;
- ontbrekend beeld;
- feiten zonder bronnen.

Het rapport staat dan in de projectmap onder `export/vN/qc_report.md`.

**Nooit overschreven:** elke nieuwe productie wordt een nieuwe versie (v1, v2, …). Oude versies blijven bestaan.

## 4. AI-beelden met Viblo (optioneel, handmatig)

Sommige dingen kun je niet filmen, bijvoorbeeld de binnenkant van een draaiende motor. Daarvoor kun je zelf
AI-beelden maken in Viblo. Viblo heeft geen openbare koppeling, dus dit gaat met de hand:

1. Claude of jij zet in het script bij een shot `"provider": "viblo"` met een prompt.
2. Klik in het dashboard op **Maak Viblo-prompts**. Er komt een stappenplan in `visuals/viblo/PROMPTS.md`.
3. Open Viblo in je browser, kies 9:16 en plak de prompt.
   Download het resultaat en noem het zoals in het stappenplan staat, bijvoorbeeld `S03_1.mp4`.
4. Zet de bestanden in de map `visuals/inbox/` van het project.
5. Klik **Importeer uit inbox**. Kapotte of verkeerd genoemde bestanden worden gemeld en niet gebruikt.

AI-beelden krijgen in de video automatisch het label **"AI VISUALIZATION"**, en de beschrijving meldt dat de video
AI-beelden bevat. Ze worden nooit als echte opnames gepresenteerd.

Of Viblo geld kost, hangt af van je eigen Viblo-abonnement. De studio koopt nooit iets.

## 5. Optioneel: meer gratis beeld via Pexels

NASA heeft prachtig beeld van testvliegtuigen, maar weinig van passagiers en cabines. Pexels is gratis, met een
gratis sleutel:

1. Maak een account op pexels.com en vraag een API-sleutel aan (gratis).
2. Kopieer `.env.example` naar een nieuw bestand `.env` en vul in: `PEXELS_API_KEY=jouw-sleutel`.

`.env` gaat nooit naar git en wordt nergens getoond.

## 6. Opdrachtregel (voor wie dat wil)

```bash
python3 -m studio new "Why airplane windows are round" --category how_it_works
python3 -m studio new --category facts --ai-choose
python3 -m studio list                  # alle projecten en hun status
python3 -m studio discover              # onderwerp-ideeën met gratis NASA-beeld
python3 -m studio check BTW-0002        # bronnen en script controleren
python3 -m studio produce BTW-0002      # stem → beeld → montage → metadata → QC → ready-to-upload
python3 -m studio viblo BTW-0002        # Viblo-stappenplan maken
python3 -m studio import BTW-0002       # Viblo-bestanden uit visuals/inbox/ importeren
python3 -m studio voices                # beschikbare stemmen
```

## 7. Hoe het werkt (modules)

| Module | Bestand | Wat |
|---|---|---|
| Projecten | `studio/projects.py` | één map per Short, status per stap, versies, ready-to-upload |
| Research | `studio/research.py` | bronnen en beweringen; ≥2 betrouwbare organisaties per belangrijk feit; bevestigd of theorie |
| Script | `studio/script.py` | 85–105 woorden, hook, scènes, beelden, claims per scène |
| Stem | `studio/voice.py` | Kokoro (lokaal), stem per categorie, aan te passen in `studio/data/voices.json` |
| Beeld | `studio/visuals.py`, `pipeline/footage.py` | shotlijst, NASA/Commons/Pexels, Viblo-import, automatisch een rustig fragment kiezen |
| Montage | `studio/editor.py`, `make_video.py` | FFmpeg: shots, camerabeweging, ondertitels, branding, muziek, SFX, -14 LUFS |
| QC | `studio/qc.py` | formaat, duur, geluid, ondertitel-sync (Whisper), beschadiging, assets, bronnen |
| Metadata | `studio/metadata.py` | titel, beschrijving met bronnen en credits, hashtags, zoekwoorden, vaste reactie |
| Dashboard | `studio/dashboard/app.py` | lokaal webdashboard (Flask) |
| Claude-skill | `.claude/skills/make-short/SKILL.md` | `/make-short`: onderzoek, script, beeld, productie, rapport |

## Problemen?

| Melding | Oplossing |
|---|---|
| `ffmpeg: command not found` | installeer FFmpeg (zie stap 1) |
| `No module named flask` | `python3 -m pip install -r requirements.txt` |
| *"Bewering C3 … maar 1 betrouwbare bron"* | er is een tweede bron van een andere organisatie nodig, of laat het feit weg |
| *"Duur 33.2s, moet tussen 35 en 50 s liggen"* | het script is te kort: een paar woorden of een scène erbij |
| *"Beeld ontbreekt: S03_1"* | maak de Viblo-beelden (stap 4) of laat Claude een ander shot kiezen |
| De pagina laat "bezig…" zien, maar er gebeurt niets | kijk in `log.txt` in de projectmap |
