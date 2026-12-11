// =====================================================================
//  ENGINE — bouwt frame N uit timeline.json.
//  Retentie-/'dopamine'-laag: shot-wissels elke ~1,2 s, punch-ins op keywords,
//  emotie-FX boven hoofden, speedlines bij impact, deeltjes, voortgangsbalk, kopregel.
//  Volledig deterministisch: renderFrame(n) geeft altijd hetzelfde beeld.
// =====================================================================

const W = 1080, H = 1920, FEET_Y = 1650;
const BOUNDS = { x0: -300, x1: 1380, y0: -300, y1: 2220 };   // waar de decors getekend zijn
let TL = null;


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

// ---------------------------------------------------------------------
//  Schermlagen
// ---------------------------------------------------------------------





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
  const subY = sc.subtitle_y || (cam.shot.type === "extreme" ? 1400 : TL.style.subtitles.y);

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
      ${sticker(sc, t)}
      ${subtitle(sc, t, subY)}
      ${callToAction(t)}
      ${progressBar(t)}
      ${flash > 0.01 ? `<rect width="${W}" height="${H}" fill="#fff" opacity="${flash.toFixed(2)}"/>` : ""}
    </svg>`;
}
