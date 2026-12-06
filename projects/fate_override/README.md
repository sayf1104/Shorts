# FATE OVERRIDE: TOP 5 BIZARRE STORIES

An original 3D animated documentary short, built only from code and free local tools: no paid APIs, stock footage
or samples.

| Part | Where | What |
|---|---|---|
| Script | `ep001/script.json` | Narration segments. `*word*` = yellow emphasis, `~word~` = red "mistake" word (markup is not spoken) |
| Voice | `pipeline/voice.py` | Kokoro v1.0 TTS (Apache-2.0) via sherpa-onnx, voice `am_michael`; lexicon extension so no word is dropped |
| Timing | `pipeline/build.py` → `words` | faster-whisper small word timestamps, aligned to the script spelling |
| Timeline | `build.py` → `timeline` | Segment times, J-cuts, caption groups (2–5 words, ≤2 lines), SRT, mouth envelope |
| Shots | `renderer/shots.js` | Every shot, anchored to spoken words: set, cast, poses, emotions, props, camera, overlay, SFX/music cues |
| 3D | `renderer/engine.js`, `actors.js`, `props.js`, `sets.js`, `lib.js` | three.js (r187, vendored) scenes. Rigged toy-style characters with IK arms and expressive faces; image-based lighting |
| 2D layer | `renderer/overlay.js` | Captions (Anton), chapter badges, countdown slams, money counter, censor mosaic, CCTV UI, stamps |
| Render | `renderer/render.js` | Headless Chromium (Playwright), deterministic frame n = t·30; writes clean + captioned frames per render |
| Sound | `pipeline/sound.py` | Original music (D minor, 104 bpm) and every SFX synthesised with numpy |
| Mix/encode | `build.py` → `mix`, `deliver` | Sidechain ducking, two-pass loudnorm −14 LUFS / −1.5 dBTP, x264 High, BT.709, AAC 48 kHz |

```bash
# from the repo root (needs ./setup.sh models + models/kokoro-multi-lang-v1_0, see pipeline/voice.py)
python3 projects/fate_override/pipeline/build.py ep001                 # everything
python3 projects/fate_override/pipeline/build.py ep001 --from render   # visuals + mix + deliver
python3 projects/fate_override/pipeline/build.py ep001 --from mix      # audio only
node projects/fate_override/renderer/render.js projects/fate_override/ep001/timeline.json /tmp/prev preview 0,300,900
node projects/fate_override/renderer/render.js projects/fate_override/ep001/timeline.json projects/fate_override/ep001/cover.png cover 15
```

The output goes to `output/shorts/` (see `QUALITY_REPORT.md` and `SOURCES.md` there).
The fonts are Anton (SIL OFL, `renderer/fonts/OFL-Anton.txt`) and three.js (MIT).
