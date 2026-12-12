// =====================================================================
//  OVERLAY — gedeelde schermlaag voor 2D én 3D: ondertitels, kopregel,
//  voortgangsbalk, speedlines. Verwacht een globale TL (timeline).
// =====================================================================
const OW = 1080, OH = 1920, OV = "#2B1D14";
const ov1 = (n) => Math.round(n * 10) / 10;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (u) => u * u * (3 - 2 * u);
const easeOutBack = (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const decay = (dt, len) => (dt >= 0 && dt < len ? Math.pow(1 - dt / len, 2) : 0);

function speedLines(amount, t, color = "#fff") {
  if (amount <= 0.01) return "";
  let s = `<g opacity="${amount.toFixed(2)}">`;
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2 + Math.sin(k * 12.9) * 0.08;
    const r0 = 520 + 160 * ((Math.sin(k * 7.3 + t * 40) + 1) / 2), r1 = 1500;
    const w = 6 + 10 * ((Math.sin(k * 3.1) + 1) / 2);
    const x0 = OW / 2 + Math.cos(a) * r0, y0 = OH / 2 + Math.sin(a) * r0 * 1.3;
    const x1 = OW / 2 + Math.cos(a + 0.012) * r1, y1 = OH / 2 + Math.sin(a + 0.012) * r1 * 1.3;
    const x2 = OW / 2 + Math.cos(a - 0.012) * r1, y2 = OH / 2 + Math.sin(a - 0.012) * r1 * 1.3;
    s += `<path d="M${ov1(x0)} ${ov1(y0)} L${ov1(x1)} ${ov1(y1)} L${ov1(x2)} ${ov1(y2)}Z" fill="${color}" stroke="${color}" stroke-width="${ov1(w)}" stroke-linejoin="round"/>`;
  }
  return s + "</g>";
}

function headline(t) {
  if (!TL.headline) return "";
  const hl = TL.style.headline || { y: 250 };
  const p = easeOutBack(clamp((t - 0.05) / 0.3, 0, 1));
  let bump = 0;
  for (const e of TL.events) if (e.type === "whoosh" || e.type === "sting") bump += 0.06 * decay(t - e.t, 0.2);
  const txt = TL.headline.toUpperCase();
  const size = Math.min(80, 800 / (txt.length * 0.56));
  const w = Math.min(880, txt.length * size * 0.58 + 70);
  return `<g transform="translate(540 ${hl.y}) rotate(-2) scale(${(p * (1 + bump)).toFixed(3)})">
    <rect x="${ov1(-w / 2 + 8)}" y="${ov1(-size * 0.75 + 10)}" width="${ov1(w)}" height="${ov1(size * 1.5)}" rx="22" fill="#000" opacity="0.35"/>
    <rect x="${ov1(-w / 2)}" y="${ov1(-size * 0.75)}" width="${ov1(w)}" height="${ov1(size * 1.5)}" rx="22" fill="${hl.bg || "#fff"}" stroke="${OV}" stroke-width="8"/>
    <text x="0" y="${ov1(size * 0.08)}" text-anchor="middle" dominant-baseline="middle" font-family="Luckiest Guy" font-size="${ov1(size)}" fill="${hl.color || "#111"}">${txt}</text>
  </g>`;
}

// Vraag aan de kijker aan het eind ("cta" in script.json): verschijnt na de laatste zin, blijft tot het eind.
// Geen emoji (Chromium heeft hier geen kleuren-emojifont): de pijl is getekend. Valt binnen de veilige zone (x<940, y<1500).
function callToAction(t) {
  if (!TL.cta || TL.cover || t < TL.cta_start) return "";
  const d = t - TL.cta_start;
  const p = easeOutBack(clamp(d / 0.35, 0, 1));
  const lines = TL.cta.toUpperCase().split("|");
  const size = Math.min(118, 760 / (Math.max(...lines.map((l) => l.length)) * 0.6));
  const lh = size * 1.08, h = lines.length * lh + 70, w = 860;
  const wob = Math.sin(t * 5) * 1.5;
  const bounce = Math.abs(Math.sin(t * 6)) * 26;
  const y0 = 1120;
  let txt = "";
  lines.forEach((l, i) => {
    const y = -h / 2 + 35 + lh * (i + 0.5) + size * 0.08;
    txt += `<text x="0" y="${ov1(y)}" text-anchor="middle" dominant-baseline="middle" font-family="Luckiest Guy" font-size="${ov1(size)}"
      fill="${i % 2 ? "#FF3B3B" : "#111"}">${l}</text>`;
  });
  return `<g transform="translate(470 ${y0}) rotate(${ov1(-3 + wob)}) scale(${p.toFixed(3)})">
      <rect x="${-w / 2 + 10}" y="${ov1(-h / 2 + 14)}" width="${w}" height="${ov1(h)}" rx="34" fill="#000" opacity="0.4"/>
      <rect x="${-w / 2}" y="${ov1(-h / 2)}" width="${w}" height="${ov1(h)}" rx="34" fill="#FFD60A" stroke="${OV}" stroke-width="10"/>
      ${txt}
    </g>
    <g transform="translate(470 ${ov1(y0 + h / 2 + 70 + bounce)}) scale(${p.toFixed(3)})">
      <path d="M-34 -60 L34 -60 L34 0 L78 0 L0 84 L-78 0 L-34 0Z" fill="#fff" stroke="${OV}" stroke-width="10" stroke-linejoin="round"/>
    </g>`;
}

// sticker per scène ("sticker": "HACE 20 AÑOS"): schuin papiertje met plakband, links onder de kopregel
function sticker(sc, t) {
  if (!sc.sticker || TL.cover) return "";
  const p = easeOutBack(clamp((t - sc.start) / 0.3, 0, 1));
  const txt = sc.sticker.toUpperCase(), size = 62, w = txt.length * size * 0.6 + 60;
  return `<g transform="translate(${ov1(60 + w / 2)} 470) rotate(-6) scale(${p.toFixed(3)})">
    <rect x="${ov1(-w / 2 + 8)}" y="-38" width="${ov1(w)}" height="88" rx="10" fill="#000" opacity="0.35"/>
    <rect x="${ov1(-w / 2)}" y="-46" width="${ov1(w)}" height="88" rx="10" fill="#FFF3D6" stroke="${OV}" stroke-width="7"/>
    <rect x="-50" y="-66" width="100" height="34" fill="#FFFFFF" opacity="0.7" transform="rotate(4)"/>
    <text x="0" y="2" text-anchor="middle" dominant-baseline="middle" font-family="Luckiest Guy" font-size="${size}" fill="#7A3E1D">${txt}</text>
  </g>`;
}

function progressBar(t) {
  if (TL.cover) return "";
  const u = clamp(t / TL.duration, 0, 1);
  return `<rect x="0" y="0" width="${OW}" height="16" fill="#000" opacity="0.35"/>
          <rect x="0" y="0" width="${ov1(OW * u)}" height="16" fill="#FFD60A"/>
          <circle cx="${ov1(OW * u)}" cy="8" r="13" fill="#FFD60A" stroke="${OV}" stroke-width="4"/>`;
}

function subtitle(sc, t, y, x = 540, maxW = 800) {
  const st = TL.style.subtitles;
  const ws = sc.words;
  let cur = null;
  for (let i = 0; i < ws.length; i++) {
    const next = ws[i + 1];
    const until = next ? next.start : ws[i].end + 0.35;
    if (t >= ws[i].start - 0.03 && t < until) { cur = ws[i]; break; }
  }
  if (!cur) return "";
  const word = cur.word.toUpperCase();
  const kw = cur.kw;
  const colors = st.keyword_colors || ["#FF3B3B"];
  const fill = kw ? colors[cur.kwIndex % colors.length] : st.color;
  const base = kw ? st.size * 1.3 : st.size;
  // max ~800 px breed: blijft buiten de knoppenbalk rechts (TikTok/Shorts/Reels)
  const size = Math.min(base, maxW / (word.length * 0.6));
  const p = clamp((t - cur.start + 0.03) / 0.14, 0, 1);
  const sc2 = (kw ? 0.3 : 0.55) + (kw ? 0.7 : 0.45) * easeOutBack(p);
  const calm = TL.style.motion === "motivated";   // geen trillende woorden: alleen de pop-in
  const rot = kw ? (calm ? -4 : Math.sin(t * 30) * 3 * (1 - p) - 4) : ((word.length * 7) % 5) - 2;
  return `<g transform="translate(${x} ${y}) rotate(${ov1(rot)}) scale(${sc2.toFixed(3)})">
    <text x="8" y="18" text-anchor="middle" dominant-baseline="middle" font-family="${st.font}" font-size="${size.toFixed(0)}"
      fill="#000" opacity="0.4">${word}</text>
    <text x="0" y="8" text-anchor="middle" dominant-baseline="middle" font-family="${st.font}" font-size="${size.toFixed(0)}"
      fill="${fill}" stroke="${st.stroke}" stroke-width="${kw ? st.stroke_width * 1.2 : st.stroke_width}" stroke-linejoin="round" paint-order="stroke">${word}</text>
  </g>`;
}

function emotionFx(emotion, x, y, t, since, scale) {
  const g = (inner) => `<g transform="translate(${ov1(x)} ${ov1(y)}) scale(${scale})">${inner}</g>`;
  const pulse = 1 + 0.15 * Math.sin(t * 14);
  const popIn = easeOutBack(clamp(since / 0.25, 0, 1));
  switch (emotion) {
    case "boos": { // kruisvormige 'ader' + stoomwolkjes
      let s = `<g transform="translate(150 -170) scale(${(pulse * popIn).toFixed(3)})">`;
      for (let k = 0; k < 4; k++) s += `<path transform="rotate(${k * 90})" d="M10 -12 Q14 -36 36 -38" stroke="#E0282E" stroke-width="13" fill="none" stroke-linecap="round"/>`;
      s += `</g>`;
      for (let k = 0; k < 3; k++) {
        const ph = ((t * 1.4 + k / 3) % 1);
        s += `<circle cx="${ov1((k - 1) * 120 + Math.sin(ph * 6 + k) * 10)}" cy="${ov1(-250 - ph * 140)}" r="${ov1(18 + ph * 26)}" fill="#fff" opacity="${(0.75 * (1 - ph)).toFixed(2)}" stroke="${OV}" stroke-width="5"/>`;
      }
      return g(s);
    }
    case "geschokt": { // uitroeptekens die uitwaaieren
      let s = "";
      [-30, 0, 30].forEach((a, k) => {
        s += `<g transform="rotate(${a}) translate(0 ${ov1(-200 - 30 * popIn)}) scale(${popIn.toFixed(3)})">
          <rect x="-11" y="-70" width="22" height="58" rx="11" fill="#FFD60A" stroke="${OV}" stroke-width="6"/>
          <circle cx="0" cy="8" r="12" fill="#FFD60A" stroke="${OV}" stroke-width="6"/></g>`;
      });
      return g(s);
    }
    case "sluw": { // twinkelende sterretjes
      let s = "";
      [[120, -120], [-130, -60], [90, 30]].forEach(([sx, sy], k) => {
        const tw = Math.max(0, Math.sin(t * 5 + k * 2));
        s += `<path transform="translate(${sx} ${sy}) scale(${(tw * popIn).toFixed(3)})" d="M0 -30 L8 -8 L30 0 L8 8 L0 30 L-8 8 L-30 0 L-8 -8Z" fill="#FFF3A0" stroke="${OV}" stroke-width="4"/>`;
      });
      return g(s);
    }
    case "verliefd": { // zwevende rode hartjes
      let s = "";
      for (let k = 0; k < 4; k++) {
        const ph = ((t * 0.55 + k / 4) % 1), sx = (k - 1.5) * 85 + Math.sin(ph * 6 + k) * 22;
        s += `<path transform="translate(${ov1(sx)} ${ov1(-170 - ph * 200)}) scale(${((0.7 + 0.5 * Math.sin(ph * Math.PI)) * popIn).toFixed(3)})"
          d="${HEART}" fill="#FF3B6B" stroke="${OV}" stroke-width="6" opacity="${(1 - ph * ph).toFixed(2)}"/>`;
      }
      return g(s);
    }
    case "bang":
    case "mysterieus": { // zwevende vraagtekens
      let s = "";
      for (let k = 0; k < 3; k++) {
        const ph = ((t * 0.6 + k / 3) % 1);
        s += `<text x="${(k - 1) * 110}" y="${ov1(-210 - ph * 120)}" text-anchor="middle" font-family="Luckiest Guy" font-size="${ov1(70 + 30 * Math.sin(ph * 3))}" fill="#fff" stroke="${OV}" stroke-width="8" paint-order="stroke" opacity="${(1 - ph).toFixed(2)}" transform="rotate(${(k - 1) * 12} ${(k - 1) * 110} ${ov1(-210 - ph * 120)})">?</text>`;
      }
      return g(s);
    }
  }
  return "";
}

const HEART = "M0 18 C-30 -4 -34 -26 -18 -34 C-8 -39 -2 -32 0 -26 C2 -32 8 -39 18 -34 C34 -26 30 -4 0 18Z";

// denkwolkje boven het hoofd met daarin het gezicht van wie je aan denkt (meisje met lang zwart haar en een bloem)
function thoughtBubble(x, y, since, scale, text) {
  const p = easeOutBack(clamp(since / 0.4, 0, 1)), bob = Math.sin(since * 2.4) * 8;
  if (text) {   // gedachte als tekst in de wolk (regels met "|")
    const lines = String(text).toUpperCase().split("|"), fs = lines.length > 2 ? 46 : 56;
    const body = lines.map((l, k) => `<text x="0" y="${(k - (lines.length - 1) / 2) * fs * 1.05 + fs * 0.35}" text-anchor="middle" font-family="Luckiest Guy" font-size="${fs}" fill="#2B1D14">${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`).join("");
    return `<g transform="translate(${ov1(x)} ${ov1(y)}) scale(${scale})"><g transform="translate(0 ${ov1(bob)}) scale(${p.toFixed(3)})">
    <circle cx="40" cy="-235" r="13" fill="#fff" stroke="${OV}" stroke-width="6"/>
    <circle cx="80" cy="-280" r="21" fill="#fff" stroke="${OV}" stroke-width="7"/>
    <g transform="translate(150 -440)">
      <path d="M-170 0 C-190 -80 -110 -140 -40 -120 C-10 -190 120 -190 140 -110 C220 -110 230 0 170 30 C200 110 90 150 30 110 C-20 160 -150 130 -140 60 C-210 50 -210 10 -170 0Z" fill="#fff" stroke="${OV}" stroke-width="9"/>
      <g transform="translate(0 -10)">${body}</g>
    </g></g></g>`;
  }
  return `<g transform="translate(${ov1(x)} ${ov1(y)}) scale(${scale})"><g transform="translate(0 ${ov1(bob)}) scale(${p.toFixed(3)})">
    <circle cx="70" cy="-150" r="16" fill="#fff" stroke="${OV}" stroke-width="6"/>
    <circle cx="115" cy="-215" r="26" fill="#fff" stroke="${OV}" stroke-width="7"/>
    <g transform="translate(150 -400)">
      <path d="M-170 0 C-190 -80 -110 -140 -40 -120 C-10 -190 120 -190 140 -110 C220 -110 230 0 170 30 C200 110 90 150 30 110 C-20 160 -150 130 -140 60 C-210 50 -210 10 -170 0Z" fill="#fff" stroke="${OV}" stroke-width="9"/>
      <path d="M-62 -40 C-80 -120 70 -130 62 -40 L70 60 C40 80 -40 80 -70 60Z" fill="#1E1A22"/>
      <ellipse cx="0" cy="-10" rx="48" ry="56" fill="#E8B48E" stroke="${OV}" stroke-width="5"/>
      <path d="M-50 -30 C-40 -80 40 -80 50 -30 C30 -55 -30 -55 -50 -30Z" fill="#1E1A22"/>
      <circle cx="-18" cy="-8" r="7" fill="${OV}"/><circle cx="18" cy="-8" r="7" fill="${OV}"/>
      <path d="M-14 22 Q0 34 14 22" stroke="#C0392B" stroke-width="7" fill="none" stroke-linecap="round"/>
      <circle cx="-30" cy="12" r="9" fill="#F49A9A" opacity="0.7"/><circle cx="30" cy="12" r="9" fill="#F49A9A" opacity="0.7"/>
      <g transform="translate(42 -52)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-12" rx="9" ry="14" fill="#FF6FA5" transform="rotate(${a})"/>`).join("")}<circle r="8" fill="#FFD60A"/></g>
      <path transform="translate(-105 -75) scale(0.8)" d="${HEART}" fill="#FF3B6B" stroke="${OV}" stroke-width="6"/>
      <path transform="translate(108 40) scale(0.6)" d="${HEART}" fill="#FF3B6B" stroke="${OV}" stroke-width="6"/>
    </g></g></g>`;
}

// eigen regenwolkje boven iemands hoofd (komisch-zielig)
function rainCloud(x, y, t, since, scale) {
  const p = easeOutBack(clamp(since / 0.5, 0, 1));
  let drops = "";
  for (let k = 0; k < 9; k++) {
    const ph = ((t * 1.6 + k * 0.37) % 1), dx = -110 + k * 27;
    drops += `<path d="M${dx} ${ov1(-170 + ph * 230)} l-6 26" stroke="#7FB8FF" stroke-width="7" stroke-linecap="round" opacity="${(1 - ph).toFixed(2)}"/>`;
  }
  return `<g transform="translate(${ov1(x)} ${ov1(y)}) scale(${scale})"><g transform="translate(0 ${ov1(Math.sin(t * 1.5) * 6)}) scale(${p.toFixed(3)})">
    ${drops}
    <path transform="translate(0 -250)" d="M-150 40 C-190 30 -190 -30 -140 -40 C-140 -100 -60 -110 -30 -70 C0 -120 90 -110 100 -50 C160 -60 180 20 140 40Z" fill="#8C93A3" stroke="${OV}" stroke-width="8"/>
  </g></g>`;
}

// windvlaag: witte strepen en wegwaaiende blaadjes over het hele beeld
function windFx(amount, t) {
  if (amount <= 0.01) return "";
  let s = `<g opacity="${amount.toFixed(2)}">`;
  for (let k = 0; k < 14; k++) {
    const r = (n) => Math.abs((Math.sin(k * 91.7 + n * 47.3) * 43758.5453) % 1);
    const ph = ((t * (1.6 + r(1)) + r(2)) % 1), y = 300 + r(3) * 1300 + Math.sin(t * 3 + k) * 30;
    const x = -300 + ph * (OW + 600), len = 180 + r(4) * 220;
    s += `<path d="M${ov1(x)} ${ov1(y)} q${ov1(len / 2)} ${ov1(-20 - r(5) * 30)} ${ov1(len)} 0" stroke="#fff" stroke-width="${ov1(5 + r(6) * 5)}" fill="none" stroke-linecap="round" opacity="0.7"/>`;
    if (k % 2) s += `<ellipse cx="${ov1(x + len)}" cy="${ov1(y + Math.sin(t * 9 + k) * 25)}" rx="16" ry="9" fill="${["#7DB04B", "#FF6FA5", "#FFD60A"][k % 3]}" stroke="${OV}" stroke-width="4" transform="rotate(${ov1(t * 400 + k * 40)} ${ov1(x + len)} ${ov1(y)})"/>`;
  }
  return s + "</g>";
}

// stofwolk bij een val
function dustPuff(x, y, u, scale) {
  if (u < 0 || u > 1) return "";
  let s = "";
  for (let k = 0; k < 7; k++) {
    const a = Math.PI + (k / 6) * Math.PI, r = 40 + 180 * ease(u);
    s += `<circle cx="${ov1(Math.cos(a) * r * 1.3)}" cy="${ov1(Math.sin(a) * r * 0.45)}" r="${ov1(30 + 30 * (1 - u))}" fill="#D9C2A0" stroke="${OV}" stroke-width="5" opacity="${(1 - u).toFixed(2)}"/>`;
  }
  return `<g transform="translate(${ov1(x)} ${ov1(y)}) scale(${scale})">${s}</g>`;
}

// hitte: zweetdruppels die van het hoofd vliegen en vallen
function sweatFx(x, y, t, scale, seed) {
  let s = "";
  for (let k = 0; k < 4; k++) {
    const ph = ((t * 1.3 + k / 4 + seed * 0.1) % 1), side = k % 2 ? 1 : -1;
    const dx = side * (120 + ph * 90), dy = -110 + ph * ph * 260;
    s += `<path transform="translate(${ov1(dx)} ${ov1(dy)}) rotate(${side * 25}) scale(${(1 - ph * 0.3).toFixed(2)})" d="M0 -26 Q16 0 0 14 Q-16 0 0 -26Z"
      fill="#8ED8FF" stroke="${OV}" stroke-width="5" opacity="${(1 - ph).toFixed(2)}"/>`;
  }
  return `<g transform="translate(${ov1(x)} ${ov1(y)}) scale(${scale})">${s}</g>`;
}

// hitte: oranje gloed + trillende lucht + zon-thermometer
function heatHaze(t) {
  let s = `<rect width="${OW}" height="${OH}" fill="#FF8A2B" opacity="0.13"/>`;
  for (let k = 0; k < 7; k++) {
    const y = 420 + k * 170 + Math.sin(t * 2 + k) * 20;
    let d = `M0 ${y}`;
    for (let x = 0; x <= OW; x += 60) d += ` Q${x + 30} ${ov1(y + Math.sin(t * 6 + x * 0.02 + k) * 14)} ${x + 60} ${y}`;
    s += `<path d="${d}" stroke="#fff" stroke-width="5" fill="none" opacity="0.13"/>`;
  }
  const g = 0.75 + 0.25 * Math.sin(t * 8);
  s += `<g transform="translate(150 560) rotate(-8)">
    <circle cx="0" cy="0" r="${ov1(70 * g + 40)}" fill="#FFD60A" opacity="0.25"/>
    <rect x="-34" y="-170" width="68" height="230" rx="34" fill="#fff" stroke="${OV}" stroke-width="9"/>
    <rect x="-16" y="-150" width="32" height="200" rx="16" fill="#FF3B3B"/>
    <circle cx="0" cy="70" r="52" fill="#FF3B3B" stroke="${OV}" stroke-width="9"/>
    <text x="80" y="-60" font-family="Luckiest Guy" font-size="96" fill="#FF3B3B" stroke="${OV}" stroke-width="12" paint-order="stroke">40°</text>
  </g>`;
  return s;
}

function particles(night, t) {
  let s = "";
  for (let k = 0; k < (night ? 18 : 10); k++) {
    const r = (n) => (Math.sin(k * 127.1 + n * 311.7) * 43758.5453) % 1;
    const rr = (n) => Math.abs(r(n));
    if (night) { // vuurvliegjes
      const x = rr(1) * OW, y = 900 + rr(2) * 800;
      const glow = 0.4 + 0.6 * Math.max(0, Math.sin(t * (1 + rr(3) * 2) + k));
      s += `<circle cx="${ov1(x + Math.sin(t * 0.8 + k) * 30)}" cy="${ov1(y + Math.cos(t * 0.6 + k) * 25)}" r="7" fill="#FFF59A" opacity="${glow.toFixed(2)}"/>
            <circle cx="${ov1(x + Math.sin(t * 0.8 + k) * 30)}" cy="${ov1(y + Math.cos(t * 0.6 + k) * 25)}" r="20" fill="#FFF59A" opacity="${(glow * 0.25).toFixed(2)}"/>`;
    } else { // vallende herfstblaadjes
      const speed = 120 + rr(4) * 120;
      const y = ((rr(5) * 2200 + t * speed) % 2200) - 150;
      const x = rr(6) * OW + Math.sin(t * 1.5 + k) * 60;
      const col = ["#E8762B", "#D9452B", "#F2B33D"][k % 3];
      s += `<path transform="translate(${ov1(x)} ${ov1(y)}) rotate(${ov1(t * 90 * (k % 2 ? 1 : -1) + k * 40)}) scale(${(0.8 + rr(7) * 0.6).toFixed(2)})" d="M0 -22 Q18 -8 0 22 Q-18 -8 0 -22Z" fill="${col}" stroke="${OV}" stroke-width="4"/>`;
    }
  }
  return s;
}
