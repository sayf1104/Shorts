// =====================================================================
//  ENGINE — bouwt frame N uit timeline.json: camera, cast, ondertitels.
//  Volledig deterministisch: renderFrame(n) geeft altijd hetzelfde beeld.
// =====================================================================

const W = 1080, H = 1920, FEET_Y = 1650;
let TL = null;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (u) => u * u * (3 - 2 * u);
const easeOutBack = (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };

function setup(timeline) { TL = timeline; }

function sceneAt(t) {
  const s = TL.scenes;
  for (let i = 0; i < s.length; i++) if (t < s[i].end || i === s.length - 1) return { sc: s[i], i };
}

// Posities van cast + prop op het podium
function layout(sc) {
  const items = [...sc.cast.map((id) => ({ kind: "char", id })), ...(sc.prop ? [{ kind: "prop", id: sc.prop }] : [])];
  const xs = { 1: [540], 2: [320, 780], 3: [210, 540, 870] }[items.length] || [540];
  return items.map((it, k) => ({ ...it, x: xs[k] }));
}

function focusPoint(sc, items) {
  const prop = items.find((i) => i.kind === "prop");
  const sp = items.find((i) => i.kind === "char" && i.id === sc.speaker);
  if (sc.speaker === "verteller" && prop) return [prop.x, FEET_Y + PROPS[prop.id].head];
  if (sp) return [sp.x, FEET_Y + CHARACTERS[sp.id].head + 120];
  if (items.length) {
    const c = items.filter((i) => i.kind === "char");
    if (c.length) return [c.reduce((a, b) => a + b.x, 0) / c.length, FEET_Y - 650];
  }
  return [W / 2, H / 2];
}

function camera(sc, t, focus) {
  const dur = sc.end - sc.start, lt = t - sc.start, u = clamp(lt / dur, 0, 1);
  let s = 1;
  switch (sc.camera) {
    case "zoom_in": s = 1.0 + 0.10 * ease(u); break;
    case "zoom_out": s = 1.12 - 0.10 * ease(u); break;
    case "punch": { const p = clamp(lt / 0.4, 0, 1); s = 1.32 - 0.24 * easeOutBack(p) + 0.05 * ease(u); break; }
    case "pan": s = 1.06; break;
    default: s = 1.0;
  }
  const k = 0.45;
  let cx = W / 2 + (focus[0] - W / 2) * k, cy = H / 2 + (focus[1] - H / 2) * k;
  if (sc.camera === "pan") cx += -50 + 100 * ease(u);
  // lichte 'handheld' drift + schok bij boze spreker
  cx += Math.sin(t * 0.9) * 3; cy += Math.cos(t * 0.7) * 3;
  if (sc.emotion === "boos" && sc.speaker !== "verteller") { const a = 7 * Math.max(0, 1 - lt / 0.5); cx += Math.sin(t * 70) * a; cy += Math.cos(t * 63) * a; }
  return `translate(${W / 2} ${H / 2}) scale(${s.toFixed(4)}) translate(${(-cx).toFixed(1)} ${(-cy).toFixed(1)})`;
}

function subtitle(sc, t) {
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
  const size = Math.min(st.size, 940 / (word.length * 0.6));
  const p = clamp((t - cur.start + 0.03) / 0.14, 0, 1);
  const sc2 = 0.55 + 0.45 * easeOutBack(p);
  const rot = ((word.length * 7) % 5) - 2; // klein vast kantelhoekje per woord
  // Staat er een prop (bv. de twist-pompoen) in beeld, dan gaan de ondertitels omhoog zodat die zichtbaar blijft.
  const y = sc.subtitle_y || (sc.prop ? 640 : st.y);
  return `<g transform="translate(540 ${y}) rotate(${rot}) scale(${sc2.toFixed(3)})">
    <text x="0" y="8" text-anchor="middle" dominant-baseline="middle" font-family="${st.font}" font-size="${size.toFixed(0)}"
      fill="#000" opacity="0.35" transform="translate(8 10)">${word}</text>
    <text x="0" y="8" text-anchor="middle" dominant-baseline="middle" font-family="${st.font}" font-size="${size.toFixed(0)}"
      fill="${st.color}" stroke="${st.stroke}" stroke-width="${st.stroke_width}" stroke-linejoin="round" paint-order="stroke">${word}</text>
  </g>`;
}

function renderFrame(n) {
  const t = n / TL.fps;
  const { sc, i } = sceneAt(t);
  const items = layout(sc);
  const focus = focusPoint(sc, items);
  const m = TL.mouth[n] || 0;
  const night = NIGHT[sc.background];

  let actors = "";
  for (const it of items) {
    if (it.kind === "prop") { actors += `<g transform="translate(${it.x} ${FEET_Y})">${PROPS[it.id].draw(t)}</g>`; continue; }
    const ch = CHARACTERS[it.id];
    const talking = sc.speaker === it.id && t >= sc.speech_start && t <= sc.speech_end + 0.05;
    const emotion = sc.speaker === it.id ? sc.emotion : (sc.cast_emotion && sc.cast_emotion[it.id]) || "neutraal";
    const other = items.find((o) => o !== it);
    const look = sc.speaker !== it.id && sc.speaker !== "verteller" && other ? Math.sign(other.x - it.x) * 0.8
               : other ? Math.sign(other.x - it.x) * 0.5 : 0;
    const scale = items.length > 1 ? 0.92 : 1.0;
    actors += `<g transform="translate(${it.x} ${FEET_Y}) scale(${scale})">` +
      `<ellipse cx="0" cy="0" rx="${ch.height * 0.24}" ry="26" fill="#000" opacity="0.18"/>` +
      ch.draw({ t, mouth: talking ? m : 0, emotion, look, talking, seed: ch.seed, since: t - sc.start }) + `</g>`;
  }

  // korte witte flits bij scènewissel (niet bij de allereerste scène)
  const lt = t - sc.start;
  const flash = i > 0 && lt < 0.12 ? (1 - lt / 0.12) * 0.55 : 0;

  document.getElementById("stage").innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <g transform="${camera(sc, t, focus)}" stroke-linecap="round">
        ${BACKGROUNDS[sc.background](t)}
        ${actors}
        ${night ? nightOverlay() : ""}
      </g>
      <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${night ? 0.55 : 0.28}"/></radialGradient>
      <rect width="${W}" height="${H}" fill="url(#vig)"/>
      ${subtitle(sc, t)}
      ${flash ? `<rect width="${W}" height="${H}" fill="#fff" opacity="${flash.toFixed(2)}"/>` : ""}
    </svg>`;
}
