"""BeyondTheWings Studio, opdrachtregel.

  python -m studio dashboard                         lokaal dashboard (http://127.0.0.1:8765)
  python -m studio new "Why airplane windows are round" --category how_it_works
  python -m studio new --category facts --ai-choose   laat het systeem een onderwerp kiezen
  python -m studio list                              alle projecten + status
  python -m studio discover [--category facts]       onderwerp-ideeën (met gratis NASA-beeld)
  python -m studio check BTW-0002                    bronnen + script controleren
  python -m studio produce BTW-0002                  volledige productie → output/ready-to-upload/
  python -m studio viblo BTW-0002                    Viblo-prompts + instructies schrijven
  python -m studio import BTW-0002                   geëxporteerde Viblo-bestanden uit visuals/inbox/ importeren
  python -m studio voices                            beschikbare stemmen
"""
import argparse
import sys

from . import config, production, projects, research, script as script_mod, visuals, voice


def _used_topics() -> set[str]:
    return {p.data["topic"] for p in projects.all_projects()}


def main(argv=None):
    ap = argparse.ArgumentParser(prog="python -m studio", description="BeyondTheWings Studio")
    sub = ap.add_subparsers(dest="cmd", required=True)
    n = sub.add_parser("new", help="nieuw project")
    n.add_argument("topic", nargs="?", default="")
    n.add_argument("--category", required=True, choices=list(config.CATEGORIES))
    n.add_argument("--ai-choose", action="store_true")
    n.add_argument("--voice", default="")
    sub.add_parser("list")
    d = sub.add_parser("discover")
    d.add_argument("--category", choices=list(config.CATEGORIES))
    d.add_argument("-n", type=int, default=8)
    for c in ("check", "produce", "viblo", "import", "status"):
        x = sub.add_parser(c)
        x.add_argument("project")
        if c == "produce":
            x.add_argument("--workers", type=int, default=4)
    sub.add_parser("voices")
    db = sub.add_parser("dashboard")
    db.add_argument("--port", type=int, default=None)
    a = ap.parse_args(argv)

    try:
        if a.cmd == "new":
            topic = a.topic
            if a.ai_choose or not topic:
                pick = research.ai_choose(a.category, _used_topics())
                topic = pick["topic"]
                print(f"Gekozen onderwerp: {topic}  (gratis NASA-video's: {pick['nasa_videos']})")
            p = projects.create(topic, a.category, voice=a.voice)
            print(f"Project aangemaakt: {p.id}  ->  {p.path}")
            print(f"Volgende stap: open Claude Code en typ   /make-short {p.id}")
        elif a.cmd == "list":
            for p in projects.all_projects():
                d = p.data
                st = " ".join(f"{k[:3]}:{v['state'][:4]}" for k, v in d["steps"].items())
                print(f"{p.id}  [{d['category']}] {d['title'][:50]:50s} {st}  {'READY' if d.get('ready') else ''}")
        elif a.cmd == "discover":
            for t in research.discover(a.category, a.n, used=_used_topics()):
                print(f"[{t['category']}] {t['topic']}  (NASA-video's: {t['nasa_videos']})")
        elif a.cmd == "check":
            p = projects.find(a.project)
            problems = production.check_inputs(p)
            _, rw = research.check_project(p)
            try:
                _, sw = script_mod.validate(p.script(), p.sources())
            except Exception:  # noqa: BLE001
                sw = []
            for w in rw + sw:
                print("  ⚠️ ", w)
            if problems:
                print("❌ Niet klaar:\n  - " + "\n  - ".join(problems))
                return 1
            print(f"✅ Bronnen en script zijn in orde ({script_mod.word_count(p.script())} woorden).")
        elif a.cmd == "produce":
            p = projects.find(a.project)
            res = production.produce(p, a.workers)
            print(f"\n✅ GOEDGEKEURD en klaar om te uploaden:\n   {res['ready']}")
            for w in res["qc"]["warnings"]:
                print("  ⚠️ ", w)
        elif a.cmd == "viblo":
            print(visuals.viblo_prompts(projects.find(a.project)))
        elif a.cmd == "import":
            rep = visuals.import_inbox(projects.find(a.project))
            for k, v in rep.items():
                for line in v:
                    print(f"  {k}: {line}")
            if not any(rep.values()):
                print("  De inbox is leeg.")
        elif a.cmd == "status":
            p = projects.find(a.project)
            for k, v in p.data["steps"].items():
                print(f"  {k:9s} {v['state']:8s} {v['message']}")
        elif a.cmd == "voices":
            for vid, v in voice.catalogue().items():
                print(f"  {vid:11s} {v['label']}  (standaard voor: {', '.join(v['default_for']) or '-'})")
        elif a.cmd == "dashboard":
            from .dashboard.app import run
            run(a.port)
    except production.StepFailed as e:
        print(f"\n❌ Gestopt bij stap '{e.step}':\n{e}", file=sys.stderr)
        return 2
    except (projects.ProjectError, ValueError, FileNotFoundError) as e:
        print(f"❌ {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
