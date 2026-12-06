# FATE OVERRIDE · EP001 · Quality report

Status: **rendered and validated.** All 1789 frames were rendered with no errors, and both MP4s decode cleanly
(`ffmpeg -f null` reports no errors).

## Technical validation (ffprobe / ebur128)
| Check | Required | FATE_OVERRIDE_EP001_SHORT.mp4 | FATE_OVERRIDE_EP001_CLEAN.mp4 |
|---|---|---|---|
| Resolution | 1080×1920 (9:16) | 1080×1920 ✔ | 1080×1920 ✔ |
| Frame rate | 30 fps | 30/1 CFR, 1789 frames ✔ | 30/1 CFR, 1789 frames ✔ |
| Duration | 55–60 s | 59.63 s ✔ | 59.63 s ✔ |
| Video codec | H.264 | H.264 High, level 4.2, yuv420p, ~6.2 Mb/s ✔ | same ✔ (~5.9 Mb/s) |
| Colour | SDR Rec.709 | bt709 primaries/transfer/matrix, tv range ✔ | same ✔ |
| Audio | AAC 48 kHz | AAC-LC, 48 kHz, stereo, 192 kb/s ✔ | same ✔ |
| Loudness | −14 LUFS | −14.0 LUFS integrated (LRA 1.9 LU) ✔ | −14.0 LUFS ✔ |
| True peak | ≤ −1 dBTP | −1.4 dBTP ✔ | −1.4 dBTP ✔ |
| Streaming | — | moov atom first (faststart) ✔ | ✔ |
| VO start | ≤ 0.3 s | first word at 0.10 s ✔ | ✔ |

Other deliverables:
- `FATE_OVERRIDE_EP001_VOICE.wav`: narration only, PCM 24-bit, 48 kHz mono, 59.63 s.
- `FATE_OVERRIDE_EP001.srt`: 48 cues of 2–5 words, timed from word-level timestamps.
- `FATE_OVERRIDE_EP001_COVER.png`: 1080×1920.

## Content checklist
- **Hook (0–5 s):** frame 1 is an ECU of a shocked robber, with an impact hit and speed lines. It then cuts to the red dye cloud, the confused teller, the mysterious lemon, the cuffs and the lineup. Headline "5 DUMBEST ROBBERS"; VO at 0.10 s.
- **Five chapters:** each has a countdown slam (#5 to #1) and a chapter badge. Shots change every ~1–2 s on word boundaries, with varied camera moves (push-ins, orbits, handheld, a CCTV zoom, a freeze frame).
- **On-screen text:** "£700,000" money count-up and "THE CAMERA SAW EVERYTHING" stamp, both as the brief asked.
- **Captions:** Anton, white with a black outline, yellow emphasis, red for mistakes. Active-word pop, max 2 lines, 800 px wide, kept inside the mobile safe zone.
- **Ending and loop:** "Five criminals. Zero common sense. Which one was the dumbest?" plays over the lineup with 5-4-3-2-1 number pops.
  - The last 0.95 s pushes back into the opening ECU composition, with the same headline and character. There is no black frame or outro.
  - The last frame differs slightly from frame 1 (frame 1 also has the hook speed lines and impact flash).
- **Safety:**
  - The weapon in #2 is always under a pixel mosaic, and no weapon handling is shown.
  - No violence and no instructional detail.
  - No real names, faces, addresses or bank logos; the pay-stub fields are redacted bars.
  - No watermark, no logo intro, no stock footage.
- **Audio:** original music (D minor, 104 bpm, synthesised) sidechain-ducked under the voice, about 11 dB below the narration before ducking. Original synthesised SFX are synced to shots (whooshes, impacts, siren, cuffs, dye boom, record scratch, sad trombone, etc.).

## Deviations from the brief (and why)
1. **Toolchain:** the 3D was built in three.js (WebGL) and rendered headlessly with Chromium/Playwright, not in Blender/Unreal. Blender isn't installed, and installing it plus asset libraries wasn't possible in this environment. Everything (characters, sets, props) was modelled in code: no third-party models, no stock footage.
2. **Narration:** local Kokoro v1.0 neural TTS (Apache-2.0, voice `am_michael`). No paid voice API was used ("no additional costs"). It sounds natural, but a professional voice actor or a premium TTS would still sound better.
3. **Script wording:** shortened to fit 55–60 s, and corrected for accuracy:
   - "paycheck" → "pay stub";
   - no outcome claimed for #2;
   - #1 wording follows the documented order (news broadcast, then arrest that night).
   See SOURCES.md.
4. **CLEAN version:** has no captions, but keeps the graphic elements (headline, chapter badges, countdown, stamps, censor mosaic). The censor mosaic must stay, and the rest is part of the edit.
5. **Case #2 is weakly sourced** (secondary sources only, no police record found). It is kept because the brief named it, with careful wording and no outcome. Swap it out if your editorial standard needs primary sources.

## Known limitations
- The characters are stylised "toy" figures with simple rigs. Hands are mittens and lip-sync comes from the voice envelope (no phonemes), so it doesn't reach the standard of a feature-film studio.
- Rendering uses software WebGL (SwiftShader), at about 0.9 s per frame with 4 workers (about 27 minutes for clean + captioned frames).
- In the "evening news" shot (~52 s) the caption partly covers the TV's lower-third graphic.

## Reproduce
See `projects/fate_override/README.md`. Short version: `python3 projects/fate_override/pipeline/build.py ep001`.
