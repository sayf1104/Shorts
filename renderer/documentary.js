// =====================================================================
//  DOCUMENTARY OVERLAY (BeyondTheWings): transparante laag over echte footage (base.mp4).
//  Huisstijl navy / wit / subtiel rood. Ondertitels in woordgroepjes (actief woord oplicht),
//  kopregel, datalabels ("label" per scène), voortgangslijn, flitsen, eindkaart met tagline,
//  en het label "AI VISUALIZATION" over elke shot die AI-gegenereerd is.
//  Gebruikt helpers uit overlay.js (clamp, ease, easeOutBack, decay, ov1).
// =====================================================================
let TL = null;
let B = { navy: "#0B1A33", navy_light: "#1C2E52", white: "#FFFFFF", red: "#D7263D" };

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const clean = (w) => w.replace(/[,.;:]+$/g, "").replace(/^["“]|["”]$/g, "");
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

// Woorden -> groepjes van max 3 woorden / ~18 tekens; nieuwe groep na een leesteken of keyword.
function chunks(words) {
  const out = []; let cur = [];
  const len = (c) => c.reduce((a, w) => a + clean(w.word).length + 1, 0);
  words.forEach((w, i) => {
    cur.push({ ...w, i });
    if (cur.length >= 3 || len(cur) >= 18 || /[.,!?;:]$/.test(w.word) || w.kw) { out.push(cur); cur = []; }
  });
  if (cur.length) out.push(cur);
  return out;
}

function setup(data) {
  TL = data;
  B = { ...B, ...(TL.style.brand || {}) };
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
  // Echte tekstbreedtes meten zodat woorden nooit overlappen; keywords krijgen ruimte voor hun kader.
  const m100 = words.map((w) => measure(w.txt, st.font));
  const pad = words.map((w) => (w.kw ? 0.5 : 0));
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
    const twistKw = kw && sc.twist && w.kwIndex === lastKw(sc);
    const pop = kw && active ? easeOutBack(clamp((t - w.start + 0.03) / 0.18, 0, 1)) : 1;
    const scl = (kw && active ? 0.85 + 0.2 * pop : 1) * (speaking && !kw ? 1.06 : 1);
    let fill = active ? st.active_color : st.upcoming_color;
    let bg = "";
    if (kw && active) {
      fill = twistKw ? st.twist_color : st.keyword_color;
      const bw = widths[k] + size * 0.1, bh = size * 1.18;
      bg = `<rect x="${ov1(-bw / 2)}" y="${ov1(-bh / 2 - size * 0.04)}" width="${ov1(bw)}" height="${ov1(bh)}" rx="${ov1(size * 0.12)}"
        fill="${twistKw ? st.twist_bg : st.keyword_bg}" transform="rotate(-2)" style="filter:drop-shadow(0 6px 14px rgba(0,0,0,.45))"/>`;
    }
    const stroke = kw && active ? "none" : st.stroke;
    s += `<g transform="translate(${ov1(cx)} ${y}) scale(${scl.toFixed(3)})">${bg}
      <text text-anchor="middle" dominant-baseline="central" font-family="${st.font}" font-weight="900" font-size="${ov1(size)}"
        fill="${fill}" stroke="${stroke}" stroke-width="${st.stroke_width}" stroke-linejoin="round" paint-order="stroke"
        style="filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))">${esc(w.txt)}</text>
      ${speaking && !kw ? `<rect x="${ov1(-widths[k] / 2)}" y="${ov1(size * 0.56)}" width="${ov1(widths[k])}" height="${ov1(size * 0.07)}" fill="${B.red}"/>` : ""}</g>`;
    x += widths[k] + gap;
  });
  return s + "</g>";
}

function headline(t) {
  if (!TL.headline || TL.cover) return "";
  const hl = TL.style.headline;
  const p = ease(clamp((t - 0.1) / 0.45, 0, 1));
  const words = TL.headline.toUpperCase().split(/\s+/);
  let lines = [words.join(" ")];
  if (lines[0].length > 20) {  // twee regels: splits zo dicht mogelijk bij het midden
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
      font-size="${ov1(size)}" letter-spacing="1" fill="${B.white}"
      style="filter:drop-shadow(0 4px 12px rgba(0,0,0,.75))">${esc(l)}</text>`).join("");
  return `<g opacity="${p.toFixed(3)}" transform="translate(540 ${ov1(hl.y + (1 - p) * -20)})">
    <text y="-26" text-anchor="middle" font-family="Bebas Neue" font-size="34" letter-spacing="8" fill="${B.white}" opacity=".85">${esc(TL.channel_name.toUpperCase())}</text>
    <rect x="-40" y="-14" width="80" height="6" fill="${B.red}"/>
    <g transform="translate(0 6)">${body}</g></g>`;
}

// Datalabel per scène, bv. "MACH 1.1 · 43,400 FT": navy kader met rode streep.
function label(t) {
  const sc = sceneAt(t);
  if (!sc.label) return "";
  const t0 = sc.speech_start + 0.15;
  const p = ease(clamp((t - t0) / 0.35, 0, 1)), o = clamp((sc.end - t) / 0.2, 0, 1);
  if (p <= 0) return "";
  const txt = esc(sc.label.toUpperCase());
  _ctx.font = "56px 'Bebas Neue'";
  const w = _ctx.measureText(sc.label.toUpperCase()).width + 3 * txt.length + 70;
  return `<g opacity="${(p * o).toFixed(3)}" transform="translate(${ov1(70 - (1 - p) * 60)} 1030)">
    <rect x="0" y="0" width="${ov1(w * p)}" height="76" fill="${rgba(B.navy, 0.86)}"/>
    <rect x="0" y="0" width="8" height="76" fill="${B.red}"/>
    <text x="34" y="40" dominant-baseline="central" font-family="Bebas Neue" font-size="56" letter-spacing="3" fill="${B.white}">${txt}</text></g>`;
}

// Eerlijkheid: AI-gegenereerde beelden krijgen altijd een zichtbaar label.
function aiTag(t) {
  const shot = (TL.shots || []).find((s) => t >= s.start && t < s.end);
  if (!shot || !shot.ai_generated) return "";
  const p = clamp((t - shot.start) / 0.2, 0, 1);
  return `<g opacity="${(0.92 * p).toFixed(3)}" transform="translate(70 560)">
    <rect x="0" y="0" width="300" height="48" rx="6" fill="${rgba(B.navy, 0.8)}"/>
    <circle cx="26" cy="24" r="8" fill="${B.red}"/>
    <text x="46" y="25" dominant-baseline="central" font-family="Bebas Neue" font-size="34" letter-spacing="3" fill="${B.white}">AI VISUALIZATION</text></g>`;
}

function progress(t) {
  if (TL.cover) return "";
  const u = clamp(t / TL.duration, 0, 1);
  return `<rect x="0" y="0" width="1080" height="7" fill="${rgba(B.navy, 0.5)}"/><rect x="0" y="0" width="${ov1(1080 * u)}" height="7" fill="${B.red}"/>`;
}

// Leesbaarheid: zachte navy verloop-schaduw boven (kopregel) en rond de ondertitels.
function shades() {
  return `<defs>
    <linearGradient id="gt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B.navy}" stop-opacity=".78"/><stop offset="1" stop-color="${B.navy}" stop-opacity="0"/></linearGradient>
    <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B.navy}" stop-opacity="0"/><stop offset=".5" stop-color="${B.navy}" stop-opacity=".45"/><stop offset="1" stop-color="${B.navy}" stop-opacity="0"/></linearGradient>
  </defs>
  <rect x="0" y="0" width="1080" height="560" fill="url(#gt)"/>
  ${TL.cover ? "" : `<rect x="0" y="${TL.style.subtitles.y - 260}" width="1080" height="520" fill="url(#gb)"/>`}`;
}

// Eindkaart in de uitloop: navy vlak, merknaam, rode lijn, tagline.
function endCard(t) {
  if (TL.cover) return "";
  const len = (TL.style.end_card || {}).seconds || 0;
  if (!len) return "";
  const last = TL.scenes[TL.scenes.length - 1];
  const t0 = Math.max(last.speech_end + 0.25, TL.duration - len);
  const p = ease(clamp((t - t0) / 0.5, 0, 1));
  if (p <= 0) return "";
  return `<rect width="1080" height="1920" fill="${rgba(B.navy, 0.82 * p)}"/>
    <g opacity="${p.toFixed(3)}" transform="translate(540 ${ov1(900 + (1 - p) * 30)})">
      <text text-anchor="middle" font-family="Bebas Neue" font-size="128" letter-spacing="6" fill="${B.white}">${esc(TL.channel_name.toUpperCase())}</text>
      <rect x="${ov1(-90 * p)}" y="34" width="${ov1(180 * p)}" height="8" fill="${B.red}"/>
      <text y="110" text-anchor="middle" font-family="Montserrat" font-weight="700" font-size="40" fill="${B.white}" opacity=".9">${esc(TL.tagline || "")}</text>
    </g>`;
}

function flashes(t) {
  let a = 0;
  for (const e of TL.events) {
    if (e.type === "whoosh") a = Math.max(a, 0.2 * decay(t - e.t, 0.14));
    if (e.type === "impact" && e.t < 0.05) a = Math.max(a, 0.45 * decay(t - e.t, 0.25));
    if (e.type === "sting") a = Math.max(a, 0.5 * decay(t - e.t, 0.3));
  }
  let dark = 0;  // twist: kort donker vlak vóór de onthulling
  for (const e of TL.events) if (e.type === "riser") dark = Math.max(dark, 0.35 * clamp(1 - Math.abs(t - e.t + 0.12) / 0.14, 0, 1));
  return (a > 0.005 ? `<rect width="1080" height="1920" fill="#fff" opacity="${a.toFixed(3)}"/>` : "") +
         (dark > 0.005 ? `<rect width="1080" height="1920" fill="${B.navy}" opacity="${dark.toFixed(3)}"/>` : "");
}

function renderFrame(n) {
  const t = n / TL.fps;
  document.getElementById("stage").innerHTML =
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
      ${shades()}${label(t)}${aiTag(t)}${subtitles(t)}${headline(t)}${progress(t)}${flashes(t)}${endCard(t)}</svg>`;
}

window.setup = setup;
window.renderFrame = renderFrame;
