# FATE OVERRIDE EP001: Quality report

**"5 Robbers Who Practically Arrested Themselves"**. Rendered and validated on 2026-12-07.
The masters exist and passed automatic QC (`renders/qc.json`). Both contact sheets were also checked by eye.

## 1. Technical QC (ffprobe / ebur128 / blackdetect / freezedetect)

| Check | LONGFORM | CLEAN | Requirement |
|---|---|---|---|
| Container / codec | MP4, H.264 **High** @ L4.1 | same | H.264 |
| Resolution / fps | 1920x1080 / 30.000 | same | 1920x1080 / 30 |
| Pixel format / colour | yuv420p, BT.709 primaries/transfer/matrix, limited range | same | SDR Rec.709 |
| Duration | 562.52 s (9:22.5) | 562.52 s | timeline 562.52 s ✓ |
| Video bitrate | 23.6 Mbps (CRF 17, VBV cap 24 Mbps) | 23.7 Mbps | – |
| File size | 1.68 GB | 1.68 GB | – |
| Audio | AAC-LC 256 kb/s, 48 kHz, stereo | same | AAC 48 kHz |
| Integrated loudness | **-14.0 LUFS** | -14.0 LUFS | -14 LUFS |
| True peak (after AAC) | **-2.1 dBTP** | -2.1 dBTP | ≤ -1 dBTP |
| Loudness range | 1.7 LU | 1.7 LU | – |
| Faststart (moov before mdat) | yes | yes | yes |
| Black segments ≥ 0.5 s | none | none | none |
| Frozen segments ≥ 3 s | none | none | none |
| **Result** | **PASS** | **PASS** | |

Notes:

- **Frame count.** The masters contain 16,875 frames; the timeline has 16,876. `-shortest` drops the final frame, the last 1/30 s of the end screen. The duration still matches the timeline within 0.02 s.
- **Mastering chain.**
  - Two-pass loudnorm (-14 LUFS).
  - A lookahead true-peak limiter (4× oversampled, ceiling -3.0 dBTP). It was added because loudnorm in dynamic mode overshot its own target (-1.2 dBTP in the WAV), and AAC encoding added another 1.4–1.6 dB, which produced +0.2 dBTP in the first encode.
  - Maximum gain reduction is 2.2 dB, only on SFX transients.
- **LRA 1.7 LU** is low, because the mix is dense and voice-led. This is normal for narrated YouTube content.
- **Thumbnails.** A, B and C are 1280x720 PNG. The small-size check is in `renders/thumbnails/small_size_check.png`.
- **SRT.** 171 cues, timed by Whisper, with the text taken from the script.
- **VOICEOVER.wav.** 48 kHz, mono (speech only), -16 LUFS / -1.5 dBTP, intended as a stem for re-edits.

## 2. Production numbers

- **Runtime:** 9:22.5, of which 12 s is the end screen.
- **Narration:**
  - 127 beats and 1,488 words.
  - Synthetic voice: Kokoro-82M v1.0, voice am_michael, local and free.
- **Picture:**
  - 180 shots in 21 sets/set variants, and 50 graphics events.
  - SFX: 51 events with 29 synthesised sound types.
  - Music: an original score in 8 moods.
- **Render:** three.js r187 in headless Chromium with SwiftShader (no GPU). Each frame is rendered once and captured twice (full + clean). It took about 2 h 50 min on 4 CPU cores.
- **One command:** `python3 scripts/produce.py episode-001` reproduces the episode (see README).

## 3. Where the result deviates from the brief

1. **Visual quality is stylised "toy" 3D, not premium film-grade 3D.**
   - What is real:
     - The characters have a skeleton/rig with 46 procedural animation clips (walking, sitting, gesturing, reacting, facial expressions, lip flap on the voice).
     - The cameras move with depth of field, grading and grain.
   - What is missing:
     - No GPU, Blender or Unreal, and no mocap.
     - The figures are simple (cylinders and spheres), and the animation is pose-based rather than keyframed by an animator.
     - There is no physical cloth or hair, and the lighting is simple real-time lighting.
   - This is not a slideshow, but it also does not reach the level of a Pixar-like production.
2. **Word count 1,488**, against a target of 1,150–1,350. **Speaking rate 179 wpm**, against 145–165 requested. The narration was not trimmed so that every case keeps its stakes, head fake and payoff. The result is a fast, dense delivery.
3. **Runtime 9:22**, against 8–9 min requested; without the end screen it is 9:10.
4. **Camera language is somewhat repetitive.** 102 of the 180 shots use a slow push-in, and the rest use pull, track, snap zoom, orbit and crane.
5. **No weapon is shown** in #2 (a deliberate safety choice). The handover is shown as an empty-handed gesture, and the narration carries the facts.
6. **Known cosmetic issues:**
   - The countdown "#5" overlay sits over the 3D numeral.
   - The CCTV OSD sometimes touches the chapter tag.
   - The end screen has a bright light blob.
   - The pay stub macro has a black redaction box, which is intentional: no personal data is shown.
7. **Audio:**
   - The score and SFX are synthesised procedurally (numpy). They are functional and original, but simpler than a composed or library score.
   - The voice is clearly synthetic. The YouTube description says so (and see "altered or synthetic content" in the metadata).

## 4. Factual verification: open items (see SOURCES.md)

The research was done with web search. Direct page access was blocked in this environment, so the claims were checked against search extracts and cross-checked between independent reports.
**Before publishing, a person should:**

1. Open each ★ URL in SOURCES.md once to confirm the wording.
2. **#2 London (weakest-sourced case).** No police release or mainstream UK report has been found yet, and no arrest is known. The narration therefore says "reportedly" in every line, and the outcome is left open.
3. **#3 Norwalk.** No charge or sentence was found, and the narration does not state one. Look for the original Stamford Advocate article (Sept 2010).
4. **#4 Chicago.** Confirm the 46-month sentence in a DOJ or court record.

The rules from the brief were checked by `scripts/validate-script.py` and by hand:

- No invented dialogue, thoughts, motives, arrests, sentences, amounts, or police/witness statements. The two quotes are documented and attributed.
- No operational explanation of dye packs.
- No diagnosis of Wheeler. Dunning-Kruger is presented as research about a pattern, with the line "not a label for every confident beginner".
- The teaser for the next episode ("accidental millionaires") is a topic only, with no specific stories.
- The end screen leaves space for YouTube's own end-screen elements (one video and one subscribe). Nothing clickable is faked in the picture.

## 5. Thumbnail choice

- **A "0 IQ ROBBERS"** is the default. At small size it is the most readable: two words, high contrast, and a clear figure with a lemon and a camera, which tells the core story in one glance.
- **B "HOW?!"** is good to A/B test. It has strong colour (red figure, yellow taxi), but the background is busier.
- **C "HE THOUGHT THIS WORKED"** is the most curiosity-driven, but has the most text and is the hardest to read at small size.
