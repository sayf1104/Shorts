// Documentary graphics package (DOM over the WebGL canvas). Deterministic per frame: no CSS animations.
// Fonts: Anton (display numerals), Oswald (condensed headings), Inter (small text). All OFL.
const Y = "#FFD60A", R = "#E63946", WHITE = "#FFFFFF", CH = "#111317";

const css = `
#ov { font-family: Oswald, sans-serif; color: #fff; }
.g { position: absolute; left: 0; top: 0; display: none; will-change: transform, opacity; }
.lt { left: 96px; top: 812px; }
.lt .l1 { background: ${CH}; padding: 10px 26px 8px 22px; border-left: 10px solid ${Y}; font: 700 50px Oswald; letter-spacing: 3px; white-space: nowrap; display: inline-block; }
.lt .l2 { background: ${Y}; color: ${CH}; padding: 4px 22px 4px 22px; font: 700 30px Oswald; letter-spacing: 4px; margin-top: 6px; display: inline-block; margin-left: 10px; }
.reenact { right: 64px; left: auto; top: 54px; font: 600 20px Inter; letter-spacing: 3px; color: rgba(255,255,255,0.75); background: rgba(10,10,12,0.55); padding: 7px 14px; border: 1px solid rgba(255,255,255,0.25); }
.chap { width: 1920px; height: 1080px; }
.chap .num { position: absolute; left: 150px; top: 250px; font: 400 420px/1 Anton; color: ${Y}; text-shadow: 0 10px 40px rgba(0,0,0,0.6); }
.chap .hash { position: absolute; left: 70px; top: 300px; font: 400 160px/1 Anton; color: rgba(255,214,10,0.55); }
.chap .name { position: absolute; left: 470px; top: 470px; font: 700 92px/1.05 Oswald; letter-spacing: 2px; text-transform: uppercase; max-width: 1300px; text-shadow: 0 6px 24px rgba(0,0,0,0.7); }
.chap .bar { position: absolute; left: 474px; top: 448px; height: 8px; background: ${Y}; }
.tag { left: 64px; top: 50px; font: 700 24px Oswald; letter-spacing: 3px; color: rgba(255,255,255,0.86); }
.tag b { color: ${Y}; font-weight: 700; margin-right: 10px; }
.title { width: 1920px; text-align: center; top: 360px; }
.title .t1 { font: 700 70px Oswald; letter-spacing: 10px; color: ${WHITE}; text-shadow: 0 4px 30px #000; }
.title .t2 { font: 400 124px/1.05 Anton; color: ${Y}; letter-spacing: 2px; text-shadow: 0 8px 40px #000; margin-top: 6px; }
.title .t3 { font: 600 26px Inter; letter-spacing: 8px; color: rgba(255,255,255,0.7); margin-top: 22px; }
.kw { width: 1920px; text-align: center; top: 760px; font: 400 104px Anton; letter-spacing: 3px; text-shadow: 0 6px 30px rgba(0,0,0,0.8), 0 0 2px #000; }
.question { width: 1920px; text-align: center; top: 812px; }
.question span { font: 700 54px Oswald; letter-spacing: 3px; background: rgba(12,13,16,0.82); padding: 10px 30px; border-bottom: 6px solid ${Y}; }
.quote { left: 160px; top: 640px; width: 1600px; }
.quote .q { font: 700 60px/1.15 Oswald; color: ${WHITE}; text-shadow: 0 4px 24px #000; background: rgba(12,13,16,0.72); padding: 22px 34px; border-left: 10px solid ${Y}; display: inline-block; }
.quote .w { font: 600 24px Inter; color: ${Y}; letter-spacing: 2px; margin-top: 12px; margin-left: 44px; text-shadow: 0 2px 8px #000; }
.money { width: 1920px; text-align: center; top: 700px; font: 400 170px Anton; color: ${Y}; text-shadow: 0 8px 40px rgba(0,0,0,0.85); letter-spacing: 2px; }
.doclabel { font: 400 76px Anton; color: ${CH}; background: ${Y}; padding: 4px 24px; letter-spacing: 3px; }
.nametag { left: 96px; top: 760px; }
.nametag .n1 { font: 700 56px Oswald; letter-spacing: 3px; background: ${WHITE}; color: ${CH}; padding: 6px 24px; display: inline-block; }
.nametag .n2 { font: 600 26px Inter; letter-spacing: 3px; background: ${CH}; color: ${Y}; padding: 6px 24px; display: inline-block; margin-top: 4px; }
.expect { width: 1920px; text-align: center; top: 150px; }
.expect .lab { font: 700 30px Oswald; letter-spacing: 8px; color: rgba(255,255,255,0.75); }
.expect .txt { font: 400 110px Anton; letter-spacing: 3px; margin-top: 4px; text-shadow: 0 6px 30px rgba(0,0,0,0.85); }
.callout { left: 240px; top: 140px; font: 700 46px Oswald; letter-spacing: 3px; background: rgba(12,13,16,0.8); padding: 10px 26px; border-left: 8px solid ${Y}; }
.cite { left: 120px; top: 900px; width: 1680px; font: 500 26px/1.35 Inter; color: rgba(255,255,255,0.9); background: rgba(12,13,16,0.78); padding: 14px 24px; border-left: 6px solid ${Y}; }
.dk { width: 1920px; height: 1080px; }
.dk .head { position: absolute; width: 1920px; top: 90px; text-align: center; font: 700 64px Oswald; letter-spacing: 4px; }
.dk .lbl { position: absolute; font: 700 36px Oswald; letter-spacing: 3px; text-align: center; width: 380px; line-height: 1.1; }
.dk .big { position: absolute; font: 400 92px Anton; text-align: center; width: 380px; }
.dk .note { position: absolute; width: 1920px; top: 962px; text-align: center; font: 500 28px Inter; color: rgba(255,255,255,0.8); letter-spacing: 1px; }
.dk .src { position: absolute; left: 70px; top: 1036px; font: 500 19px Inter; color: rgba(255,255,255,0.55); }
.recap { left: 96px; top: 830px; }
.recap .n { font: 400 120px/1 Anton; color: ${Y}; display: inline-block; vertical-align: middle; margin-right: 24px; }
.recap .t { font: 700 66px Oswald; letter-spacing: 3px; display: inline-block; vertical-align: middle; text-shadow: 0 4px 20px #000; }
.thesis { width: 1920px; text-align: center; top: 330px; }
.thesis .a { font: 400 150px/1 Anton; letter-spacing: 4px; color: ${WHITE}; text-shadow: 0 8px 40px #000; }
.thesis .b { font: 400 150px/1 Anton; letter-spacing: 4px; color: ${Y}; text-shadow: 0 8px 40px #000; margin-top: 14px; }
.next { width: 1920px; text-align: center; top: 830px; font: 700 58px Oswald; letter-spacing: 6px; }
.next span { background: rgba(12,13,16,0.82); padding: 10px 30px; border-bottom: 6px solid ${Y}; }
.end { width: 1920px; height: 1080px; }
.end .q { position: absolute; width: 1920px; top: 120px; text-align: center; font: 700 64px Oswald; letter-spacing: 2px; }
.end .q b { color: ${Y}; font-weight: 700; }
.end .brand { position: absolute; width: 1920px; top: 950px; text-align: center; font: 400 54px Anton; letter-spacing: 12px; color: rgba(255,255,255,0.92); }
.end .brand i { color: ${Y}; font-style: normal; }
.end .sub { position: absolute; width: 1920px; top: 1020px; text-align: center; font: 600 22px Inter; letter-spacing: 6px; color: rgba(255,255,255,0.6); }
`;

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };

export class Overlay {
  constructor(root, tl) {
    this.root = root; this.tl = tl; this.items = [];
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    for (const g of tl.graphics) this.items.push(this.make(g));
    // persistent chapter tag (after each chapter card)
    for (const c of tl.chapters) if (c.num) this.items.push(this.make({ type: "tag", start: c.start + 3.3, end: c.end - 0.4, num: c.num, name: c.name }));
  }
  el(cls, html) { const d = document.createElement("div"); d.className = "g " + cls; d.innerHTML = html; this.root.appendChild(d); return d; }
  make(g) {
    const it = { g, el: null, anim: null };
    const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    switch (g.type) {
      case "lower_third": it.el = this.el("lt", `<div class="l1">${esc(g.l1)}</div><br><div class="l2">${esc(g.l2)}</div>`); it.anim = "slide"; break;
      case "reenact": it.el = this.el("reenact", "ILLUSTRATIVE REENACTMENT"); it.anim = "fade"; break;
      case "chapter": it.el = this.el("chap", `<div class="hash">#</div><div class="num">${g.num}</div><div class="bar"></div><div class="name">${esc(g.name)}</div>`); it.anim = "chapter"; break;
      case "tag": it.el = this.el("tag", `<b>#${g.num}</b>${esc(g.name)}`); it.anim = "fade"; break;
      case "title": it.el = this.el("title", `<div class="t1">${esc(g.l1)}</div><div class="t2">${esc(g.l2)}</div><div class="t3">FATE OVERRIDE · TOP 5 BIZARRE STORIES · EPISODE 1</div>`); it.anim = "title"; break;
      case "kw": it.el = this.el("kw", esc(g.text)); it.el.style.color = g.color === "red" ? R : g.color === "white" ? WHITE : Y; it.anim = "pop"; break;
      case "question": it.el = this.el("question", `<span>${esc(g.text)}</span>`); it.anim = "slideup"; break;
      case "quote": it.el = this.el("quote", `<div class="q">${esc(g.text)}</div><div class="w">${esc(g.who)}</div>`); it.anim = "slideup"; break;
      case "money": it.el = this.el("money", esc(g.text)); it.anim = "pop"; break;
      case "doc_label": it.el = this.el("doclabel", esc(g.text)); it.el.style.left = (g.x * 1920 - 150) + "px"; it.el.style.top = (g.y * 1080 - 300) + "px"; it.anim = "pop"; break;
      case "name_tag": it.el = this.el("nametag", `<div class="n1">${esc(g.l1)}</div><br><div class="n2">${esc(g.l2)}</div>`); it.anim = "slide"; break;
      case "expect": it.el = this.el("expect", `<div class="lab">${esc(g.label)}</div><div class="txt" style="color:${g.red ? R : WHITE}">${esc(g.text)}</div>`); it.anim = "pop"; break;
      case "callout": it.el = this.el("callout", esc(g.text)); it.anim = "slide"; break;
      case "citation": it.el = this.el("cite", esc(g.text)); it.anim = "slideup"; break;
      case "recap": it.el = this.el("recap", `<span class="n">#${g.n}</span><span class="t">${esc(g.text)}</span>`); it.anim = "slide"; break;
      case "thesis": it.el = this.el("thesis", `<div class="a">${esc(g.l1)}</div><div class="b">${esc(g.l2)}</div>`); it.anim = "thesis"; break;
      case "next": it.el = this.el("next", `<span>${esc(g.text)}</span>`); it.anim = "slideup"; break;
      case "dk": it.el = this.el("dk", ""); it.anim = "dk"; break;
      case "endscreen": it.el = this.el("end", `<div class="q">Which of these five robbers deserves <b>first place?</b></div><div class="brand">FATE <i>OVERRIDE</i></div><div class="sub">TOP 5 BIZARRE STORIES</div>`); it.anim = "fade"; break;
      default: it.el = this.el("kw", esc(g.text || g.type)); it.anim = "fade";
    }
    return it;
  }
  update(t, clean) {
    for (const it of this.items) {
      const g = it.g;
      const vis = !clean && t >= g.start && t < g.end;
      it.el.style.display = vis ? "block" : "none";
      if (!vis) continue;
      const a = t - g.start, b = g.end - t;
      const kin = ease(a / 0.28), kout = ease(b / 0.25);
      const op = Math.min(kin, kout);
      let tf = "";
      switch (it.anim) {
        case "slide": tf = `translateX(${(1 - kin) * -60}px)`; break;
        case "slideup": tf = `translateY(${(1 - kin) * 40}px)`; break;
        case "pop": { const s = a < 0.12 ? 0.6 + (a / 0.12) * 0.55 : a < 0.24 ? 1.15 - ((a - 0.12) / 0.12) * 0.15 : 1.0; tf = `scale(${s})`; it.el.style.transformOrigin = "50% 50%"; break; }
        case "title": tf = `scale(${1.08 - 0.08 * ease(a / 1.2)})`; it.el.style.transformOrigin = "50% 30%"; break;
        case "thesis": tf = `scale(${1.1 - 0.1 * ease(a / 0.6)})`; it.el.style.transformOrigin = "50% 30%"; break;
        case "chapter": {
          const num = it.el.querySelector(".num"), name = it.el.querySelector(".name"), bar = it.el.querySelector(".bar");
          num.style.transform = `translateY(${(1 - ease(a / 0.35)) * 80}px)`;
          name.style.transform = `translateX(${(1 - ease((a - 0.15) / 0.35)) * 70}px)`; name.style.opacity = ease((a - 0.15) / 0.3);
          bar.style.width = (ease((a - 0.05) / 0.45) * 520) + "px";
          break;
        }
        case "dk": this.dk(it, g, t); break;
      }
      it.el.style.opacity = op;
      if (tf) it.el.style.transform = tf;
    }
  }
  // Dunning-Kruger explainer labels, keyed to the explainer shots' steps
  dk(it, g, t) {
    const shot = this.tl.shots.find((s) => s.start <= t && t < s.end && s.p && s.p.panel === "dk");
    const step = shot ? shot.p.step : -1, a = shot ? t - shot.start : 0;
    if (it.step !== step) {
      it.step = step;
      const src = `<div class="src">Kruger &amp; Dunning (1999), Journal of Personality and Social Psychology 77(6) · bottom-quartile participants, studies of humor, grammar and logic</div>`;
      const html = {
        0: `<div class="head">HOW WELL DO WE JUDGE <span style="color:${Y}">OURSELVES?</span></div>`,
        1: `<div class="head">CONFIDENCE <span style="color:${Y}">VS.</span> DEMONSTRATED ABILITY</div><div class="lbl" style="left:489px;top:905px;color:${Y}">CONFIDENCE</div><div class="lbl" style="left:1051px;top:905px">ABILITY</div>`,
        2: `<div class="head">LOWEST SCORERS: <span style="color:${Y}">SCORE VS. SELF-ESTIMATE</span></div><div class="big b1" style="left:533px;top:640px">12th</div><div class="lbl" style="left:503px;top:962px;width:440px;font-size:32px">ACTUAL PERCENTILE</div><div class="big b2" style="left:1007px;top:208px;color:${Y}">62nd</div><div class="lbl l2" style="left:977px;top:962px;width:440px;font-size:32px;color:${Y}">THEIR OWN ESTIMATE</div><div class="lbl" style="left:1432px;top:420px;color:${R};width:300px;text-align:left">AVERAGE<br>(50th)</div>${src}`,
        3: `<div class="head">THE <span style="color:${Y}">DUNNING–KRUGER</span> EFFECT</div><div class="note">Still debated: how big the effect is, and how best to measure it.</div>${src}`,
        4: `<div class="head">WHAT IT IS <span style="color:${R}">NOT</span></div><div class="note">Not a label for every confident beginner · Not a diagnosis of any one person</div>`,
      }[step] || "";
      it.el.innerHTML = html;
    }
    if (step === 2) { const b2 = it.el.querySelector(".b2"), l2 = it.el.querySelector(".l2"); const k = clamp((a - 3.4) / 0.6); if (b2) b2.style.opacity = k; if (l2) l2.style.opacity = k; }
  }
}
