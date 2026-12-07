"""PRODUCTIE: alle stappen in volgorde, met status per stap en heldere foutmeldingen.

research ✓ → script ✓ → voice (Kokoro + Whisper) → visuals (beeld compleet?) → edit (FFmpeg) →
metadata → qc → bij GOEDKEURING kopie naar output/ready-to-upload/<project>_vN/
Bij afkeuring: niets in ready-to-upload; het rapport staat in export/vN/qc_report.md.
"""
import json
import traceback

from . import config, editor, metadata, projects, qc, research, script as script_mod, visuals, voice


class StepFailed(Exception):
    def __init__(self, step: str, message: str):
        super().__init__(message)
        self.step = step


def _step(project, name, fn):
    project.set_step(name, "running")
    try:
        msg = fn() or ""
    except StepFailed:
        raise
    except SystemExit as e:  # build_timeline gebruikt SystemExit voor duurfouten
        project.set_step(name, "failed", str(e))
        raise StepFailed(name, str(e)) from None
    except Exception as e:  # noqa: BLE001
        project.log(traceback.format_exc())
        project.set_step(name, "failed", f"{type(e).__name__}: {e}")
        raise StepFailed(name, f"{type(e).__name__}: {e}") from e
    project.set_step(name, "done", msg)


def check_inputs(project) -> list[str]:
    """Research + script controleren. Lege lijst = klaar voor productie."""
    problems = []
    r_err, _ = research.check_project(project)
    if r_err:
        project.set_step("research", "failed", r_err[0])
        problems += ["Bronnen: " + e for e in r_err]
    else:
        project.set_step("research", "done", f"{len(project.sources().get('claims', []))} beweringen met bronnen")
    try:
        s = project.script()
        s_err, s_warn = script_mod.validate(s, project.sources() if not r_err else {})
    except Exception as e:  # noqa: BLE001
        s_err, s_warn = [str(e)], []
    if s_err:
        project.set_step("script", "failed", s_err[0])
        problems += ["Script: " + e for e in s_err]
    else:
        (project.path / "script.md").write_text(script_mod.to_markdown(s, project.sources()))
        project.set_step("script", "warning" if s_warn else "done",
                         f"{script_mod.word_count(s)} woorden" + (f"; {len(s_warn)} waarschuwing(en)" if s_warn else ""))
    return problems


def produce(project, workers: int = 4) -> dict:
    """Volledige productie. -> {"passed": bool, "version": pad, "ready": pad|None, "qc": rapport}"""
    project.log("=== productie gestart ===")
    for s in ("voice", "visuals", "edit", "qc", "metadata"):
        project.set_step(s, "pending")
    problems = check_inputs(project)
    if problems:
        raise StepFailed("script" if any(p.startswith("Script") for p in problems) else "research",
                         "Niet klaar voor productie:\n- " + "\n- ".join(problems))

    def do_voice():
        res = voice.synthesize(project)
        from pipeline import transcribe
        transcribe.transcribe(project.path)
        return f"{len(res)} scènes ingesproken met {project.data['voice']}"
    _step(project, "voice", do_voice)

    def do_visuals():
        msgs = visuals.resolve_searches(project)
        miss = visuals.missing_assets(project)
        if miss:
            visuals.viblo_prompts(project)
            raise RuntimeError("Beeld ontbreekt: " + "; ".join(miss) +
                               ". Zie visuals/viblo/PROMPTS.md voor de Viblo-stappen, en importeer daarna.")
        visuals.write_shot_list(project)
        return "; ".join(msgs) if msgs else "alle shots hebben beeld"
    _step(project, "visuals", do_visuals)

    state = {}

    def do_edit():
        tl = editor.timeline(project)
        vdir, tl = editor.render(project, workers)
        state.update(vdir=vdir, tl=tl)
        visuals.write_shot_list(project, tl)
        return f"{vdir.name}: {tl['duration']:.1f}s"
    _step(project, "edit", do_edit)

    def do_meta():
        cred = json.loads((project.path / "credits.json").read_text()) if (project.path / "credits.json").exists() else []
        m = metadata.generate(project, state["vdir"], cred, state["tl"])
        return m["title"] + (f" ({len(m['warnings'])} waarschuwing(en))" if m["warnings"] else "")
    _step(project, "metadata", do_meta)

    rep = {}

    def do_qc():
        rep.update(qc.check(project, state["vdir"], state["tl"]))
        if not rep["passed"]:
            raise RuntimeError(f"AFGEKEURD ({len(rep['errors'])} fout(en)): " + rep["errors"][0])
        return f"goedgekeurd ({len(rep['warnings'])} waarschuwing(en))"
    try:
        _step(project, "qc", do_qc)
    except StepFailed:
        _record(project, state["vdir"], rep, None)
        raise
    ready = projects.publish(project, state["vdir"])
    _record(project, state["vdir"], rep, ready)
    project.log(f"=== klaar: {ready} ===")
    return {"passed": True, "version": str(state["vdir"]), "ready": str(ready), "qc": rep}


def _record(project, vdir, rep, ready):
    d = project.data
    d["versions"].append({"version": vdir.name, "created": projects.now(), "qc_passed": bool(rep.get("passed")),
                          "errors": len(rep.get("errors", [])), "warnings": len(rep.get("warnings", []))})
    if ready:
        d["ready"] = str(ready.relative_to(config.ROOT)) if str(ready).startswith(str(config.ROOT)) else str(ready)
    project.save(d)
