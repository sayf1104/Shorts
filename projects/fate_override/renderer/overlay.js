// =====================================================================
//  OVERLAY — 2D graphics over the 3D frame (SVG). Two layers:
//   #fx  : headline, chapter badges, countdown, big text, CCTV UI, censor, FX  (in CLEAN and SHORT)
//   #cap : word-synced captions                                                 (SHORT only)
//  Safe zones (Shorts UI): top 0-200, bottom from 1500, right from x=940 (y 700-1500).
// =====================================================================
const W = 1080, H = 1920;
const fx = document.getElementById("fx"), capEl = document.getElementById("cap");
let TL, SHOTS, BEATS;
const CHAPTERS = { s5: [5, "THE PHONE CALL"], s4: [4, "THE PAY STUB"], s3: [3, "THE RED ROBBER"], s2: [2, "WRONG DELIVERY"], s1: [1, "THE INVISIBLE MAN"] };
const YEL = "#FFD60A", RED = "#FF2D3A";
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const easeOutBack = (u) => { u = clamp(u); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
const decay = (d, len) => (d < 0 || d > len ? 0 : 1 - d / len);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

const mctx = document.createElement("canvas").getContext("2d");
function textW(s, size) { mctx.font = `${size}px Anton`; return mctx.measureText(s).width; }

export function init(tl, shots) {
  TL = tl; SHOTS = shots; BEATS = tl.beats;
  layoutCaptions();
}
export function showCaptions(on) { capEl.style.display = on ? "block" : "none"; }

// ---------------- captions ----------------
const CAP = { size: 104, maxW: 800, lineH: 112 };
function layoutCaptions() {
  for (const g of TL.captions) {
    const words = g.words.map((w) => ({ ...w, label: w.text.toUpperCase() }));
    const space = textW(" ", CAP.size);
    // balanced split into max 2 lines
    const total = words.reduce((a, w) => a + textW(w.label, CAP.size), 0) + space * (words.length - 1);
    let lines = [words];
    if (total > CAP.maxW && words.length > 1) {
      let best = null;
      for (let k = 1; k < words.length; k++) {
        const a = words.slice(0, k), b = words.slice(k);
        const wa = a.reduce((s, w) => s + textW(w.label, CAP.size), 0) + space * (a.length - 1);
        const wb = b.reduce((s, w) => s + textW(w.label, CAP.size), 0) + space * (b.length - 1);
        const score = Math.max(wa, wb);
        if (!best || score < best.score) best = { score, lines: [a, b] };
      }
      lines = best.lines;
    }
    g.layout = lines.map((ln) => {
      const ws = ln.map((w) => textW(w.label, CAP.size));
      const lw = ws.reduce((a, b) => a + b, 0) + space * (ln.length - 1);
      const scale = lw > CAP.maxW ? CAP.maxW / lw : 1;
      let x = -lw / 2;
      return { scale, words: ln.map((w, i) => { const o = { ...w, x: x + ws[i] / 2 }; x += ws[i] + space; return o; }) };
    });
  }
}
function captions(t, shot) {
  const g = TL.captions.find((c) => t >= c.start && t < c.end);
  if (!g) return "";
  const y0 = shot.capY || 1255;
  const pop = easeOutBack((t - g.start) / 0.12) * 0.12 + 0.88;
  const n = g.layout.length;
  let out = "";
  g.layout.forEach((ln, li) => {
    const y = y0 + (li - (n - 1) / 2) * CAP.lineH;
    out += `<g transform="translate(540 ${y}) scale(${(pop * ln.scale).toFixed(3)})">`;
    for (const w of ln.words) {
      const spoken = t >= w.start;
      const active = t >= w.start && t < w.end + 0.05;
      const col = w.style === "r" ? RED : w.style === "y" ? YEL : "#FFFFFF";
      const sc = w.style && active ? 1 + 0.12 * easeOutBack((t - w.start) / 0.14) : active ? 1.04 : 1;
      const op = spoken ? 1 : 0.92;
      out += `<text x="${w.x.toFixed(1)}" y="0" transform="translate(${w.x.toFixed(1)} 0) scale(${sc.toFixed(3)}) translate(${(-w.x).toFixed(1)} 0)"
        font-family="Anton" font-size="${CAP.size}" text-anchor="middle" dominant-baseline="central" fill="${col}" fill-opacity="${op}"
        stroke="#000" stroke-width="16" stroke-linejoin="round" paint-order="stroke" filter="url(#capShadow)">${esc(w.label)}</text>`;
    }
    out += "</g>";
  });
  return out;
}

// ---------------- pieces ----------------
let HL_SIZE = 0;
function headline(t, shot) {
  if (!HL_SIZE) { HL_SIZE = 110; while (textW("5 DUMBEST ROBBERS", HL_SIZE) + 4 * 17 > 790) HL_SIZE -= 2; }
  if (!shot.ov || !shot.ov.headline) return "";
  const y = 300;
  return `<g filter="url(#shadow)">
    <rect x="${540 - 440}" y="${y - 74}" width="880" height="148" rx="22" fill="#0b0b0f" fill-opacity="0.78" stroke="${YEL}" stroke-width="5"/>
    <text x="540" y="${y + 4}" font-family="Anton" font-size="${HL_SIZE}" text-anchor="middle" dominant-baseline="central" fill="#fff" letter-spacing="2">
      <tspan fill="${YEL}">5</tspan> DUMBEST <tspan fill="${RED}">ROBBERS</tspan></text></g>`;
}
function chapter(t) {
  const b = BEATS.find((x) => t >= x.start && t < x.end);
  if (!b || !CHAPTERS[b.id]) return "";
  const [n, title] = CHAPTERS[b.id];
  const u = easeOut((t - b.start - 0.75) / 0.3);
  if (u <= 0) return "";
  const y = 290 - (1 - u) * 60;
  const tw = textW(title, 74) + 60;
  const x0 = 540 - (tw + 150) / 2;
  return `<g opacity="${u.toFixed(2)}" filter="url(#shadow)">
    <rect x="${x0}" y="${y - 58}" width="150" height="116" rx="18" fill="${YEL}"/>
    <text x="${x0 + 75}" y="${y + 3}" font-family="Anton" font-size="90" text-anchor="middle" dominant-baseline="central" fill="#111">#${n}</text>
    <rect x="${x0 + 150}" y="${y - 50}" width="${tw}" height="100" rx="12" fill="#0b0b0f" fill-opacity="0.82"/>
    <text x="${x0 + 150 + tw / 2}" y="${y + 3}" font-family="Anton" font-size="74" text-anchor="middle" dominant-baseline="central" fill="#fff">${title}</text></g>`;
}
function countdown(t) {
  const b = BEATS.find((x) => t >= x.start && t < x.end);
  if (!b || !CHAPTERS[b.id]) return "";
  const n = CHAPTERS[b.id][0];
  const d = t - b.start;
  if (d > 1.0) return "";
  let out = `<rect width="${W}" height="${H}" fill="#000" opacity="${(0.42 * (d < 0.8 ? 1 : 1 - (d - 0.8) / 0.2)).toFixed(2)}"/>`;
  // previous number slides out to the left (5 -> 4 -> ...)
  if (n < 5 && d < 0.28) {
    const u = easeOut(d / 0.28);
    out += `<text x="${540 - u * 900}" y="900" font-family="Anton" font-size="640" text-anchor="middle" dominant-baseline="central"
      fill="#fff" fill-opacity="${(1 - u).toFixed(2)}" stroke="#000" stroke-width="20" paint-order="stroke">${n + 1}</text>`;
  }
  // rays
  const ru = easeOut(d / 0.35);
  let rays = "";
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + d * 0.8, a2 = a + 0.09;
    const R = 1400 * ru;
    rays += `<path d="M540 900 L${540 + Math.cos(a) * R} ${900 + Math.sin(a) * R} L${540 + Math.cos(a2) * R} ${900 + Math.sin(a2) * R} Z" fill="${k % 2 ? YEL : RED}" opacity="0.22"/>`;
  }
  const s = d < 0.08 ? 0 : easeOutBack((d - 0.08) / 0.25);
  const out1 = d > 0.75 ? easeOut((d - 0.75) / 0.25) : 0;
  const x = 540 + (n < 5 ? (1 - easeOut((d - 0.08) / 0.2)) * 700 : 0);
  const sc = s * (1 - out1 * 0.7);
  const ty = 900 - out1 * 560;
  out += `<g opacity="${(1 - out1 * 0.4).toFixed(2)}">${rays}
    <g transform="translate(${x} ${ty}) scale(${sc.toFixed(3)})">
      <text x="0" y="0" font-family="Anton" font-size="640" text-anchor="middle" dominant-baseline="central" fill="${YEL}" stroke="#000" stroke-width="22" paint-order="stroke" filter="url(#shadow)">${n}</text>
    </g></g>`;
  return out;
}
function bigText(t, shot, lt) {
  const b = shot.ov && shot.ov.big;
  if (!b) return "";
  const d = lt - b.t0;
  if (d < 0 || (b.t1 && lt > b.t1)) return "";
  if (b.kind === "money") {
    const u = easeOut(d / (b.count || 1.1));
    const val = Math.round(u * 700000 / 1000) * 1000;
    const txt = "£" + val.toLocaleString("en-GB");
    const sc = easeOutBack(d / 0.2);
    return `<g transform="translate(540 ${b.y || 640}) scale(${sc.toFixed(3)}) rotate(-3)" filter="url(#shadow)">
      <text x="0" y="0" font-family="Anton" font-size="200" text-anchor="middle" dominant-baseline="central" fill="url(#gold)" stroke="#2a1800" stroke-width="16" paint-order="stroke">${txt}</text></g>`;
  }
  // stamp
  const sc = d < 0.12 ? 2.2 - 1.2 * (d / 0.12) : 1;
  const lines = b.text.split("|");
  const lh = b.size * 1.05;
  const wmax = Math.max(...lines.map((l) => textW(l, b.size))) + 70;
  const hbox = lh * lines.length + 40;
  return `<g transform="translate(540 ${b.y || 700}) rotate(${b.rot ?? -4}) scale(${sc.toFixed(3)})" opacity="${clamp(d / 0.06).toFixed(2)}" filter="url(#shadow)">
    <rect x="${-wmax / 2}" y="${-hbox / 2}" width="${wmax}" height="${hbox}" rx="10" fill="${b.bg || RED}" stroke="#fff" stroke-width="8"/>
    ${lines.map((l, i) => `<text x="0" y="${(i - (lines.length - 1) / 2) * lh + 4}" font-family="Anton" font-size="${b.size}" text-anchor="middle" dominant-baseline="central" fill="${b.fg || "#fff"}">${esc(l)}</text>`).join("")}</g>`;
}
function censor(t, shot, lt, ctx) {
  const c = shot.ov && shot.ov.censor;
  if (!c || lt < (c.t0 || 0)) return "";
  const pr = ctx.PROPS[c.prop];
  if (!pr || !pr.g.visible) return "";
  const [cx, cy] = ctx.project(pr.g, [0, 0, 0]);
  const [ex] = ctx.project(pr.g, [0.16, 0, 0]);
  const size = clamp(Math.abs(ex - cx) * 2.2, 120, 520);
  const n = 7, cell = size / n;
  let out = "";
  for (let i = 0; i < n; i++) for (let j = 0; j < n - 2; j++) {
    const v = 30 + ((i * 37 + j * 61 + Math.floor(lt * 8) * 13) % 70);
    out += `<rect x="${(cx - size / 2 + i * cell).toFixed(1)}" y="${(cy - (size * (n - 2)) / n / 2 + j * cell).toFixed(1)}" width="${(cell + 0.5).toFixed(1)}" height="${(cell + 0.5).toFixed(1)}" fill="rgb(${v},${v},${v + 6})"/>`;
  }
  const lab = c.label && lt >= (c.labelAt ?? c.t0);
  const ls = lab ? easeOutBack((lt - (c.labelAt ?? c.t0)) / 0.18) : 0;
  return out + (lab ? `<g transform="translate(540 600) scale(${ls.toFixed(3)}) rotate(-6)" filter="url(#shadow)">
    <rect x="-210" y="-55" width="420" height="110" rx="12" fill="${RED}" stroke="#fff" stroke-width="7"/>
    <text x="0" y="5" font-family="Anton" font-size="84" text-anchor="middle" dominant-baseline="central" fill="#fff">${c.label}</text></g>` : "");
}
function cctv(t, shot, lt, ctx) {
  if (!shot.ov || !shot.ov.cctv) return "";
  const blink = Math.floor(t * 2) % 2 === 0;
  let out = `<rect width="${W}" height="${H}" fill="url(#scan)" opacity="0.5"/>`;
  const m = 70, L = 110, y0 = 360, y1 = 1480;
  out += `<g stroke="#fff" stroke-width="7" fill="none" opacity="0.9">
    <path d="M${m} ${y0 + L} V${y0} H${m + L}"/><path d="M${W - m - L} ${y0} H${W - m} V${y0 + L}"/>
    <path d="M${m} ${y1 - L} V${y1} H${m + L}"/><path d="M${W - m - L} ${y1} H${W - m} V${y1 - L}"/></g>`;
  out += `<g font-family="Anton" font-size="58" fill="#fff">
    ${blink ? `<circle cx="${m + 50}" cy="${y0 + 70}" r="18" fill="${RED}"/>` : ""}
    <text x="${m + 84}" y="${y0 + 90}">REC</text>
    <text x="${W - m - 40}" y="${y0 + 90}" text-anchor="end">CAM 02</text>
    <text x="${m + 40}" y="${y0 + 160}">${shot.ov.cctvDate || ""}</text></g>`;
  const tg = shot.ov.target;
  if (tg && lt >= tg.t0) {
    const a = ctx.ACT[tg.actor];
    if (a && a.group.visible) {
      const [hx, hy] = ctx.project(a.head, [0, 0, 0]);
      const [, ty] = ctx.project(a.head, [0, 0.2, 0]);
      const r = Math.abs(hy - ty) * 1.25 * (1 + 1.2 * (1 - easeOut((lt - tg.t0) / 0.3)));
      const c = RED, l = r * 0.45;
      out += `<g stroke="${c}" stroke-width="8" fill="none">
        <path d="M${hx - r} ${hy - r + l} V${hy - r} H${hx - r + l}"/><path d="M${hx + r - l} ${hy - r} H${hx + r} V${hy - r + l}"/>
        <path d="M${hx - r} ${hy + r - l} V${hy + r} H${hx - r + l}"/><path d="M${hx + r - l} ${hy + r} H${hx + r} V${hy + r - l}"/></g>`;
    }
  }
  return out;
}
function oops(t, shot, lt) {
  const o = shot.ov && shot.ov.oops;
  if (!o || lt < o.t0) return "";
  const d = lt - o.t0;
  const sc = d < 0.1 ? 2.4 - 1.4 * (d / 0.1) : 1 + Math.sin(d * 6) * 0.02;
  return `<g transform="translate(540 ${o.y || 760}) rotate(-8) scale(${sc.toFixed(3)})" filter="url(#shadow)">
    <text x="0" y="0" font-family="Anton" font-size="300" text-anchor="middle" dominant-baseline="central" fill="${YEL}" stroke="#000" stroke-width="22" paint-order="stroke">OOPS.</text></g>
    <rect x="24" y="24" width="${W - 48}" height="${H - 48}" fill="none" stroke="#fff" stroke-width="10" opacity="0.85"/>`;
}
function dream(t, shot, lt) {
  const d = shot.ov && shot.ov.dream;
  if (!d) return "";
  const u = easeOut(lt / 0.4);
  let sp = "";
  for (let k = 0; k < 22; k++) {
    const a = k * 2.39996, r = 180 + (k * 53) % 300;
    const x = 540 + Math.cos(a + lt * 0.6) * r, y = (d.cy || 900) + Math.sin(a + lt * 0.6) * r * 1.3;
    const s = (0.5 + 0.5 * Math.sin(lt * 7 + k)) * 26 * u;
    sp += `<path d="M${x} ${y - s} L${x + s * 0.25} ${y - s * 0.25} L${x + s} ${y} L${x + s * 0.25} ${y + s * 0.25} L${x} ${y + s} L${x - s * 0.25} ${y + s * 0.25} L${x - s} ${y} L${x - s * 0.25} ${y - s * 0.25} Z" fill="#fff8d0" opacity="0.9"/>`;
  }
  return `<rect width="${W}" height="${H}" fill="url(#dreamVig)" opacity="${u.toFixed(2)}"/>${sp}
    <g opacity="${u.toFixed(2)}" filter="url(#shadow)"><rect x="340" y="${(d.labelY || 1490) - 50}" width="400" height="92" rx="46" fill="#5b3fa8" fill-opacity="0.85"/>
    <text x="540" y="${(d.labelY || 1490) - 2}" font-family="Anton" font-size="56" text-anchor="middle" dominant-baseline="central" fill="#fff">IN HIS MIND...</text></g>`;
}
function numbers(t, shot, lt, ctx) {
  const ns = shot.ov && shot.ov.numbers;
  if (!ns) return "";
  let out = "";
  for (const nb of ns) {
    if (lt < nb.t) continue;
    const a = ctx.ACT[nb.actor];
    if (!a || !a.group.visible) continue;
    const [hx, hy] = ctx.project(a.head, [0, 0.42, 0]);
    const s = easeOutBack((lt - nb.t) / 0.22);
    out += `<g transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)}) scale(${s.toFixed(3)})" filter="url(#shadow)">
      <circle r="72" fill="${YEL}" stroke="#000" stroke-width="8"/>
      <text y="6" font-family="Anton" font-size="104" text-anchor="middle" dominant-baseline="central" fill="#111">${nb.n}</text></g>`;
  }
  return out;
}
function flashes(t, shot, lt, ctx) {
  let white = 0, red = 0, lines = 0;
  for (const e of ctx.EVENTS) {
    if (e.type === "whoosh") white = Math.max(white, 0.55 * decay(t - e.t, 0.12));
    if (e.type === "flash") white = Math.max(white, 0.9 * decay(t - e.t, 0.18));
    if (e.type === "splash") red = Math.max(red, 0.65 * decay(t - e.t, 0.5));
    if (e.type === "impact" || e.type === "boom" || e.type === "reveal") lines = Math.max(lines, decay(t - e.t, 0.45));
  }
  if (shot.ov && shot.ov.speed) lines = Math.max(lines, shot.ov.speed);
  let out = "";
  if (lines > 0.02) {
    let sl = "";
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2 + Math.sin(k * 12.9 + Math.floor(t * 30)) * 0.05;
      const r0 = 520 + ((k * 97 + Math.floor(t * 30) * 31) % 200);
      sl += `<line x1="${540 + Math.cos(a) * r0}" y1="${960 + Math.sin(a) * r0 * 1.5}" x2="${540 + Math.cos(a) * 1600}" y2="${960 + Math.sin(a) * 2400}" stroke="#fff" stroke-width="${3 + (k % 4) * 2}" opacity="${(0.55 * lines).toFixed(2)}"/>`;
    }
    out += sl;
  }
  if (red > 0.01) out += `<rect width="${W}" height="${H}" fill="#E0102A" opacity="${red.toFixed(2)}" style="mix-blend-mode:multiply"/>`;
  if (white > 0.01) out += `<rect width="${W}" height="${H}" fill="#fff" opacity="${white.toFixed(2)}"/>`;
  return out;
}

const DEFS = `<defs>
  <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient>
  <radialGradient id="dreamVig" cx="0.5" cy="0.47" r="0.72"><stop offset="0.5" stop-color="#b48cff" stop-opacity="0"/><stop offset="1" stop-color="#e8d8ff" stop-opacity="0.85"/></radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3A0"/><stop offset="0.5" stop-color="#FFD60A"/><stop offset="1" stop-color="#E09A00"/></linearGradient>
  <pattern id="scan" width="4" height="6" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#000" opacity="0.35"/></pattern>
  <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#000" flood-opacity="0.55"/></filter>
  <filter id="capShadow" x="-20%" y="-30%" width="140%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="4" flood-color="#000" flood-opacity="0.6"/></filter>
</defs>`;

export function draw(t, shot, lt, ctx) {
  const vig = shot.ov && shot.ov.vig != null ? shot.ov.vig : 1;
  fx.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${DEFS}
    <rect width="${W}" height="${H}" fill="url(#vig)" opacity="${vig}"/>
    ${cctv(t, shot, lt, ctx)}${dream(t, shot, lt)}${censor(t, shot, lt, ctx)}${numbers(t, shot, lt, ctx)}
    ${bigText(t, shot, lt)}${oops(t, shot, lt)}${headline(t, shot)}${chapter(t)}${countdown(t)}${flashes(t, shot, lt, ctx)}</svg>`;
  capEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${DEFS}${captions(t, shot)}</svg>`;
}

// TV lower third (generic newscast graphic, no real branding)
export function lowerThirdTexture(THREE) {
  const c = document.createElement("canvas"); c.width = 540; c.height = 400;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 540, 400);
  g.fillStyle = "rgba(180,10,20,0.95)"; g.fillRect(20, 300, 150, 40);
  g.fillStyle = "#fff"; g.font = "28px Anton"; g.fillText("BREAKING", 34, 331);
  g.fillStyle = "rgba(255,255,255,0.95)"; g.fillRect(20, 340, 500, 44);
  g.fillStyle = "#111"; g.font = "32px Anton"; g.fillText("HAVE YOU SEEN THIS MAN?", 34, 374);
  g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(20, 20, 120, 32); g.fillStyle = "#fff"; g.font = "22px Anton"; g.fillText("EVENING NEWS", 28, 44);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
