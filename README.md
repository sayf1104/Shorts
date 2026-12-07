# Shorts-studio: faceless YouTube Shorts / Reels / TikTok

Eén pipeline, meerdere kanalen:

| Kanaal | Stijl |
|---|---|
| `channels/dorpsdrama` | Dorpsdrama (Village Feud): 2D-cartoon en 3D-toylook met Henk en Truus |
| `channels/beyondthewings` | Beyond the Wings: faceless luchtvaartdocumentaire met echte (NASA-)footage en Kokoro-verteller |

Pipeline: `script.json` → stem (edge-tts / Piper / Kokoro) → Whisper-woordtimings → beeld (2D/3D-render of footage-montage
+ overlay) → ffmpeg (mix, -14 LUFS) → `output/<kanaal>/<id>.mp4` + stills + upload-klare `post/`-map.

```bash
./setup.sh --whisper-npm-mirror
python make_video.py channels/beyondthewings/videos/bw_01
```
Afspraken: [CLAUDE.md](CLAUDE.md) (studio) en `channels/<kanaal>/CLAUDE.md` (per kanaal).
