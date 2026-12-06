# Dorpsdrama: faceless 2D-animatie Shorts

Pipeline: onderwerp → `script.json` → edge-tts/Piper → Whisper-woordtimings → HTML/SVG-scènes (Playwright) → ffmpeg → `output/video_NN.mp4`.

```bash
./setup.sh
python make_video.py videos/video_01
```
Alle stijl- en werkafspraken staan in [CLAUDE.md](CLAUDE.md).
