"""Lokaal dashboard: http://127.0.0.1:8765 (alleen op je eigen computer bereikbaar).

Wat je hier kunt: nieuwe Short aanmaken (categorie + onderwerp, of "laat AI kiezen"), productie starten,
status per stap volgen, de video bekijken, Viblo-prompts maken en geëxporteerde Viblo-bestanden importeren,
en de exportmap openen. Het script zelf schrijft Claude Code (/make-short BTW-XXXX): daar is geen betaalde
AI-dienst voor nodig.
"""
import os
import platform
import subprocess
import threading
import traceback
from pathlib import Path

from flask import Flask, abort, jsonify, redirect, render_template_string, request, send_file, url_for

from .. import config, production, projects, research, visuals, voice

app = Flask(__name__)
JOBS: dict[str, dict] = {}          # project-id -> {"running": bool, "result": str, "error": str}
LOCK = threading.Lock()             # één productie tegelijk (renderen gebruikt alle processorkernen)

STEP_NL = {"research": "Bronnen", "script": "Script", "voice": "Stem", "visuals": "Beeld", "edit": "Montage",
           "qc": "Kwaliteitscontrole", "metadata": "Titel & beschrijving"}
STATE_NL = {"pending": "wacht", "running": "bezig…", "done": "klaar", "failed": "mislukt", "warning": "let op"}


# ------------------------------------------------------------------ hulpfuncties
def _ready_dir(p) -> Path | None:
    r = p.data.get("ready")
    if not r:
        return None
    d = Path(r) if Path(r).is_absolute() else config.ROOT / r
    return d if d.exists() else None


def _video(p) -> Path | None:
    for d in (_ready_dir(p), p.latest_export()):
        if d and (d / f"{p.id}.mp4").exists():
            return d / f"{p.id}.mp4"
    return None


def _status(p) -> dict:
    d = p.data
    job = JOBS.get(p.id, {})
    has_script = p.script_path.exists()
    has_sources = p.sources_path.exists()
    busy = bool(job.get("running")) or any(v["state"] == "running" for v in d["steps"].values())
    if busy:
        nxt = "De productie loopt. Dit duurt een paar minuten; deze pagina ververst vanzelf."
    elif d.get("ready"):
        nxt = "Klaar! Bekijk de video hieronder en upload de bestanden uit de exportmap."
    elif not (has_script and has_sources):
        nxt = f"Open Claude Code en typ:  /make-short {p.id}   (Claude zoekt bronnen en schrijft het script)."
    else:
        nxt = "Script en bronnen staan klaar: klik op 'Start productie'."
    return {"id": p.id, "title": d["title"], "category": d["category"], "voice": d.get("voice") or "automatisch",
            "steps": [{"key": k, "name": STEP_NL.get(k, k), "state": v["state"], "state_nl": STATE_NL.get(v["state"], v["state"]),
                       "message": v.get("message", "")} for k, v in d["steps"].items()],
            "running": bool(job.get("running")), "busy": busy, "error": job.get("error", ""), "result": job.get("result", ""),
            "ready": d.get("ready"), "has_video": _video(p) is not None, "versions": d.get("versions", []),
            "has_script": has_script, "has_sources": has_sources, "next": nxt}


def _open_folder(path: Path) -> bool:
    try:
        if platform.system() == "Windows":
            os.startfile(str(path))  # type: ignore[attr-defined]
        elif platform.system() == "Darwin":
            subprocess.Popen(["open", str(path)])
        else:
            subprocess.Popen(["xdg-open", str(path)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return True
    except Exception:  # noqa: BLE001  (bv. geen bureaublad in de cloud)
        return False


def _run_production(pid: str):
    job = JOBS[pid]
    try:
        with LOCK:
            res = production.produce(projects.find(pid))
        job["result"] = f"✅ Goedgekeurd: {res['ready']}"
    except production.StepFailed as e:
        job["error"] = f"Gestopt bij stap '{STEP_NL.get(e.step, e.step)}': {e}"
    except Exception as e:  # noqa: BLE001
        job["error"] = f"{type(e).__name__}: {e}"
        traceback.print_exc()
    finally:
        job["running"] = False


# ------------------------------------------------------------------ pagina's
BASE = """<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>BeyondTheWings Studio</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
:root{--navy:#0B1A33;--navy2:#1C2E52;--red:#D7263D;--white:#fff;--mute:#9fb0cc}
*{box-sizing:border-box}body{margin:0;background:var(--navy);color:var(--white);font:16px/1.5 system-ui,Segoe UI,Arial,sans-serif}
header{padding:18px 32px;border-bottom:3px solid var(--red);display:flex;align-items:baseline;gap:16px}
header a{color:#fff;text-decoration:none;font-weight:900;font-size:24px;letter-spacing:.5px}
header span{color:var(--mute)}main{max-width:1100px;margin:0 auto;padding:24px 32px}
.card{background:var(--navy2);border-radius:12px;padding:20px 24px;margin-bottom:20px}
h2{margin:0 0 12px;font-size:20px}label{display:block;margin:10px 0 4px;color:var(--mute);font-size:14px}
input[type=text],select{width:100%;padding:10px;border-radius:8px;border:1px solid #3a4f7a;background:#0f2242;color:#fff;font-size:16px}
button,.btn{background:var(--red);color:#fff;border:0;border-radius:8px;padding:10px 18px;font-weight:700;font-size:15px;cursor:pointer;text-decoration:none;display:inline-block}
button.sec,.btn.sec{background:#2d4473}button:disabled{opacity:.5;cursor:default}
table{width:100%;border-collapse:collapse}td,th{padding:8px 6px;border-bottom:1px solid #2d4473;text-align:left}
th{color:var(--mute);font-weight:600;font-size:14px}a{color:#fff}
.st{display:inline-block;padding:2px 10px;border-radius:99px;font-size:13px;font-weight:700}
.done{background:#1f7a4d}.failed{background:var(--red)}.running{background:#c98a12}.warning{background:#c98a12}.pending{background:#3a4f7a}
.flash{padding:12px 16px;border-radius:8px;margin-bottom:16px;background:#2d4473;white-space:pre-wrap}.flash.err{background:#6b1420}
.grid{display:grid;grid-template-columns:1fr 340px;gap:20px}.next{border-left:4px solid var(--red);padding:10px 14px;background:#0f2242;border-radius:6px}
code{background:#0f2242;padding:2px 6px;border-radius:4px}video{width:100%;border-radius:10px;background:#000}
.row{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}.mute{color:var(--mute);font-size:14px}
</style></head><body><header><a href="/">BEYONDTHEWINGS STUDIO</a><span>{{ tagline }}</span></header><main>
{% if msg %}<div class="flash {{ 'err' if err else '' }}">{{ msg }}</div>{% endif %}
{{ body|safe }}</main></body></html>"""

INDEX = """
<div class="card"><h2>➕ Nieuwe Short</h2>
<form method="post" action="/new">
<label>Categorie</label><select name="category">
{% for k, v in categories.items() %}<option value="{{ k }}">{{ v }}</option>{% endfor %}</select>
<label>Onderwerp (Engels of Nederlands; laat leeg en vink hieronder aan om het systeem te laten kiezen)</label>
<input type="text" name="topic" placeholder="bv. Why airplane windows are round">
<label><input type="checkbox" name="ai" value="1"> Laat AI een onderwerp kiezen (uit de ideeënbank, met de meeste gratis NASA-beelden)</label>
<label>Stem</label><select name="voice"><option value="">Automatisch (past bij de categorie)</option>
{% for k, v in voices.items() %}<option value="{{ k }}">{{ v.label }}</option>{% endfor %}</select>
<div class="row"><button type="submit">Maak project</button></div></form></div>
<div class="card"><h2>📁 Projecten</h2>
{% if items %}<table><tr><th>Project</th><th>Titel</th><th>Categorie</th><th>Status</th></tr>
{% for s in items %}<tr><td><a href="/p/{{ s.id }}">{{ s.id }}</a></td><td><a href="/p/{{ s.id }}">{{ s.title }}</a></td>
<td>{{ s.category }}</td><td>{% if s.ready %}<span class="st done">klaar om te uploaden</span>
{% elif s.busy %}<span class="st running">bezig…</span>{% elif not s.has_script %}<span class="st pending">wacht op script</span>
{% else %}{% set f = s.steps|selectattr('state','equalto','failed')|list %}{% if f %}<span class="st failed">mislukt: {{ f[0].name }}</span>
{% else %}<span class="st pending">klaar voor productie</span>{% endif %}{% endif %}</td></tr>{% endfor %}</table>
{% else %}<p class="mute">Nog geen projecten. Maak hierboven je eerste Short.</p>{% endif %}
<p class="mute">Klaar om te uploaden: <code>{{ ready }}</code></p></div>
"""

PROJECT = """
<div class="card"><h2>{{ s.id }} · {{ s.title }}</h2><p class="mute">Categorie: {{ s.category }} · Stem: {{ s.voice }}</p>
<div class="next" id="next">{{ s.next }}</div></div>
<div class="grid"><div>
<div class="card"><h2>Productie</h2><table id="steps">
{% for st in s.steps %}<tr><td>{{ st.name }}</td><td><span class="st {{ st.state }}">{{ st.state_nl }}</span></td><td class="mute">{{ st.message }}</td></tr>{% endfor %}
</table>
<div class="row">
<form method="post" action="/p/{{ s.id }}/produce"><button id="go" {{ 'disabled' if s.running or not s.has_script }}>▶ Start productie</button></form>
<form method="post" action="/p/{{ s.id }}/open"><button class="sec">📂 Open exportmap</button></form>
</div>
<div id="job" class="flash {{ 'err' if s.error else '' }}" style="{{ '' if (s.error or s.result) else 'display:none' }};margin-top:14px">{{ s.error or s.result }}</div>
</div>
<div class="card"><h2>AI-beelden via Viblo (optioneel, handmatig)</h2>
<p class="mute">Viblo heeft geen openbare koppeling. Dus: 1) klik op 'Maak Viblo-prompts', 2) open <code>visuals/viblo/PROMPTS.md</code>
en volg de stappen in Viblo zelf, 3) zet de gedownloade bestanden in <code>visuals/inbox/</code>, 4) klik op 'Importeer'.
AI-beelden krijgen in de video automatisch het label "AI VISUALIZATION".</p>
<div class="row"><form method="post" action="/p/{{ s.id }}/viblo"><button class="sec">✍ Maak Viblo-prompts</button></form>
<form method="post" action="/p/{{ s.id }}/import"><button class="sec">⬇ Importeer uit inbox</button></form></div></div>
{% if s.versions %}<div class="card"><h2>Versies</h2><table><tr><th>Versie</th><th>Gemaakt</th><th>QC</th></tr>
{% for v in s.versions|reverse %}<tr><td>{{ v.version }}</td><td>{{ v.created }}</td><td>{{ '✅ goedgekeurd' if v.qc_passed else '❌ afgekeurd (' ~ v.errors ~ ' fout)' }}</td></tr>{% endfor %}</table></div>{% endif %}
</div>
<div><div class="card"><h2>Video</h2>
{% if s.has_video %}<video controls src="/video/{{ s.id }}?t={{ stamp }}"></video>
<p class="mute">Map: <code>{{ folder }}</code></p>{% else %}<p class="mute">Nog geen video.</p>{% endif %}
</div></div></div>
<script>
const running = {{ 'true' if s.busy else 'false' }};
async function poll(){
  const r = await fetch('/api/status/{{ s.id }}'); const s = await r.json();
  if (!s.busy) { location.reload(); return; }
  document.getElementById('next').textContent = s.next;
  document.getElementById('steps').innerHTML = s.steps.map(st =>
    `<tr><td>${st.name}</td><td><span class="st ${st.state}">${st.state_nl}</span></td><td class="mute">${st.message}</td></tr>`).join('');
  setTimeout(poll, 2000);
}
if (running) setTimeout(poll, 2000);
</script>
"""


def page(body_tpl: str, msg: str = "", err: bool = False, **ctx):
    body = render_template_string(body_tpl, **ctx)
    return render_template_string(BASE, body=body, msg=msg or request.args.get("msg", ""),
                                  err=err or bool(request.args.get("err")), tagline=config.BRAND["tagline"])


def _find_or_404(pid):
    try:
        return projects.find(pid)
    except projects.ProjectError:
        abort(404)


@app.get("/")
def index():
    items = [_status(p) for p in reversed(projects.all_projects())]
    return page(INDEX, items=items, categories=config.CATEGORIES, voices=voice.catalogue(), ready=config.READY)


@app.post("/new")
def new():
    cat = request.form.get("category", "")
    topic = request.form.get("topic", "").strip()
    try:
        if request.form.get("ai") or not topic:
            pick = research.ai_choose(cat, {p.data["topic"] for p in projects.all_projects()})
            topic = pick["topic"]
        p = projects.create(topic, cat, voice=request.form.get("voice", ""))
    except (projects.ProjectError, ValueError) as e:
        return redirect(url_for("index", msg=str(e), err=1))
    return redirect(url_for("project", pid=p.id, msg=f"Project {p.id} aangemaakt: {topic}"))


@app.get("/p/<pid>")
def project(pid):
    p = _find_or_404(pid)
    v = _video(p)
    return page(PROJECT, s=_status(p), folder=(v.parent if v else p.path / "export"),
                stamp=int(v.stat().st_mtime) if v else 0)


@app.get("/api/status/<pid>")
def api_status(pid):
    return jsonify(_status(_find_or_404(pid)))


@app.post("/p/<pid>/produce")
def produce(pid):
    p = _find_or_404(pid)
    if JOBS.get(p.id, {}).get("running"):
        return redirect(url_for("project", pid=p.id, msg="De productie loopt al."))
    if LOCK.locked():
        return redirect(url_for("project", pid=p.id, msg="Er loopt al een andere productie; wacht tot die klaar is.", err=1))
    JOBS[p.id] = {"running": True, "result": "", "error": ""}
    threading.Thread(target=_run_production, args=(p.id,), daemon=True).start()
    return redirect(url_for("project", pid=p.id, msg="Productie gestart."))


@app.post("/p/<pid>/viblo")
def viblo(pid):
    p = _find_or_404(pid)
    try:
        path = visuals.viblo_prompts(p)
    except Exception as e:  # noqa: BLE001
        return redirect(url_for("project", pid=p.id, msg=f"Kon geen prompts maken: {e}", err=1))
    return redirect(url_for("project", pid=p.id, msg=f"Prompts en stappenplan staan in:\n{path}"))


@app.post("/p/<pid>/import")
def import_(pid):
    p = _find_or_404(pid)
    try:
        rep = visuals.import_inbox(p)
    except Exception as e:  # noqa: BLE001
        return redirect(url_for("project", pid=p.id, msg=f"Importeren mislukt: {e}", err=1))
    lines = [f"{k}: {x}" for k, v in rep.items() for x in v]
    bad = any(k != "imported" and v for k, v in rep.items())
    return redirect(url_for("project", pid=p.id, msg="\n".join(lines) or f"De inbox is leeg ({p.path / 'visuals' / 'inbox'}).",
                            err=1 if bad else None))


@app.post("/p/<pid>/open")
def open_folder(pid):
    p = _find_or_404(pid)
    v = _video(p)
    folder = v.parent if v else p.path
    ok = _open_folder(folder)
    msg = f"Map geopend: {folder}" if ok else f"Kon de map niet automatisch openen. Hij staat hier:\n{folder}"
    return redirect(url_for("project", pid=p.id, msg=msg))


@app.get("/video/<pid>")
def video(pid):
    v = _video(_find_or_404(pid))
    if not v:
        abort(404)
    return send_file(v, mimetype="video/mp4", conditional=True)


def run(port: int | None = None):
    port = port or int(os.environ.get("BTW_DASHBOARD_PORT", "8765"))
    print(f"BeyondTheWings Studio draait op  http://127.0.0.1:{port}   (stoppen: Ctrl+C)")
    app.run(host="127.0.0.1", port=port, debug=False, threaded=True)
