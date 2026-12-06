// =====================================================================
//  ACHTERGRONDEN — vaste decors van het dorp. Hergebruik tussen video's.
//  Tekenen op 1080x1920 met marge (-250..1330, -250..2170) voor camerabeweging.
// =====================================================================

const P = {
  dayTop: "#8FD0E8", dayBot: "#FDEBC8", nightTop: "#141A38", nightBot: "#3C3770",
  hillFar: "#9CC06A", hillNear: "#6E9E45", grass: "#7DB04B", grassDark: "#5E8F3A",
  earth: "#8A5A3B", earthDark: "#6E4429", wood: "#B9834F", woodDark: "#8C5E33",
  roof: "#C2523C", roof2: "#8E4A6B", wall: "#F3E2C3", wall2: "#E9C99B", moon: "#FFF3C4", lit: "#FFD36B",
  cobble: "#E2C9A0", cobbleDark: "#C9AC80",
};

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function sky(night, t) {
  let s = `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${night ? P.nightTop : P.dayTop}"/>
      <stop offset="1" stop-color="${night ? P.nightBot : P.dayBot}"/>
    </linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="${night ? "#FFF3C4" : "#FFF7D6"}" stop-opacity="0.55"/><stop offset="1" stop-color="#FFF7D6" stop-opacity="0"/></radialGradient>
  </defs>
  <rect x="-300" y="-300" width="1680" height="2520" fill="url(#sky)"/>`;
  if (night) {
    const r = rng(42);
    for (let i = 0; i < 70; i++) {
      const x = r() * 1500 - 210, y = r() * 900 - 200, tw = 0.5 + 0.5 * Math.sin(t * (1.5 + r() * 2) + i);
      s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2 + r() * 3).toFixed(1)}" fill="#FFF8DC" opacity="${(0.35 + 0.65 * tw).toFixed(2)}"/>`;
    }
    s += `<circle cx="800" cy="330" r="260" fill="url(#glow)"/>
      <circle cx="800" cy="330" r="110" fill="${P.moon}" stroke="${O}" stroke-width="${SW}"/>
      <circle cx="770" cy="300" r="20" fill="#EADCA0"/><circle cx="830" cy="360" r="14" fill="#EADCA0"/><circle cx="835" cy="295" r="9" fill="#EADCA0"/>`;
  } else {
    s += `<circle cx="830" cy="360" r="300" fill="url(#glow)"/>
      <circle cx="830" cy="360" r="105" fill="#FFD95A" stroke="${O}" stroke-width="${SW}"/>`;
    for (const [x0, y, k] of [[120, 260, 1], [620, 560, 0.8], [-150, 700, 0.7]]) {
      const x = ((x0 + t * 12 * k + 300) % 1700) - 300;
      s += `<g transform="translate(${x.toFixed(1)} ${y}) scale(${k})" fill="#fff" stroke="${O}" stroke-width="${SW}">
        <path d="M0 40 Q-10 0 40 0 Q60 -40 110 -15 Q160 -35 175 15 Q215 20 200 50Z" stroke-linejoin="round"/></g>`;
    }
  }
  return s;
}

function hills(night) {
  const far = night ? "#3E5A4A" : P.hillFar, near = night ? "#2F4A38" : P.hillNear;
  return `<path d="M-300 1120 Q0 940 300 1060 Q560 1150 820 990 Q1060 860 1380 1040 L1380 1500 L-300 1500Z" fill="${far}" stroke="${O}" stroke-width="${SW}"/>
          <path d="M-300 1230 Q150 1110 450 1200 Q760 1290 1000 1160 Q1200 1080 1380 1170 L1380 1500 L-300 1500Z" fill="${near}" stroke="${O}" stroke-width="${SW}"/>`;
}

function house(x, y, w, h, roof, wall, night, lit) {
  const win = night && lit ? P.lit : night ? "#2A2F55" : "#9ED8F0";
  return `<g transform="translate(${x} ${y})">
    <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="${night ? "#8E8AA8" : wall}" stroke="${O}" stroke-width="${SW}"/>
    <path d="M${-w / 2 - 22} ${-h} L0 ${-h - w * 0.55} L${w / 2 + 22} ${-h}Z" fill="${night ? "#5B3B52" : roof}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>
    <rect x="${-w * 0.3}" y="${-h * 0.72}" width="${w * 0.22}" height="${h * 0.26}" fill="${win}" stroke="${O}" stroke-width="6"/>
    <rect x="${w * 0.08}" y="${-h * 0.72}" width="${w * 0.22}" height="${h * 0.26}" fill="${win}" stroke="${O}" stroke-width="6"/>
    <rect x="${-w * 0.1}" y="${-h * 0.38}" width="${w * 0.2}" height="${h * 0.38}" fill="${night ? "#3A2A3A" : P.woodDark}" stroke="${O}" stroke-width="6"/>
  </g>`;
}

function church(x, y, night) {
  return `<g transform="translate(${x} ${y})">
    <rect x="-55" y="-420" width="110" height="420" fill="${night ? "#8E8AA8" : P.wall2}" stroke="${O}" stroke-width="${SW}"/>
    <path d="M-75 -420 L0 -600 L75 -420Z" fill="${night ? "#4A3A5A" : "#5B7FA6"}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M0 -600 L0 -660 M-18 -640 L18 -640" stroke="${O}" stroke-width="8"/>
    <circle cx="0" cy="-330" r="34" fill="#fff" stroke="${O}" stroke-width="7"/>
    <path d="M0 -330 L0 -352 M0 -330 L15 -322" stroke="${O}" stroke-width="5"/>
    <path d="M-22 -60 Q-22 -110 0 -110 Q22 -110 22 -60 L22 0 L-22 0Z" fill="${P.woodDark}" stroke="${O}" stroke-width="6"/>
  </g>`;
}

function village(night) {
  return [
    house(-120, 1260, 200, 170, P.roof, P.wall, night, true),
    house(140, 1250, 170, 150, P.roof2, P.wall2, night, false),
    church(390, 1270, night),
    house(640, 1255, 190, 160, P.roof, P.wall2, night, true),
    house(900, 1265, 220, 180, P.roof2, P.wall, night, true),
    house(1180, 1255, 180, 150, P.roof, P.wall, night, false),
  ].join("");
}

function ground(night, kind) {
  const g = night ? "#2E5233" : P.grass;
  let s = `<rect x="-300" y="1330" width="1680" height="900" fill="${g}" stroke="${O}" stroke-width="${SW}"/>`;
  if (kind === "plein") {
    s += `<ellipse cx="540" cy="1720" rx="900" ry="300" fill="${P.cobble}" stroke="${O}" stroke-width="${SW}"/>`;
    const r = rng(7);
    for (let i = 0; i < 60; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      const x = 540 + Math.cos(a) * d * 820, y = 1720 + Math.sin(a) * d * 260;
      s += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(22 + r() * 18).toFixed(0)}" ry="${(10 + r() * 6).toFixed(0)}" fill="${P.cobbleDark}" opacity="0.8"/>`;
    }
  }
  const r = rng(99);
  for (let i = 0; i < 40; i++) {
    const x = r() * 1600 - 260, y = 1360 + r() * 700;
    if (kind === "plein" && Math.abs(y - 1720) < 260 && Math.abs(x - 540) < 850) continue;
    s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l6 -22 l6 22 l6 -16 l6 16" stroke="${night ? "#1F3A24" : P.grassDark}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  }
  return s;
}

function fence(y, night) {
  const c = night ? "#6B5440" : P.wood;
  let s = `<rect x="-300" y="${y - 120}" width="1680" height="20" fill="${c}" stroke="${O}" stroke-width="6"/>
           <rect x="-300" y="${y - 60}" width="1680" height="20" fill="${c}" stroke="${O}" stroke-width="6"/>`;
  for (let x = -280; x < 1380; x += 95) {
    s += `<path d="M${x} ${y} L${x} ${y - 150} L${x + 22} ${y - 175} L${x + 44} ${y - 150} L${x + 44} ${y}Z" fill="${c}" stroke="${O}" stroke-width="6" stroke-linejoin="round"/>`;
  }
  return s;
}

function garden(night, stolen) {
  const e = night ? "#4A3326" : P.earth, ed = night ? "#35231A" : P.earthDark;
  let s = `<path d="M-300 1440 L1380 1440 L1380 2200 L-300 2200Z" fill="${e}" stroke="${O}" stroke-width="${SW}"/>`;
  for (let y = 1520; y < 2150; y += 110) s += `<path d="M-300 ${y} Q540 ${y - 25} 1380 ${y}" stroke="${ed}" stroke-width="14" fill="none"/>`;
  const pumpkins = [[40, 1530, 55], [240, 1560, 40], [930, 1540, 60], [1060, 1600, 42], [120, 1900, 48], [990, 1930, 55]];
  for (const [x, y, r] of pumpkins) {
    s += `<path d="M${x - 60} ${y - 10} q-30 -50 20 -40 M${x + 60} ${y - 5} q40 -50 -10 -45" stroke="#3E7A2E" stroke-width="14" fill="none" stroke-linecap="round"/>`;
    s += drawPumpkin(x, y, r, "");
  }
  if (stolen) { // het lege gat waar de reuzenpompoen lag + bordje
    s += `<ellipse cx="760" cy="1760" rx="210" ry="55" fill="#24170F" stroke="${O}" stroke-width="${SW}"/>
          <path d="M600 1745 q-40 -30 -10 -50 M930 1750 q40 -40 5 -55" stroke="#3E7A2E" stroke-width="14" fill="none" stroke-linecap="round"/>
          <rect x="925" y="1530" width="16" height="200" fill="${P.woodDark}" stroke="${O}" stroke-width="6"/>
          <rect x="850" y="1500" width="170" height="80" rx="8" fill="${P.wood}" stroke="${O}" stroke-width="7" transform="rotate(-6 935 1540)"/>
          <text x="935" y="1555" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="36" fill="${O}" transform="rotate(-6 935 1540)">NO. 1</text>`;
  }
  return s;
}

function nightOverlay() {
  return `<rect x="-300" y="-300" width="1680" height="2520" fill="#101540" opacity="0.18"/>`;
}

const BACKGROUNDS = {
  dorpsplein: (t) => sky(false, t) + hills(false) + village(false) + ground(false, "plein"),
  moestuin: (t) => sky(false, t) + hills(false) + village(false) + ground(false, "gras") + fence(1440, false) + garden(false, false),
  moestuin_nacht: (t) => sky(true, t) + hills(true) + village(true) + ground(true, "gras") + fence(1440, true) + garden(true, true),
};
const NIGHT = { moestuin_nacht: true };
