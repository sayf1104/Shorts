# FATE OVERRIDE: Episode 001, "5 Robbers Who Practically Arrested Themselves"

This is an automated, reproducible production pipeline for a long-form animated YouTube documentary (1920x1080, 30 fps, about 9 min).
Everything is built with free, open-source tools: no paid APIs, no stock footage, no samples.

## Reproduce the episode with one command

```bash
./setup.sh                                   # one-time: Python packages, Playwright/Chromium, Kokoro voice model
python3 scripts/produce.py episode-001       # validate → voiceover → timeline → assets → audio → thumbnails → render → encode → qc → package
```

You can resume or run a single step:

- `--from render`: resumes the frame render, which is resumable.
- `--only thumbnails`: runs one step on its own.

A full render takes about 3 hours on 4 CPU cores. Chromium uses SwiftShader software WebGL, so no GPU is needed.
The deliverables are written to `output/FATE_OVERRIDE_EP001_*`.

## Pipeline

| Phase | Script | Output |
|---|---|---|
| Research log | `scripts/research.py` (`--check` tests the URLs) | `episodes/episode-001/sources.md`: claim → source tables |
| Script gate | `scripts/validate-script.py` | mandatory lines, forbidden content, word count, wpm |
| Voiceover | `scripts/generate-voiceover.py` | Kokoro-82M v1.0 (sherpa-onnx), one WAV per beat, Whisper word timings |
| Edit | `scripts/build-timeline.py` | `timeline.json` (shots, graphics, fx), `audio-cues.json`, `storyboard.json`, SRT, chapters |
| Assets | `scripts/generate-assets.py` | asset manifests (all procedural) |
| Score/SFX/mix | `scripts/generate-audio.py` | score per chapter mood, 29 synthesized SFX, ducking, two-pass loudnorm to -14 LUFS |
| Preview | `scripts/render-preview.sh` | 1 frame/s contact sheets |
| Render | `scripts/render-final.sh` → `scripts/render.js` | graphics frames + textless (CLEAN) frames from one render |
| Encode | `scripts/encode.py` | H.264 High, yuv420p, BT.709 tags, AAC 48 kHz, faststart |
| QC | `scripts/validate-video.py` | `renders/qc.json`, contact sheets |
| Thumbnails | `scripts/generate-thumbnails.js` | 3 × 1280x720 + small-size check |
| Package | `scripts/package.py` | screenplay, metadata, chapters, delivery folder |

## Structure

```
episodes/episode-001/   episode.json (the edit: narration beats + shots + graphics + sfx + music cues), screenplay.md,
                        sources.md, storytelling-audit.json, storyboard.json, timeline.json, assets/, renders/
src/                    the renderer: index.html + engine.js (three.js r187)
  components/           rig.js (procedural character rig + faces), actions.js (46 animation clips), characters.js (cast), post.js (DOF/ACES/grade)
  scenes/               stage.js + sets_studio / sets_interior / sets_exterior (15 procedural environments)
  graphics/overlay.js   HTML/CSS graphics package (countdown, lower thirds, documents, money, DK explainer, end screen)
  transitions/ captions/ audio/ templates/   notes + episode template
scripts/                pipeline (see above); scripts/fo = shared Python helpers
output/                 deliverables
```

Large generated files (frames, WAV, MP4) are kept out of git (see `.gitignore`). `produce.py` regenerates them.

## Licences

| Component | Licence |
|---|---|
| three.js r187 (`src/vendor`) | MIT (`src/vendor/LICENSE-three.txt`) |
| Anton, Oswald, Inter fonts (`src/fonts`, from Fontsource) | SIL Open Font License 1.1 (licence texts included) |
| Kokoro-82M v1.0 voice model | Apache-2.0 (downloaded by `setup.sh`, not redistributed here) |
| sherpa-onnx, faster-whisper, espeak-ng (via espeakng-loader), phonemizer-fork | Apache-2.0 / MIT / GPL-3.0 (the espeak-ng tool is only run, not distributed) / GPL-3.0 (run only) |
| Playwright / Chromium, FFmpeg | Apache-2.0 / BSD; FFmpeg LGPL/GPL (tool, not distributed) |
| Characters, sets, animation, graphics, music, SFX | original to this project |

The characters are generic stylised figures used for illustrative reenactment. They are not likenesses of the real people.

## Honest scope

The animation is real: characters are rigged, posed and moved by procedural clips, with cameras, depth of field and grading.
But it is a stylised "toy" look rendered by WebGL in software. It is not film-grade premium 3D (no GPU, no Blender, no motion capture).
See `output/FATE_OVERRIDE_EP001_QUALITY_REPORT.md` for the complete list of limitations and the open fact-check items.
