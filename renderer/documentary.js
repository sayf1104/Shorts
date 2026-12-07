// =====================================================================
//  DOCUMENTARY OVERLAY: transparante laag over echte footage (base.mp4).
//  Ondertitels in woordgroepjes (actief woord oplichtend), kopregel, datalabels
//  ("label" per scène), voortgangslijn, flitsen bij scènewissel en twist.
//  Gebruikt helpers uit overlay.js (clamp, ease, easeOutBack, decay, ov1).
// =====================================================================
let TL = null;
const DOC = { amber: "#FFB21A", red: "#FF4A3D", white: "#FFFFFF" };

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const clean = (w) => w.replace(/[,.;:]+$/g, "").replace(/^["“]|["”]$/g, "");

// Woorden -> groepjes van max 3 woorden / ~18 tekens; nieuwe groep na een leesteken.
function chunks(words) {
  const out = []; let cur = [];
  const len = (c) => c.reduce((a, w) => a + clean(w.word).length + 1, 0);
  words.forEach((w, i) => {
    cur.push({ ...w, i });
    const punct = /[.,!?;:]$/.test(w.word);
    if (cur.length >= 3 || len(cur) >= 18 || punct || w.kw) { out.push(cur); cur = []; }
  });
  if (cur.length) out.push(cur);
  return out;
}

function setup(data) {
  TL = data;
  let kwi = 0;
  for (const sc of TL.scenes) {
    for (const w of sc.words) if (w.kw) w.kwIndex = kwi++;
    sc.chunks = chunks(sc.words);
  }
  window.TL = TL;
}

function sceneAt(t) {
  let s = TL.scenes[0];
  for (const sc of TL.scenes) if (t >= sc.start) s = sc;
  return s;
}

function subtitles(t) {
  const st = TL.style.subtitles;
  const sc = sceneAt(t);
  let ch = null, chEnd = 0;
  for (let k = 0; k < sc.chunks.length; k++) {
    const c = sc.chunks[k], nxt = sc.chunks[k + 1];
    const s = c[0].start - 0.05, e = nxt ? nxt[0].start - 0.05 : c[c.length - 1].end + 0.4;
    if (t >= s && t < e) { ch = c; chEnd = e; break; }
  }
  if (!ch) return "";
  const p = clamp((t - (ch[0].start - 0.05)) / 0.16, 0, 1);
  const out = clamp((chEnd - t) / 0.08, 0, 1);
  const y = sc.subtitle_y || st.y;
  const words = ch.map((w) => ({ ...w, txt: clean(w.word).toUpperCase() }));
  // Echte tekstbreedtes meten (canvas) zodat woorden nooit overlappen; keywords krijgen ruimte voor hun kader.
  const m100 = words.map((w) => measure(w.txt, st.font));
  const pad = words.map((w) => (w.kw ? 0.5 : 0));                    // in em
  const em = m100.reduce((a, b, k) => a + b + pad[k], 0) + 0.3 * (words.length - 1);
  const size = Math.min(st.size, st.max_width / em);
  const widths = m100.map((v, k) => (v + pad[k]) * size);
  const gap = size * 0.3;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
  let x = 540 - total / 2;
  let s = `<g opacity="${(Math.min(p * 1.5, 1) * out).toFixed(3)}" transform="translate(0 ${ov1((1 - ease(p)) * 26)})">`;
  words.forEach((w, k) => {
    const cx = x + widths[k] / 2;
    const active = t >= w.start - 0.03;
    const speaking = active && t < (words[k + 1] ? words[k + 1].start : w.end + 0.3);
    const kw = w.kw;
    const pop = kw && active ? easeOutBack(clamp((t - w.start + 0.03) / 0.18, 0, 1)) : 1;
    const scl = (kw && active ? 0.85 + 0.2 * pop : 1) * (speaking && !kw ? 1.06 : 1);
    let fill = active ? (kw ? "#111" : (speaking ? st.active_color : st.color)) : st.upcoming_color;
    let bg = "";
    if (kw && active) {
      const col = sc.twist && w.kwIndex === lastKw(sc) ? DOC.red : st.keyword_bg;
      const bw = widths[k] + size * 0.1, bh = size * 1.18;
      bg = `<rect x="${ov1(-bw / 2)}" y="${ov1(-bh / 2 - size * 0.04)}" width="${ov1(bw)}" height="${ov1(bh)}" rx="${ov1(size * 0.16)}" fill="${col}" transform="rotate(-2)"/>`;
    }
    s += `<g transform="translate(${ov1(cx)} ${y}) scale(${scl.toFixed(3)})">${bg}
      <text text-anchor="middle" dominant-baseline="central" font-family="${st.font}" font-weight="900" font-size="${ov1(size)}"
        fill="${fill}" stroke="${kw && active ? "none" : st.stroke}" stroke-width="${st.stroke_width}" stroke-linejoin="round" paint-order="stroke"
        style="filter:drop-shadow(0 6px 10px rgba(0,0,0,.55))">${esc(w.txt)}</text></g>`;
    x += widths[k] + gap;
  });
  return s + "</g>";
}

const _ctx = document.createElement("canvas").getContext("2d");
const _mcache = {};
function measure(txt, font) {  // breedte in em (bij 1px fontgrootte)
  const k = font + "|" + txt;
  if (!(k in _mcache)) { _ctx.font = `900 100px ${font}`; _mcache[k] = _ctx.measureText(txt).width / 100; }
  return _mcache[k];
}

function lastKw(sc) {
  const k = sc.words.filter((w) => w.kw);
  return k.length ? k[k.length - 1].kwIndex : -1;
}

function headline(t) {
  if (!TL.headline || TL.cover) return "";
  const hl = TL.style.headline;
  const p = ease(clamp((t - 0.1) / 0.45, 0, 1));
  // Twee regels als de kop lang is: splits op het woord het dichtst bij het midden.
  const words = TL.headline.toUpperCase().split(/\s+/);
  let lines = [words.join(" ")];
  if (lines[0].length > 20) {
    let best = 1, bd = 1e9;
    for (let k = 1; k < words.length; k++) {
      const d = Math.abs(words.slice(0, k).join(" ").length - words.slice(k).join(" ").length);
      if (d < bd) { bd = d; best = k; }
    }
    lines = [words.slice(0, best).join(" "), words.slice(best).join(" ")];
  }
  _ctx.font = "100px 'Bebas Neue'";
  const widest = Math.max(...lines.map((l) => _ctx.measureText(l).width / 100));
  const size = Math.min(hl.size, 860 / widest);
  const body = lines.map((l, i) => `<text y="${ov1(i * size * 0.98)}" text-anchor="middle" dominant-baseline="hanging" font-family="Bebas Neue"
      font-size="${ov1(size)}" letter-spacing="1" fill="${i === lines.length - 1 && lines.length > 1 ? DOC.amber : "#fff"}"
      style="filter:drop-shadow(0 4px 12px rgba(0,0,0,.75))">${esc(l)}</text>`).join("");
  return `<g opacity="${p.toFixed(3)}" transform="translate(540 ${ov1(hl.y + (1 - p) * -20)})">
    <text y="-26" text-anchor="middle" font-family="Bebas Neue" font-size="34" letter-spacing="8" fill="${DOC.amber}">${esc(TL.channel_name.toUpperCase())}</text>
    <rect x="-46" y="-14" width="92" height="6" fill="${DOC.amber}"/>
    <g transform="translate(0 6)">${body}</g></g>`;
}

// Datalabel per scène, bv. "MACH 1.1 · 43,400 FT": schuift in, linksonder het beeldmidden.
function label(t) {
  const sc = sceneAt(t);
  if (!sc.label) return "";
  const t0 = sc.speech_start + 0.15;
  const p = ease(clamp((t - t0) / 0.35, 0, 1)), o = clamp((sc.end - t) / 0.2, 0, 1);
  if (p <= 0) return "";
  const txt = esc(sc.label.toUpperCase());
  const w = txt.length * 30 + 70;
  return `<g opacity="${(p * o).toFixed(3)}" transform="translate(${ov1(70 - (1 - p) * 60)} 1030)">
    <rect x="0" y="0" width="${ov1(w * p)}" height="76" fill="rgba(10,12,16,.72)"/>
    <rect x="0" y="0" width="8" height="76" fill="${DOC.amber}"/>
    <text x="34" y="40" dominant-baseline="central" font-family="Bebas Neue" font-size="56" letter-spacing="3" fill="#fff">${txt}</text></g>`;
}

function progress(t) {
  if (TL.cover) return "";
  const u = clamp(t / TL.duration, 0, 1);
  return `<rect x="0" y="0" width="${ov1(1080 * u)}" height="7" fill="${DOC.amber}"/>`;
}

// Leesbaarheid: zachte verloop-schaduw boven (kopregel) en rond de ondertitels.
function shades() {
  return `<defs>
    <linearGradient id="gt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
    <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#000" stop-opacity=".38"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
  </defs>
  <rect x="0" y="0" width="1080" height="560" fill="url(#gt)"/>
  ${TL.cover ? "" : `<rect x="0" y="${TL.style.subtitles.y - 260}" width="1080" height="520" fill="url(#gb)"/>`}`;
}

function flashes(t) {
  let a = 0, col = "#fff";
  for (const e of TL.events) {
    if (e.type === "whoosh") a = Math.max(a, 0.22 * decay(t - e.t, 0.14));
    if (e.type === "impact" && e.t < 0.05) a = Math.max(a, 0.5 * decay(t - e.t, 0.25));
    if (e.type === "sting") a = Math.max(a, 0.55 * decay(t - e.t, 0.3));
  }
  // Twist: kort naar zwart vlak vóór de onthulling (spanning), dan flits
  let dark = 0;
  for (const e of TL.events) if (e.type === "riser") dark = Math.max(dark, 0.35 * clamp(1 - Math.abs(t - e.t + 0.12) / 0.14, 0, 1));
  return (a > 0.005 ? `<rect width="1080" height="1920" fill="${col}" opacity="${a.toFixed(3)}"/>` : "") +
         (dark > 0.005 ? `<rect width="1080" height="1920" fill="#000" opacity="${dark.toFixed(3)}"/>` : "");
}

function renderFrame(n) {
  const t = n / TL.fps;
  document.getElementById("stage").innerHTML =
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
      ${shades()}${label(t)}${subtitles(t)}${headline(t)}${progress(t)}${flashes(t)}</svg>`;
}

window.setup = setup;
window.renderFrame = renderFrame;
