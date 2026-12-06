// =====================================================================
//  ENGINE — plays the shot list frame by frame (deterministic: frame n = time n/30).
//  window.setup(timeline) -> window.renderFrame(n) -> clean frame (graphics, no captions)
//  window.showCaptions(true/false) toggles the caption layer without re-rendering 3D.
//  window.getEvents() -> SFX/music cue list derived from the shots.
// =====================================================================
import { THREE, clamp, lerp, smooth, easeOut, easeInOut, easeOutBack, decay, noise1, lerp3 } from "./lib.js";
import { buildActor, CAST, POSES } from "./actors.js";
import * as SETS from "./sets.js";
import * as P from "./props.js";
import { buildShots } from "./shots.js";
import * as OV from "./overlay.js";

const W = 1080, H = 1920;
const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, W / H, 0.02, 200);

// image-based lighting: a soft "studio box" environment for reflections on metal / glossy surfaces
function makeEnv() {
  const es = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), new THREE.MeshBasicMaterial({ color: 0x3a3a40, side: THREE.BackSide }));
  es.add(room);
  const panel = (c, i, pos, sc) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...pos); m.scale.set(...sc); m.lookAt(0, 0, 0); es.add(m); };
  panel(0xfff1dc, 6, [0, 4.9, 0], [8, 8, 1]);
  panel(0xdfe8ff, 3, [-9.9, 1, 2], [6, 4, 1]);
  panel(0xffd8a8, 3, [9.9, 2, -3], [5, 3, 1]);
  panel(0xffffff, 2, [0, 1, 9.9], [10, 3, 1]);
  const pm = new THREE.PMREMGenerator(renderer);
  return pm.fromScene(es, 0.04).texture;
}
scene.environment = makeEnv();

// ---------------- sets ----------------
const SET = {
  bankUS: SETS.bank("us"), bankUK: SETS.bank("uk"), night: SETS.street("night"), day: SETS.street("day"),
  hideout: SETS.hideout(), office: SETS.office(), living: SETS.living(), studio: SETS.studio(), lineup: SETS.lineup(), dark: SETS.dark(),
};
for (const s of Object.values(SET)) { s.group.visible = false; scene.add(s.group); }

// ---------------- actors (lazy, one instance per cast key) ----------------
const ACT = {};
function actor(key) {
  if (!ACT[key]) {
    const base = key.replace(/#\d+$/, "");
    const spec = CAST[base];
    if (!spec) throw new Error("unknown cast " + key);
    const a = buildActor(spec);
    if (spec.ghost || base.endsWith("Ghost")) {
      // unique transparent materials so only this actor fades
      a.group.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.castShadow = false; } });
    }
    a.group.visible = false; scene.add(a.group);
    ACT[key] = a;
  }
  return ACT[key];
}
CAST.lemonManGhost = { ...CAST.lemonMan, glossy: true, ghost: true };
CAST.teller2 = { skin: 0x8d5a3c, shirt: 0xf3efe6, vest: 0x5a1f2b, pants: 0x2a2a30, shoes: 0x1a1a1a, hair: "bun", hairColor: 0x1a120c, lips: 0x8a3a40, eyes: 0x2a1a10, nametag: true, height: 0.95 };

// ---------------- props ----------------
const PROPS = {};
function addProp(k, obj) { const g = obj.group || obj; g.visible = false; scene.add(g); PROPS[k] = { obj, g, home: scene }; }
addProp("cellphone", P.cellphone());
addProp("cellphone2", P.cellphone());
addProp("deskPhone", P.deskPhone());
addProp("cash", P.cashStack(1));
addProp("cashBig", P.cashStack(6));
addProp("moneyBag", P.moneyBag());
addProp("payStub", P.payStub());
addProp("magnifier", P.magnifier());
addProp("lemon", P.lemon(1));
addProp("lemonHalf", P.lemonHalf(1));
addProp("policeCar", P.car({ color: 0x15213a, police: true }));
addProp("policeCar2", P.car({ color: 0x15213a, police: true }));
addProp("taxi", P.car({ color: 0xf2c21b, taxi: true }));
addProp("cuffs", P.handcuffs());
addProp("item", P.mysteryItem());
addProp("bag", P.emptyBag());
for (let k = 1; k <= 5; k++) addProp("placard" + k, P.placard(k));
addProp("dye", P.dyeCloud(110, 0.9));
addProp("dyeBig", P.dyeCloud(130, 1.8));
addProp("drops", P.droplets(28));
// the handset of the desk phone can be held separately
PROPS.handset = { obj: PROPS.deskPhone.obj.handset, g: PROPS.deskPhone.obj.handset, home: PROPS.deskPhone.g, homePos: PROPS.deskPhone.obj.handset.position.clone(), homeRot: PROPS.deskPhone.obj.handset.rotation.clone() };

// how a prop sits in a hand grip: position / rotation offsets
const GRIP = {
  cellphone: { p: [0, 0.02, 0.0], r: [0, Math.PI, 0] },
  cellphone2: { p: [0, 0.02, 0.0], r: [0, Math.PI, 0] },
  handset: { p: [0, 0.0, 0], r: [0, Math.PI / 2, Math.PI / 2] },
  cash: { p: [0, -0.01, 0.03], r: [Math.PI / 2, 0, 0] },
  payStub: { p: [0, -0.02, 0.06], r: [-0.3, 0, 0] },
  magnifier: { p: [0, 0.1, 0.02], r: [0, 0, 0] },
  lemonHalf: { p: [0, -0.02, 0.03], r: [Math.PI, 0, 0] },
  lemon: { p: [0, -0.02, 0.03], r: [0, 0, 0] },
  cuffs: { p: [0, -0.06, 0.02], r: [0, 0, 0] },
  item: { p: [0, -0.02, 0.07], r: [0.2, 0, 0] },
  bag: { p: [0, 0.0, 0.02], r: [0, 0, 0] },
  moneyBag: { p: [0, -0.32, 0], r: [0, 0, 0] },
  placard1: { p: [0.18, -0.05, 0.1], r: [0, 0, 0] }, placard2: { p: [0.18, -0.05, 0.1], r: [0, 0, 0] }, placard3: { p: [0.18, -0.05, 0.1], r: [0, 0, 0] },
  placard4: { p: [0.18, -0.05, 0.1], r: [0, 0, 0] }, placard5: { p: [0.18, -0.05, 0.1], r: [0, 0, 0] },
};

// CCTV -> TV render target
const rt = new THREE.WebGLRenderTarget(540, 400, { samples: 4 });
rt.texture.colorSpace = THREE.SRGBColorSpace;
const tvMat = new THREE.ShaderMaterial({
  uniforms: { map: { value: rt.texture }, lower: { value: null }, t: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader: `uniform sampler2D map; uniform sampler2D lower; uniform float t; varying vec2 vUv;
    void main(){
      vec2 uv = vUv; vec2 c = uv - 0.5; uv = 0.5 + c * (1.0 + 0.06 * dot(c, c));
      vec3 col = texture2D(map, uv).rgb;
      float g = dot(col, vec3(0.3, 0.59, 0.11)); col = mix(col, vec3(g) * vec3(0.92, 1.0, 0.95), 0.75);
      col *= 0.85 + 0.15 * sin(uv.y * 400.0 + t * 30.0);
      col += (fract(sin(dot(uv * 900.0 + t, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.08;
      vec4 lo = texture2D(lower, vUv); col = mix(col, lo.rgb, lo.a);
      col *= smoothstep(0.75, 0.35, length(c));
      gl_FragColor = vec4(col * 1.25, 1.0);
    }`,
  toneMapped: false,
});
tvMat.uniforms.lower.value = OV.lowerThirdTexture(THREE);
SET.living.tv.screen.material = tvMat;
const cctvCam = new THREE.PerspectiveCamera(48, 540 / 400, 0.05, 80);

// ---------------- timeline ----------------
let TL = null, SHOTS = [], EVENTS = [];
function setup(tl) {
  TL = tl; window.TL = tl;
  SHOTS = buildShots(tl);
  EVENTS = collectEvents(SHOTS, tl);
  OV.init(tl, SHOTS);
}
function collectEvents(shots, tl) {
  const ev = [];
  for (const s of shots) for (const e of s.sfx || []) ev.push({ t: +(s.start + e[0]).toFixed(3), type: e[1], gain: e[2] ?? 1 });
  // music cues: silences and swells declared by shots
  for (const s of shots) for (const m of s.music || []) ev.push({ t: +(s.start + m[0]).toFixed(3), type: "music:" + m[1], dur: m[2] || 0 });
  return ev.sort((a, b) => a.t - b.t);
}
function shotAt(t) {
  let s = SHOTS[0];
  for (const x of SHOTS) if (t >= x.start) s = x;
  return s;
}

// keyframed value: v can be a constant or [[t, value], ...] (t local). Returns {a, b, u} for blending.
function keyed(v, lt, blend = 0.22) {
  if (!Array.isArray(v) || !Array.isArray(v[0])) return { a: v, b: v, u: 1 };
  let i = 0;
  for (let k = 0; k < v.length; k++) if (lt >= v[k][0]) i = k;
  const prev = i > 0 ? v[i - 1][1] : v[i][1];
  return { a: prev, b: v[i][1], u: i === 0 ? 1 : smooth((lt - v[i][0]) / blend) };
}
function poseOf(spec, lt) {
  const k = keyed(spec.pose || "idle", lt, spec.poseBlend || 0.22);
  const A = typeof k.a === "string" ? POSES[k.a] : k.a, B = typeof k.b === "string" ? POSES[k.b] : k.b;
  if (!A || !B) throw new Error("unknown pose " + JSON.stringify(spec.pose));
  if (k.u >= 1) return B;
  const r = JSON.parse(JSON.stringify(B));
  const bl = (x, y) => { for (const q in x) if (typeof x[q] === "number") x[q] = lerp(x[q], y[q], k.u); };
  r.sp = [lerp(A.sp[0], B.sp[0], k.u), lerp(A.sp[1], B.sp[1], k.u)];
  r.hd = A.hd.map((v, i) => lerp(v, B.hd[i], k.u));
  for (const s of ["L", "R", "LL", "RL"]) { r[s] = { ...A[s] }; bl(r[s], B[s]); }
  r.y = lerp(A.y, B.y, k.u);
  return r;
}

function hideAll() {
  for (const s of Object.values(SET)) s.group.visible = false;
  for (const a of Object.values(ACT)) a.group.visible = false;
  for (const [k, p] of Object.entries(PROPS)) {
    if (k === "handset") continue;
    p.g.visible = false;
  }
  // return the handset to its cradle
  const hs = PROPS.handset;
  if (hs.g.parent !== hs.home) { hs.home.add(hs.g); }
  hs.g.position.copy(hs.homePos); hs.g.rotation.copy(hs.homeRot); hs.g.visible = true;
}

function placeActors(shot, lt, t) {
  const env = TL.voice_env[Math.min(TL.voice_env.length - 1, Math.round(t * TL.fps))] || 0;
  for (const spec of shot.actors || []) {
    const a = actor(spec.c);
    a.group.visible = true;
    let pos = spec.p || [0, 0, 0];
    let walk = null;
    if (spec.walk) {
      const w = spec.walk, u = clamp((lt - (w.t0 || 0)) / ((w.t1 || 1) - (w.t0 || 0)));
      const ue = w.ease === "out" ? easeOut(u) : u;
      pos = lerp3(w.from, w.to, ue);
      const moving = u > 0 && u < 1;
      walk = { phase: lt * (w.cadence || 9), amt: moving ? 1 : 0 };
    }
    const off = typeof spec.offset === "function" ? spec.offset(lt) : [0, 0, 0];
    a.group.position.set(pos[0] + off[0], pos[1] + off[1], pos[2] + off[2]);
    a.group.rotation.set(0, typeof spec.r === "function" ? spec.r(lt) : spec.r || 0, spec.tilt || 0);
    a.group.scale.setScalar(spec.s || 1);
    const ek = keyed(spec.emo || "neutral", lt, 0.18);
    const look = typeof spec.look === "function" ? spec.look(lt) : keyed(spec.look || [0, 0], lt, 0.3);
    const lk = Array.isArray(look) ? look : [lerp(look.a[0], look.b[0], look.u), lerp(look.a[1], look.b[1], look.u)];
    const at = spec.time === "loop" ? t - TL.duration : t;
    a.update({ t: at, pose: poseOf(spec, lt), emo: ek.a, emo2: ek.b, emoMix: ek.u, seed: spec.seed || 1,
      talk: spec.talk ? (typeof spec.talk === "function" ? spec.talk(lt) : env) : 0, look: lk, eyeLook: spec.eye || [0, 0], walk });
    if (spec.opacity != null) {
      const o = typeof spec.opacity === "function" ? spec.opacity(lt) : spec.opacity;
      a.group.traverse((m) => { if (m.isMesh && m.material.transparent) { m.material.opacity = o; m.material.depthWrite = o > 0.95; } });
    }
    // hand-held props
    for (const side of ["L", "R"]) {
      const k = spec.hold && spec.hold[side];
      if (!k) continue;
      const pr = PROPS[k];
      const grip = a.arms[side].grip;
      if (pr.g.parent !== grip) grip.add(pr.g);
      const gp = GRIP[k] || { p: [0, 0, 0], r: [0, 0, 0] };
      pr.g.position.set(...gp.p); pr.g.rotation.set(...gp.r);
      pr.g.visible = true;
    }
  }
}

function placeProps(shot, lt, t) {
  for (const spec of shot.props || []) {
    const pr = PROPS[spec.k];
    if (pr.g.parent !== scene && spec.k !== "handset") scene.add(pr.g);
    pr.g.visible = true;
    const p = typeof spec.p === "function" ? spec.p(lt) : spec.p || [0, 0, 0];
    const r = typeof spec.r === "function" ? spec.r(lt) : spec.r || [0, 0, 0];
    pr.g.position.set(...p);
    pr.g.rotation.set(...(Array.isArray(r) ? r : [0, r, 0]));
    pr.g.scale.setScalar(spec.s || 1);
    if (pr.obj.update) pr.obj.update(spec.time != null ? (typeof spec.time === "function" ? spec.time(lt) : lt - spec.time) : t, spec.extra || 1);
    if (spec.fn) spec.fn(lt, pr.obj, pr.g);
  }
}

function applyCamera(cam, shot, lt, t) {
  const c = shot.cam;
  const dur = shot.end - shot.start;
  const ease = c.ease === "linear" ? (u) => u : c.ease === "out" ? easeOut : easeInOut;
  let u = ease(clamp(lt / (c.dur || dur)));
  let pos, look;
  if (c.orbit) {
    const o = c.orbit, a = lerp(o.a0, o.a1, u);
    pos = [o.c[0] + Math.sin(a) * o.r, lerp(o.h0, o.h1 ?? o.h0, u), o.c[2] + Math.cos(a) * o.r];
    look = o.look || o.c;
  } else {
    pos = c.p2 ? lerp3(c.p, c.p2, u) : c.p;
    look = c.l2 ? lerp3(c.l, c.l2, u) : c.l;
  }
  let fov = c.fov2 ? lerp(c.fov || 34, c.fov2, u) : c.fov || 34;
  // emphasis punch-ins on highlighted words
  if (!c.noPunch) for (const s of TL.segments) for (const w of s.words) if (w.style && t >= w.start && t < w.start + 0.3) fov *= 1 - 0.045 * decay(t - w.start, 0.3);
  // handheld drift + impact shake
  const hh = c.hand ?? 0.006;
  let shake = 0;
  for (const e of EVENTS) if (e.type === "impact" || e.type === "boom" || e.type === "splash") shake += 0.02 * decay(t - e.t, 0.35);
  const sx = noise1(t * 0.9, 1) * hh + Math.sin(t * 67) * shake, sy = noise1(t * 0.8, 5) * hh + Math.cos(t * 59) * shake;
  cam.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  cam.fov = fov; cam.updateProjectionMatrix();
  cam.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);
  if (c.roll) cam.rotation.z += typeof c.roll === "function" ? c.roll(lt) : c.roll;
}

function stage(shot, t) {
  let lt = t - shot.start;
  if (shot.freezeAt != null && lt > shot.freezeAt) lt = shot.freezeAt;
  const tEff = shot.start + lt;
  hideAll();
  const set = SET[shot.set];
  set.group.visible = true;
  set.update(shot.setTime === "loop" ? tEff - TL.duration : tEff);
  scene.background = set.bg;
  scene.environmentIntensity = set.envIntensity;
  renderer.toneMappingExposure = (set.exposure || 1) * (shot.exposure || 1);
  placeActors(shot, lt, tEff);
  placeProps(shot, lt, tEff);
  if (shot.fn) shot.fn(lt, { ACT, PROPS, SET, scene });
  return lt;
}

function renderFrame(n) {
  const t = n / TL.fps;
  const shot = shotAt(t);
  // CCTV feed for the TV (rendered first from its own mini-shot)
  if (shot.tv) {
    const sub = { ...shot.tv, start: shot.start, end: shot.end };
    stage(sub, t);
    applyCamera(cctvCam, sub, t - shot.start, t);
    renderer.setRenderTarget(rt); renderer.render(scene, cctvCam); renderer.setRenderTarget(null);
    tvMat.uniforms.t.value = t;
  }
  const lt = stage(shot, t);
  applyCamera(camera, shot, lt, t);
  canvas.style.filter = shot.filter ? (typeof shot.filter === "function" ? shot.filter(lt) : shot.filter) : "none";
  renderer.render(scene, camera);
  OV.draw(t, shot, lt, { project, EVENTS, PROPS, ACT });
}

function project(obj, local = [0, 0, 0]) {
  const v = new THREE.Vector3(...local);
  obj.updateWorldMatrix(true, false);
  v.applyMatrix4(obj.matrixWorld).project(camera);
  return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z];
}

window.setup = setup;
window.renderFrame = renderFrame;
window.showCaptions = (on) => OV.showCaptions(on);
window.getEvents = () => EVENTS;
window.getShots = () => SHOTS.map((s) => ({ name: s.name, start: s.start, end: s.end, set: s.set }));
window.__ready = true;
