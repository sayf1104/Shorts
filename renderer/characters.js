// =====================================================================
//  PERSONAGECOMPONENTEN — de "bijbel" van het kanaal.
//  Wijzig vormen/kleuren hier NOOIT per video: elke video gebruikt deze
//  zelfde componenten, zodat Henk en Truus er altijd hetzelfde uitzien.
//  Elk personage tekent in lokale coördinaten: voeten op (0,0), y omhoog = negatief.
//  state = { t, mouth (0..1), emotion, look (-1..1), talking, seed }
// =====================================================================

const O = "#2B1D14";       // contourkleur
const SW = 9;              // contourdikte

const C = {
  henk: {
    skin: "#F2C29B", skinShade: "#E2A57F", nose: "#E89B7B", cheek: "#F07C7C",
    shirt: "#C8423B", shirtDark: "#9E2E29", overall: "#4E8B3A", overallDark: "#3B6E2B",
    button: "#F7C948", boots: "#6B4226", hat: "#E8C468", hatDark: "#C9A445", band: "#C8423B",
    mustache: "#6B3E26",
  },
  truus: {
    skin: "#F5D3B8", skinShade: "#E6B79A", cheek: "#F2A0A0", hair: "#BFC0CA", hairDark: "#9798A6",
    cardigan: "#7B4B94", cardiganDark: "#5E3673", blouse: "#FBF6EE", skirt: "#2F5D62", skirtDark: "#22474B",
    shoes: "#C8423B", stocking: "#8C8C99", pearl: "#FFF8E7", glasses: "#2B1D14",
  },
};

// ---------- kleine helpers ----------
const f1 = (n) => Math.round(n * 10) / 10;
function tube(d, color, w) {           // dikke 'buis' met contour (armen/benen)
  return `<path d="${d}" fill="none" stroke="${O}" stroke-width="${w + SW * 2}" stroke-linecap="round" stroke-linejoin="round"/>` +
         `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function blinkAmount(t, seed) {        // 0 = open, 1 = dicht; knippert om de ~3.5s
  const period = 3.3 + (seed % 7) * 0.17;
  const ph = ((t + seed * 0.61) % period) / period * period; // seconden in de cyclus
  const d = ph - (period - 0.16);
  if (d < 0) return 0;
  return Math.sin((d / 0.16) * Math.PI);
}
function wobble(t, speed, amp, seed = 0) { return Math.sin(t * speed + seed) * amp; }

// ---------- gezichtsonderdelen (gedeeld, zodat emoties overal gelijk lezen) ----------
const EMO = {
  //            wenkbrauw-hoek, wenkbrauw-hoogte, ooggrootte, pupil, mondhoeken, mondbasis-open
  neutraal:   { brow: 0,    browY: 0,   eye: 1.0,  pupil: 1.0, corner: 4,   open: 0,    lid: 0 },
  boos:       { brow: 22,   browY: 8,   eye: 0.9,  pupil: 1.0, corner: -10, open: 0.15, lid: 0.25 },
  blij:       { brow: -6,   browY: -8,  eye: 1.0,  pupil: 1.0, corner: 14,  open: 0.2,  lid: 0 },
  geschokt:   { brow: -10,  browY: -22, eye: 1.3,  pupil: 0.6, corner: 0,   open: 0.55, lid: 0, oMouth: true },
  sluw:       { brow: 10,   browY: 2,   eye: 0.95, pupil: 1.0, corner: 10,  open: 0,    lid: 0.45, smirk: true, oneBrow: true },
  bang:       { brow: -18,  browY: -12, eye: 1.2,  pupil: 0.55, corner: -6, open: 0.25, lid: 0, sweat: true },
  verdrietig: { brow: -16,  browY: -4,  eye: 0.95, pupil: 1.0, corner: -12, open: 0,    lid: 0.2 },
  mysterieus: { brow: 8,    browY: 0,   eye: 0.95, pupil: 1.0, corner: 6,   open: 0,    lid: 0.35, smirk: true },
};
const emo = (e) => EMO[e] || EMO.neutraal;

function eyes({ x, y, rx, ry, gap, skin, st, e }) {
  const b = blinkAmount(st.t, st.seed);
  const lid = Math.max(e.lid, b);
  const sx = rx * e.eye, sy = ry * e.eye;
  const px = st.look * rx * 0.45;
  let s = "";
  for (const side of [-1, 1]) {
    const cx = x + side * gap;
    s += `<ellipse cx="${cx}" cy="${y}" rx="${sx}" ry="${sy}" fill="#fff" stroke="${O}" stroke-width="${SW * 0.8}"/>`;
    s += `<circle cx="${f1(cx + px)}" cy="${y + 2}" r="${f1(rx * 0.48 * e.pupil)}" fill="${O}"/>`;
    s += `<circle cx="${f1(cx + px - rx * 0.15)}" cy="${y - ry * 0.18}" r="${f1(rx * 0.14)}" fill="#fff"/>`;
    if (lid > 0.02) { // ooglid in huidkleur dat van boven zakt
      const h = sy * 2 * lid;
      s += `<clipPath id="lc${side}${st.seed}"><ellipse cx="${cx}" cy="${y}" rx="${sx}" ry="${sy}"/></clipPath>`;
      s += `<rect clip-path="url(#lc${side}${st.seed})" x="${cx - sx - 2}" y="${y - sy - 2}" width="${sx * 2 + 4}" height="${f1(h + 2)}" fill="${skin}"/>`;
      s += `<path d="M${cx - sx} ${f1(y - sy + h)} Q${cx} ${f1(y - sy + h + 4)} ${cx + sx} ${f1(y - sy + h)}" stroke="${O}" stroke-width="${SW * 0.7}" fill="none" stroke-linecap="round"/>`;
    }
  }
  return s;
}

function brows({ x, y, gap, len, thick, color, e, t }) {
  let s = "";
  for (const side of [-1, 1]) {
    let ang = e.brow * side;           // positief = naar binnen omlaag (boos)
    let dy = e.browY;
    if (e.oneBrow && side === 1) { ang = -14; dy -= 16; }
    const cx = x + side * gap, cy = y + dy;
    s += `<g transform="rotate(${ang} ${cx} ${cy})"><rect x="${cx - len / 2}" y="${cy - thick / 2}" width="${len}" height="${thick}" rx="${thick / 2}" fill="${color}"/></g>`;
  }
  return s;
}

function mouthShape({ x, y, w, e, m, lip = O }) {
  // m = openheid door spraak (0..1). Mondhoeken volgen de emotie.
  const open = Math.min(1, e.open + m * 0.95);
  const c = e.corner;
  if (e.oMouth) {
    const r = w * 0.22 + open * w * 0.18;
    return `<ellipse cx="${x}" cy="${y + 6}" rx="${f1(r * 0.8)}" ry="${f1(r)}" fill="#5A1A1A" stroke="${O}" stroke-width="${SW * 0.8}"/>`;
  }
  const lx = x - w / 2, rx = x + w / 2;
  const sk = e.smirk ? 8 : 0;
  const ly = y - c + sk, ry = y - c - sk;
  if (open < 0.06) {
    return `<path d="M${lx} ${ly} Q${x} ${y + c * 0.9} ${rx} ${ry}" fill="none" stroke="${lip}" stroke-width="${SW * 0.9}" stroke-linecap="round"/>`;
  }
  const h = 6 + open * w * 0.55;
  const top = y - h * 0.15 + c * 0.3, bot = y + h + c * 0.4;
  return `<path d="M${lx} ${ly} Q${x} ${f1(top)} ${rx} ${ry} Q${x} ${f1(bot + h * 0.3)} ${lx} ${ly}Z" fill="#5A1A1A" stroke="${O}" stroke-width="${SW * 0.8}" stroke-linejoin="round"/>` +
         (open > 0.35 ? `<ellipse cx="${x}" cy="${f1(bot - h * 0.08)}" rx="${f1(w * 0.22)}" ry="${f1(h * 0.22)}" fill="#E0707A"/>` : "");
}

function sweatDrop(x, y, t) {
  const dy = (t * 60) % 40;
  return `<path d="M${x} ${y + dy} q-12 22 0 30 q12 -8 0 -30z" fill="#9ED8FF" stroke="${O}" stroke-width="5"/>`;
}

// ---------- pose-animatie (ademen, wiebelen, emotiehouding) ----------
function bodyMotion(st, e) {
  const t = st.t;
  const breath = Math.sin(t * 2 * Math.PI / 3.2 + st.seed) ; // ~3.2s per ademhaling
  let sx = 1 + breath * 0.006, sy = 1 + breath * 0.014;
  let dx = 0, dy = 0, rot = wobble(t, 1.3, 0.8, st.seed);
  const talkBob = st.talking ? st.mouth * 8 : 0;
  if (st.emotion === "boos") { dx = wobble(t, 38, 3); rot += wobble(t, 9, 1.2); }
  if (st.emotion === "blij") { dy = -Math.abs(Math.sin(t * 6)) * 14; }
  if (st.emotion === "geschokt") { const k = Math.max(0, 1 - st.since / 0.35); dy = -Math.sin(Math.min(1, st.since / 0.35) * Math.PI) * 50; sy *= 1 + k * 0.04; }
  if (st.emotion === "bang") { dx = wobble(t, 45, 2.5); }
  return { transform: `translate(${f1(dx)} ${f1(dy)}) rotate(${f1(rot)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`, talkBob };
}

// =====================================================================
//  BOER HENK
// =====================================================================
function drawHenk(st) {
  const c = C.henk, e = emo(st.emotion);
  const { transform, talkBob } = bodyMotion(st, e);
  const t = st.t;
  const angry = st.emotion === "boos", shocked = st.emotion === "geschokt" || st.emotion === "bang";
  const skin = angry ? "#F2A98B" : c.skin;

  // Armen: schouder -> elleboog -> hand, per emotie
  const sw = wobble(t, 1.6, 6, 1);
  let armL, armR, handL, handR;
  if (angry) {
    const sh = wobble(t, 22, 10);
    armL = `M-205 -500 Q-300 -560 -270 ${-690 + sh}`; handL = [-270, -700 + sh];
    armR = `M205 -500 Q300 -430 250 -330`; handR = [250, -320];
  } else if (shocked) {
    armL = `M-205 -500 Q-310 -600 -230 -720`; handL = [-225, -735];
    armR = `M205 -500 Q310 -600 230 -720`; handR = [225, -735];
  } else {
    armL = `M-205 -500 Q${-275 + sw} -420 ${-250 + sw} -320`; handL = [-250 + sw, -312];
    armR = `M205 -500 Q${275 - sw} -420 ${250 - sw} -320`; handR = [250 - sw, -312];
  }
  const hand = ([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="40" fill="${skin}" stroke="${O}" stroke-width="${SW}"/>`;

  const body = `
    <!-- laarzen -->
    <rect x="-140" y="-70" width="115" height="72" rx="30" fill="${c.boots}" stroke="${O}" stroke-width="${SW}"/>
    <rect x="25" y="-70" width="115" height="72" rx="30" fill="${c.boots}" stroke="${O}" stroke-width="${SW}"/>
    <!-- broekspijpen -->
    <path d="M-135 -260 L-130 -55 L-20 -55 L0 -170 L20 -55 L130 -55 L135 -260Z" fill="${c.overall}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>
    <!-- arm achter -->
    ${tube(armL, c.shirt, 66)}
    <!-- romp: geruit hemd -->
    <ellipse cx="0" cy="-400" rx="235" ry="215" fill="${c.shirt}" stroke="${O}" stroke-width="${SW}"/>
    <path d="M-150 -560 L-150 -250 M-60 -605 L-60 -200 M30 -610 L30 -200 M120 -580 L120 -240 M-225 -460 L225 -460 M-235 -380 L235 -380" stroke="${c.shirtDark}" stroke-width="10" opacity="0.55"/>
    <!-- tuinbroek -->
    <path d="M-228 -360 Q-220 -210 0 -190 Q220 -210 228 -360 L120 -360 L120 -520 L-120 -520 L-120 -360Z" fill="${c.overall}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M-120 -520 L-175 -585 M120 -520 L175 -585" stroke="${c.overall}" stroke-width="34" stroke-linecap="round"/>
    <path d="M-120 -520 L-175 -585 M120 -520 L175 -585" stroke="${O}" stroke-width="5" stroke-linecap="round" opacity="0.0"/>
    <rect x="-55" y="-470" width="110" height="70" rx="12" fill="${c.overallDark}" stroke="${O}" stroke-width="6"/>
    <circle cx="-95" cy="-500" r="16" fill="${c.button}" stroke="${O}" stroke-width="5"/>
    <circle cx="95" cy="-500" r="16" fill="${c.button}" stroke="${O}" stroke-width="5"/>
    <!-- arm voor -->
    ${tube(armR, c.shirt, 66)}
    ${hand(handL)}${hand(handR)}
  `;

  const hb = -talkBob;
  const head = `
    <g transform="translate(0 ${f1(hb)}) rotate(${f1(st.talking ? wobble(t, 7, 2.5) : 0)} 0 -650)">
      <circle cx="-148" cy="-675" r="30" fill="${skin}" stroke="${O}" stroke-width="${SW}"/>
      <circle cx="148" cy="-675" r="30" fill="${skin}" stroke="${O}" stroke-width="${SW}"/>
      <circle cx="0" cy="-680" r="150" fill="${skin}" stroke="${O}" stroke-width="${SW}"/>
      <circle cx="-92" cy="-635" r="28" fill="${c.cheek}" opacity="0.6"/>
      <circle cx="92" cy="-635" r="28" fill="${c.cheek}" opacity="0.6"/>
      ${eyes({ x: 0, y: -705, rx: 28, ry: 34, gap: 56, skin, st, e })}
      ${brows({ x: 0, y: -760, gap: 58, len: 70, thick: 18, color: c.mustache, e, t })}
      ${mouthShape({ x: 0, y: -585, w: 74, e, m: st.mouth })}
      <path d="M-100 -615 Q-50 -655 0 -628 Q50 -655 100 -615 Q110 -585 70 -595 Q35 -600 0 -606 Q-35 -600 -70 -595 Q-110 -585 -100 -615Z" fill="${c.mustache}" stroke="${O}" stroke-width="${SW * 0.8}" stroke-linejoin="round"/>
      <ellipse cx="0" cy="-655" rx="40" ry="32" fill="${c.nose}" stroke="${O}" stroke-width="${SW}"/>
      <ellipse cx="-10" cy="-665" rx="12" ry="8" fill="#fff" opacity="0.5"/>
      ${e.sweat ? sweatDrop(125, -760, t) : ""}
      <!-- strohoed -->
      <path d="M-115 -785 Q-118 -905 0 -910 Q118 -905 115 -785Z" fill="${c.hat}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>
      <path d="M-112 -805 L112 -805 L114 -780 L-114 -780Z" fill="${c.band}" stroke="${O}" stroke-width="${SW * 0.7}"/>
      <ellipse cx="0" cy="-778" rx="225" ry="42" fill="${c.hat}" stroke="${O}" stroke-width="${SW}"/>
      <path d="M-190 -775 Q0 -750 190 -775" stroke="${c.hatDark}" stroke-width="8" fill="none"/>
      <path d="M-70 -870 L-60 -820 M-20 -885 L-15 -820 M30 -885 L28 -820 M75 -868 L68 -820" stroke="${c.hatDark}" stroke-width="6"/>
    </g>`;
  return `<g transform="${transform}">${body}${head}</g>`;
}

// =====================================================================
//  TRUUS
// =====================================================================
function drawTruus(st) {
  const c = C.truus, e = emo(st.emotion);
  const { transform, talkBob } = bodyMotion(st, e);
  const t = st.t;
  const sly = st.emotion === "sluw" || st.emotion === "mysterieus";
  const scared = st.emotion === "bang" || st.emotion === "geschokt";
  const angry = st.emotion === "boos";

  let armL, armR, hands;
  if (sly) {               // handjes wrijven voor de buik
    const r = wobble(t, 9, 8);
    armL = `M-100 -665 Q-150 -560 ${-20 + r} -520`;
    armR = `M100 -665 Q150 -560 ${20 - r} -515`;
    hands = [[-20 + r, -520], [20 - r, -512]];
  } else if (scared) {     // handen bij de mond
    armL = `M-100 -665 Q-170 -720 -45 -760`;
    armR = `M100 -665 Q170 -720 45 -760`;
    hands = [[-40, -762], [40, -762]];
  } else if (angry) {      // handen in de zij
    armL = `M-100 -665 Q-190 -590 -110 -500`;
    armR = `M100 -665 Q190 -590 110 -500`;
    hands = [[-110, -498], [110, -498]];
  } else {
    const sw = wobble(t, 1.5, 5, 2);
    armL = `M-100 -665 Q${-140 + sw} -560 ${-125 + sw} -450`;
    armR = `M100 -665 Q${140 - sw} -560 ${125 - sw} -450`;
    hands = [[-125 + sw, -442], [125 - sw, -442]];
  }

  const body = `
    <!-- benen + schoentjes -->
    ${tube("M-42 -160 L-44 -30", c.stocking, 30)}
    ${tube("M42 -160 L44 -30", c.stocking, 30)}
    <ellipse cx="-52" cy="-14" rx="42" ry="20" fill="${c.shoes}" stroke="${O}" stroke-width="${SW}"/>
    <ellipse cx="52" cy="-14" rx="42" ry="20" fill="${c.shoes}" stroke="${O}" stroke-width="${SW}"/>
    <!-- rok -->
    <path d="M-85 -480 L-140 -140 Q0 -115 140 -140 L85 -480Z" fill="${c.skirt}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M-40 -470 L-60 -135 M40 -470 L60 -135" stroke="${c.skirtDark}" stroke-width="8"/>
    <!-- vest -->
    <path d="M-110 -690 Q-120 -560 -100 -455 L100 -455 Q120 -560 110 -690 Q0 -720 -110 -690Z" fill="${c.cardigan}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M-48 -705 L0 -590 L48 -705Z" fill="${c.blouse}" stroke="${O}" stroke-width="${SW * 0.7}" stroke-linejoin="round"/>
    <path d="M0 -590 L0 -460" stroke="${c.cardiganDark}" stroke-width="7"/>
    <circle cx="14" cy="-560" r="8" fill="${c.pearl}" stroke="${O}" stroke-width="4"/>
    <circle cx="14" cy="-510" r="8" fill="${c.pearl}" stroke="${O}" stroke-width="4"/>
    <path d="M-52 -700 Q0 -640 52 -700" fill="none" stroke="${c.pearl}" stroke-width="13" stroke-dasharray="1 15" stroke-linecap="round"/>
    ${tube(armL, c.cardigan, 46)}
    ${tube(armR, c.cardigan, 46)}
    ${hands.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="27" fill="${c.skin}" stroke="${O}" stroke-width="${SW}"/>`).join("")}
  `;

  const head = `
    <g transform="translate(0 ${f1(-talkBob)}) rotate(${f1(st.talking ? wobble(t, 6, 2.5) : 0)} 0 -800)">
      <rect x="-26" y="-745" width="52" height="50" fill="${c.skin}" stroke="${O}" stroke-width="${SW}"/>
      <circle cx="0" cy="-1010" r="56" fill="${c.hair}" stroke="${O}" stroke-width="${SW}"/>
      <path d="M-30 -1040 Q0 -1060 25 -1035" stroke="${c.hairDark}" stroke-width="7" fill="none"/>
      <ellipse cx="0" cy="-850" rx="108" ry="128" fill="${c.skin}" stroke="${O}" stroke-width="${SW}"/>
      <path d="M-112 -850 Q-120 -985 0 -982 Q120 -985 112 -850 Q100 -930 40 -935 Q0 -915 -40 -935 Q-100 -930 -112 -850Z" fill="${c.hair}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>
      <path d="M-60 -950 Q-20 -965 10 -945 M30 -955 Q60 -960 80 -930" stroke="${c.hairDark}" stroke-width="6" fill="none"/>
      <circle cx="-68" cy="-800" r="20" fill="${c.cheek}" opacity="0.6"/>
      <circle cx="68" cy="-800" r="20" fill="${c.cheek}" opacity="0.6"/>
      ${eyes({ x: 0, y: -855, rx: 19, ry: 23, gap: 42, skin: c.skin, st, e })}
      <circle cx="-42" cy="-855" r="35" fill="none" stroke="${c.glasses}" stroke-width="7"/>
      <circle cx="42" cy="-855" r="35" fill="none" stroke="${c.glasses}" stroke-width="7"/>
      <path d="M-8 -858 Q0 -866 8 -858 M-77 -858 L-105 -868 M77 -858 L105 -868" stroke="${c.glasses}" stroke-width="7" fill="none"/>
      ${brows({ x: 0, y: -905, gap: 44, len: 48, thick: 10, color: c.hairDark, e, t })}
      <path d="M-4 -840 L22 -790 Q8 -782 -6 -790Z" fill="${c.skinShade}" stroke="${O}" stroke-width="${SW * 0.8}" stroke-linejoin="round"/>
      ${mouthShape({ x: 0, y: -762, w: 54, e, m: st.mouth, lip: "#B5485A" })}
      ${e.sweat ? sweatDrop(98, -930, t) : ""}
    </g>`;
  return `<g transform="${transform}">${body}${head}</g>`;
}

// Registry + afmetingen (hoofdpositie gebruikt de camera om op te focussen)
const CHARACTERS = {
  henk: { draw: drawHenk, head: -690, height: 930, seed: 3 },
  truus: { draw: drawTruus, head: -860, height: 1070, seed: 11 },
};

// =====================================================================
//  PROPS
// =====================================================================
function drawPumpkin(x, y, r, label, t = 0) {
  const pc = "#F28C28", pd = "#C9661A";
  const h = r * 0.8;
  let s = `<g transform="translate(${x} ${y})">`;
  s += `<path d="M-12 ${-h * 1.85} Q-5 ${-h * 2.25} 30 ${-h * 2.3}" stroke="#4E8B3A" stroke-width="${r * 0.12}" fill="none" stroke-linecap="round"/>`;
  s += `<rect x="${-r * 0.1}" y="${-h * 2.15}" width="${r * 0.2}" height="${h * 0.4}" rx="8" fill="#6B8E23" stroke="${O}" stroke-width="${SW}"/>`;
  for (const [ox, rx, col] of [[-r * 0.55, r * 0.55, pd], [r * 0.55, r * 0.55, pd], [-r * 0.25, r * 0.5, pc], [r * 0.25, r * 0.5, pc], [0, r * 0.42, pc]]) {
    s += `<ellipse cx="${ox}" cy="${-h}" rx="${rx}" ry="${h}" fill="${col}" stroke="${O}" stroke-width="${SW}"/>`;
  }
  s += `<ellipse cx="${-r * 0.3}" cy="${-h * 1.45}" rx="${r * 0.12}" ry="${h * 0.25}" fill="#fff" opacity="0.25"/>`;
  if (label) {
    s += `<text x="0" y="${-h * 0.82}" text-anchor="middle" font-family="Luckiest Guy" font-size="${r * 0.48}" fill="#FFF6E0" stroke="${O}" stroke-width="10" paint-order="stroke" transform="rotate(-6 0 ${-h})">${label}</text>`;
  }
  return s + "</g>";
}

const PROPS = {
  pompoen_henk: { draw: (t) => drawPumpkin(0, 0, 230, "HENK", t), width: 480, head: -200 },
};
