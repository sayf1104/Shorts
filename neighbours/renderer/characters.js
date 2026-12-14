// =====================================================================
//  THE NEIGHBOURS — personages (2D, SVG). Voeten op (0,0), y negatief = omhoog.
//  GARY: klein, rond, kaal, gemberkleurige hoefijzerkrans + enorme snor, oranje Hawaii-shirt,
//        cargoshort, witte sokken in sandalen. Luid, opschepperig, verliest nooit (denkt hij).
//  DOUG: lang en dun, keurige bruine scheiding, navy pullover-vestje met ruitjes, wit overhemd,
//        kaki broek, instappers. Beleefd-zelfvoldaan glimlachje. Wint stiekem graag.
//  Toestand: { t, talk (0..1 mondopening), vis (A-H/X), emo, look (-1..1), armL, armR (graden), bob }
// =====================================================================
export const INK = "#1E1B2E";
const SW = 8;   // lijndikte

const EMO = {
  //        wenkbrauw-hoek, hoogte, oog-open, mond (als hij niet praat)
  neutral: { brow: 0, by: 0, open: 1, mouth: "line" },
  happy: { brow: -6, by: -6, open: 0.9, mouth: "smile" },
  smug: { brow: 8, by: 2, open: 0.55, mouth: "smirk" },
  angry: { brow: 24, by: 8, open: 0.85, mouth: "frown" },
  shocked: { brow: -18, by: -18, open: 1.25, mouth: "o" },
  sad: { brow: -20, by: 0, open: 0.8, mouth: "sad" },
  proud: { brow: -4, by: -4, open: 0.7, mouth: "grin" },
  scared: { brow: -22, by: -14, open: 1.3, mouth: "wobble" },
};

// mondvormen: Rhubarb-visemen (A-H, X) of emotie-mond. w = halve breedte
function mouth(kind, w, talk, t) {
  const o = (h) => `<path d="M${-w} 0 Q0 ${h * 2.2} ${w} 0 Q0 ${h * 0.6} ${-w} 0Z" fill="#7A1F2B" stroke="${INK}" stroke-width="${SW - 2}" stroke-linejoin="round"/>
    <path d="M${-w * 0.55} ${h * 0.25} Q0 ${h * 0.45} ${w * 0.55} ${h * 0.25}" fill="#fff" stroke="none"/>`;
  const vis = { A: 0.06, B: 0.25, C: 0.45, D: 0.75, E: 0.5, F: 0.3, G: 0.2, H: 0.55, X: 0 };
  if (talk !== null && talk !== undefined) {
    const h = typeof talk === "string" ? (vis[talk] ?? 0.2) : talk;
    if (h < 0.08) return `<path d="M${-w * 0.8} 0 Q0 8 ${w * 0.8} 0" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
    return o(h * w * 0.9);
  }
  switch (kind) {
    case "smile": return `<path d="M${-w} -4 Q0 ${w * 0.9} ${w} -4" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
    case "grin": return `<path d="M${-w} -6 Q0 ${w} ${w} -6Z" fill="#fff" stroke="${INK}" stroke-width="${SW - 2}" stroke-linejoin="round"/><path d="M${-w * 0.8} 6 L${w * 0.8} 6" stroke="${INK}" stroke-width="3"/>`;
    case "smirk": return `<path d="M${-w * 0.7} 4 Q${w * 0.3} 10 ${w} -12" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
    case "frown": return `<path d="M${-w * 0.85} 10 Q0 ${-w * 0.5} ${w * 0.85} 10" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
    case "sad": return `<path d="M${-w * 0.7} 12 Q0 ${-w * 0.35} ${w * 0.7} 12" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
    case "o": return o(w * 0.6);
    case "wobble": { let d = `M${-w} 0`; for (let k = 1; k <= 6; k++) d += ` L${-w + (k * 2 * w) / 6} ${k % 2 ? -7 : 7}`; return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${SW - 1}" stroke-linecap="round" stroke-linejoin="round"/>`; }
    default: return `<path d="M${-w * 0.75} 0 L${w * 0.75} 0" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
  }
}

function eye(x, y, rx, ry, open, look, blink, lid = null) {
  const o = Math.max(0.05, open * (1 - blink));
  const ery = ry * Math.min(1.25, o);
  const px = x + look * rx * 0.35, pr = Math.min(rx, ery) * 0.45;
  let s = `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ery}" fill="#fff" stroke="${INK}" stroke-width="${SW - 2}"/>`;
  if (o > 0.15) s += `<circle cx="${px}" cy="${y + ery * 0.1}" r="${pr}" fill="${INK}"/><circle cx="${px + pr * 0.35}" cy="${y - pr * 0.3}" r="${pr * 0.3}" fill="#fff"/>`;
  if (lid) s += `<path d="M${x - rx - 2} ${y - ery * 0.1} Q${x} ${y - ery * 1.25} ${x + rx + 2} ${y - ery * 0.1}Z" fill="${lid}" stroke="${INK}" stroke-width="${SW - 3}"/>`;
  return s;
}

function blinkAt(t, seed) {
  const p = (t + seed * 0.77) % 3.7;
  return p < 0.12 ? Math.sin((p / 0.12) * Math.PI) : 0;
}

// arm: schoudersegment, draait om de schouder (graden; 0 = recht naar beneden, + = naar buiten/omhoog)
function arm(x, y, len, deg, sleeve, skin, w, side) {
  const r = (deg * Math.PI) / 180;
  const ex = x + side * Math.sin(r) * len, ey = y + Math.cos(r) * len;
  const hx = ex, hy = ey;
  return `<g>
    <line x1="${x}" y1="${y}" x2="${ex}" y2="${ey}" stroke="${INK}" stroke-width="${w + SW * 2}" stroke-linecap="round"/>
    <line x1="${x}" y1="${y}" x2="${ex}" y2="${ey}" stroke="${skin}" stroke-width="${w}" stroke-linecap="round"/>
    <line x1="${x}" y1="${y}" x2="${x + (ex - x) * 0.42}" y2="${y + (ey - y) * 0.42}" stroke="${INK}" stroke-width="${w + 22 + SW * 2}" stroke-linecap="round"/>
    <line x1="${x}" y1="${y}" x2="${x + (ex - x) * 0.42}" y2="${y + (ey - y) * 0.42}" stroke="${sleeve}" stroke-width="${w + 22}" stroke-linecap="round"/>
    <circle cx="${hx}" cy="${hy}" r="${w * 0.85}" fill="${skin}" stroke="${INK}" stroke-width="${SW}"/>
  </g>`;
}

// ---------------------------------------------------------------------
export function gary(st) {
  const e = EMO[st.emo] || EMO.neutral, t = st.t || 0;
  // optioneel (twists): st.skin (andere huidkleur), st.noStache (snor weggeblazen)
  const skin = st.skin || "#F2B48C", ginger = "#D9622B", shirt = "#FF8A3D";
  const bob = (st.bob || 0) + Math.sin(t * 2 * Math.PI / 3) * 3;
  const look = st.look || 0, bl = blinkAt(t, 1);
  const flower = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-13" rx="8" ry="13" fill="${c}" transform="rotate(${a})"/>`).join("")}<circle r="6" fill="#FFD23F"/></g>`;
  const talk = st.vis ?? (st.talk > 0.05 ? st.talk : null);
  return `<g transform="translate(0 ${bob.toFixed(1)})">
    <!-- benen, sokken, sandalen -->
    ${[-1, 1].map((s) => `
      <rect x="${s * 58 - 26}" y="-215" width="52" height="170" rx="20" fill="${skin}" stroke="${INK}" stroke-width="${SW}"/>
      <rect x="${s * 58 - 29}" y="-95" width="58" height="72" rx="14" fill="#fff" stroke="${INK}" stroke-width="${SW}"/>
      <path d="M${s * 58 - 44} -6 Q${s * 58 + s * 10} -40 ${s * 58 + 50 * s} -10 L${s * 58 + 52 * s} 4 L${s * 58 - 44 * s} 4Z" fill="#8A5A3B" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
      <path d="M${s * 58 - 30} -30 L${s * 58 + 30} -18" stroke="#8A5A3B" stroke-width="12"/>`).join("")}
    <!-- cargoshort -->
    <path d="M-150 -330 L150 -330 L138 -190 L18 -190 L0 -230 L-18 -190 L-138 -190Z" fill="#C9A66B" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
    ${[-1, 1].map((s) => `<rect x="${s * 92 - 28}" y="-275" width="56" height="50" rx="6" fill="#B89257" stroke="${INK}" stroke-width="5"/>`).join("")}
    <!-- armen achter het lijf -->
    ${arm(-150, -560, 190, st.armL ?? 18, shirt, skin, 46, -1)}
    ${arm(150, -560, 190, st.armR ?? 18, shirt, skin, 46, 1)}
    <!-- buik in Hawaii-shirt -->
    <path d="M-165 -600 Q-210 -420 -160 -315 Q0 -270 160 -315 Q210 -420 165 -600 Q0 -650 -165 -600Z" fill="${shirt}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
    ${flower(-95, -520, 1.1, "#fff")}${flower(80, -560, 0.9, "#FFE066")}${flower(110, -400, 1.2, "#fff")}${flower(-70, -380, 0.95, "#FFE066")}${flower(10, -470, 0.8, "#fff")}
    <path d="M-60 -615 L0 -520 L60 -615" fill="${skin}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M-62 -616 L-20 -575 L-70 -560Z M62 -616 L20 -575 L70 -560Z" fill="#FFB27A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    ${[-470, -410, -350].map((y) => `<circle cx="0" cy="${y}" r="7" fill="#fff" stroke="${INK}" stroke-width="4"/>`).join("")}
    <!-- hoofd -->
    <g transform="translate(0 -800) rotate(${(st.tilt || 0).toFixed(1)})">
      ${[-1, 1].map((s) => `<ellipse cx="${s * 172}" cy="10" rx="30" ry="40" fill="${skin}" stroke="${INK}" stroke-width="${SW}"/>`).join("")}
      <ellipse cx="0" cy="0" rx="175" ry="168" fill="${skin}" stroke="${INK}" stroke-width="${SW}"/>
      <path d="M-170 -10 Q-178 70 -120 120 Q-150 40 -140 -20Z M170 -10 Q178 70 120 120 Q150 40 140 -20Z" fill="${ginger}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
      <ellipse cx="-70" cy="-115" rx="40" ry="18" fill="#fff" opacity="0.45" transform="rotate(-20 -70 -115)"/>
      ${eye(-62, -30, 34, 40, e.open, look, bl)}${eye(62, -30, 34, 40, e.open, look, bl)}
      <path d="M-110 ${-88 + e.by} L-25 ${-82 + e.by + e.brow}" stroke="${ginger}" stroke-width="22" stroke-linecap="round"/>
      <path d="M110 ${-88 + e.by} L25 ${-82 + e.by + e.brow}" stroke="${ginger}" stroke-width="22" stroke-linecap="round"/>
      <ellipse cx="0" cy="38" rx="40" ry="34" fill="#E8836A" stroke="${INK}" stroke-width="${SW}"/>
      ${[-1, 1].map((s) => `<ellipse cx="${s * 115}" cy="45" rx="28" ry="16" fill="#FF7B7B" opacity="0.5"/>`).join("")}
      <g transform="translate(0 112)">${mouth(e.mouth, 44, talk, t)}</g>
      <!-- enorme snor -->
      ${st.noStache ? "" : `<path d="M0 70 Q-60 50 -110 80 Q-150 100 -165 60 Q-150 120 -95 112 Q-40 108 0 88 Q40 108 95 112 Q150 120 165 60 Q150 100 110 80 Q60 50 0 70Z"
        fill="${ginger}" stroke="${INK}" stroke-width="${SW - 1}" stroke-linejoin="round"/>`}
    </g>
  </g>`;
}

// losse snor (vliegt weg bij een twist)
export function stache() {
  return `<path d="M0 70 Q-60 50 -110 80 Q-150 100 -165 60 Q-150 120 -95 112 Q-40 108 0 88 Q40 108 95 112 Q150 120 165 60 Q150 100 110 80 Q60 50 0 70Z" fill="#D9622B" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
}

// ---------------------------------------------------------------------
export function doug(st) {
  const e = EMO[st.emo] || EMO.neutral, t = st.t || 0;
  const skin = "#F6D2B5", hair = "#5B3A24", vest = "#2F4B8C";
  const bob = (st.bob || 0) + Math.sin(t * 2 * Math.PI / 3.4 + 1) * 3;
  const look = st.look || 0, bl = blinkAt(t, 2);
  const talk = st.vis ?? (st.talk > 0.05 ? st.talk : null);
  const open = st.emo === "neutral" ? 0.75 : e.open;   // Doug kijkt altijd een tikje zelfvoldaan
  return `<g transform="translate(0 ${bob.toFixed(1)})">
    ${[-1, 1].map((s) => `
      <path d="M${s * 45 - 30} -400 L${s * 45 + 30} -400 L${s * 45 + 26} -30 L${s * 45 - 26} -30Z" fill="#D8C49A" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
      <path d="M${s * 45 - 34} -4 Q${s * 45 - 34} -40 ${s * 45} -40 Q${s * 45 + 50 * s} -36 ${s * 45 + 58 * s} -4Z" fill="#6B3E26" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`).join("")}
    <path d="M-80 -420 L80 -420 L80 -380 L-80 -380Z" fill="#6B3E26" stroke="${INK}" stroke-width="6"/>
    ${arm(-95, -700, 250, st.armL ?? 8, "#FFFFFF", skin, 30, -1)}
    ${arm(95, -700, 250, st.armR ?? 8, "#FFFFFF", skin, 30, 1)}
    <!-- hemd + vestje met ruitjes -->
    <path d="M-100 -720 Q-110 -560 -82 -400 L82 -400 Q110 -560 100 -720 Q0 -745 -100 -720Z" fill="#fff" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M-92 -690 Q-100 -560 -80 -405 L80 -405 Q100 -560 92 -690 L40 -700 L0 -610 L-40 -700Z" fill="${vest}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
    ${[[-45, -560], [45, -560], [0, -490], [-50, -440], [50, -440]].map(([x, y]) => `<path d="M${x} ${y - 30} L${x + 22} ${y} L${x} ${y + 30} L${x - 22} ${y}Z" fill="#4E6FB5" stroke="#22386A" stroke-width="3"/>`).join("")}
    <path d="M-42 -712 L0 -680 L-10 -650Z M42 -712 L0 -680 L10 -650Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <rect x="-24" y="-790" width="48" height="85" rx="18" fill="${skin}" stroke="${INK}" stroke-width="${SW}"/>
    <!-- hoofd -->
    <g transform="translate(0 -935) rotate(${(st.tilt || 0).toFixed(1)})">
      ${[-1, 1].map((s) => `<ellipse cx="${s * 112}" cy="10" rx="22" ry="32" fill="${skin}" stroke="${INK}" stroke-width="${SW}"/>`).join("")}
      <path d="M-115 -40 Q-118 90 -40 150 Q0 172 40 150 Q118 90 115 -40 Q110 -150 0 -152 Q-110 -150 -115 -40Z" fill="${skin}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
      <!-- keurige scheiding met kuif -->
      <path d="M-122 -10 Q-130 -120 -40 -158 Q60 -185 118 -110 Q128 -60 120 -10 Q110 -70 70 -95 Q-10 -120 -55 -95 Q-100 -70 -105 -10Z" fill="${hair}" stroke="${INK}" stroke-width="${SW - 1}" stroke-linejoin="round"/>
      <path d="M-55 -95 Q-48 -140 -20 -160" fill="none" stroke="#3E2616" stroke-width="5"/>
      ${eye(-45, -10, 24, 26, open, look, bl, skin)}${eye(45, -10, 24, 26, open, look, bl, skin)}
      <path d="M-75 ${-52 + e.by} L-20 ${-50 + e.by + e.brow}" stroke="${hair}" stroke-width="13" stroke-linecap="round"/>
      <path d="M75 ${-52 + e.by} L20 ${-50 + e.by + e.brow}" stroke="${hair}" stroke-width="13" stroke-linecap="round"/>
      <path d="M0 0 Q14 40 4 52 Q-8 56 -14 50" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
      ${[-1, 1].map((s) => `<ellipse cx="${s * 70}" cy="40" rx="20" ry="11" fill="#FF8F8F" opacity="0.45"/>`).join("")}
      <g transform="translate(0 92)">${mouth(st.emo === "neutral" ? "smirk" : e.mouth, 36, talk, t)}</g>
    </g>
  </g>`;
}

export const CHARACTERS = { gary, doug };
