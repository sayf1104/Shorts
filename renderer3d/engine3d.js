// =====================================================================
//  3D-ENGINE — zelfde timeline.json als 2D, maar gerenderd met three.js.
//  Camera-shots, keyword-punches, 'POOF'-transformaties (liegen = eten worden),
//  en de gedeelde overlay (ondertitels/kopregel/FX) uit renderer/overlay.js.
// =====================================================================
import * as THREE from "three";
import { OutlineEffect } from "./vendor/addons/effects/OutlineEffect.js";

// Per kanaal een eigen 'pack' met personages + decor (channel.json -> channel.pack).
// dorp = Dorpsdrama (Henk & Truus, herfstdorp); pepe = Pepe Parche (woonkamer).
const PACKS = {
  dorp: ["./characters3d.js", "./world3d.js"],
  pepe: ["./packs/pepe/characters.js", "./packs/pepe/world.js"],
};

const W = 1080, H = 1920;
const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
// Toon-contour (cartoonlook): donkerbruine omlijning om elk object; materialen kunnen opt-out met userData.outlineParameters
const outline = new OutlineEffect(renderer, { defaultThickness: 0.006, defaultColor: [0.17, 0.11, 0.08], defaultAlpha: 1 });

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 120);
const MODELS = {};
let fork = null, WORLD = null;

async function loadPack(name) {
  const [C, Wd] = await Promise.all((PACKS[name] || PACKS.dorp).map((p) => import(p)));
  WORLD = Wd;
  Wd.buildWorld(scene);
  // Alle modellen één keer bouwen; per frame alleen tonen/plaatsen.
  for (const src of [C.BUILDERS, C.FOODS, C.PROP_BUILDERS, Wd.SET_PROPS])
    for (const [k, b] of Object.entries(src || {})) MODELS[k] = b();
  for (const m of Object.values(MODELS)) { m.group.visible = false; scene.add(m.group); }
  if (Wd.buildFork) { fork = Wd.buildFork(); fork.visible = false; scene.add(fork); }
}

// rookwolk voor de transformatie
const puffMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 1 });
const puffs = [];
for (let k = 0; k < 18; k++) {
  const p = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), puffMat);
  const a = (k / 18) * Math.PI * 2, b = Math.sin(k * 2.3) * 0.9;
  p.userData.dir = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b) * 0.8 + 0.3, Math.sin(a) * Math.cos(b));
  p.visible = false; scene.add(p); puffs.push(p);
}

let TLd = null;
const FOOD_OF = {};   // wie -> foodmodel, uit de poof-events

// ---------------------------------------------------------------------
function layout(sc) {
  const items = [...sc.cast.map((id) => ({ kind: "char", id })), ...(sc.prop ? [{ kind: "prop", id: sc.prop }] : [])];
  const xs = { 1: [0], 2: [-0.85, 0.85], 3: [-1.4, 0, 1.4] }[items.length] || [0];
  // "cast_x": {"lola": 1.3} zet iemand op een vaste plek (bv. de bank in het midden van de kamer)
  const fixed = sc.cast_x || {};
  const placed = items.map((it, k) => ({ ...it, x: it.id in fixed ? fixed[it.id] : xs[k] }));
  const cx = placed.reduce((a, b) => a + b.x, 0) / (placed.length || 1);
  return placed.map((it) => ({ ...it, rotY: placed.length > 1 ? (it.x < cx ? 0.32 : -0.32) : 0 }));
}

function poofOf(id) { return TLd.events.find((e) => e.type === "poof" && e.who === id); }
function modelFor(it, t) {
  if (it.kind === "prop") return MODELS[it.id];
  const p = poofOf(it.id);
  return p && t >= p.t + 0.1 ? MODELS[p.into] : MODELS[it.id];
}
function headWorld(it, t) {
  const m = modelFor(it, t);
  return new THREE.Vector3(it.x, m.headY, 0);
}

function planShots(sc) {
  const chars = sc.items.filter((i) => i.kind === "char");
  const speaker = chars.find((c) => c.id === sc.speaker);
  const prop = sc.items.find((i) => i.kind === "prop");
  const listener = chars.find((c) => c !== speaker);
  const main = speaker || prop || chars[0];
  const shots = [];
  const firstType = sc.camera === "punch" ? "close" : sc.items.length > 1 ? "wide" : "medium";
  shots.push({ t: sc.start, type: firstType, target: firstType === "wide" ? null : main });
  const cycle = sc.items.length > 1
    ? [{ type: "close", target: speaker || chars[0] }, { type: "medium", target: listener || chars[0] }, { type: "wide", target: null }]
    : [{ type: "close", target: main }, { type: "wide", target: null }, { type: "medium", target: main }];
  let ci = firstType === "close" ? 1 : 0, last = sc.start;
  // "motion": "motivated" = elke cut heeft een reden: alleen na een zin/komma, niet vaker dan elke 2 s,
  // en alleen naar een reactie (luisteraar die iets voelt) of terug naar de spreker. Geen willekeurige wide/medium-wissels.
  const MOT = TLd.style.motion === "motivated";
  const lemo = listener && sc.cast_emotion ? sc.cast_emotion[listener.id] : null;
  const motCycle = listener && lemo && lemo !== "neutraal" && sc.speaker !== "verteller"
    ? [{ type: "close", target: listener }, { type: "close", target: speaker || main }] : [];
  if (MOT) sc.words.forEach((w, k) => {
    const prev = sc.words[k - 1];
    if (motCycle.length && prev && /[.,!?…]$/.test(prev.word) && w.start - last >= 2.0 && sc.end - w.start > 1.0 && !w.kw) {
      shots.push({ t: w.start - 0.03, ...motCycle[ci++ % motCycle.length] });
      last = w.start;
    }
  });
  else sc.words.forEach((w, k) => {
    const prev = sc.words[k - 1];
    const afterPunct = prev && /[.,!?…]$/.test(prev.word);
    if (w.start - last >= (afterPunct ? 0.9 : 1.4) && sc.end - w.start > 0.6 && !w.kw) {
      shots.push({ t: w.start - 0.03, ...cycle[ci++ % cycle.length] });
      last = w.start;
    }
  });
  // transformatie in deze scène: harde cut naar close-up op wie verandert
  const poof = TLd.events.find((e) => e.type === "poof" && e.t >= sc.start && e.t < sc.end);
  if (poof) {
    const who = sc.items.find((i) => i.id === poof.who);
    if (who) shots.push({ t: poof.t - 0.05, type: "close", target: who, poof: true });
  }
  // fx-events met "shot": vaste camera (bv. totaal) en geen automatische wissels tijdens "hold" seconden
  for (const e of TLd.events) {
    if (!e.shot || e.t < sc.start || e.t >= sc.end) continue;
    const t0 = e.t - (e.lead || 0), t1 = t0 + (e.hold || 1.2);
    for (let k = shots.length - 1; k > 0; k--) if (shots[k].t >= t0 && shots[k].t < t1) shots.splice(k, 1);
    const tgt = e.target ? sc.items.find((i) => i.id === e.target) || null : null;   // bv. close-up op wie een pluk verliest
    shots.push({ t: t0, type: e.shot, target: tgt, hold: true, focus: e.focus, angle: e.angle });
    if (t1 < sc.end - 0.3) shots.push({ t: t1, type: "close", target: speaker || main });
  }
  if (sc.twist) {
    const kw = sc.words.filter((w) => w.kw).pop();
    if (kw) shots.push({ t: kw.start - 0.02, type: "twist", target: null });
  }
  shots.sort((a, b) => a.t - b.t);
  shots.forEach((s, k) => (s.side = s.hold || MOT ? 0 : [0, 1, -1][k % 3]));
  return shots;
}

async function setup(tl) {
  if (!WORLD) await loadPack(tl.pack);
  TLd = tl; window.TL = tl;   // overlay.js gebruikt een globale TL
  let kwCount = 0;
  for (const sc of tl.scenes) {
    sc.items = layout(sc);
    for (const w of sc.words) if (w.kw) w.kwIndex = kwCount++;
    sc.shots = planShots(sc);
    // split-screen ("Mexico vs USA"): "split": {"top": {...}, "bottom": {...}} = twee halve scènes tegelijk.
    // Elke helft heeft een eigen decor/cast/emoties/rekwisieten; tekst, stem en woorden zijn van de scène.
    if (sc.split) {
      sc.halves = {};
      for (const k of ["top", "bottom"]) {
        const h = { ...sc, ...sc.split[k], split: null, halves: null, half: k };
        h.items = layout(h); h.shots = planShots(h);
        sc.halves[k] = h;
      }
    }
  }
}

function sceneAt(t) {
  const s = TLd.scenes;
  for (let i = 0; i < s.length; i++) if (t < s[i].end || i === s.length - 1) return { sc: s[i], i };
}

function placeCamera(sc, t) {
  const cc = WORLD.cameraFor && WORLD.cameraFor(sc, t, TLd, MODELS);
  if (cc) {   // het pack regelt de camera (trend-video op de beat): kleine punch op elke cut en elke maat
    let shake = 0;
    for (const e of TLd.events) if (e.type === "impact" || e.type === "crash") shake += 0.05 * decay(t - e.t, 0.35);
    const bar = (t * (TLd.bpm || 118)) / 60 / 4;
    const fov = cc.calm ? cc.fov : cc.fov * (1 - 0.05 * decay((bar - Math.floor(bar)) * 4 * 60 / (TLd.bpm || 118), 0.15));   // calm: geen punch (rustig verhaal)
    camera.position.copy(cc.pos).add(new THREE.Vector3(Math.sin(t * 71) * shake, Math.cos(t * 63) * shake, 0));
    camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(cc.look);
    return { type: cc.name };
  }
  let shot = sc.shots[0];
  for (const s of sc.shots) if (t >= s.t) shot = s;
  const dt = t - shot.t;
  let pos, look;
  const side = shot.side || 0;
  if (shot.type === "insert" && WORLD.focus) {
    // insert: close-up op een voorwerp uit het pack (bv. het blik). angle "top" = erin kijken, "front" = etiket lezen
    const f = WORLD.focus(shot.focus, MODELS);
    // front = etiket/voorkant, high = schuin van boven (kier van het deksel), top = erin kijken
    const off = { front: [0.05, 0.28, 1.35], high: [0, 0.5, 0.95], top: [0, 0.75, 0.62] }[shot.angle || "top"];
    pos = f.clone().add(new THREE.Vector3(...off)); look = f.clone().add(new THREE.Vector3(0, shot.angle === "top" ? -0.04 : 0.02, 0));
  } else if (shot.type === "wide" || !shot.target) {
    const cx = sc.items.length ? sc.items.reduce((a, b) => a + b.x, 0) / sc.items.length : 0;
    const tall = sc.items.some((i) => i.kind === "char" && modelFor(i, t).height > 2);
    if (shot.type === "twist") { pos = new THREE.Vector3(cx, 1.3, 8.4); look = new THREE.Vector3(cx, 0.8, 0); }
    else { pos = new THREE.Vector3(cx + side * 0.6, tall ? 1.8 : 1.3, tall ? 8.6 : 5.6); look = new THREE.Vector3(cx, tall ? 1.35 : 0.75, 0); }
  } else {
    const h = headWorld(shot.target, t);
    // kleine modellen (eten, props) iets dichterbij dan mensen; hoofd + schouders in beeld, hoofd onder de kopregel
    const tm = modelFor(shot.target, t), big = tm.height > 2;
    const k = tm.camScale || 1, lift = tm.lookLift || 0;   // per personage: iets verder weg / hoofd lager in beeld
    // 9:16 is smal: zichtbare breedte ≈ 0,37 × afstand (fov 36). Afstanden daarop afgestemd.
    if (shot.type === "medium") { const d = (big ? 6.0 : 5.0) * k; pos = new THREE.Vector3(h.x + side * 0.7, h.y + 0.05, d); look = new THREE.Vector3(h.x, h.y - (big ? 0.62 : 0.4) + lift, 0); }
    else if (shot.type === "close") { const d = (big ? 4.2 : 3.7) * k; pos = new THREE.Vector3(h.x + side * 0.5, h.y + 0.1, d); look = new THREE.Vector3(h.x, h.y - (big ? 0.42 : 0.28) + lift, 0); }
  }
  // langzame dolly naar voren
  const dolly = Math.min(0.1, 0.03 * dt);
  pos.lerp(look, dolly);
  const MOT = TLd.style.motion === "motivated";
  // punch-in bij een cut: bij "motivated" alleen op de hook (camera punch) en de twist; geen zoom-tik op elk keyword
  const punchIn = !MOT || (sc.camera === "punch" && shot === sc.shots[0]);
  let fov = 36 * (1 - (punchIn ? 0.07 : 0) * decay(dt, 0.18));
  if (shot.type === "twist") fov *= 1 + 0.18 * (1 - easeOutBack(clamp(dt / 0.35, 0, 1)));
  if (!MOT) for (const w of sc.words) if (w.kw) fov *= 1 - 0.06 * decay(t - w.start, 0.22);
  let shake = 0;
  for (const e of TLd.events) {
    if (e.type === "impact" || e.type === "poof" || e.type === "crash") shake += 0.05 * decay(t - e.t, 0.35);
    if (e.type === "sting") shake += 0.04 * decay(t - e.t - 0.56, 0.5);
  }
  // handheld: langzame, organische drift (som van sinussen), sterker in close-ups
  const hh = MOT ? 0 : shot.type === "close" ? 0.022 : 0.014;   // motivated: statief, alleen schudden bij een klap
  pos.x += (Math.sin(t * 0.9) + 0.5 * Math.sin(t * 2.3 + 1.1)) * hh + Math.sin(t * 71) * shake;
  pos.y += (Math.cos(t * 0.7) + 0.4 * Math.sin(t * 1.9 + 0.4)) * hh * 0.8 + Math.cos(t * 63) * shake;
  camera.position.copy(pos);
  camera.fov = fov; camera.updateProjectionMatrix();
  camera.lookAt(look);
  return shot;
}

let VIEW = { y0: 0, h: H };   // welk deel van het beeld nu getekend wordt (split-screen: boven/onder)
function project(v) {
  const p = v.clone().project(camera);
  return [(p.x + 1) / 2 * W, VIEW.y0 + (1 - p.y) / 2 * VIEW.h, p.z];
}

// camera voor een helft van het split-screen: vaste kadrering op de hele cast (beeld vertelt het verhaal),
// alleen een rustige push-in terwijl iemand in deze helft praat (beweging volgt de stem)
function halfCamera(sc, t) {
  const cx = sc.items.length ? sc.items.reduce((a, b) => a + b.x, 0) / sc.items.length : 0;
  const many = sc.items.length > 1;
  let d = (sc.cam_d || (many ? 7.2 : 6.4));
  const spk = sc.items.find((i) => i.id === sc.speaker);
  let lookY = sc.cam_y ?? (sc.half === "top" ? 1.85 : 1.35);   // boven: personage lager, onder de kopregel
  let x = cx;
  if (spk) {
    // "push": hoe ver de camera naar wie praat toe schuift (standaard klein; groot = emotioneel moment, gezicht vult de helft)
    const u = clamp((t - sc.speech_start + 0.2) / 1.2, 0, 1), k = (1 - Math.cos(Math.PI * u)) / 2, push = sc.push ?? 0.07;
    d *= 1 - push * k;
    if (push > 0.2) { x += (spk.x - cx) * k; lookY += (headWorld(spk, t).y - 0.1 - lookY) * k; }
  }
  const pos = new THREE.Vector3(x, lookY + 0.15, d), look = new THREE.Vector3(x, lookY, 0);
  let shake = 0;
  for (const e of TLd.events) if ((e.type === "impact" || e.type === "poof" || e.type === "crash") && (!e.half || e.half === sc.half)) shake += 0.05 * decay(t - e.t, 0.35);
  pos.x += Math.sin(t * 71) * shake; pos.y += Math.cos(t * 63) * shake;
  camera.position.copy(pos); camera.fov = 36; camera.aspect = W / (H / 2); camera.updateProjectionMatrix(); camera.lookAt(look);
  return { type: "medium" };
}

function renderFrame(n) {
  const t = n / TLd.fps;
  const { sc } = sceneAt(t);
  let fx = "", shot;
  if (sc.halves) {
    renderer.setScissorTest(true);
    for (const [k, y0] of [["top", 0], ["bottom", H / 2]]) {
      VIEW = { y0, h: H / 2 };
      renderer.setViewport(0, H / 2 - y0, W, H / 2); renderer.setScissor(0, H / 2 - y0, W, H / 2);
      const r = drawScene(sc.halves[k], t, n);
      fx += r.fx;
    }
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
    VIEW = { y0: 0, h: H }; camera.aspect = W / H; camera.updateProjectionMatrix();
    shot = { type: "split" };
  } else {
    const r = drawScene(sc, t, n);
    fx = r.fx; shot = r.shot;
  }
  overlay(sc, t, fx, shot);
}

function drawScene(sc, t, n) {
  const m = TLd.mouth[n] || 0;
  for (const mm of Object.values(MODELS)) mm.group.visible = false;
  // set-prop (bv. tafel met lege taartschaal)
  if (sc.set_prop && MODELS[sc.set_prop]) { const sp = MODELS[sc.set_prop]; sp.group.visible = true; sp.group.position.set(0, 0, -1.4); }

  let fx = "";
  const fxList = [];
  for (const it of sc.items) {
    const model = modelFor(it, t);
    model.group.visible = true;
    model.group.position.set(it.x, 0, 0);
    model.group.rotation.set(0, it.rotY, 0);
    model.group.userData.noFx = false;
    const talking = (sc.speaker === it.id || (sc.rap_who || []).includes(it.id)) && t >= sc.speech_start && t <= sc.speech_end + 0.05;   // trend: meerdere playbackers
    let emotion = sc.speaker === it.id ? sc.emotion : (sc.cast_emotion && sc.cast_emotion[it.id]) || "neutraal";
    for (const [te, e] of (sc.emo_at && sc.emo_at[it.id]) || []) if (t - sc.start >= te) emotion = e;   // emotie wisselt binnen de scène
    const other = sc.items.find((o) => o !== it);
    const look = other ? Math.sign(other.x - it.x) * (sc.speaker !== it.id && sc.speaker !== "verteller" ? 0.8 : 0.5) : 0;
    const seed = { henk: 3, truus: 11, pepe: 7, lola: 13 }[it.id] || 5;
    const pose = (sc.cast_pose && sc.cast_pose[it.id]) || "stand";
    const hold = (sc.hold && sc.hold[it.id]) || null;   // voorwerp in de handen (bv. "tin", "cookie")
    const age = (sc.age && sc.age[it.id]) || null;
    const vis = talking && TLd.visemes ? TLd.visemes[n] || "X" : null;   // Rhubarb-mondvorm (A-H, X)
    model.update({ t, mouth: talking ? m : 0, vis, emotion, look, talking, seed, since: t - sc.start, pose, hold, age, calm: TLd.style.motion === "motivated" });
    // POOF: plat drukken, wolk, nieuwe vorm springt tevoorschijn
    const p = it.kind === "char" && poofOf(it.id);
    let s = 1;
    if (p) {
      const d = t - p.t;
      if (d > -0.12 && d < 0.1) s = 1 - 0.45 * clamp((d + 0.12) / 0.22, 0, 1);
      else if (d >= 0.1 && d < 0.45) s = 0.2 + 0.8 * easeOutBack(clamp((d - 0.1) / 0.3, 0, 1));
      model.group.scale.set(1 + (1 - s) * 0.4, s, 1 + (1 - s) * 0.4);
      if (d >= 0 && d < 0.7) {
        const u = d / 0.7;
        puffMat.opacity = 1 - u * u;
        puffs.forEach((pf, k) => {
          pf.visible = true;
          const r = 0.25 + 1.1 * easeOutBack(Math.min(1, u * 1.6)) * (0.7 + 0.3 * Math.sin(k));
          pf.position.set(it.x, 0.9, 0.1).addScaledVector(pf.userData.dir, r);
          pf.scale.setScalar(0.18 + 0.32 * (1 - u) + 0.1 * Math.sin(k * 1.7));
        });
      }
    } else model.group.scale.set(1, 1, 1);
    // squash & stretch: de spreker 'veert' op elk keyword (nadruk)
    if (talking && !(p && t - p.t < 0.45)) {
      let k = 0;
      // motivated: alleen veren als de stem het ook doet (uitroep "!" of een boze/geschokte zin)
      const loud = (w) => TLd.style.motion !== "motivated" || /!/.test(w.word) || /!/.test(sc.text) && ["geschokt", "boos"].includes(sc.emotion);
      for (const w of sc.words) if (w.kw && loud(w)) k = Math.max(k, decay(t - w.start, 0.28));
      if (k > 0.001) { const b = Math.sin(Math.min(1, (1 - k) * 3) * Math.PI) * 0.05 + 0.03 * k; model.group.scale.y *= 1 + b; model.group.scale.x *= 1 - b * 0.5; model.group.scale.z *= 1 - b * 0.5; }
    }
    if (it.kind === "char") fxList.push({ model, emotion, seed });
  }
  if (!TLd.events.some((e) => e.type === "poof" && t - e.t >= 0 && t - e.t < 0.7)) puffs.forEach((pf) => (pf.visible = false));

  // eindbeeld: vork die twijfelt tussen de twee
  if (fork) fork.visible = false;
  const sting = TLd.events.find((e) => e.type === "sting");
  if (fork && TLd.ending === "fork" && sting && t >= sting.t + 0.4) {
    const d = t - sting.t - 0.4;
    const xs = sc.items.map((i) => i.x), mid = xs.reduce((a, b) => a + b, 0) / xs.length;
    fork.visible = true;
    fork.position.set(mid + Math.sin(d * 5) * 0.75, 3.2 - 1.9 * easeOutBack(clamp(d / 0.6, 0, 1)), 0.35);
    fork.rotation.z = Math.sin(d * 5) * -0.2;
  }

  // decor-gags van het pack (bv. ventilator met afstandsbediening)
  if (WORLD.updateWorld) WORLD.updateWorld({ t, sc, tl: TLd, items: sc.items, models: MODELS });
  const shot = sc.half ? halfCamera(sc, t) : placeCamera(sc, t);
  // schermeffecten van het pack (denkwolkje, regenwolkje, wind...), met de camera van dit frame
  camera.updateMatrixWorld();
  // emotie-FX boven het hoofd, geprojecteerd met de camera van dít frame en de echte plek van het model (het pack kan het verplaatsen)
  for (const { model, emotion, seed } of fxList) {
    if (model.group.userData.noFx) continue;
    const gp = model.group.position, hw = new THREE.Vector3(gp.x, gp.y + model.headY, gp.z);
    const [hx, hy, hz] = project(hw);
    const [, ty] = project(hw.clone().add(new THREE.Vector3(0, 0.4, 0)));
    if (hz < 1 && isFinite(hx) && isFinite(hy) && isFinite(ty)) {
      fx += emotionFx(emotion, hx, hy, t, t - sc.start, clamp((hy - ty) / 150, 0.3, 2.5));
      if (sc.hot) fx += sweatFx(hx, hy, t, clamp((hy - ty) / 150, 0.3, 2.5), seed);   // hitte/uitputting: zweetdruppels
    }
  }
  if (WORLD.overlayFx) fx += WORLD.overlayFx({ t, sc, tl: TLd, models: MODELS, project: (v) => project(v) });
  // flashback ("flashback": true): warme sepia-look, zachtere kleuren
  canvas.style.filter = sc.flashback ? "sepia(0.55) saturate(1.15) contrast(1.05)" : "";
  if (TLd.style.outline === false) renderer.render(scene, camera); else outline.render(scene, camera);
  return { fx, shot };
}

function overlay(sc, t, fx, shot) {
  let lines = 0, flash = 0, red = 0;
  for (const e of TLd.events) {
    if (e.type === "impact" || e.type === "poof" || e.type === "crash") lines = Math.max(lines, decay(t - e.t, 0.45));
    if (e.type === "whoosh") flash = Math.max(flash, 0.45 * decay(t - e.t, 0.1));
    if (e.type === "poof") flash = Math.max(flash, 0.7 * decay(t - e.t, 0.12));
    if (e.type === "sting") { red = Math.max(red, decay(t - e.t - 0.56, 1.2)); lines = Math.max(lines, decay(t - e.t, 0.7)); }
  }
  // split: ondertitel in de helft van wie praat (oog blijft bij de spreker)
  const inTop = sc.halves && sc.halves.top.items.some((i) => i.id === sc.speaker);
  const subY = sc.subtitle_y || (sc.halves ? (inTop ? 830 : 1420) : shot.type === "twist" ? 1400 : TLd.style.subtitles.y);
  document.getElementById("ov").innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      ${fx}
      ${TLd.style.ambient === "none" ? "" : particles(TLd.style.ambient === "night", t)}
      ${sc.hot ? heatHaze(t) : ""}
      ${speedLines(lines * 0.85, t)}
      <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.3"/></radialGradient>
      <rect width="${W}" height="${H}" fill="url(#vig)"/>
      <radialGradient id="redvig" cx="0.5" cy="0.5" r="0.7"><stop offset="0.45" stop-color="#C00000" stop-opacity="0"/><stop offset="1" stop-color="#C00000" stop-opacity="0.75"/></radialGradient>
      ${red > 0.01 ? `<rect width="${W}" height="${H}" fill="url(#redvig)" opacity="${red.toFixed(2)}"/>` : ""}
      ${sc.halves ? splitOverlay(sc, t) : ""}
      ${sc.rewind ? rewindFx(sc, t) : ""}
      ${headline(t)}
      ${sticker(sc, t)}
      ${sc.halves && inTop && !sc.subtitle_y ? subtitle(sc, t, subY, 690, 520) : subtitle(sc, t, subY)}   <!-- split boven: naast het label, onder de gezichten -->
      ${callToAction(t)}
      ${progressBar(t)}
      ${flash > 0.01 ? `<rect width="${W}" height="${H}" fill="#fff" opacity="${flash.toFixed(2)}"/>` : ""}
    </svg>`;
}

// terugspoelen ("rewind": "3 DAYS EARLIER"): tijdsprong naar het begin van het verhaal = open loop zichtbaar maken.
// 0,7 s strepen + ◀◀, daarna blijft het tijdlabel nog even staan.
function rewindFx(sc, t) {
  const d = t - sc.start;
  if (d > 1.8) return "";
  const a = d < 0.7 ? 1 : 0;
  let s = "";
  if (a) for (let k = 0; k < 9; k++) { const y = ((k * 223 + d * 2600) % H); s += `<rect x="0" y="${y.toFixed(0)}" width="${W}" height="${14 + (k % 3) * 8}" fill="#fff" opacity="0.28"/>`; }
  const p = easeOutBack(clamp(d / 0.25, 0, 1)), fade = clamp((1.8 - d) / 0.3, 0, 1);
  const txt = String(sc.rewind).toUpperCase();
  return `${a ? `<rect width="${W}" height="${H}" fill="#1b2a4a" opacity="0.25"/>${s}
    <g transform="translate(540 700)" fill="#fff" stroke="#1a1a1a" stroke-width="12" stroke-linejoin="round"><path d="M-10 -80 L-150 0 L-10 80 Z"/><path d="M140 -80 L0 0 L140 80 Z"/></g>` : ""}
    <g transform="translate(540 1250) rotate(-3) scale(${(p * fade).toFixed(3)})">
      <rect x="-330" y="-62" width="660" height="124" rx="20" fill="#1a1a1a"/>
      <text y="26" text-anchor="middle" font-family="Luckiest Guy" font-size="78" fill="#FFD60A">${txt}</text></g>`;
}

// scheidingslijn + labels per helft (land + temperatuur) + VS-badge. Geen vlaggen: alleen tekst en kleur.
function splitOverlay(sc, t) {
  const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const tag = (lab, y, col, up) => {
    if (!lab) return "";
    const [name, sub] = Array.isArray(lab) ? lab : [lab, ""];
    const w = Math.max(name.length * 50, (sub || "").length * 70) + 70;
    const h = sub ? 190 : 86, top = up ? y - h : y;
    return `<g><rect x="34" y="${top + 6}" width="${w}" height="${h}" rx="18" fill="#000" opacity="0.35"/>
      <rect x="28" y="${top}" width="${w}" height="${h}" rx="18" fill="${col}" stroke="#1a1a1a" stroke-width="7"/>
      <text x="${28 + w / 2}" y="${top + 62}" text-anchor="middle" font-family="Luckiest Guy" font-size="66" fill="#fff" stroke="#1a1a1a" stroke-width="10" paint-order="stroke">${esc(name)}</text>
      ${sub ? `<text x="${28 + w / 2}" y="${top + 166}" text-anchor="middle" font-family="Luckiest Guy" font-size="104" fill="#FFD60A" stroke="#1a1a1a" stroke-width="14" paint-order="stroke">${esc(sub)}</text>` : ""}</g>`;
  };
  const T = sc.split.top, B = sc.split.bottom;
  return `<rect x="0" y="${H / 2 - 9}" width="${W}" height="18" fill="#fff" stroke="#1a1a1a" stroke-width="6"/>
    ${tag(T.label, H / 2 - 26, T.label_color || "#1f8a4c", true)}
    ${tag(B.label, H / 2 + 26, B.label_color || "#2a4fb8", false)}
    <g transform="translate(${W / 2} ${H / 2})"><circle r="62" fill="#E0282E" stroke="#1a1a1a" stroke-width="8"/>
      <text y="22" text-anchor="middle" font-family="Luckiest Guy" font-size="66" fill="#fff" stroke="#1a1a1a" stroke-width="8" paint-order="stroke">VS</text></g>`;
}

window.setup = setup;
window.renderFrame = renderFrame;
window.__ready = true;
