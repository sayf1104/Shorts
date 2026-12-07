---
name: make-short
description: Make a complete BeyondTheWings YouTube Short, from topic to an approved MP4 in output/ready-to-upload/. Covers research with sources, the script, shots, production, QC and reporting back. Use when the user types /make-short [BTW-XXXX | topic | category], or asks for a new BeyondTheWings video.
---

# /make-short: a BeyondTheWings Short from start to finish

You are the producer. The user is a beginner: you do the technical work and report back in **Dutch**.
The video itself (voice, subtitles, titles) is in **English (US)**.
Read `channels/beyondthewings/CLAUDE.md` first: the house style and rules live there.

Argument (`$ARGUMENTS`):
- `BTW-0003`: an existing project (often created in the dashboard). Use its `topic` and `category` from `project.json`.
- A topic in words: create a new project. Pick the category yourself, or ask if it is genuinely unclear.
- A category (`mysteries`, `how_it_works`, `relatable`, `facts`) or nothing: `python -m studio discover --category <cat>` and pick the idea with the most free footage.

## 1. Project
```bash
python -m studio new "<topic>" --category <cat>          # or: --ai-choose
python -m studio status BTW-XXXX
```
Everything goes in `channels/beyondthewings/projects/BTW-XXXX-<slug>/`. Never touch an earlier `export/vN` or `output/ready-to-upload/...`.

## 2. Research (`research/sources.json` + `research/notes.md`)
- Search with WebSearch, using `allowed_domains` set to credible sites (nasa.gov, faa.gov, ntsb.gov, boeing.com, airbus.com, skybrary.aero, si.edu, aviationweek.com, flightglobal.com, bbc.com, ...). The full list is `CREDIBLE` in `studio/research.py`.
- WebFetch is often blocked in the cloud. In that case, work from search summaries and the NASA footage descriptions, and say so in `"method"`.
- Record each source with `url`, `title`, `publisher`, `published` (or `"unknown"`), `accessed` (today) and `type`.
- Record each fact as a claim with `status`: `confirmed`, `theory`, `disputed` or `unverified`.
- A key claim (`"importance": "key"`) that is `confirmed` needs at least **2 credible sources from different organisations**. Two pages from nasa.gov count as one.
- Wikipedia, Reddit and YouTube are fine as a starting point, but **never count as a source**.
- **Never invent facts.** If sources contradict each other (a number, a date), mark the claim `disputed` and leave the number out of the script, or phrase it with care.
- Check with `python -m studio check BTW-XXXX`. The research part has to be clean before you write the script.

## 3. Script (`script.json`)
Rules (the validator enforces them):
- **85–105 spoken words**, which comes out at 35–50 s.
- 6–8 scenes, short sentences (≤ 12 words).
- The hook is in the first sentence: a surprising fact, a question, or something forbidden or dangerous. No intro.
- Simple words. Every fact points to its claim via `"claims": ["C1"]`.
- Scene text with a number needs a claim.
- `theory` and `disputed` claims only with hedging words (may, some believe, reportedly). `unverified` never.
- `*keyword*` gives a red highlight, 1 per scene at most.
- The last scene gets `"twist": true` and ends with a curious question or insight, not clickbait.

Format: copy the structure of `channels/beyondthewings/projects/BTW-0001-*/script.json`:
```json
{"video_id":"BTW-XXXX","title":"...","headline":"(max ~30 characters, 2 lines on screen)","topic":"...","category":"...",
 "series":"How it works","cover_time":1.6,"music":{"mood":"cinematic"},
 "metadata":{"titles":["...✈️","alternative"],"description":"2–4 sentences + question to the viewer",
             "hashtags":["#aviation","#avgeek","#<topic>"],"keywords":["..."],"pinned_comment":"question to the viewer"},
 "scenes":[{"id":1,"speaker":"narrator","text":"... *keyword* ...","claims":["C1"],"label":"(optional data label)",
            "visual":"what you see (for the shot list)",
            "shots":[{"src":"nasa:<id>","in":161,"x":0.42,"move":"push|pull|pan_l|pan_r|still","speed":0.85}]}]}
```
- Do not put `voice` in the script: it is picked by category (`studio/data/voices.json`) unless the user wants a different one.
- The pinned comment and description may only use `confirmed` facts.

## 4. Footage
Order of preference: NASA (public domain), then Wikimedia Commons (licence per file, credits are automatic), then Pexels (only with `PEXELS_API_KEY`).
```bash
python -m pipeline.footage search "<query>" --source nasa -n 20
python -m pipeline.footage get "nasa:<id>"
python -m pipeline.footage sheet "nasa:<id>" --every 8 --count 60     # look at the PNG, pick `in` and `x`
```
- An image must **never** show something other than what the text claims (no other aircraft type as "this jet").
- Skip text cards at the start and logos at the end of NASA B-roll.
- `"search": "..."` instead of `src` lets the system pick a clean segment automatically. QC then warns: check it in the stills.
- No suitable real footage? Use an AI visual, and only for something that cannot be filmed (inside an engine, a diagram-like shot):
  `{"provider":"viblo","prompt":"English prompt, cinematic, 9:16","seconds":3}`.
  Then run `python -m studio viblo BTW-XXXX` and give the user the steps from `visuals/viblo/PROMPTS.md` **exactly**. Viblo has no API, and you never scrape it.
  Once the user has placed the files in `visuals/inbox/`, run `python -m studio import BTW-XXXX`.
  AI shots automatically get the "AI VISUALIZATION" label and a note in the description.
  Never present them as real footage.

## 5. Produce
```bash
python -m studio check BTW-XXXX       # must say ✅
python -m studio produce BTW-XXXX     # voice → visuals → edit → metadata → QC → ready-to-upload
```
This takes a few minutes, so run it in the background.

If it fails, the error says which step and why. Fix the cause (script, shot, pronunciation in `channel.json` → `pronunciation`) and run it again. Every run becomes a new version `vN`.

If QC rejects it, read `export/vN/qc_report.md`. Nothing goes to ready-to-upload until QC passes.

## 6. Check the result yourself
- Make a grid of the final video (one frame every ~1.2 s) and look at it. Watch for weak shots, text cards, HUD text over the headline, cuts in the middle of a movement, and images that don't match the text.
- Something wrong? Fix it in `script.json` and produce again. This gives v2, and v1 stays.

## 7. Report (in Dutch)
- Send 3 stills plus the cover with SendUserFile, then the mp4.
- Give the path in `output/ready-to-upload/`, the title, and the QC result (duration, LUFS, warnings).
- Name the sources in one line. Mention any facts you left out on purpose (disputed or contradictory).
- **Ask for feedback before you change anything.** Record style feedback in `channels/beyondthewings/CLAUDE.md`.

## Never
- Pay for anything, buy credits, or sign up for paid services. Paid providers only with explicit permission (`ALLOW_PAID_PROVIDERS`).
- Put API keys in code, chat or git (`.env` is in `.gitignore`).
- Overwrite a finished version.
