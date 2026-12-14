// =====================================================================
//  THE NEIGHBOURS — vast decor: twee huizen naast elkaar, hek in het midden.
//  Links = Gary (geel huis, rood dak, rommelig gazon), rechts = Doug (mintgroen huis, blauw dak,
//  gemaaid gazon met streepjes). 1080x1920. Horizon/gazonrand op y=1080.
// =====================================================================
import { INK } from "./characters.js";
export const W = 1080, H = 1920;
const SW = 8;

function house(cx, wall, roof, door, trim, mirror) {
  const x0 = cx - 230, x1 = cx + 230, top = 640, base = 1090;
  const win = (x, y) => `<rect x="${x - 55}" y="${y - 50}" width="110" height="100" rx="8" fill="#BFE6FF" stroke="${INK}" stroke-width="${SW}"/>
    <path d="M${x} ${y - 50} L${x} ${y + 50} M${x - 55} ${y} L${x + 55} ${y}" stroke="${trim}" stroke-width="8"/>
    <path d="M${x - 40} ${y - 35} L${x - 15} ${y - 35}" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`;
  return `<g>
    <rect x="${x0 + 40}" y="520" width="44" height="120" fill="#B5543C" stroke="${INK}" stroke-width="${SW}"/>
    <rect x="${x0}" y="${top}" width="460" height="${base - top}" fill="${wall}" stroke="${INK}" stroke-width="${SW}"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<path d="M${x0 + 4} ${top + 50 + k * 52} L${x1 - 4} ${top + 50 + k * 52}" stroke="${INK}" stroke-width="2" opacity="0.18"/>`).join("")}
    <path d="M${x0 - 40} ${top + 6} L${cx} 470 L${x1 + 40} ${top + 6}Z" fill="${roof}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
    ${win(mirror ? cx + 120 : cx - 120, 770)}${win(mirror ? cx - 120 : cx + 120, 770)}
    <rect x="${cx - 50 + (mirror ? -110 : 110)}" y="900" width="100" height="190" rx="10" fill="${door}" stroke="${INK}" stroke-width="${SW}"/>
    <circle cx="${cx + (mirror ? -110 : 110) + 30}" cy="1000" r="8" fill="#FFD23F" stroke="${INK}" stroke-width="4"/>
    ${win(cx + (mirror ? 110 : -110), 980)}
  </g>`;
}

function bush(x, y, s, c = "#3E9B4F") {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-70 0 Q-90 -50 -45 -60 Q-35 -100 5 -88 Q40 -110 62 -70 Q100 -55 78 0Z" fill="${c}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/></g>`;
}

export function setSvg(t = 0, night = false, snow = false) {
  // gazon links (Gary): ongelijk met gele plekken; rechts (Doug): perfecte maaistroken
  let stripes = "";
  for (let k = 0; k < 7; k++) stripes += `<path d="M${560 + k * 80} 1080 L${640 + k * 80} 1080 L${640 + k * 150} 1920 L${560 + k * 150} 1920Z" fill="${snow ? (k % 2 ? "#EAF3FA" : "#F4FAFF") : (k % 2 ? "#6CC04A" : "#7ACF56")}"/>`;
  let patches = "";
  [[150, 1300, 70], [380, 1500, 50], [120, 1720, 60], [420, 1820, 45]].forEach(([x, y, r]) => (patches += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.4}" fill="#B8C254" opacity="0.8"/>`));
  if (snow) patches = [[160, 1350, 160], [420, 1600, 120], [150, 1800, 120]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.22}" fill="#D4E4F2"/>`).join("");
  else for (let k = 0; k < 26; k++) { const x = (k * 97) % 520 + 10, y = 1110 + ((k * 211) % 780); patches += `<path d="M${x} ${y} l6 -18 l6 18 M${x + 8} ${y} l8 -14" stroke="#4E9A35" stroke-width="4" fill="none"/>`; }
  // hek in het midden: loopt van achter (smal, hoog) naar voren (breed, laag)
  let fence = "";
  const N = 14;
  for (let k = 0; k <= N; k++) {
    const u = k / N, y = 1090 + u * u * 840, w = 14 + u * 46, h = 50 + u * 170;
    fence += `<path d="M${540 - w / 2} ${y} L${540 - w / 2} ${y - h} L540 ${y - h - w * 0.5} L${540 + w / 2} ${y - h} L${540 + w / 2} ${y}Z" fill="#fff" stroke="${INK}" stroke-width="${3 + u * 5}" stroke-linejoin="round"/>`;
  }
  const clouds = [[180, 260, 1], [840, 330, 0.8]].map(([x, y, s]) => `<g transform="translate(${x + Math.sin(t * 0.1) * 10} ${y}) scale(${s})" opacity="0.95">
      <path d="M-110 20 Q-130 -30 -70 -35 Q-55 -85 0 -70 Q50 -95 75 -40 Q130 -40 115 20Z" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/></g>`).join("");
  return `
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5EC4F0"/><stop offset="1" stop-color="#CDEFFF"/></linearGradient></defs>
    <rect width="${W}" height="1100" fill="url(#sky)"/>
    ${night ? "" : `<circle cx="930" cy="150" r="80" fill="#FFE066" stroke="${INK}" stroke-width="7"/>`}
    ${clouds}
    <path d="M0 1000 Q200 930 420 990 Q700 920 1080 980 L1080 1100 L0 1100Z" fill="${snow ? "#EAF3FA" : "#9AD97A"}" stroke="${INK}" stroke-width="6"/>
    ${house(270, "#FFD66B", "#D9483B", "#8C4A2F", "#FFFFFF", false)}
    ${house(810, "#9EE6C9", "#3D6FD9", "#2F4B8C", "#FFFFFF", true)}
    ${bush(60, 1095, 0.9)}${bush(470, 1100, 0.7, "#4FA85A")}${bush(1020, 1095, 0.9)}${bush(610, 1100, 0.7, "#4FA85A")}
    <rect y="1080" width="540" height="840" fill="${snow ? "#F4FAFF" : "#8CC94F"}"/>
    ${patches}
    <rect x="540" y="1080" width="540" height="840" fill="${snow ? "#F4FAFF" : "#6CC04A"}"/>
    ${stripes}
    <path d="M0 1080 L1080 1080" stroke="${INK}" stroke-width="6"/>
    ${fence}`;
}
