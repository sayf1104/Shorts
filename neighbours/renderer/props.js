// =====================================================================
//  THE NEIGHBOURS — voorwerpen (props) en twists.
//  Elk voorwerp: lokale coördinaten, grond op y=0, ~200 px hoog op niveau 1. "sw" = lijndikte (wordt
//  gecorrigeerd voor de schaal, zodat een reuzenvoorwerp dezelfde dikke contour houdt als de rest).
//  Gary's voorwerp groeit per niveau (1 -> 1,9 -> 3,2x); Dougs voorwerp blijft klein en netjes.
//  Twist = één gebeurtenis met een duur; alles is een functie van de tijd u (0..1), dus elk frame los te tekenen.
// =====================================================================
import { INK, stache } from "./characters.js";

export const LEVEL_SCALE = [0, 1, 1.85, 3.0];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, u) => a + (b - a) * u;
const easeIn = (u) => u * u;
const easeOut = (u) => 1 - (1 - u) * (1 - u);
const easeOutBack = (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const rnd = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const P = (d, fill, sw, extra = "") => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const E = (cx, cy, rx, ry, fill, sw, extra = "") => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" ${extra}/>`;
const R = (x, y, w, h, rx, fill, sw, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" ${extra}/>`;

// rookwolkjes die opstijgen (alleen waar iets brandt/stoomt: beweging met een reden)
function puffs(x, y, t, n, size, color = "#ffffff", speed = 40, op = 0.8) {
  let s = "";
  for (let k = 0; k < n; k++) {
    const ph = ((t * speed / 200) + k / n) % 1;
    s += `<circle cx="${(x + Math.sin(ph * 6 + k) * 18).toFixed(1)}" cy="${(y - ph * 160).toFixed(1)}" r="${(size * (0.5 + ph)).toFixed(1)}" fill="${color}" opacity="${(op * (1 - ph)).toFixed(2)}"/>`;
  }
  return s;
}

// ------------------------------------------------------------------ voorwerpen
const PROPS = {
  grill(o) {
    const { sw, t, lvl, out } = o;
    const fire = !out && o.owner === "gary" && lvl >= 2;
    return `${P("M-60 -70 L-80 0 M60 -70 L80 0 M0 -70 L0 0", "none", sw * 1.4)}
      ${P("M-95 -120 Q-95 -40 0 -40 Q95 -40 95 -120Z", "#2B2B33", sw)}
      ${fire ? `<path d="M-70 -128 Q-60 -${190 + Math.sin(t * 9) * 14} -30 -140 Q-10 -${215 + Math.sin(t * 11) * 16} 15 -140 Q35 -${200 + Math.sin(t * 8) * 12} 70 -128Z" fill="#FF8A3D" stroke="${INK}" stroke-width="${sw * 0.7}"/><path d="M-40 -128 Q-25 -170 0 -135 Q25 -175 40 -128Z" fill="#FFD23F"/>` : ""}
      ${R(-100, -132, 200, 14, 6, "#9A9AA8", sw * 0.7)}
      ${!out ? `<g transform="translate(0 -60)">${R(-60, -88, 50, 22, 10, "#B0532E", sw * 0.5)}${R(5, -92, 55, 24, 10, "#C9653A", sw * 0.5)}</g>` : ""}
      ${out ? puffs(0, -150, t, 5, 26, "#E8EEF5", 50) : puffs(10, -160, t, 4, 18, "#C8C8C8", 35, 0.6)}`;
  },
  snowman(o) {
    const { sw, melt = 0 } = o;
    const m = easeIn(melt), sy = lerp(1, 0.08, m), sx = lerp(1, 1.9, m);
    const puddle = melt > 0 ? E(0, -4, 110 * lerp(0.5, 1.3, m), 26 * lerp(0.5, 1, m), "#BFE6FF", sw * 0.6, `opacity="${clamp(melt * 3, 0, 1)}"`) : "";
    const body = `<g transform="scale(${sx} ${sy})">${E(0, -60, 72, 62, "#fff", sw)}${E(0, -158, 54, 48, "#fff", sw)}${E(0, -238, 40, 37, "#fff", sw)}
      ${[-120, -150, -180].map((y) => `<circle cx="0" cy="${y + 50}" r="6" fill="${INK}"/>`).join("")}
      ${P("M-50 -160 L-120 -210 M50 -160 L120 -200 M-105 -200 L-118 -222 M108 -192 L124 -214", "none", sw * 0.9, 'stroke="#7A4A2A"')}
      <circle cx="-14" cy="-248" r="6" fill="${INK}"/><circle cx="14" cy="-248" r="6" fill="${INK}"/>
      ${P("M-34 -268 L34 -268 L28 -312 L-28 -312Z", INK, sw * 0.6)}${R(-46, -275, 92, 12, 4, INK, sw * 0.4)}
      ${P("M-40 -205 Q0 -192 40 -205", "none", sw * 2.4, 'stroke="#D9483B"')}</g>`;
    const carrot = `<g transform="translate(${melt * 40} ${lerp(-235, -14, m)}) rotate(${melt * 30})">${P("M0 0 L46 7 L0 14Z", "#FF8A3D", sw * 0.5)}</g>`;
    return puddle + body + carrot;
  },
  xmastree(o) {
    const { sw, owner, lvl, t } = o;
    const fancy = owner === "gary" && lvl >= 2;
    const tiers = [[-120, -40, 120], [-95, -105, 95], [-70, -165, 70]];
    let s = R(-18, -45, 36, 45, 4, "#7A4A2A", sw);
    tiers.forEach(([w, y, ww], k) => (s += P(`M${w} ${y} L0 ${y - 110} L${ww} ${y}Z`, k % 2 ? "#2E8B57" : "#3BA868", sw)));
    const balls = [[-60, -60, "#FF3B3B"], [50, -70, "#FFD23F"], [-30, -125, "#3BA8FF"], [35, -130, "#FF6FD8"], [0, -185, "#FF3B3B"], [-75, -55, "#3BA8FF"], [75, -55, "#FF6FD8"]];
    balls.slice(0, fancy ? 7 : 4).forEach(([x, y, c], k) => (s += `<circle cx="${x}" cy="${y}" r="11" fill="${fancy && Math.floor(t * 3 + k) % 3 === 0 ? "#fff" : c}" stroke="${INK}" stroke-width="${sw * 0.5}"/>`));
    s += `<g transform="translate(0 -278)">${P("M0 -26 L8 -8 L27 -8 L12 4 L18 24 L0 12 L-18 24 L-12 4 L-27 -8 L-8 -8Z", "#FFD23F", sw * 0.6)}</g>`;
    return s;
  },
  santa(o) {
    const { sw } = o;
    return `${P("M-30 0 L-60 -30 M30 0 L60 -30", "none", sw * 0.5)}
      ${P("M-90 -20 Q-120 -150 -60 -190 Q0 -215 60 -190 Q120 -150 90 -20 Q0 0 -90 -20Z", "#E03A3A", sw)}
      ${R(-92, -95, 184, 26, 12, INK, sw * 0.6)}${R(-20, -98, 40, 32, 6, "#FFD23F", sw * 0.6)}
      ${E(-105, -130, 26, 50, "#E03A3A", sw, 'transform="rotate(25 -105 -130)"')}${E(105, -130, 26, 50, "#E03A3A", sw, 'transform="rotate(-25 105 -130)"')}
      ${E(0, -250, 62, 58, "#F6D2B5", sw)}
      ${P("M-66 -240 Q-70 -170 0 -150 Q70 -170 66 -240 Q40 -210 0 -215 Q-40 -210 -66 -240Z", "#fff", sw * 0.8)}
      <circle cx="-22" cy="-265" r="7" fill="${INK}"/><circle cx="22" cy="-265" r="7" fill="${INK}"/>${E(0, -243, 14, 11, "#F08080", sw * 0.5)}
      ${P("M-64 -282 Q-10 -370 70 -330 Q30 -320 52 -290Z", "#E03A3A", sw * 0.8)}${E(-2, -284, 70, 16, "#fff", sw * 0.7)}<circle cx="72" cy="-328" r="16" fill="#fff" stroke="${INK}" stroke-width="${sw * 0.6}"/>`;
  },
  rocket(o) {
    const { sw, t, lit } = o;
    return `${P("M0 0 L0 -60", "none", sw * 1.3, 'stroke="#8A5A3B"')}
      ${P("M-30 -60 L-60 -10 L-30 -40Z M30 -60 L60 -10 L30 -40Z", "#3BA8FF", sw * 0.7)}
      ${R(-34, -230, 68, 175, 8, "#E03A3A", sw)}
      ${[-200, -160, -120].map((y) => `<rect x="-34" y="${y}" width="68" height="16" fill="#FFD23F" stroke="${INK}" stroke-width="${sw * 0.4}"/>`).join("")}
      ${P("M-40 -230 L0 -300 L40 -230Z", "#FFD23F", sw)}
      ${P("M0 -60 Q20 -40 10 -20", "none", sw * 0.5)}
      ${lit ? `<circle cx="10" cy="-20" r="${8 + Math.sin(t * 40) * 3}" fill="#FFD23F" stroke="#FF8A3D" stroke-width="3"/>` : ""}`;
  },
  pool(o) {
    const { sw, t, broken = 0 } = o;
    if (broken > 0) return P("M-150 0 L-130 -40 L-110 -5 L-80 -50 L-60 0Z M150 0 L130 -35 L105 -2 L85 -45 L60 0Z", "#3BA8FF", sw * 0.8);
    const w = Math.sin(t * 2) * 3;
    return `${R(-150, -110, 300, 110, 14, "#3BA8FF", sw)}
      ${[-110, -60, -10, 40, 90].map((x) => `<path d="M${x} -100 L${x} -6" stroke="#2A7CC0" stroke-width="${sw * 0.5}"/>`).join("")}
      ${E(0, -110, 150, 26, "#7FD3FF", sw)}${P(`M-110 ${-112 + w} Q-60 ${-122 - w} 0 ${-112 + w} Q60 ${-102 - w} 110 ${-112 + w}`, "none", sw * 0.4, 'stroke="#fff"')}
      ${R(-18, -150, 36, 40, 10, "#FFD23F", sw * 0.6)}`;
  },
  dog(o) {
    const { sw, t, owner, run = 0 } = o;
    const big = owner === "gary";
    const col = big ? "#8A5A3B" : "#F2EAD8", spot = big ? "#5B3A24" : "#C9A66B";
    const leg = run > 0 ? Math.sin(t * 30) * 25 : 0;
    const tail = Math.sin(t * (run > 0 ? 30 : 6)) * 18;
    return `${P(`M60 -110 Q${100 + tail} -170 ${110 + tail} -180`, "none", sw * 1.6, `stroke="${INK}"`)}${P(`M60 -110 Q${100 + tail} -170 ${110 + tail} -180`, "none", sw * 0.8, `stroke="${col}"`)}
      ${[[-55, leg], [-25, -leg], [35, leg], [60, -leg]].map(([x, d]) => P(`M${x} -60 L${x + d} -2`, "none", sw * 3.2, `stroke="${INK}"`) + P(`M${x} -60 L${x + d} -2`, "none", sw * 2.2, `stroke="${col}"`)).join("")}
      ${E(0, -95, 85, 50, col, sw)}${E(25, -105, 28, 20, spot, 0)}
      <g transform="translate(-85 -150) rotate(${run > 0 ? -15 : 0})">
        ${E(0, 0, 55, 48, col, sw)}${E(-38, 22, 30, 20, col, sw)}${E(-62, 14, 12, 10, INK, 0)}
        ${E(26, -10, 18, 40, spot, sw * 0.8, 'transform="rotate(-20 26 -10)"')}
        <circle cx="-14" cy="-8" r="8" fill="${INK}"/>${run > 0 ? P("M-50 38 Q-40 60 -26 40", "#FF7B9C", sw * 0.6) : ""}
        ${R(-6, 28, 50, 14, 6, "#E03A3A", sw * 0.6)}</g>`;
  },
  truck(o) {
    const { sw, owner, lvl } = o;
    const monster = owner === "gary" && lvl >= 2;
    const wr = monster ? 62 : 34, lift = monster ? 70 : 0;
    const body = owner === "gary" ? "#E03A3A" : "#9AA9B8";
    const wheel = (x) => `${E(x, -wr, wr, wr, "#2B2B33", sw)}${E(x, -wr, wr * 0.45, wr * 0.45, "#B0B0BC", sw * 0.6)}`;
    return `${monster ? P(`M-95 ${-wr - 10} L-95 ${-wr - lift - 20} M95 ${-wr - 10} L95 ${-wr - lift - 20}`, "none", sw * 1.6, 'stroke="#555"') : ""}
      <g transform="translate(0 ${-lift - wr + 30})">
        ${P("M-150 -40 L-150 -100 L-60 -105 L-30 -170 L70 -170 L100 -105 L150 -95 L150 -40Z", body, sw)}
        ${P("M-20 -160 L60 -160 L85 -108 L-45 -108Z", "#BFE6FF", sw * 0.7)}<path d="M20 -160 L20 -108" stroke="${INK}" stroke-width="${sw * 0.6}"/>
        ${R(130, -92, 22, 16, 4, "#FFD23F", sw * 0.5)}</g>
      ${wheel(-95)}${wheel(95)}`;
  },
  leafpile(o) {
    const { sw } = o;
    const cols = ["#F28C28", "#D9483B", "#FFD23F", "#C2523C", "#E8A33D"];
    let s = P("M-130 0 Q-120 -110 0 -125 Q120 -110 130 0Z", "#D9732B", sw);
    for (let k = 0; k < 22; k++) {
      const a = rnd(k) * Math.PI, r = rnd(k + 50) * 0.85;
      const x = Math.cos(a) * 120 * r, y = -Math.sin(a) * 110 * r - 6;
      s += `<path d="M${x} ${y} q8 -14 16 0 q-8 10 -16 0Z" fill="${cols[k % 5]}" stroke="${INK}" stroke-width="${sw * 0.35}" transform="rotate(${rnd(k + 9) * 360} ${x + 8} ${y})"/>`;
    }
    return s;
  },
  speaker(o) {
    const { sw, t, playing = 0 } = o;
    const pulse = playing ? 1 + Math.sin(t * 50) * 0.08 * playing : 1;
    const cone = (y, r) => `${E(0, y, r * pulse, r * pulse, "#2B2B33", sw * 0.8)}${E(0, y, r * 0.35 * pulse, r * 0.35 * pulse, "#555", sw * 0.5)}`;
    return `${R(-75, -230, 150, 230, 12, "#3A3A48", sw)}${cone(-170, 38)}${cone(-70, 56)}
      <circle cx="50" cy="-215" r="6" fill="${playing ? "#3BFF7A" : "#FF3B3B"}"/>`;
  },
  mailbox(o) {
    const { sw, owner } = o;
    const c = owner === "gary" ? "#E03A3A" : "#2F4B8C";
    return `${R(-12, -150, 24, 150, 4, "#8A5A3B", sw)}
      ${P("M-70 -150 L-70 -205 Q-70 -250 0 -250 Q70 -250 70 -205 L70 -150Z", c, sw)}
      ${E(-70, -195, 14, 50, "#1E1B2E", 0)}
      ${P("M55 -215 L55 -275 L90 -275 L90 -250 L62 -250", "#FFD23F", sw * 0.6)}`;
  },
  sunflower(o) {
    const { sw, t, eaten = 0 } = o;
    const droop = eaten * 25;
    let petals = "";
    const np = Math.round(14 * (1 - eaten));
    for (let k = 0; k < np; k++) petals += `<ellipse cx="0" cy="-58" rx="16" ry="34" fill="#FFD23F" stroke="${INK}" stroke-width="${sw * 0.5}" transform="rotate(${(k * 360) / 14})"/>`;
    return `${P(`M0 0 Q-10 -120 0 -230`, "none", sw * 2.2, `stroke="${INK}"`)}${P(`M0 0 Q-10 -120 0 -230`, "none", sw * 1.2, 'stroke="#3E9B4F"')}
      ${P("M-4 -90 Q-60 -120 -80 -90 Q-50 -70 -4 -90Z M-2 -150 Q55 -180 78 -150 Q45 -128 -2 -150Z", "#4FA85A", sw * 0.7)}
      <g transform="translate(0 -250) rotate(${droop})">${petals}${E(0, 0, 42, 42, eaten > 0.5 ? "#8A6A4A" : "#5B3A24", sw * 0.8)}
        ${eaten < 0.5 ? [0, 1, 2, 3, 4, 5].map((k) => `<circle cx="${Math.cos(k) * 22}" cy="${Math.sin(k * 1.7) * 22}" r="4" fill="#3A2416"/>`).join("") : ""}</g>`;
  },
  hottub(o) {
    const { sw, t, heat = 0 } = o;
    const water = heat > 0.3 ? "#FF9C7A" : "#7FD3FF";
    let bub = "";
    for (let k = 0; k < 6; k++) { const ph = (t * (1.5 + heat * 4) + k / 6) % 1; bub += `<circle cx="${-100 + k * 40}" cy="${-118 - ph * 10}" r="${5 + ph * 6}" fill="#fff" opacity="${1 - ph}"/>`; }
    return `${R(-140, -120, 280, 120, 16, "#A0663A", sw)}
      ${[-100, -55, -10, 35, 80].map((x) => `<path d="M${x} -112 L${x} -6" stroke="#7A4A2A" stroke-width="${sw * 0.5}"/>`).join("")}
      ${E(0, -120, 140, 24, water, sw)}${bub}${puffs(-40, -130, t, 3, 20, "#fff", 30 + heat * 80, 0.6 + heat * 0.3)}${puffs(50, -130, t + 0.7, 3, 20, "#fff", 30 + heat * 80, 0.6 + heat * 0.3)}`;
  },
  pumpkin(o) {
    const { sw } = o;
    return `${E(-55, -85, 60, 82, "#E8771E", sw)}${E(55, -85, 60, 82, "#E8771E", sw)}${E(0, -88, 62, 88, "#F28C28", sw)}
      ${P("M-6 -170 Q0 -205 20 -215", "none", sw * 2, 'stroke="#5B7A2A"')}${P("M10 -185 Q50 -215 70 -180 Q40 -170 10 -185Z", "#4FA85A", sw * 0.7)}`;
  },
  castle(o) {
    const { sw } = o;
    const tower = (x) => `${R(x - 40, -240, 80, 240, 30, "#E03A3A", sw)}${P(`M${x - 48} -235 L${x} -300 L${x + 48} -235Z`, "#3BA8FF", sw)}`;
    return `${R(-150, -160, 300, 160, 30, "#FFD23F", sw)}${P("M-50 0 L-50 -70 Q0 -125 50 -70 L50 0Z", "#3BA8FF", sw)}
      ${tower(-130)}${tower(130)}${[-70, 0, 70].map((x) => R(x - 22, -195, 44, 45, 16, "#FFD23F", sw * 0.8)).join("")}`;
  },
  fountain(o) {
    const { sw, t } = o;
    const arc = (d) => `<path d="${d}" fill="none" stroke="#7FD3FF" stroke-width="${sw * 1.1}" stroke-linecap="round" stroke-dasharray="14 10" stroke-dashoffset="${-t * 60}"/>`;
    return `${P("M-120 -55 L-100 0 L100 0 L120 -55Z", "#C9C3B8", sw)}${E(0, -55, 120, 20, "#7FD3FF", sw)}
      ${R(-14, -160, 28, 105, 6, "#C9C3B8", sw)}${P("M-60 -160 Q0 -140 60 -160 L45 -185 L-45 -185Z", "#C9C3B8", sw)}
      ${arc("M0 -190 Q-40 -240 -70 -60")}${arc("M0 -190 Q40 -240 70 -60")}${E(0, -195, 10, 10, "#7FD3FF", sw * 0.5)}`;
  },
  snowfort(o) {
    const { sw } = o;
    let s = "";
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const x = -150 + c * 50 + (r % 2) * 25, y = -40 - r * 40;
      if (x > 125) continue;
      s += R(x, y, 50, 40, 8, "#F4FAFF", sw * 0.6);
    }
    for (let c = 0; c < 4; c++) s += R(-150 + c * 85, -200, 45, 40, 8, "#F4FAFF", sw * 0.6);
    return s + `${P("M-80 -200 L-80 -290", "none", sw * 0.8)}${P("M-80 -290 L-20 -275 L-80 -258Z", "#E03A3A", sw * 0.6)}`;
  },
  statue(o) {
    const { sw, owner, splat = 0 } = o;
    if (owner !== "gary") // Doug: smaakvol vogelbadje
      return `${R(-20, -120, 40, 120, 6, "#C9C3B8", sw)}${P("M-80 -125 Q0 -95 80 -125 L70 -145 L-70 -145Z", "#C9C3B8", sw)}${E(0, -142, 64, 10, "#7FD3FF", sw * 0.6)}`;
    const g = "#B8B8C4";
    let s = `${R(-70, -80, 140, 80, 6, "#9A9AA8", sw)}<text y="-28" text-anchor="middle" font-family="Bangers" font-size="34" fill="${INK}">GARY</text>
      ${P("M-75 -80 Q-90 -170 -50 -200 L50 -200 Q90 -170 75 -80Z", g, sw)}
      ${E(0, -260, 72, 70, g, sw)}${E(-26, -270, 12, 15, "#fff", sw * 0.5)}${E(26, -270, 12, 15, "#fff", sw * 0.5)}
      <g transform="translate(0 -260) scale(0.42)">${stache().replace(/#D9622B/g, g)}</g>
      ${P("M-50 -315 L50 -315 L40 -345 L-40 -345Z", g, sw * 0.8)}`;
    for (let k = 0; k < Math.round(splat * 9); k++)
      s += `<path d="M${-55 + rnd(k) * 110} ${-320 + rnd(k + 3) * 230} q6 -10 12 0 q4 14 -6 18 q-10 -4 -6 -18Z" fill="#fff" stroke="${INK}" stroke-width="${sw * 0.3}"/>`;
    return s;
  },
  paint(o) {   // stapel verfblikken: hoe hoger het niveau, hoe meer blikken
    const { sw, lvl } = o;
    const n = [0, 1, 3, 6][lvl] || 1;
    const pos = [[0, 0], [-70, 0], [70, 0], [-35, -80], [35, -80], [0, -160]];
    return pos.slice(0, n).map(([x, y]) => `<g transform="translate(${x} ${y})">${R(-32, -80, 64, 80, 6, "#C9C9D4", sw * 0.7)}${R(-32, -60, 64, 34, 0, "#39FF14", sw * 0.5)}${E(0, -80, 32, 8, "#39FF14", sw * 0.6)}</g>`).join("");
  },
};

// tuinkabouter (los, voor een leger)
function gnome(x, y, s, fall, sw, c) {
  return `<g transform="translate(${x} ${y}) rotate(${fall * 82}) scale(${s})">
    ${R(-26, -40, 52, 40, 10, "#3E6FD9", sw)}${E(0, -58, 24, 22, "#F6D2B5", sw)}
    ${P("M-24 -56 Q0 -10 24 -56 Q0 -40 -24 -56Z", "#fff", sw * 0.8)}${P("M-26 -70 L0 -130 L26 -70Z", c, sw)}</g>`;
}

// ------------------------------------------------------------------ prop tekenen
// spec = { name, x, y } ; lv = huidige (geanimeerde) schaal ; lvl = geheel niveau ; o = extra (twist)
export function drawProp(name, x, y, lv, lvl, owner, t, o = {}) {
  if (!name || lv <= 0.001) return "";
  if (name === "gnomes") {
    const n = owner === "gary" ? [0, 4, 11, 24][lvl] : 1;
    let s = "";
    const sp = [];
    for (let k = 0; k < n; k++) {   // Gary: blok van rijen links van hem (achterste rij eerst getekend)
      const row = Math.floor(k / 4), col = k % 4;
      sp.push(owner === "gary" ? [x - 195 + col * 62 + (row % 2) * 26, y + 70 - row * 40, 1.45 - row * 0.08] : [x, y, 1.1]);
    }
    sp.reverse();
    sp.forEach(([gx, gy, gs], k) => {
      const fall = o.domino !== undefined ? clamp((o.domino * (n + 3) - k) / 1.5, 0, 1) : 0;
      s += gnome(gx, gy, gs * (owner === "gary" ? 1 : 1.3), easeIn(fall), 7, ["#E03A3A", "#FF8A3D", "#E03A3A", "#3BA868"][k % 4]);
    });
    return s;
  }
  const sw = 8 / lv;
  return `<g transform="translate(${x} ${y}) scale(${lv.toFixed(3)})">${PROPS[name]({ sw, t, owner, lvl, ...o })}</g>`;
}

// ------------------------------------------------------------------ twists
// geeft terug: prop-aanpassing (pt), Gary-aanpassing (g), voorwerp-opties (po) en effecten (fx voor, bg achter)
// ctx: { t, u (0..1), dt (s sinds start), x, y (anker prop), lv (schaal), gx, gy (Gary's voeten), gsc }
export function twistAt(kind, ctx) {
  const { u, dt, t, x, y, lv, gx, gy } = ctx;
  const r = { pt: {}, g: {}, po: {}, fx: "", bg: "", sounds: [] };
  const H = 200 * lv;   // hoogte van Gary's voorwerp
  switch (kind) {
    case "soak": {   // waterstraal van rechts (Dougs sproeiers) op Gary en zijn voorwerp
      const on = clamp(dt / 0.25, 0, 1) * (u < 0.85 ? 1 : 1 - (u - 0.85) / 0.15);
      if (on > 0) {
        for (let k = 0; k < 3; k++) {
          const sx = 1100, sy = 1150 + k * 60, tx = k === 0 ? x : gx + (k - 1.5) * 60, ty = k === 0 ? y - H * 0.6 : gy - 520;
          r.fx += `<path d="M${sx} ${sy} Q${(sx + tx) / 2} ${Math.min(sy, ty) - 380} ${tx} ${ty}" fill="none" stroke="#7FD3FF" stroke-width="${30 * on}" stroke-linecap="round" opacity="0.9"/>
                   <path d="M${sx} ${sy} Q${(sx + tx) / 2} ${Math.min(sy, ty) - 380} ${tx} ${ty}" fill="none" stroke="#fff" stroke-width="${8 * on}" stroke-dasharray="20 30" stroke-dashoffset="${-t * 400}"/>`;
          r.fx += splash(tx, ty, t, on);
        }
      }
      r.po.out = dt > 0.4;
      r.g.wet = clamp(dt / 0.6, 0, 1);
      break;
    }
    case "geyser": {   // fontein spuit een waterzuil omhoog, Gary rijdt erop mee
      const k = easeOut(clamp(dt / 0.7, 0, 1));
      r.g.wet = clamp(dt / 0.5, 0, 1);
      r.g.dy = -k * 640 + Math.sin(t * 9) * 12 * k; r.g.dx = -k * 40; r.g.sc = lerp(1, 0.8, k); r.g.arms = "up";
      const fx0 = x, fy0 = y - H * 0.95, tx = gx + r.g.dx, ty = gy + r.g.dy + 10;
      const ex = lerp(fx0, tx, k), ey = lerp(fy0 - 40, ty, k);
      const jet = `M${fx0} ${fy0} Q${(fx0 + ex) / 2} ${Math.min(fy0, ey) - 260 * k} ${ex} ${ey}`;
      r.fx += `<path d="${jet}" fill="none" stroke="#2A7CC0" stroke-width="${78 * k + 8}" stroke-linecap="round"/>
        <path d="${jet}" fill="none" stroke="#7FD3FF" stroke-width="${64 * k}" stroke-linecap="round"/>
        <path d="${jet}" fill="none" stroke="#fff" stroke-width="10" stroke-dasharray="24 40" stroke-dashoffset="${-t * 500}"/>` + splash(ex, ey, t, k);
      r.g.front = true;
      break;
    }
    case "melt": {   // de zon komt erop te staan: voorwerp smelt tot een plas
      r.po.melt = easeOut(clamp(dt / 2.2, 0, 1));
      const g = clamp(dt / 0.4, 0, 1);
      r.fx += `<g opacity="${g * 0.28}">${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<path d="M930 150 L${930 + Math.cos(k * 0.785 + t * 0.4) * 1400} ${150 + Math.sin(k * 0.785 + t * 0.4) * 1400} L${930 + Math.cos(k * 0.785 + 0.12 + t * 0.4) * 1400} ${150 + Math.sin(k * 0.785 + 0.12 + t * 0.4) * 1400}Z" fill="#FFE066"/>`).join("")}</g>`;
      break;
    }
    case "collapse": {   // valt naar voren (naar de kijker) en plet Gary; alleen zijn sandalen steken eronder uit
      const fallT = 0.75;
      const a = easeIn(clamp(dt / fallT, 0, 1));
      const bounce = dt > fallT ? Math.exp(-(dt - fallT) * 6) * Math.sin((dt - fallT) * 25) * 0.06 : 0;
      r.pt.sy = Math.cos(a * Math.PI * 0.86) + bounce;   // < 0 = voorover gevallen, bovenkant ligt nu bij de kijker
      r.pt.dx = a * (gx - x) * 0.8;
      r.pt.front = r.pt.sy < 0.15;
      if (dt > fallT) { r.g.hide = true; r.fx += feet(gx, gy, t); }
      if (dt > fallT && dt < fallT + 0.6) r.fx += dust(gx, gy - 40, (dt - fallT) / 0.6);
      break;
    }
    case "deflate": {   // kasteel zakt in, het slappe plastic glijdt over Gary heen (een bobbel beweegt eronder)
      const a = easeOut(clamp(dt / 1.0, 0, 1));
      r.pt.sy = lerp(1, 0.16, a); r.pt.sx = 1 + a * 0.45;
      const sp = easeOut(clamp((dt - 0.5) / 0.7, 0, 1));
      if (sp > 0) {
        const w = 120 + sp * 260, top = gy - 40 - sp * 260;
        const d = `M${x - 120} ${y + 10} Q${gx - w} ${top - 40} ${gx} ${top} Q${gx + w} ${top - 30} ${gx + w + 40} ${gy + 20} L${x - 120} ${gy + 20}Z`;
        r.fx += `<path d="${d}" fill="#FFD23F" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
          <path d="M${gx - w * 0.8} ${top + 80} Q${gx} ${top + 40} ${gx + w * 0.8} ${top + 90}" fill="none" stroke="#E03A3A" stroke-width="26" stroke-linecap="round"/>`;
        if (sp >= 1) r.fx += `<ellipse cx="${gx + Math.sin(t * 5) * 60}" cy="${top + 10}" rx="80" ry="${45 + Math.sin(t * 9) * 8}" fill="#FFD23F" stroke="${INK}" stroke-width="7"/>`;
      }
      r.g.hide = sp > 0.6;
      break;
    }
    case "flyaway":   // voorwerp stijgt op, Gary hangt eraan
    case "launch": {
      const fast = kind === "launch";
      const rise = fast ? easeIn(clamp(dt / 1.0, 0, 1)) * 2600 : easeOut(clamp(dt / 2.6, 0, 1)) * 980;
      const sway = fast ? 0 : Math.sin(t * 2.2) * 40 * clamp(dt, 0, 1);
      r.pt.dy = -rise; r.pt.dx = sway; r.pt.front = false;
      const grab = clamp(dt / 0.25, 0, 1);
      r.g.dy = -Math.max(0, rise - 120) * (fast ? 1 : 1); r.g.dx = sway * 0.8 + grab * (x - gx) * 0.35; r.g.arms = "up";
      r.g.sc = fast ? 1 : lerp(1, 0.55, clamp(dt / 2.6, 0, 1));
      const hx = gx + r.g.dx, hy = gy + r.g.dy - 800 * 0.72 * r.g.sc - 150 * r.g.sc;
      r.fx += `<path d="M${x + sway} ${y - rise - 10} L${hx.toFixed(0)} ${hy.toFixed(0)}" stroke="${INK}" stroke-width="6"/>`;
      if (fast) {
        for (let k = 0; k < 9; k++) r.bg += `<circle cx="${x + Math.sin(k * 3) * 30}" cy="${y - rise + 40 + k * 90}" r="${30 + k * 9}" fill="#D8D8E0" opacity="${0.8 - k * 0.08}"/>`;
        if (dt > 1.3) r.fx += burst(420, 560, dt - 1.3, t) + (dt > 1.7 ? burst(760, 470, dt - 1.7, t) : "") + (dt > 2.1 ? burst(560, 760, dt - 2.1, t) : "");
      }
      break;
    }
    case "pop": {   // zwembad knapt: water stroomt over Gary's kant van het hek (en stopt bij het hek)
      r.po.broken = 1;
      const lvlW = easeOut(clamp(dt / 0.7, 0, 1));
      const top = lerp(1300, 1560, lvlW);
      const wave = (k) => `M0 ${top + Math.sin(t * 4 + k) * 10}` + Array.from({ length: 12 }, (_, i) => ` L${(i + 1) * 45} ${top + Math.sin(t * 4 + i * 0.8 + k) * 10}`).join("") + ` L540 1920 L0 1920Z`;
      r.fx += `<path d="${wave(0)}" fill="#3BA8FF" opacity="0.75" stroke="${INK}" stroke-width="6"/>`;
      if (dt < 0.6) r.fx += splash(x, y - 80, t, 1);
      r.g.wet = 1; r.g.dy = -lvlW * 60 + Math.sin(t * 3) * 8 * lvlW; r.g.rot = Math.sin(t * 2) * 4 * lvlW;
      break;
    }
    case "runaway": {   // hond rent naar links de straat op en sleept Gary mee
      const d = easeIn(clamp(dt / 1.4, 0, 1));
      r.pt.dx = -d * 900; r.pt.flip = true; r.po.run = 1;
      r.g.dx = -Math.max(0, d - 0.08) * 1000; r.g.rot = -22 * clamp(dt / 0.3, 0, 1); r.g.arms = "front";
      const hx = gx + r.g.dx - 150, hy = gy - 520;
      r.fx += `<path d="M${x + r.pt.dx - 60 * lv} ${y - 120 * lv} Q${(x + r.pt.dx + hx) / 2} ${y - 60} ${hx} ${hy}" fill="none" stroke="#E03A3A" stroke-width="7"/>`;
      for (let k = 0; k < 4; k++) r.fx += dust(gx + r.g.dx + 160 + k * 70, gy - 10, ((dt * 2 + k * 0.25) % 1));
      break;
    }
    case "sink": {   // zakt weg in de modder
      r.pt.sinkY = easeIn(clamp(dt / 1.8, 0, 1)) * (H + 60);
      r.pt.tilt = Math.sin(dt * 3) * 4;
      if (dt < 2.2) for (let k = 0; k < 5; k++) { const ph = (dt * 1.3 + k / 5) % 1; r.fx += `<circle cx="${x - 120 + k * 60}" cy="${y - ph * 60}" r="${8 + ph * 10}" fill="none" stroke="#5B3A24" stroke-width="5" opacity="${1 - ph}"/>`; }
      r.bg += `<ellipse cx="${x}" cy="${y}" rx="${170 * lv * 0.9}" ry="${30 * lv * 0.5}" fill="#6B4A2A" stroke="${INK}" stroke-width="6" opacity="${clamp(dt * 2, 0, 1)}"/>`;
      break;
    }
    case "bury": {   // stapel (bladeren/sneeuw) waait/glijdt over Gary heen
      const d = easeOut(clamp(dt / 1.0, 0, 1));
      const col = ctx.color || "#D9732B";
      r.pt.sy = 1 - d; r.pt.op = 1 - d;
      const mh = d * 560;
      r.fx += `<path d="M${gx - 260} ${gy} Q${gx - 230} ${gy - mh} ${gx} ${gy - mh - 30} Q${gx + 230} ${gy - mh} ${gx + 260} ${gy}Z" fill="${col}" stroke="${INK}" stroke-width="8"/>`;
      if (ctx.leaves) for (let k = 0; k < 16; k++) { const lx = gx - 220 + rnd(k) * 440, ly = gy - rnd(k + 4) * mh * 0.95; r.fx += `<path d="M${lx} ${ly} q9 -15 18 0 q-9 11 -18 0Z" fill="${["#F28C28", "#D9483B", "#FFD23F"][k % 3]}" stroke="${INK}" stroke-width="3"/>`; }
      if (dt < 1.2) for (let k = 0; k < 14; k++) { const ph = (dt * 1.6 + k / 14) % 1; r.fx += `<circle cx="${lerp(x, gx, ph) + Math.sin(k * 7) * 140}" cy="${lerp(y - 400, gy - 300, ph) + Math.cos(k * 5) * 100}" r="${10 + (k % 3) * 5}" fill="${col}" stroke="${INK}" stroke-width="3"/>`; }
      r.g.buried = d;
      break;
    }
    case "blast": {   // muur van geluid: schokgolven, snor vliegt eraf
      r.po.playing = 1;
      for (let k = 0; k < 4; k++) { const ph = (dt * 1.8 + k / 4) % 1; if (dt < 1.6) r.fx += `<path d="M${x + 120 + ph * 500} ${y - H * 0.9} Q${x + 200 + ph * 560} ${y - H * 0.45} ${x + 120 + ph * 500} ${y}" fill="none" stroke="#fff" stroke-width="${16 * (1 - ph)}" opacity="${1 - ph}"/>`; }
      r.g.rot = dt < 1.6 ? 8 + Math.sin(t * 50) * 3 : 0;
      r.g.noStache = dt > 0.35;
      if (dt > 0.35) {   // snor vliegt in een boog naar Dougs gazon
        const f = clamp((dt - 0.35) / 1.1, 0, 1);
        const sx = lerp(gx, 900, f), sy = lerp(gy - 520, 1700, f) - Math.sin(f * Math.PI) * 500;
        r.fx += `<g transform="translate(${sx} ${sy}) rotate(${f * 720}) scale(0.6) translate(0 -80)">${stache()}</g>`;
      }
      break;
    }
    case "crush": {   // reuzenbrief valt uit de lucht op Gary
      const f = easeIn(clamp(dt / 0.55, 0, 1));
      const ly = lerp(-300, gy - 120, f);
      r.fx += `<g transform="translate(${gx} ${ly}) rotate(${(1 - f) * -14}) scale(0.7)">${R(-260, -170, 520, 300, 12, "#FFF8E6", 9)}${P("M-260 -170 L0 0 L260 -170", "none", 8)}
        <text y="95" text-anchor="middle" font-family="Bangers" font-size="110" fill="#E03A3A" stroke="${INK}" stroke-width="5">FINE</text></g>`;
      if (f >= 1) { r.g.hide = true; r.fx = feet(gx, gy, t, 200) + r.fx; }
      if (dt > 0.55 && dt < 1.1) r.fx += dust(gx, gy - 30, (dt - 0.55) / 0.55);
      break;
    }
    case "lobster": {   // te heet: Gary wordt kreeftrood en stoomt
      const red = clamp(dt / 0.8, 0, 1);
      r.g.skin = mix("#F2B48C", "#F0402A", red);
      r.po.heat = 1;
      r.fx += puffs(gx - 80, gy - 900 * 0.72, t, 5, 34, "#fff", 90, 0.8 * red) + puffs(gx + 80, gy - 900 * 0.72, t + 0.5, 5, 34, "#fff", 90, 0.8 * red);
      r.g.jump = dt < 0.5 ? Math.sin((dt / 0.5) * Math.PI) * 120 : 0;
      break;
    }
    case "roll": {   // rolt van de heuvel recht over Gary heen
      const f = easeIn(clamp(dt / 1.2, 0, 1));
      r.pt.dx = lerp(0, (gx - x) * 2.4, f); r.pt.dy = lerp(0, 1700, f); r.pt.rot = f * 260; r.pt.scale = lerp(1, 1.35, f); r.pt.front = true; r.pt.center = true;
      if (f > 0.4) { r.g.sy = 0.2; r.g.sx = 1.45; }
      break;
    }
    case "birds": {   // zwerm vogels: eet het voorwerp leeg ("eat") of laat spetters achter ("splat")
      const inn = clamp(dt / 0.8, 0, 1), out = clamp((dt - 2.0) / 0.8, 0, 1);
      if (ctx.mode === "splat") r.po.splat = clamp((dt - 0.6) / 1.2, 0, 1); else r.po.eaten = clamp((dt - 0.5) / 1.3, 0, 1);
      for (let k = 0; k < 14; k++) {
        const ox = (rnd(k) - 0.5) * 260 * lv, oy = -H * (0.75 + rnd(k + 2) * 0.35);
        const bx = lerp(1200 + k * 40, x + ox, easeOut(inn)) + out * (-800 - k * 30), by = lerp(200 + k * 25, y + oy, easeOut(inn)) - out * 700 + Math.sin(t * 20 + k) * 6;
        r.fx += bird(bx, by, t + k, inn < 1 || out > 0);
      }
      break;
    }
    case "rain": {   // regen spoelt de verf weg; de groene verf belandt op Gary
      const f = clamp(dt / 1.8, 0, 1);
      for (let k = 0; k < 70; k++) { const rx = rnd(k) * 1120, ph = (t * 2.2 + rnd(k + 9)) % 1; r.fx += `<path d="M${rx} ${ph * 1920} l-10 40" stroke="#BFE6FF" stroke-width="5" opacity="0.8"/>`; }
      r.bg += `<rect width="1080" height="1920" fill="#3A4A66" opacity="${0.35 * clamp(dt / 0.4, 0, 1)}"/>`;
      r.lawnWash = f;
      r.g.skin = mix("#F2B48C", "#39FF14", clamp((dt - 0.6) / 1.2, 0, 1));
      r.g.wet = 1;
      break;
    }
    case "domino": {
      r.po.domino = clamp(dt / 2.2, 0, 1);
      break;
    }
  }
  return r;
}

function splash(x, y, t, on) {
  if (on <= 0) return "";
  let s = "";
  for (let k = 0; k < 7; k++) { const ph = (t * 3 + k / 7) % 1, a = -Math.PI * (0.15 + 0.7 * rnd(k)); s += `<circle cx="${x + Math.cos(a) * ph * 110}" cy="${y + Math.sin(a) * ph * 110 + ph * ph * 90}" r="${9 * (1 - ph) + 3}" fill="#BFE6FF" stroke="${INK}" stroke-width="2" opacity="${on}"/>`; }
  return s;
}
// Gary's sandalen die onder iets uitsteken
function feet(gx, gy, t, spread = 95) {
  const w = Math.sin(t * 8) * 6;
  return [-1, 1].map((s) => `<g transform="translate(${gx + s * spread} ${gy - 10}) rotate(${s * (70 + w)})">
    <rect x="-20" y="-60" width="40" height="60" rx="12" fill="#fff" stroke="${INK}" stroke-width="7"/>
    <path d="M-30 0 Q0 -26 34 -6 L36 8 L-30 8Z" fill="#8A5A3B" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/></g>`).join("");
}
function dust(x, y, u) {
  let s = "";
  for (let k = 0; k < 6; k++) { const a = Math.PI * (k / 5), r = 40 + u * 160; s += `<circle cx="${x + Math.cos(a) * r * (k % 2 ? 1 : -1)}" cy="${y - Math.sin(a) * r * 0.3}" r="${30 + u * 30}" fill="#E8E0D0" opacity="${0.85 * (1 - u)}"/>`; }
  return s;
}
function burst(x, y, d, t) {   // vuurwerk in de lucht
  const f = clamp(d / 0.8, 0, 1);
  let s = "";
  const cols = ["#FF3B3B", "#FFD23F", "#3BFF7A", "#3BA8FF", "#FF6FD8"];
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, r = easeOut(f) * 260; s += `<circle cx="${x + Math.cos(a) * r}" cy="${y + Math.sin(a) * r + f * f * 60}" r="${24 * (1 - f * 0.5)}" fill="${cols[k % 5]}" opacity="${1 - clamp((d - 1.4) / 0.8, 0, 1)}"/>`; }
  return s;
}
function bird(x, y, t, flap) {
  const w = flap ? Math.sin(t * 25) * 14 : 4;
  return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><ellipse rx="22" ry="15" fill="#8A8A9A" stroke="${INK}" stroke-width="4"/><circle cx="-18" cy="-12" r="11" fill="#8A8A9A" stroke="${INK}" stroke-width="4"/>
    <path d="M-29 -12 L-38 -8 L-29 -5Z" fill="#FF8A3D" stroke="${INK}" stroke-width="2"/><circle cx="-20" cy="-14" r="3" fill="${INK}"/>
    <path d="M-4 -6 Q8 ${-22 - w} 22 ${-8 - w * 0.5}" fill="#6E6E80" stroke="${INK}" stroke-width="4"/></g>`;
}
export function mix(a, b, u) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return "#" + A.map((v, i) => Math.round(lerp(v, B[i], u)).toString(16).padStart(2, "0")).join("");
}
