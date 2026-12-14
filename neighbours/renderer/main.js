// =====================================================================
//  THE NEIGHBOURS — frame-renderer. timeline.json -> SVG per frame.
//  Toestand van de wereld komt uit "start_state" + "set"-events (in de tijd), zodat elk frame los te tekenen is.
//  Beweging alleen met een reden: praten (mond + lijf op de stem), emotie, lampjes die knipperen, camera-cut op een regel.
// =====================================================================
import { setSvg, W, H } from "./set.js";
import { CHARACTERS, INK } from "./characters.js";
import { drawProp, twistAt, LEVEL_SCALE, mix } from "./props.js";

// personages onderin, zodat de huizen (en de lampjes = de grap) helemaal zichtbaar blijven
let POS = { gary: [270, 1800, 0.78], doug: [810, 1800, 0.7] };
let HEAD = {};
// afleveringen met voorwerpen: personages iets naar binnen, voorwerpen naast hun huis (grond y=1230)
const PROP_AT = { gary: [205, 1230], doug: [935, 1230] };
let TL = null, PROPS_MODE = false;
let FORCE = null;   // cold open: toestand vastzetten op het reuzenmoment

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const easeOutBack = (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const decay = (d, k) => (d < 0 ? 0 : Math.exp(-d / k));

function setup(tl) {
  TL = tl;
  PROPS_MODE = (tl.start_state || {}).layout === "props";
  if (PROPS_MODE) POS = { gary: [400, 1800, 0.72], doug: [745, 1800, 0.66] };
  HEAD = { gary: [POS.gary[0], POS.gary[1] - 800 * POS.gary[2]], doug: [POS.doug[0], POS.doug[1] - 935 * POS.doug[2]] };
}

// ------------------------------------------------------------ voorwerpen + twist
// huidige schaal van een voorwerp: groeit met een kleine overshoot als het niveau omhoog gaat
function levelAt(key, t) {
  if (FORCE && FORCE[key] !== undefined) return { lvl: FORCE[key], lv: LEVEL_SCALE[FORCE[key]] };
  let prev = 0, cur = (TL.start_state || {})[key] || 0, tc = -9;
  for (const e of TL.events) { if (e.t > t) break; if (e.type === "set" && e.key === key) { prev = cur; cur = e.value; tc = e.t; } }
  const u = clamp((t - tc) / 0.45, 0, 1);
  return { lvl: cur, lv: LEVEL_SCALE[prev] + (LEVEL_SCALE[cur] - LEVEL_SCALE[prev]) * easeOutBack(u) };
}
function twistNow(t) {
  const e = TL.events.find((ev) => ev.type === "twist");
  if (!e || t < e.t) return null;
  const dur = e.dur || 2.5, dt = t - e.t;
  const { lv } = levelAt("g_level", t);
  const [x, y] = PROP_AT.gary, [gx, gy] = POS.gary;
  return { ...twistAt(e.kind, { u: clamp(dt / dur, 0, 1), dt, t, x, y, lv, gx, gy, mode: e.mode, color: e.color, leaves: e.leaves }), kind: e.kind };
}
function garyProp(s, t, tw) {
  const name = s.g_prop; if (!name) return "";
  const { lv, lvl } = levelAt("g_level", t);
  const pt = (tw && tw.pt) || {}, po = (tw && tw.po) || {};
  const [x, y] = PROP_AT.gary;
  const sc = pt.scale || 1;
  const rot = pt.center ? `rotate(${(pt.rot || 0).toFixed(1)} 0 ${(-100 * lv).toFixed(0)})` : `rotate(${((pt.rot || 0) + (pt.tilt || 0)).toFixed(1)})`;
  const inner = drawProp(name, 0, 0, lv, lvl, "gary", t, po);
  const g = `<g transform="translate(${(x + (pt.dx || 0)).toFixed(1)} ${(y + (pt.dy || 0) + (pt.sinkY || 0)).toFixed(1)}) ${rot} scale(${((pt.sx || 1) * sc * (pt.flip ? -1 : 1)).toFixed(3)} ${((pt.sy ?? 1) * sc).toFixed(3)})" opacity="${pt.op ?? 1}">${inner}</g>`;
  const clip = pt.sinkY ? `<clipPath id="ground"><rect x="-600" y="-600" width="2400" height="${y + 600}"/></clipPath>` : "";
  return clip + (pt.sinkY ? `<g clip-path="url(#ground)">${g}</g>` : g);
}
function dougProp(s, t) {
  if (!s.d_prop) return "";
  const [x, y] = PROP_AT.doug;
  return drawProp(s.d_prop, x, y, LEVEL_SCALE[s.d_level || 1], s.d_level || 1, "doug", t, {});
}
// sneeuw: wit gazon, sneeuw op de daken, grijzere lucht
function snowRoofs() {
  const roof = (cx) => `<path d="M${cx - 270} 646 L${cx} 470 L${cx + 270} 646 L${cx + 240} 640 Q${cx + 120} 580 ${cx} 520 Q${cx - 120} 580 ${cx - 240} 640Z" fill="#F4FAFF" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
  return roof(270) + roof(810);
}
// schaduwboom bij Doug (zijn sneeuwpop staat in de schaduw)
function shadeTree() {
  return `<ellipse cx="960" cy="1240" rx="190" ry="60" fill="#8FA8C8" opacity="0.55"/>
    <rect x="1030" y="900" width="44" height="340" fill="#7A4A2A" stroke="${INK}" stroke-width="8"/>
    <path d="M900 980 Q880 760 1050 700 Q1180 720 1160 980Z" fill="#2E8B57" stroke="${INK}" stroke-width="8"/>
    <path d="M930 860 Q1000 800 1060 820" stroke="#F4FAFF" stroke-width="14" fill="none" stroke-linecap="round"/>`;
}
// geverfd gazon van Gary (neon), spoelt weg in de regen
function lawnPaint(s, t, tw) {
  const lvl = levelAt("g_level", t).lvl;
  const wash = tw && tw.lawnWash !== undefined ? tw.lawnWash : 0;
  const op = [0, 0.35, 0.6, 0.85][lvl] * (1 - wash);
  if (op <= 0) return "";
  return `<rect x="0" y="1080" width="540" height="840" fill="#39FF14" opacity="${op.toFixed(2)}"/>${lvl >= 3 ? `<rect x="40" y="640" width="460" height="450" fill="#39FF14" opacity="${(0.55 * (1 - wash)).toFixed(2)}"/>` : ""}`;
}

// ------------------------------------------------------------ toestand op tijd t
function stateAt(t) {
  const s = { night: true, doug_lights: 0, gary_lights: 0, plugged: true, ...TL.start_state };
  const since = {};
  for (const e of TL.events) {
    if (e.t > t) break;
    if (e.type === "set") { s[e.key] = e.value; since[e.key] = e.t; }
    if (e.type === "unplug") { s.plugged = false; since.unplug = e.t; }
  }
  s.since = since;
  if (FORCE) Object.assign(s, FORCE);
  return s;
}

function lineAt(t) {
  let cur = null, last = null;
  for (const ln of TL.lines) { if (t >= ln.start - 0.05) last = ln; if (t >= ln.start - 0.05 && t <= ln.end + 0.05) cur = ln; }
  return { cur, last };
}

// mondvorm (Rhubarb) van wie nu praat
function visAt(ln, t) {
  if (!ln) return null;
  for (const c of ln.cues) if (t >= c.s && t < c.e) return c.v;
  return "X";
}

// emotie per personage: laatste regel waarin hij spreekt ("emo") of reageert ("react")
function emoAt(id, t) {
  // alle emotiewissels in tijdsvolgorde (regels + losse "emo"-events); de laatste vóór t telt
  const ch = [{ t: -1, e: (TL.start_state.emo || {})[id] || "neutral" }];
  for (const ln of TL.lines) {
    if (ln.who === id && ln.emo) ch.push({ t: ln.start - 0.05, e: ln.emo });
    if (ln.react && ln.react[id]) ch.push({ t: ln.start - 0.05, e: ln.react[id] });
  }
  for (const ev of TL.events) if (ev.type === "emo" && ev.who === id) ch.push({ t: ev.t, e: ev.emo });
  ch.sort((x, y) => x.t - y.t);
  let e = ch[0].e;
  for (const c of ch) if (c.t <= t) e = c.e;
  return e;
}

// ------------------------------------------------------------ lampjes
const BULB = ["#FF3B3B", "#3BFF7A", "#FFD23F", "#3BA8FF", "#FF6FD8"];
function bulb(x, y, c, on, r = 9) {
  if (!on) return `<ellipse cx="${x}" cy="${y}" rx="${r * 0.75}" ry="${r}" fill="#3a3a48" stroke="${INK}" stroke-width="2"/>`;
  return `<circle cx="${x}" cy="${y}" r="${r * 3.2}" fill="url(#glow_${c.slice(1)})"/>
    <ellipse cx="${x}" cy="${y}" rx="${r * 0.75}" ry="${r}" fill="${c}" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="${x - r * 0.25}" cy="${y - r * 0.35}" rx="${r * 0.2}" ry="${r * 0.3}" fill="#fff" opacity="0.8"/>`;
}
const glowDefs = () => [...BULB, "#FFF4C2"].map((c) => `<radialGradient id="glow_${c.slice(1)}"><stop offset="0" stop-color="${c}" stop-opacity="0.75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join("");

// lijn van lampjes tussen twee punten met een lichte doorhang
function string(x0, y0, x1, y1, n, colorFn, on, sag = 14, r = 9) {
  let wire = `M${x0} ${y0}`, b = "";
  for (let k = 0; k <= n; k++) {
    const u = k / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI * n) * 0 + sag * Math.abs(Math.sin(u * Math.PI * Math.max(1, n / 3)));
    wire += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
    b += bulb(x.toFixed(1), (y + r).toFixed(1), colorFn(k), on(k), r);
  }
  return `<path d="${wire}" fill="none" stroke="#1E3A1E" stroke-width="3"/>${b}`;
}

function roofLines(cx, colorFn, on, n, r) {
  return string(cx - 270, 652, cx, 476, n, colorFn, on, 10, r) + string(cx, 476, cx + 270, 652, n, (k) => colorFn(k + n), (k) => on(k + n), 10, r);
}

function dougLights(s, t) {
  if (!s.doug_lights) return "";
  const warm = () => "#FFF4C2", on = () => true;
  return roofLines(810, warm, on, 9, 8) + string(694, 900, 694, 1080, 5, warm, on, 0, 7) + string(806, 900, 806, 1080, 5, warm, on, 0, 7)
    + string(694, 900, 806, 900, 3, warm, on, 6, 7)
    + `<g transform="translate(810 445)"><path d="M0 -40 L11 -12 L40 -12 L17 6 L26 36 L0 18 L-26 36 L-17 6 L-40 -12 L-11 -12Z" fill="#FFF4C2" stroke="${INK}" stroke-width="5"/></g>`;
}

function garyLights(s, t) {
  const lv = s.gary_lights, live = s.plugged;
  if (!lv) return "";
  const blink = lv >= 3 ? 7 : lv >= 2 ? 3 : 1.5;   // hoe meer lampjes, hoe drukker het knippert
  const col = (k) => BULB[(k + Math.floor(t * blink)) % BULB.length];
  const on = (k) => live && (lv < 2 || (k + Math.floor(t * blink * 2)) % 4 !== 0);
  let s1 = roofLines(270, col, on, 11, 10);
  // ramen en deur
  s1 += string(95, 715, 205, 715, 4, col, on, 8) + string(335, 715, 445, 715, 4, col, on, 8) + string(330, 895, 430, 895, 4, col, on, 6);
  if (lv >= 2) {
    // hele gevel vol + rendier en een reuzenster op het dak, sneeuwpop-ballon in de tuin
    for (let row = 0; row < 6; row++) s1 += string(50, 690 + row * 70, 490, 690 + row * 70, 12, (k) => col(k + row), (k) => on(k + row), 10, 10);
    s1 += reindeer(140, 540, live, t) + star(270, 440, live, t, 1.4) + inflatable(70, 1240, live, s, t);
  }
  if (lv >= 3) s1 += sign(270, 590, live, t);
  if (lv >= 3 && live) {
    // lichtbundels de lucht in
    for (let k = 0; k < 3; k++) { const a = Math.sin(t * 0.8 + k * 2) * 18 + (k - 1) * 22;
      s1 = `<path d="M270 1080 L${270 + Math.sin((a - 4) * Math.PI / 180) * -1600} ${1080 - 1600} L${270 + Math.sin((a + 4) * Math.PI / 180) * -1600} ${1080 - 1600}Z" fill="#FFF4C2" opacity="0.18"/>` + s1; }
  }
  return s1;
}

// lichtbord op het dak bij niveau 3
function sign(x, y, on, t) {
  const txt = "MERRY XMAS", flick = on && Math.floor(t * 6) % 2;
  return `<g transform="translate(${x} ${y}) rotate(-4)">
    <rect x="-200" y="-52" width="400" height="96" rx="14" fill="#2a1030" stroke="${INK}" stroke-width="7"/>
    ${on ? `<text y="22" text-anchor="middle" font-family="Bangers" font-size="76" letter-spacing="4" fill="none" stroke="${flick ? "#FF6FD8" : "#3BFF7A"}" stroke-width="14" opacity="0.5">${txt}</text>` : ""}
    <text y="22" text-anchor="middle" font-family="Bangers" font-size="76" letter-spacing="4" fill="${on ? (flick ? "#FFD6F4" : "#D6FFE4") : "#555"}">${txt}</text></g>`;
}
function star(x, y, on, t, sc) {
  const c = on ? "#FFD23F" : "#555";
  return `<g transform="translate(${x} ${y}) scale(${sc})">${on ? `<circle r="70" fill="url(#glow_FFD23F)"/>` : ""}<path d="M0 -40 L11 -12 L40 -12 L17 6 L26 36 L0 18 L-26 36 L-17 6 L-40 -12 L-11 -12Z" fill="${c}" stroke="${INK}" stroke-width="5"/></g>`;
}
function reindeer(x, y, on, t) {
  const b = on ? "#C98A4B" : "#4a4a55";
  return `<g transform="translate(${x} ${y})">
    <ellipse cx="0" cy="0" rx="55" ry="28" fill="${b}" stroke="${INK}" stroke-width="5"/>
    <path d="M-35 20 L-38 60 M-15 22 L-15 60 M20 22 L20 60 M40 18 L42 60" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
    <path d="M40 -10 L60 -55" stroke="${b}" stroke-width="22" stroke-linecap="round"/>
    <ellipse cx="72" cy="-62" rx="26" ry="18" fill="${b}" stroke="${INK}" stroke-width="5"/>
    <path d="M60 -78 L50 -110 M50 -100 L38 -108 M75 -78 L80 -112 M80 -100 L92 -108" stroke="#7A4A2A" stroke-width="6" stroke-linecap="round"/>
    ${on ? `<circle cx="96" cy="-60" r="30" fill="url(#glow_FF3B3B)"/>` : ""}<circle cx="96" cy="-60" r="10" fill="${on ? "#FF3B3B" : "#5a3a3a"}" stroke="${INK}" stroke-width="3"/></g>`;
}
// opblaas-sneeuwpop: zakt in elkaar als de stroom eraf gaat
function inflatable(x, y, on, s, t) {
  const d = s.since.unplug !== undefined ? clamp((t - s.since.unplug) / 1.2, 0, 1) : 0;
  const sy = 1 - 0.78 * d, lean = d * 25;
  return `<g transform="translate(${x} ${y}) rotate(${lean}) scale(${1 + d * 0.3} ${sy})">
    <ellipse cx="0" cy="-70" rx="75" ry="70" fill="#fff" stroke="${INK}" stroke-width="6"/>
    <ellipse cx="0" cy="-185" rx="52" ry="50" fill="#fff" stroke="${INK}" stroke-width="6"/>
    <circle cx="-17" cy="-195" r="6" fill="${INK}"/><circle cx="17" cy="-195" r="6" fill="${INK}"/>
    <path d="M0 -183 L36 -176 L0 -170Z" fill="#FF8A3D" stroke="${INK}" stroke-width="3"/>
    <rect x="-38" y="-265" width="76" height="45" rx="6" fill="#1E1B2E"/><rect x="-55" y="-228" width="110" height="12" rx="5" fill="#1E1B2E"/>
    <path d="M-50 -140 Q0 -120 50 -140" stroke="#D9483B" stroke-width="16" fill="none" stroke-linecap="round"/></g>`;
}

// Gary zelf in de lampjes (niveau 3) + snor-lampjes (op batterij: blijven aan, ook zonder stroom)
function garyWrapped(s, t) {
  if (s.gary_lights < 3) return "";
  const [x, y, sc] = POS.gary;
  const live = s.plugged;
  let b = "";
  for (let k = 0; k < 14; k++) {
    const u = k / 13, yy = -330 - u * 280, xx = Math.sin(u * Math.PI * 3) * (150 - Math.abs(u - 0.5) * 40);
    b += bulb(xx.toFixed(0), yy.toFixed(0), BULB[(k + Math.floor(t * 7)) % 5], live && (k + Math.floor(t * 14)) % 4 !== 0, 11);
  }
  const ms = [[-150, 100], [-110, 104], [-60, 102], [-20, 94], [20, 94], [60, 102], [110, 104], [150, 100]];
  const mb = ms.map(([mx, my], k) => bulb(mx, -800 + my + 8, BULB[(k + Math.floor(t * 4)) % 5], (k + Math.floor(t * 4)) % 2 === 0, 9)).join("");
  return `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M-150 -330 Q0 -300 150 -390 Q0 -420 -150 -470 Q0 -500 150 -560 Q0 -590 -120 -610" fill="none" stroke="#1E3A1E" stroke-width="4"/>${b}${mb}</g>`;
}

// verlengsnoer: van Dougs stopcontact over het hek naar Gary's huis (de hele tijd zichtbaar, niemand let erop)
function cord(s, t, reveal) {
  const plugX = s.plugged ? 640 : null;
  const path = "M640 1088 C640 1180 600 1230 560 1235 L540 1190 L520 1235 C470 1240 470 1150 470 1088";
  let g = "";
  if (reveal > 0) g = `<path d="${path}" fill="none" stroke="#FFE066" stroke-width="${26 + 10 * Math.sin(t * 10)}" opacity="${0.85 * reveal}" stroke-linecap="round"/>`;
  let end = "";
  if (s.plugged) end = `<rect x="626" y="1070" width="28" height="26" rx="4" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="632" y="1078" width="16" height="12" rx="2" fill="#FF8A3D" stroke="${INK}" stroke-width="3"/>`;
  else end = `<rect x="626" y="1070" width="28" height="26" rx="4" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
  const drawn = s.plugged ? path : "M690 1180 C640 1220 600 1230 560 1235 L540 1190 L520 1235 C470 1240 470 1150 470 1088";
  return `${g}<path d="${drawn}" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="${drawn}" fill="none" stroke="#FF8A3D" stroke-width="7" stroke-linecap="round"/>${end}`;
}

// ------------------------------------------------------------ camera
// "cam" op een regel: wide | gary | doug | cord. Harde cut bij het begin van de regel (J-cut 0,1 s), daarna heel rustige push.
function cameraAt(t) {
  // laatste camerawissel in de tijd: begin van een regel (zijn "cam") of een los "cam"-event
  const cuts = TL.lines.map((ln) => ({ kind: ln.cam || "wide", t0: ln.start - 0.1 }))
    .concat(TL.events.filter((e) => e.type === "cam").map((e) => ({ kind: e.shot, t0: e.t })))
    .filter((c) => c.t0 <= t).sort((a, b) => a.t0 - b.t0);
  const shot = cuts.length ? cuts[cuts.length - 1] : { kind: "wide", t0: 0 };
  const d = t - shot.t0;
  const push = 1 + Math.min(0.04, d * 0.015);
  let cx = 540, cy = 960, z = 1;
  if (shot.kind === "gary") { [cx, cy] = [HEAD.gary[0] + 90, HEAD.gary[1] + 60]; z = 1.55; }
  if (shot.kind === "doug") { [cx, cy] = [HEAD.doug[0] - 90, HEAD.doug[1] + 60]; z = 1.55; }
  if (shot.kind === "cord") { [cx, cy] = [555, 1160]; z = 2.4; }
  if (shot.kind === "house") { [cx, cy] = [400, 900]; z = 1.25; }
  if (shot.kind === "medium") { [cx, cy] = [540, 1150]; z = 1.25; }
  if (shot.kind === "gprop") { [cx, cy] = [300, 1020]; z = 1.3; }
  if (shot.kind === "dprop") { [cx, cy] = [860, 1130]; z = 1.75; }
  if (shot.kind === "low") { [cx, cy] = [POS.gary[0] + 60, 1600]; z = 1.45; }
  z *= push;
  let shake = 0;
  for (const e of TL.events) if (e.shake) shake += e.shake * decay(t - e.t, 0.3);
  const x = clamp(W / 2 - cx * z, W - W * z, 0) + Math.sin(t * 71) * shake, y = clamp(H / 2 - cy * z, H - H * z, 0) + Math.cos(t * 63) * shake;
  return { tr: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${z.toFixed(4)})`, kind: shot.kind };
}

// ------------------------------------------------------------ tekst
function headline(t) {
  if (!TL.headline) return "";
  const txt = TL.headline.toUpperCase(), size = Math.min(96, 860 / (txt.length * 0.5)), w = Math.min(980, txt.length * size * 0.5 + 90);
  return `<g transform="translate(540 285) rotate(-2)">
    <rect x="${-w / 2 + 8}" y="${-size * 0.8 + 10}" width="${w}" height="${size * 1.55}" rx="24" fill="#000" opacity="0.35"/>
    <rect x="${-w / 2}" y="${-size * 0.8}" width="${w}" height="${size * 1.55}" rx="24" fill="#FFD23F" stroke="${INK}" stroke-width="9"/>
    <text y="${size * 0.32}" text-anchor="middle" font-family="Bangers" font-size="${size}" letter-spacing="3" fill="${INK}">${txt}</text></g>`;
}

function subtitle(t) {
  const { cur } = lineAt(t);
  if (!cur) return "";
  let w = null;
  for (let i = 0; i < cur.words.length; i++) { const nx = cur.words[i + 1]; if (t >= cur.words[i].s - 0.03 && t < (nx ? nx.s : cur.words[i].e + 0.3)) w = cur.words[i]; }
  if (!w) return "";
  const word = w.w.toUpperCase(), kw = w.kw;
  const size = Math.min(kw ? 190 : 150, 820 / (word.length * 0.48));
  const p = easeOutBack(clamp((t - w.s + 0.03) / 0.14, 0, 1)), sc = (kw ? 0.35 : 0.6) + (kw ? 0.65 : 0.4) * p;
  const fill = kw ? ({ gary: "#FF5A3D", doug: "#5AC8FF" }[cur.who] || "#FFD23F") : "#FFFFFF";   // verteller: geel
  return `<g transform="translate(540 1400) rotate(${kw ? -4 : -1}) scale(${sc.toFixed(3)})">
    <text y="10" text-anchor="middle" font-family="Bangers" font-size="${size.toFixed(0)}" letter-spacing="2" fill="#000" opacity="0.45" transform="translate(7 9)">${word}</text>
    <text y="10" text-anchor="middle" font-family="Bangers" font-size="${size.toFixed(0)}" letter-spacing="2" fill="${fill}" stroke="${INK}" stroke-width="20" stroke-linejoin="round" paint-order="stroke">${word}</text></g>`;
}

function progress(t) { return `<rect x="0" y="0" width="${(W * t / TL.duration).toFixed(1)}" height="14" fill="#FFD23F"/>`; }

// ------------------------------------------------------------ personages
function arms(id, emo, talking, env, t) {
  const g = id === "gary";
  switch (emo) {
    case "angry": return g ? { armL: 40, armR: 40 } : { armL: 30, armR: 30 };
    case "proud": return { armL: 150, armR: 150 };
    case "shocked": case "scared": return { armL: 140 + Math.sin(t * 30) * 3, armR: 140 - Math.sin(t * 30) * 3 };
    case "smug": return { armL: 8, armR: 8 };
    case "sad": return { armL: 4, armR: 4 };
    default: return { armL: 14 + (talking ? env * 30 : 0), armR: 14 };
  }
}

function charSvg(id, t, s, tw = null) {
  const { cur } = lineAt(t);
  const talking = cur && cur.who === id && t >= cur.start && t <= cur.end;
  const env = TL.env[Math.min(TL.env.length - 1, Math.round(t * TL.fps))] || 0;
  const emo = emoAt(id, t);
  const other = id === "gary" ? 1 : -1;
  // Doug houdt de stekker vast nadat hij hem eruit trok
  let a = arms(id, emo, talking, env, t);
  if (id === "doug" && !s.plugged) a = { armL: 120, armR: 8 };
  const g = (tw && tw.g) || {};
  if (g.hide) return "";
  if (g.arms === "up") a = { armL: 168, armR: 168 };
  if (g.arms === "front") a = { armL: 110, armR: 60 };
  const st = { t, emo, look: other, vis: talking ? visAt(cur, t) : null, bob: talking ? -env * 10 : 0, tilt: talking ? env * (id === "gary" ? 3 : -2) : 0, ...a,
    skin: g.skin, noStache: g.noStache };
  let [x, y, sc] = POS[id];
  let extra = "";
  let tr = `translate(${x} ${y}) scale(${sc})`;
  if (id === "gary" && tw) {
    const k = sc * (g.sc || 1);
    tr = `translate(${(x + (g.dx || 0)).toFixed(1)} ${(y + (g.dy || 0) - (g.jump || 0)).toFixed(1)}) rotate(${(g.rot || 0).toFixed(1)}) scale(${(k * (g.sx || 1)).toFixed(3)} ${(k * (g.sy || 1)).toFixed(3)})`;
    if (g.wet) for (let k2 = 0; k2 < 6; k2++) { const ph = (t * 1.4 + k2 / 6) % 1;
      extra += `<path d="M${-170 + k2 * 68} ${-800 + 60 + ph * 260} q-12 20 0 28 q12 -8 0 -28Z" fill="#7FD3FF" stroke="${INK}" stroke-width="4" opacity="${(g.wet * (1 - ph)).toFixed(2)}"/>`; }
  }
  if (id === "doug" && !s.plugged) {   // stekker in de opgestoken hand
    const r = (120 * Math.PI) / 180, hx = -95 - Math.sin(r) * 250, hy = -700 + Math.cos(r) * 250;
    extra = `<g transform="translate(${hx.toFixed(0)} ${hy.toFixed(0)})"><rect x="-22" y="-40" width="44" height="46" rx="6" fill="#FF8A3D" stroke="${INK}" stroke-width="6"/>
      <path d="M-10 -40 L-10 -66 M10 -40 L10 -66" stroke="#C0C0C0" stroke-width="8"/><path d="M0 6 Q40 80 130 150" fill="none" stroke="#FF8A3D" stroke-width="14"/></g>`;
  }
  // hoe veel licht valt er op dit personage (achter hem branden lampjes = lichter)
  const lit = id === "gary" ? (s.gary_lights && s.plugged ? 0.95 : 0.6) : (s.doug_lights ? 0.85 : 0.6);
  if (!s.night) return `<g transform="${tr}">${CHARACTERS[id](st)}${extra}</g>`;
  return `<g transform="${tr}" filter="url(#lit_${id})">${CHARACTERS[id](st)}${extra}</g>
    <filter id="lit_${id}"><feComponentTransfer><feFuncR type="linear" slope="${lit}"/><feFuncG type="linear" slope="${lit}"/><feFuncB type="linear" slope="${Math.min(1, lit + 0.12)}"/></feComponentTransfer></filter>`;
}

// ------------------------------------------------------------ frame
// terugspoelen: VHS-strepen, blauwige tint en het spoel-icoon
function rewindFx(u, tr) {
  let s = `<rect width="${W}" height="${H}" fill="#3B5BFF" opacity="${0.18 + 0.1 * Math.sin(tr * 90)}"/>`;
  for (let k = 0; k < 7; k++) { const y = ((k * 331 + tr * 4200) % H); s += `<rect x="0" y="${y.toFixed(0)}" width="${W}" height="${14 + (k % 3) * 10}" fill="#fff" opacity="0.35"/>`; }
  s += `<g transform="translate(540 1000)"><path d="M10 -70 L-90 0 L10 70Z M120 -70 L20 0 L120 70Z" fill="#fff" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/></g>`;
  return s;
}

function renderFrame(n) {
  const tReal = n / TL.fps;
  let t = tReal, rew = 0;
  FORCE = null;
  if (TL.cold && tReal < TL.cold.dur) {
    const play = TL.cold.dur - TL.cold.rewind;
    FORCE = TL.cold.force;
    if (tReal < play) t = TL.cold.src + tReal;
    else { rew = (tReal - play) / TL.cold.rewind; t = TL.cold.src + play - (tReal - play) * 7; }
  }
  const s = stateAt(t);
  const cam = cameraAt(t);
  const tw = PROPS_MODE ? twistNow(t) : null;
  const snowFront = s.snow ? snowRoofs() : "";
  const lawn = s.g_prop === "paint" ? lawnPaint(s, t, tw) : "";
  const shade = s.d_shade ? shadeTree() : "";
  const revEv = TL.events.find((e) => e.type === "reveal");
  const reveal = revEv && t >= revEv.t ? clamp((t - revEv.t) / 0.3, 0, 1) : 0;
  const night = s.night ? `<rect width="${W}" height="${H}" fill="#0A1240" opacity="0.62"/>` : "";
  const stars = s.night ? Array.from({ length: 40 }, (_, k) => `<circle cx="${(k * 137) % W}" cy="${(k * 89) % 600 + 30}" r="${2 + (k % 3)}" fill="#fff" opacity="${0.5 + 0.5 * ((k * 7) % 5) / 5}"/>`).join("") : "";
  const windows = s.night ? [[150, 770], [390, 770], [160, 980], [690, 770], [930, 770], [920, 980]].map(([x, y]) => {
    const g = x < 540;
    const on = !g || s.plugged || true;
    return `<rect x="${x - 55}" y="${y - 50}" width="110" height="100" rx="8" fill="#FFD98A" opacity="${g && !s.plugged ? 0.15 : 0.85}" stroke="${INK}" stroke-width="8"/>`;
  }).join("") : "";
  const moon = s.night ? `<circle cx="900" cy="170" r="72" fill="#FFF6D8" stroke="${INK}" stroke-width="6"/><circle cx="878" cy="150" r="14" fill="#EDE3BF"/><circle cx="925" cy="190" r="9" fill="#EDE3BF"/>` : "";
  // gloed van de lampjes over het decor
  const glowL = s.gary_lights && s.plugged ? `<ellipse cx="270" cy="800" rx="${380 + s.gary_lights * 60}" ry="${420 + s.gary_lights * 60}" fill="url(#warmL)" opacity="${0.25 + 0.15 * s.gary_lights}"/>` : "";
  const glowR = s.doug_lights ? `<ellipse cx="810" cy="760" rx="330" ry="360" fill="url(#warmR)" opacity="0.35"/>` : "";
  const svg = `
    <defs>${glowDefs()}
      <radialGradient id="warmL"><stop offset="0" stop-color="#FFB86B" stop-opacity="0.9"/><stop offset="1" stop-color="#FFB86B" stop-opacity="0"/></radialGradient>
      <filter id="litp"><feComponentTransfer><feFuncR type="linear" slope="0.7"/><feFuncG type="linear" slope="0.7"/><feFuncB type="linear" slope="0.85"/></feComponentTransfer></filter>
      <radialGradient id="warmR"><stop offset="0" stop-color="#FFF4C2" stop-opacity="0.9"/><stop offset="1" stop-color="#FFF4C2" stop-opacity="0"/></radialGradient>
    </defs>
    <g transform="${cam.tr}">
      ${setSvg(t, s.night, s.snow)}
      ${night}${stars}${moon}${windows}
      ${glowL}${glowR}
      ${dougLights(s, t)}${garyLights(s, t)}
      ${PROPS_MODE ? "" : cord(s, t, reveal)}
      ${snowFront}${lawn}${shade}
      ${tw ? tw.bg : ""}
      <g ${s.night ? 'filter="url(#litp)"' : ""}>${dougProp(s, t)}${tw && tw.pt.front ? "" : garyProp(s, t, tw)}</g>
      ${tw && tw.g.front ? "" : charSvg("gary", t, s, tw)}${charSvg("doug", t, s)}
      <g ${s.night ? 'filter="url(#litp)"' : ""}>${tw && tw.pt.front ? garyProp(s, t, tw) : ""}</g>
      ${tw ? tw.fx : ""}
      ${tw && tw.g.front ? charSvg("gary", t, s, tw) : ""}
      ${garyWrapped(s, t)}
    </g>
    ${rew > 0 ? rewindFx(rew, tReal) : ""}
    ${headline(tReal)}
    ${rew > 0 ? "" : subtitle(t)}`;
  document.getElementById("v").innerHTML = svg;
}

window.setup = setup;
window.renderFrame = renderFrame;
window.__ready = true;
