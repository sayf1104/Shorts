// =====================================================================
//  ENGINE — bouwt frame N uit timeline.json.
//  Retentie-/'dopamine'-laag: shot-wissels elke ~1,2 s, punch-ins op keywords,
//  emotie-FX boven hoofden, speedlines bij impact, deeltjes, voortgangsbalk, kopregel.
//  Volledig deterministisch: renderFrame(n) geeft altijd hetzelfde beeld.
// =====================================================================

const W = 1080, H = 1920, FEET_Y = 1650;
const BOUNDS = { x0: -300, x1: 1380, y0: -300, y1: 2220 };   // waar de decors getekend zijn
let TL = null;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (u) => u * u * (3 - 2 * u);
const easeOutBack = (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const decay = (dt, len) => (dt >= 0 && dt < len ? Math.pow(1 - dt / len, 2) : 0);

// ---------------------------------------------------------------------
//  Setup: shots per scène vooraf berekenen
// ---------------------------------------------------------------------
function setup(timeline) {
  TL = timeline;
  let kwCount = 0;
  for (const sc of TL.scenes) {
    sc.items = layout(sc);
    for (const w of sc.words) if (w.kw) w.kwIndex = kwCount++;
    sc.shots = planShots(sc);
  }
}

function layout(sc) {
  const items = [...sc.cast.map((id) => ({ kind: "char", id })), ...(sc.prop ? [{ kind: "prop", id: sc.prop }] : [])];
  const xs = { 1: [540], 2: [320, 780], 3: [210, 540, 870] }[items.length] || [540];
  const scale = items.length > 1 ? 0.92 : 1.0;
  return items.map((it, k) => ({ ...it, x: xs[k], scale }));
}

function headPos(it) {
  if (it.kind === "prop") return [it.x, FEET_Y + PROPS[it.id].head];
  return [it.x, FEET_Y + CHARACTERS[it.id].head * it.scale];
}

// Een shot = { t, type: wide|medium|close|extreme, target: item }
function planShots(sc) {
  const chars = sc.items.filter((i) => i.kind === "char");
  const speaker = chars.find((c) => c.id === sc.speaker);
  const prop = sc.items.find((i) => i.kind === "prop");
  const listener = chars.find((c) => c !== speaker);
  const main = speaker || chars[0] || prop;
  const shots = [];
  // eerste shot
  const firstType = sc.camera === "punch" ? "close" : chars.length > 1 ? "wide" : "medium";
  shots.push({ t: sc.start, type: firstType, target: firstType === "wide" ? null : main });
  // vervolg-shots op woordgrenzen, minstens 1,1 s uit elkaar, liefst na leestekens
  const cycle = chars.length > 1
    ? [{ type: "close", target: speaker || chars[0] }, { type: "medium", target: listener || chars[0] }, { type: "wide", target: null }]
    : [{ type: "close", target: main }, { type: "wide", target: null }, { type: "medium", target: main }];
  let ci = firstType === "close" ? 1 : 0, last = sc.start;
  sc.words.forEach((w, k) => {
    const prev = sc.words[k - 1];
    const afterPunct = prev && /[.,!?…]$/.test(prev.word);
    if (w.start - last >= (afterPunct ? 0.9 : 1.4) && sc.end - w.start > 0.6 && !w.kw) {
      shots.push({ t: w.start - 0.03, ...cycle[ci++ % cycle.length] });
      last = w.start;
    }
  });
  // twist: harde cut naar extreme close-up op de prop op het laatste keyword
  if (sc.twist && prop) {
    const kw = sc.words.filter((w) => w.kw).pop();
    if (kw) shots.push({ t: kw.start - 0.02, type: "extreme", target: prop });
  }
  return shots.sort((a, b) => a.t - b.t);
}

function sceneAt(t) {
  const s = TL.scenes;
  for (let i = 0; i < s.length; i++) if (t < s[i].end || i === s.length - 1) return { sc: s[i], i };
}

const SHOT_SCALE = { wide: 1.0, medium: 1.22, close: 1.55, extreme: 2.1 };

function camera(sc, t) {
  let shot = sc.shots[0];
  for (const s of sc.shots) if (t >= s.t) shot = s;
  let s = SHOT_SCALE[shot.type];
  let cx = W / 2, cy = H / 2 + 60;
  if (shot.target) {
    const [hx, hy] = headPos(shot.target);
    cx = hx;
    // hoofd onder de kopregel houden: kleine offset = hoofd lager in beeld
    cy = shot.type === "extreme" ? hy + 40 : shot.type === "close" ? hy + 110 : hy + 260;
  }
  // langzame drift-zoom binnen het shot + punch bij de cut
  const dt = t - shot.t;
  s *= 1 + 0.03 * dt + 0.07 * decay(dt, 0.18);
  if (shot.type === "extreme") s *= 1 + 0.12 * (1 - easeOutBack(clamp(dt / 0.35, 0, 1)));
  // keyword-punch
  for (const w of sc.words) if (w.kw) s *= 1 + 0.06 * decay(t - w.start, 0.22);
  // schok bij impact/sting
  let shake = 0;
  for (const e of TL.events) {
    if (e.type === "impact") shake += 16 * decay(t - e.t, 0.35);
    if (e.type === "sting") shake += 12 * decay(t - e.t - 0.56, 0.5);
  }
  cx += Math.sin(t * 0.9) * 3 + Math.sin(t * 71) * shake;
  cy += Math.cos(t * 0.7) * 3 + Math.cos(t * 63) * shake;
  // binnen de decors blijven
  const hw = W / 2 / s, hh = H / 2 / s;
  cx = clamp(cx, BOUNDS.x0 + hw, BOUNDS.x1 - hw);
  cy = clamp(cy, BOUNDS.y0 + hh, BOUNDS.y1 - hh);
  return { tr: `translate(${W / 2} ${H / 2}) scale(${s.toFixed(4)}) translate(${f1(-cx)} ${f1(-cy)})`, shot, s };
}

// ---------------------------------------------------------------------
//  Emotie-FX (gedeeld, boven het hoofd; de personagecomponenten blijven onaangeroerd)
// ---------------------------------------------------------------------
function emotionFx(emotion, x, y, t, since, scale) {
  const g = (inner) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${scale})">${inner}</g>`;
  const pulse = 1 + 0.15 * Math.sin(t * 14);
  const popIn = easeOutBack(clamp(since / 0.25, 0, 1));
  switch (emotion) {
    case "boos": { // kruisvormige 'ader' + stoomwolkjes
      let s = `<g transform="translate(150 -170) scale(${(pulse * popIn).toFixed(3)})">`;
      for (let k = 0; k < 4; k++) s += `<path transform="rotate(${k * 90})" d="M10 -12 Q14 -36 36 -38" stroke="#E0282E" stroke-width="13" fill="none" stroke-linecap="round"/>`;
      s += `</g>`;
      for (let k = 0; k < 3; k++) {
        const ph = ((t * 1.4 + k / 3) % 1);
        s += `<circle cx="${f1((k - 1) * 120 + Math.sin(ph * 6 + k) * 10)}" cy="${f1(-250 - ph * 140)}" r="${f1(18 + ph * 26)}" fill="#fff" opacity="${(0.75 * (1 - ph)).toFixed(2)}" stroke="${O}" stroke-width="5"/>`;
      }
      return g(s);
    }
    case "geschokt": { // uitroeptekens die uitwaaieren
      let s = "";
      [-30, 0, 30].forEach((a, k) => {
        s += `<g transform="rotate(${a}) translate(0 ${f1(-200 - 30 * popIn)}) scale(${popIn.toFixed(3)})">
          <rect x="-11" y="-70" width="22" height="58" rx="11" fill="#FFD60A" stroke="${O}" stroke-width="6"/>
          <circle cx="0" cy="8" r="12" fill="#FFD60A" stroke="${O}" stroke-width="6"/></g>`;
      });
      return g(s);
    }
    case "sluw": { // twinkelende sterretjes
      let s = "";
      [[120, -120], [-130, -60], [90, 30]].forEach(([sx, sy], k) => {
        const tw = Math.max(0, Math.sin(t * 5 + k * 2));
        s += `<path transform="translate(${sx} ${sy}) scale(${(tw * popIn).toFixed(3)})" d="M0 -30 L8 -8 L30 0 L8 8 L0 30 L-8 8 L-30 0 L-8 -8Z" fill="#FFF3A0" stroke="${O}" stroke-width="4"/>`;
      });
      return g(s);
    }
    case "bang":
    case "mysterieus": { // zwevende vraagtekens
      let s = "";
      for (let k = 0; k < 3; k++) {
        const ph = ((t * 0.6 + k / 3) % 1);
        s += `<text x="${(k - 1) * 110}" y="${f1(-210 - ph * 120)}" text-anchor="middle" font-family="Luckiest Guy" font-size="${f1(70 + 30 * Math.sin(ph * 3))}" fill="#fff" stroke="${O}" stroke-width="8" paint-order="stroke" opacity="${(1 - ph).toFixed(2)}" transform="rotate(${(k - 1) * 12} ${(k - 1) * 110} ${f1(-210 - ph * 120)})">?</text>`;
      }
      return g(s);
    }
  }
  return "";
}

// ---------------------------------------------------------------------
//  Schermlagen
// ---------------------------------------------------------------------
function speedLines(amount, t, color = "#fff") {
  if (amount <= 0.01) return "";
  let s = `<g opacity="${amount.toFixed(2)}">`;
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2 + Math.sin(k * 12.9) * 0.08;
    const r0 = 520 + 160 * ((Math.sin(k * 7.3 + t * 40) + 1) / 2), r1 = 1500;
    const w = 6 + 10 * ((Math.sin(k * 3.1) + 1) / 2);
    const x0 = W / 2 + Math.cos(a) * r0, y0 = H / 2 + Math.sin(a) * r0 * 1.3;
    const x1 = W / 2 + Math.cos(a + 0.012) * r1, y1 = H / 2 + Math.sin(a + 0.012) * r1 * 1.3;
    const x2 = W / 2 + Math.cos(a - 0.012) * r1, y2 = H / 2 + Math.sin(a - 0.012) * r1 * 1.3;
    s += `<path d="M${f1(x0)} ${f1(y0)} L${f1(x1)} ${f1(y1)} L${f1(x2)} ${f1(y2)}Z" fill="${color}" stroke="${color}" stroke-width="${f1(w)}" stroke-linejoin="round"/>`;
  }
  return s + "</g>";
}

function particles(night, t) {
  let s = "";
  for (let k = 0; k < (night ? 18 : 10); k++) {
    const r = (n) => (Math.sin(k * 127.1 + n * 311.7) * 43758.5453) % 1;
    const rr = (n) => Math.abs(r(n));
    if (night) { // vuurvliegjes
      const x = rr(1) * W, y = 900 + rr(2) * 800;
      const glow = 0.4 + 0.6 * Math.max(0, Math.sin(t * (1 + rr(3) * 2) + k));
      s += `<circle cx="${f1(x + Math.sin(t * 0.8 + k) * 30)}" cy="${f1(y + Math.cos(t * 0.6 + k) * 25)}" r="7" fill="#FFF59A" opacity="${glow.toFixed(2)}"/>
            <circle cx="${f1(x + Math.sin(t * 0.8 + k) * 30)}" cy="${f1(y + Math.cos(t * 0.6 + k) * 25)}" r="20" fill="#FFF59A" opacity="${(glow * 0.25).toFixed(2)}"/>`;
    } else { // vallende herfstblaadjes
      const speed = 120 + rr(4) * 120;
      const y = ((rr(5) * 2200 + t * speed) % 2200) - 150;
      const x = rr(6) * W + Math.sin(t * 1.5 + k) * 60;
      const col = ["#E8762B", "#D9452B", "#F2B33D"][k % 3];
      s += `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(t * 90 * (k % 2 ? 1 : -1) + k * 40)}) scale(${(0.8 + rr(7) * 0.6).toFixed(2)})" d="M0 -22 Q18 -8 0 22 Q-18 -8 0 -22Z" fill="${col}" stroke="${O}" stroke-width="4"/>`;
    }
  }
  return s;
}

function headline(t) {
  if (!TL.headline) return "";
  const hl = TL.style.headline || { y: 250 };
  const p = easeOutBack(clamp((t - 0.05) / 0.3, 0, 1));
  let bump = 0;
  for (const e of TL.events) if (e.type === "whoosh" || e.type === "sting") bump += 0.06 * decay(t - e.t, 0.2);
  const txt = TL.headline.toUpperCase();
  const size = Math.min(80, 900 / (txt.length * 0.56));
  const w = Math.min(1000, txt.length * size * 0.58 + 70);
  return `<g transform="translate(540 ${hl.y}) rotate(-2) scale(${(p * (1 + bump)).toFixed(3)})">
    <rect x="${f1(-w / 2 + 8)}" y="${f1(-size * 0.75 + 10)}" width="${f1(w)}" height="${f1(size * 1.5)}" rx="22" fill="#000" opacity="0.35"/>
    <rect x="${f1(-w / 2)}" y="${f1(-size * 0.75)}" width="${f1(w)}" height="${f1(size * 1.5)}" rx="22" fill="${hl.bg || "#fff"}" stroke="${O}" stroke-width="8"/>
    <text x="0" y="${f1(size * 0.08)}" text-anchor="middle" dominant-baseline="middle" font-family="Luckiest Guy" font-size="${f1(size)}" fill="${hl.color || "#111"}">${txt}</text>
  </g>`;
}

function progressBar(t) {
  const u = clamp(t / TL.duration, 0, 1);
  return `<rect x="0" y="0" width="${W}" height="16" fill="#000" opacity="0.35"/>
          <rect x="0" y="0" width="${f1(W * u)}" height="16" fill="#FFD60A"/>
          <circle cx="${f1(W * u)}" cy="8" r="13" fill="#FFD60A" stroke="${O}" stroke-width="4"/>`;
}

function subtitle(sc, t, y) {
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
  const size = Math.min(base, 960 / (word.length * 0.6));
  const p = clamp((t - cur.start + 0.03) / 0.14, 0, 1);
  const sc2 = (kw ? 0.3 : 0.55) + (kw ? 0.7 : 0.45) * easeOutBack(p);
  const rot = kw ? Math.sin(t * 30) * 3 * (1 - p) - 4 : ((word.length * 7) % 5) - 2;
  return `<g transform="translate(540 ${y}) rotate(${f1(rot)}) scale(${sc2.toFixed(3)})">
    <text x="8" y="18" text-anchor="middle" dominant-baseline="middle" font-family="${st.font}" font-size="${size.toFixed(0)}"
      fill="#000" opacity="0.4">${word}</text>
    <text x="0" y="8" text-anchor="middle" dominant-baseline="middle" font-family="${st.font}" font-size="${size.toFixed(0)}"
      fill="${fill}" stroke="${st.stroke}" stroke-width="${kw ? st.stroke_width * 1.2 : st.stroke_width}" stroke-linejoin="round" paint-order="stroke">${word}</text>
  </g>`;
}

// ---------------------------------------------------------------------
//  Frame
// ---------------------------------------------------------------------
function renderFrame(n) {
  const t = n / TL.fps;
  const { sc, i } = sceneAt(t);
  const items = sc.items;
  const m = TL.mouth[n] || 0;
  const night = NIGHT[sc.background];
  const cam = camera(sc, t);

  let actors = "", fx = "";
  for (const it of items) {
    if (it.kind === "prop") { actors += `<g transform="translate(${it.x} ${FEET_Y})">${PROPS[it.id].draw(t)}</g>`; continue; }
    const ch = CHARACTERS[it.id];
    const talking = sc.speaker === it.id && t >= sc.speech_start && t <= sc.speech_end + 0.05;
    const emotion = sc.speaker === it.id ? sc.emotion : (sc.cast_emotion && sc.cast_emotion[it.id]) || "neutraal";
    const other = items.find((o) => o !== it);
    const look = sc.speaker !== it.id && sc.speaker !== "verteller" && other ? Math.sign(other.x - it.x) * 0.8
               : other ? Math.sign(other.x - it.x) * 0.5 : 0;
    actors += `<g transform="translate(${it.x} ${FEET_Y}) scale(${it.scale})">` +
      `<ellipse cx="0" cy="0" rx="${ch.height * 0.24}" ry="26" fill="#000" opacity="0.18"/>` +
      ch.draw({ t, mouth: talking ? m : 0, emotion, look, talking, seed: ch.seed, since: t - sc.start }) + `</g>`;
    const [hx, hy] = headPos(it);
    fx += emotionFx(emotion, hx, hy, t, t - sc.start, it.scale);
  }

  // effect-intensiteiten uit de events
  let lines = 0, flash = 0, red = 0;
  for (const e of TL.events) {
    if (e.type === "impact") lines = Math.max(lines, decay(t - e.t, 0.45));
    if (e.type === "whoosh") flash = Math.max(flash, 0.45 * decay(t - e.t, 0.1));
    if (e.type === "sting") { red = Math.max(red, decay(t - e.t - 0.56, 1.2)); lines = Math.max(lines, decay(t - e.t, 0.7)); }
  }
  const subY = sc.subtitle_y || (cam.shot.type === "extreme" ? 1560 : TL.style.subtitles.y);

  document.getElementById("stage").innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <g transform="${cam.tr}" stroke-linecap="round">
        ${BACKGROUNDS[sc.background](t)}
        ${actors}
        ${fx}
        ${night ? nightOverlay() : ""}
      </g>
      ${particles(night, t)}
      ${speedLines(lines * 0.85, t)}
      <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${night ? 0.55 : 0.28}"/></radialGradient>
      <rect width="${W}" height="${H}" fill="url(#vig)"/>
      <radialGradient id="redvig" cx="0.5" cy="0.5" r="0.7"><stop offset="0.45" stop-color="#C00000" stop-opacity="0"/><stop offset="1" stop-color="#C00000" stop-opacity="0.75"/></radialGradient>
      ${red > 0.01 ? `<rect width="${W}" height="${H}" fill="url(#redvig)" opacity="${red.toFixed(2)}"/>` : ""}
      ${headline(t)}
      ${subtitle(sc, t, subY)}
      ${progressBar(t)}
      ${flash > 0.01 ? `<rect width="${W}" height="${H}" fill="#fff" opacity="${flash.toFixed(2)}"/>` : ""}
    </svg>`;
}
