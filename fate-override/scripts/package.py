#!/usr/bin/env python3
"""Phase 15: screenplay, chapters, YouTube metadata, and the delivery folder output/FATE_OVERRIDE_EP001_*.

Usage: python scripts/package.py episode-001
Only files that exist are copied; the list of what was delivered is printed (and missing items flagged).
"""
import json, shutil, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fo import FO, episode as E


def tc(t):
    return f"{int(t // 60):02d}:{t % 60:05.2f}"


def screenplay(e, tl, cues):
    beats = {b["i"]: b for b in cues["beats"]}
    L = [f"# {e['title']}", "", f"**FATE OVERRIDE — Episode {e['episode']:03d}** · alt. title: *{e['alt_title']}*  ",
         f"Runtime {tc(tl['duration'])} · {tl['width']}x{tl['height']} · {tl['fps']} fps · narration: synthetic voice (Kokoro-82M, am_michael)", "",
         "All scenes are illustrative reenactments with generic stylised characters (no likenesses). "
         "Every factual line maps to a source in `sources.md`. Timecodes come from the rendered timeline.", ""]
    shots_by_beat = {}
    for s in tl["shots"]:
        shots_by_beat.setdefault(s["beat"], []).append(s)
    for i, ch, b in E.beats(e):
        if i == 0 or beats[i]["chapter"] != beats[i - 1]["chapter"]:
            c = next(c for c in tl["chapters"] if c["id"] == ch["id"])
            L += ["", f"## {ch['title']}  `{tc(c['start'])}–{tc(c['end'])}`", f"*Music: {ch.get('mood')} · grade: {ch.get('grade')}*", ""]
        bt = beats[i]
        L.append(f"**{tc(bt['start'])}** — NARRATOR (V.O.): {b['text']}")
        vis = [f"{s['set']} / {s['cam']} ({s['mv']})" + (" — " + ", ".join(f"{k}: {v.split('@')[0]}" for k, v in s["cast"].items()) if s["cast"] else "")
               for s in shots_by_beat.get(i, [])]
        if vis:
            L.append(f"  - *Picture:* " + " → ".join(vis))
        if b.get("g"):
            L.append("  - *Graphics:* " + "; ".join(g["type"] + (f" \"{g.get('text') or g.get('name') or g.get('value') or ''}\"" if any(k in g for k in ("text", "name", "value")) else "") for g in b["g"]))
        if b.get("sfx"):
            L.append("  - *SFX:* " + ", ".join(s["type"] for s in b["sfx"]))
        if b.get("music"):
            L.append(f"  - *Music cue:* {b['music']}")
    L += ["", "## End screen", "Last 12 s: question card + brand; left and right areas kept empty for YouTube's own end-screen elements "
          "(one video, one subscribe). Nothing clickable is faked in the picture.", ""]
    return "\n".join(L)


def metadata(e, tl, chapters_txt):
    desc = f"""In 1995, a man robbed two banks with lemon juice on his face, convinced the cameras couldn't see him. He's only one of five real robbers whose plans fell apart in the most ridiculous way possible.

#5 called the bank ahead of time. #4 wrote his demand on his own pay stub. #3 used a taxi as his getaway car. #2 handed the cashier the wrong thing. And #1 inspired a famous psychology paper.

⚠️ All scenes are illustrative 3D reenactments with fictional-looking characters; they are not footage of the real people or places. Narration is a synthetic (text-to-speech) voice. Facts are taken from contemporary news reports, the FBI and the 1999 Kruger & Dunning paper; where a detail is only "reported", the narration says so.

CHAPTERS
{chapters_txt.strip()}

SOURCES
#5 Fairfield, CT (2010): Natchez Democrat/AP https://www.natchezdemocrat.com/2010/03/25/robbers-called-for-money-to-go/ · Bdaily https://www.bdaily.co.uk/articles/2010/03/26/bank-robbers-call-ahead
#4 Chicago (2008): FBI https://www.fbi.gov/news/podcasts/thisweek/error-on-bank-robber.mp3/view · Daily Herald https://www.dailyherald.com/?p=1037943 · https://www.dailyherald.com/?p=1114136 · The Register https://www.theregister.co.uk/2008/12/30/pay_stub_blagger/
#3 Norwalk, CT (2010): UPI https://www.upi.com/Odd_News/2010/09/14/Exploding-dye-pack-marks-bank-suspect/74131284491165/
#2 London (2011): ShortList https://www.shortlist.com/news/would-be-robber-hands-over-his-gun
#1 Pittsburgh (1995): https://en.wikipedia.org/wiki/1995_Greater_Pittsburgh_bank_robberies · Officer.com https://officer.com/investigations/article/55252442/how-to-catch-a-criminal-when-life-gives-you-lemons · Britannica https://www.britannica.com/story/what-know-it-alls-dont-know-or-the-illusion-of-competence
Kruger, J. & Dunning, D. (1999). Unskilled and unaware of it. Journal of Personality and Social Psychology, 77(6), 1121–1134.

Music and sound effects: original, generated for this video. 3D animation: original.

Which robber deserves the number one spot? Tell us in the comments.

#TrueStories #BizarreStories #Animation #Documentary #FateOverride"""
    return {
        "title": e["title"], "alternative_titles": [e["alt_title"], "He Thought Lemon Juice Made Him Invisible (and 4 Other Robbers)"],
        "description": desc,
        "chapters": chapters_txt.strip().splitlines(),
        "pinned_comment": "Which robber deserves the number one spot? And what bizarre true story should we cover next?",
        "hashtags": ["#TrueStories", "#BizarreStories", "#Animation", "#Documentary", "#FateOverride"],
        "tags": ["dumbest robbers", "dumbest criminals", "bank robbery", "true crime animated", "lemon juice robber", "McArthur Wheeler",
                 "Dunning-Kruger effect", "bizarre true stories", "funny criminals", "animated documentary", "top 5", "pay stub robber",
                 "dye pack taxi", "call ahead bank robbery", "Fate Override"],
        "category": "Education", "language": "en-US", "made_for_kids": False,
        "altered_or_synthetic_content": "Animated reenactment (clearly stylised) + synthetic narration voice; disclose per platform policy if asked.",
        "thumbnails": {"default": "A", "A": "0 IQ ROBBERS", "B": "HOW?!", "C": "HE THOUGHT THIS WORKED"},
        "end_screen": {"start": round(tl["duration"] - 12, 2), "end": tl["duration"], "elements": ["video (left area)", "subscribe (right area)"]},
        "captions_file": "FATE_OVERRIDE_EP001_SUBTITLES.srt",
        "duration_seconds": tl["duration"],
    }


def main():
    ep = sys.argv[1] if len(sys.argv) > 1 else "episode-001"
    e = E.load(ep); d = Path(e["_dir"])
    tl = json.loads((d / "timeline.json").read_text())
    cues = json.loads((d / "audio-cues.json").read_text())
    (d / "screenplay.md").write_text(screenplay(e, tl, cues))
    chapters_txt = (d / "renders" / "chapters.txt").read_text()
    meta = metadata(e, tl, chapters_txt)
    (d / "renders" / "metadata.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False))
    out = FO / "output"; out.mkdir(exist_ok=True)
    P = "FATE_OVERRIDE_EP001_"
    R = d / "renders"
    items = {
        "LONGFORM.mp4": R / "longform.mp4", "CLEAN.mp4": R / "clean.mp4", "VOICEOVER.wav": R / "voiceover_master.wav",
        "SUBTITLES.srt": R / "subtitles.srt", "THUMBNAIL_A.png": R / "thumbnails" / "THUMBNAIL_A.png",
        "THUMBNAIL_B.png": R / "thumbnails" / "THUMBNAIL_B.png", "THUMBNAIL_C.png": R / "thumbnails" / "THUMBNAIL_C.png",
        "SCREENPLAY.md": d / "screenplay.md", "SOURCES.md": d / "sources.md", "CHAPTERS.txt": R / "chapters.txt",
        "METADATA.json": R / "metadata.json", "STORYTELLING_AUDIT.json": d / "storytelling-audit.json",
        "QUALITY_REPORT.md": d / "QUALITY_REPORT.md",
    }
    for name, src in items.items():
        if src.exists():
            shutil.copy2(src, out / (P + name)); print(f"  ✓ {P + name}")
        else:
            print(f"  ✗ {P + name}  (missing: {src.relative_to(FO)})")


if __name__ == "__main__":
    main()
