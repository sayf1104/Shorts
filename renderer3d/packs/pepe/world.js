// =====================================================================
//  PEPE PARCHE — decor: de woonkamer van Pepe (bank in het midden op x=0, z≈-0.2).
//  Fel speelgoedpalet. Door het raam (links achter) zie je het roze huis van de buren.
//  Gags per video via script.json -> "gag" (hier: "fan_remote").
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh } from "../../characters3d.js";

const P = {
  wall: 0xffd6b0, wallSide: 0xf5c49a, trim: 0xfff4e6, ceiling: 0xfff4e6, floor: [0xc98b55, 0xb97a46], rug: 0xe76f51, rug2: 0xf4a261,
  sofa: 0x2a9d8f, sofaDark: 0x1f7a6f, wood: 0x9c6b3f, woodDark: 0x6e4527, glass: 0xbfe6ff, plant: 0x4caf50, pot: 0xe9c46a,
  skyTop: "#7cc8f0", skyBot: "#d8f1ff", neighbor: 0xf4a6c6, neighborRoof: 0x6d5aa8,
};
const rb = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, r);
export const ROOM = { backZ: -3, ceilY: 3.1, win: { x: -0.95, y: 1.72, w: 1.0, h: 0.9 }, fan: { x: 0, y: 2.72, z: 1.9 } };

function skyTexture() {
  const c = document.createElement("canvas"); c.width = 4; c.height = 256;
  const g = c.getContext("2d"), grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, P.skyTop); grd.addColorStop(1, P.skyBot);
  g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// achterwand met een gat voor het raam (4 blokken eromheen)
function backWall(scene) {
  const { backZ: z, ceilY, win } = ROOM, m = mat(P.wall, { roughness: 0.9 });
  const L = -4.5, R = 4.5, x0 = win.x - win.w / 2, x1 = win.x + win.w / 2, y0 = win.y - win.h / 2, y1 = win.y + win.h / 2;
  const box = (a, b, c, d) => scene.add(mesh(new THREE.BoxGeometry(b - a, d - c, 0.2), m, [(a + b) / 2, (c + d) / 2, z - 0.1]));
  box(L, x0, 0, ceilY); box(x1, R, 0, ceilY); box(x0, x1, 0, y0); box(x0, x1, y1, ceilY);
  // plint en lijst
  scene.add(mesh(new THREE.BoxGeometry(9, 0.14, 0.05), mat(P.trim), [0, 0.07, z + 0.02]));
  scene.add(mesh(new THREE.BoxGeometry(9, 0.1, 0.08), mat(P.trim), [0, ceilY - 0.05, z + 0.03]));
  // raamkozijn
  const fr = mat(P.trim, { roughness: 0.5 }), t = 0.08;
  scene.add(mesh(rb(win.w + 0.2, t, 0.14, 0.02), fr, [win.x, y1 + t / 2, z + 0.03]));
  scene.add(mesh(rb(win.w + 0.34, t * 1.3, 0.22, 0.02), fr, [win.x, y0 - t / 2, z + 0.06]));
  for (const x of [x0 - t / 2, x1 + t / 2]) scene.add(mesh(rb(t, win.h + 0.16, 0.14, 0.02), fr, [x, win.y, z + 0.03]));
  // gordijnen
  for (const s of [-1, 1]) scene.add(mesh(rb(0.32, win.h + 0.7, 0.08, 0.04), mat(0x8e5ea2, { roughness: 0.95 }), [win.x + s * (win.w / 2 + 0.3), win.y - 0.15, z + 0.12]));
  scene.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, win.w + 1.1, 10), mat(P.woodDark), [win.x, y1 + 0.3, z + 0.14], [1, 1, 1], [0, 0, Math.PI / 2]));
}

// buitenkant: lucht, gras, het roze huis van de buurman (met raam)
function outside(scene) {
  const sky = mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ map: skyTexture() }), [0, 6, -16]);
  sky.castShadow = sky.receiveShadow = false; scene.add(sky);
  scene.add(mesh(new THREE.PlaneGeometry(40, 14), mat(0x7cc35a, { roughness: 1 }), [0, -0.3, -9], [1, 1, 1], [-Math.PI / 2, 0, 0]));
  const h = new THREE.Group(); h.position.set(-2.4, 0, -9); scene.add(h);
  h.add(mesh(rb(3.2, 2.8, 2.4, 0.08), mat(P.neighbor, { roughness: 0.85 }), [0, 1.4, 0]));
  h.add(mesh(new THREE.ConeGeometry(2.5, 1.6, 4), mat(P.neighborRoof, { roughness: 0.7 }), [0, 3.6, 0], [1, 1, 0.8], [0, Math.PI / 4, 0]));
  h.add(mesh(rb(0.9, 0.8, 0.06, 0.03), mat(P.glass, { emissive: 0x335577, emissiveIntensity: 0.25 }), [0.6, 1.75, 1.22]));
  h.add(mesh(rb(0.6, 1.2, 0.06, 0.03), mat(0x6e4527), [-0.7, 0.6, 1.22]));
  for (const [x, z, s] of [[1.6, -7, 1], [3.2, -10, 1.3], [-5, -8, 1.1]]) {
    scene.add(mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.2, 10), mat(0x7a4e2d), [x, 0.6, z]));
    scene.add(mesh(new THREE.SphereGeometry(0.7 * s, 20, 14), mat(0x5fa84a, { roughness: 0.9 }), [x, 1.6 * s, z]));
  }
}

function sofa() {
  const g = new THREE.Group(); g.position.set(0, 0, -0.2);
  const m = mat(P.sofa, { roughness: 0.8 }), d = mat(P.sofaDark, { roughness: 0.85 });
  g.add(mesh(rb(2.5, 0.28, 1.0, 0.08), d, [0, 0.2, -0.05]));
  for (const x of [-0.58, 0.58]) g.add(mesh(rb(1.12, 0.17, 0.82, 0.08), m, [x, 0.4, 0.02]));
  g.add(mesh(rb(2.5, 0.75, 0.26, 0.1), m, [0, 0.72, -0.44]));
  for (const x of [-0.58, 0.58]) g.add(mesh(rb(1.08, 0.5, 0.18, 0.09), m, [x, 0.72, -0.27], [1, 1, 1], [-0.12, 0, 0]));
  for (const s of [-1, 1]) g.add(mesh(rb(0.26, 0.62, 1.04, 0.1), m, [s * 1.2, 0.36, -0.03]));
  for (const [x, z] of [[-1.1, 0.35], [1.1, 0.35], [-1.1, -0.45], [1.1, -0.45]]) g.add(mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.08, 10), mat(P.woodDark), [x, 0.04, z]));
  // kussen met patroon
  g.add(mesh(rb(0.38, 0.36, 0.12, 0.07), mat(0xffd166, { roughness: 0.9 }), [0.95, 0.66, -0.2], [1, 1, 1], [-0.2, -0.3, 0.15]));
  return g;
}

function coffeeTable() {
  const g = new THREE.Group(); g.position.set(0, 0, 1.15);
  g.add(mesh(rb(1.2, 0.07, 0.6, 0.03), mat(P.wood, { roughness: 0.6 }), [0, 0.4, 0]));
  for (const [x, z] of [[-0.5, -0.22], [0.5, -0.22], [-0.5, 0.22], [0.5, 0.22]]) g.add(mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.38, 10), mat(P.woodDark), [x, 0.19, z]));
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 18), mat(0xffffff, { roughness: 0.3 }), [0.3, 0.49, 0.05]));          // mok
  g.add(mesh(new THREE.TorusGeometry(0.03, 0.01, 8, 16), mat(0xffffff), [0.36, 0.49, 0.05], [1, 1, 1], [0, 0, 0]));
  g.add(mesh(rb(0.3, 0.03, 0.22, 0.01), mat(0xe63946), [-0.25, 0.45, 0], [1, 1, 1], [0, 0.3, 0]));                           // tijdschrift
  return g;
}

function decor(scene) {
  const z = ROOM.backZ;
  // schilderijen rechts: een rol ducttape "als kunst" en een zonnetje
  const frame = (x, y, w, h, inner) => {
    scene.add(mesh(rb(w, h, 0.05, 0.02), mat(P.woodDark), [x, y, z + 0.03]));
    scene.add(mesh(new THREE.BoxGeometry(w - 0.1, h - 0.1, 0.02), mat(0xfdf6e3), [x, y, z + 0.06]));
    inner(x, y);
  };
  frame(1.15, 2.05, 0.75, 0.6, (x, y) => scene.add(mesh(new THREE.TorusGeometry(0.13, 0.07, 14, 32), mat(0xb9c2cc, { metalness: 0.5, roughness: 0.35 }), [x, y, z + 0.1])));
  frame(2.05, 1.75, 0.5, 0.65, (x, y) => scene.add(mesh(new THREE.CircleGeometry(0.13, 24), mat(0xffb703), [x, y + 0.05, z + 0.08])));
  // staande lamp links, plant rechts
  const lx = -2.3;
  scene.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 24), mat(0x333333), [lx, 0.02, -1.8]));
  scene.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.7, 10), mat(0x333333, { metalness: 0.5 }), [lx, 0.87, -1.8]));
  scene.add(mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.36, 24, 1, true), mat(0xfff1c9, { emissive: 0xffd27a, emissiveIntensity: 0.5, side: THREE.DoubleSide }), [lx, 1.8, -1.8]));
  scene.add(mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 20), mat(P.pot, { roughness: 0.6 }), [2.35, 0.18, -1.9]));
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9;
    scene.add(mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(k % 2 ? P.plant : 0x3d8b40, { roughness: 0.8 }), [2.35 + Math.sin(a) * 0.18, 0.55 + (k % 3) * 0.16, -1.9 + Math.cos(a) * 0.14], [0.7, 1.3, 0.7]));
  }
  // vloerkleed
  scene.add(mesh(new THREE.CircleGeometry(1.9, 48), mat(P.rug, { roughness: 1 }), [0, 0.008, 0.7], [1.2, 1, 1], [-Math.PI / 2, 0, 0]));
  scene.add(mesh(new THREE.RingGeometry(1.35, 1.55, 48), mat(P.rug2, { roughness: 1 }), [0, 0.012, 0.7], [1.2, 1, 1], [-Math.PI / 2, 0, 0]));
}

// ---------- ventilator + afstandsbediening (gag "fan_remote") ----------
const fanParts = {};
function ceilingFan(scene) {
  const { x, y, z } = ROOM.fan;
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const metal = mat(0xf0e6d2, { metalness: 0.3, roughness: 0.35 });
  g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, ROOM.ceilY - y, 10), metal, [0, (ROOM.ceilY - y) / 2, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 24), metal, [0, ROOM.ceilY - y - 0.02, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 28), metal, [0, 0, 0]));
  g.add(mesh(new THREE.SphereGeometry(0.14, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0xfff6d8, { emissive: 0xffe2a0, emissiveIntensity: 0.35 }), [0, -0.08, 0]));
  const rotor = new THREE.Group(); rotor.position.y = -0.04; g.add(rotor);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const blade = new THREE.Group(); blade.rotation.y = a; rotor.add(blade);
    blade.add(mesh(rb(0.62, 0.025, 0.17, 0.012), mat(P.wood, { roughness: 0.55 }), [0.5, 0, 0], [1, 1, 1], [0.12, 0, 0]));
    blade.add(mesh(new THREE.BoxGeometry(0.18, 0.02, 0.04), metal, [0.16, 0.01, 0]));
  }
  // bewegingsonscherpte bij hoge snelheid
  const blur = mesh(new THREE.CircleGeometry(0.82, 48), new THREE.MeshBasicMaterial({ color: P.wood, transparent: true, opacity: 0, depthWrite: false }), [0, -0.05, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  blur.castShadow = false; g.add(blur);
  Object.assign(fanParts, { g, rotor, blur });
}

function remoteControl() {
  const g = new THREE.Group();
  g.add(mesh(rb(0.09, 0.035, 0.26, 0.016), mat(0x222831, { roughness: 0.4 }), [0, 0, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 14), mat(0xe63946, { roughness: 0.3, emissive: 0x550000 }), [0, 0.022, -0.085]));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++)
    g.add(mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 10), mat(r === 0 ? 0x4cc9f0 : 0xdddddd, { roughness: 0.4 }), [(c - 0.5) * 0.04, 0.021, -0.01 + r * 0.04]));
  return g;
}

let remote, string, glass, shards = [], fallingShards = [], plan = null;
const UP = new THREE.Vector3(0, 1, 0);

function buildGag(scene) {
  ceilingFan(scene);
  remote = remoteControl(); remote.scale.setScalar(1.8); scene.add(remote);
  string = mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6), mat(0xf5f5f5, { roughness: 0.9 }));
  string.castShadow = false; scene.add(string);
  const { win, backZ } = ROOM;
  glass = mesh(new THREE.PlaneGeometry(win.w, win.h), new THREE.MeshStandardMaterial({ color: P.glass, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1 }), [win.x, win.y, backZ - 0.05]);
  glass.castShadow = false; scene.add(glass);
  // kapot raam: scherpe randen langs het kozijn
  const sm = new THREE.MeshStandardMaterial({ color: P.glass, transparent: true, opacity: 0.55, roughness: 0.05, side: THREE.DoubleSide });
  const edge = [];
  for (let k = 0; k < 14; k++) {
    const u = k / 14;
    edge.push(u < 0.25 ? [-0.5 + u * 4, 0.5] : u < 0.5 ? [0.5, 0.5 - (u - 0.25) * 4] : u < 0.75 ? [0.5 - (u - 0.5) * 4, -0.5] : [-0.5, -0.5 + (u - 0.75) * 4]);
  }
  edge.forEach(([ex, ey], k) => {
    const sh = new THREE.Shape();
    const len = 0.18 + ((k * 37) % 7) * 0.05;
    sh.moveTo(-0.09, 0); sh.lineTo(0.09, 0); sh.lineTo(((k * 13) % 5 - 2) * 0.02, -len); sh.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), sm);
    m.position.set(win.x + ex * win.w, win.y + ey * win.h, backZ - 0.04);
    m.rotation.z = Math.atan2(-ey, -ex) + Math.PI / 2;   // punt naar het midden
    m.visible = false; scene.add(m); shards.push(m);
  });
  for (let k = 0; k < 10; k++) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0.06); sh.lineTo(0.05, -0.04); sh.lineTo(-0.04, -0.03); sh.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), sm);
    m.userData.v = new THREE.Vector3(Math.sin(k * 2.1) * 1.2, 1 + (k % 3) * 0.6, 1.2 + (k % 4) * 0.4);
    m.visible = false; scene.add(m); fallingShards.push(m);
  }
}

// tijdstippen uit de tijdlijn: vastknopen (scène "fan":"attach"), max (scène "fan":"max"), breuk (event "crash")
function makePlan(tl) {
  const kw0 = (sc) => { const w = sc.words.find((x) => x.kw); return w ? w.start : sc.speech_start; };
  const att = tl.scenes.find((s) => s.fan === "attach"), mx = tl.scenes.find((s) => s.fan === "max");
  const crash = tl.events.find((e) => e.type === "crash");
  const p = { attach: att ? kw0(att) : Infinity, max: mx ? kw0(mx) : Infinity, crash: crash ? crash.t : Infinity, flight: 0.42 };
  p.snap = p.crash - p.flight;
  // hoeksnelheid integreren (rad/s): langzaam = één rondje per 3 s ("pasa cada tres segundos")
  const w0 = (2 * Math.PI) / 3, dt = 1 / 240;
  const omega = (t) => (t < p.attach ? 0 : Math.min(1, (t - p.attach) / 0.6) * w0 + (t < p.max ? 0 : Math.min(1, ((t - p.max) / 1.0) ** 2) * 13));
  p.omega = omega;
  p.phi = []; let acc = 0;
  for (let t = 0; t <= tl.duration + 1; t += dt) { p.phi.push(acc); acc += omega(t) * dt; }
  p.phiAt = (t) => p.phi[Math.max(0, Math.min(p.phi.length - 1, Math.round(t / dt)))];
  return p;
}

const L = 1.45, RB = 0.78;
function hangPoint(t) {
  const { x, y, z } = ROOM.fan, w = plan.omega(t), phi = plan.phiAt(t) + 2.2;
  let r = RB + 0.6, th = 0;
  for (let k = 0; k < 4; k++) { th = Math.min(1.35, Math.atan((w * w * r) / 9.8)); r = RB + L * Math.sin(th); }
  const tip = new THREE.Vector3(x + Math.cos(phi) * RB, y - 0.05, z + Math.sin(phi) * RB);
  const pt = new THREE.Vector3(x + Math.cos(phi) * r, y - 0.05 - L * Math.cos(th), z + Math.sin(phi) * r);
  return { tip, pt, phi, w };
}

function setString(a, b) {
  const d = b.clone().sub(a), len = d.length();
  string.position.copy(a).addScaledVector(d, 0.5);
  string.quaternion.setFromUnitVectors(UP, d.normalize());
  string.scale.set(1, len, 1);
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(0xffd6b0);
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0xb98a5f, 1.5);
  const key = new THREE.DirectionalLight(0xfff0d6, 2.4);
  key.position.set(3.5, 7, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3, near: 1, far: 25 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  const fill = new THREE.DirectionalLight(0xcfe6ff, 0.55); fill.position.set(-4, 3, 5);
  const lamp = new THREE.PointLight(0xffc77a, 6, 6, 1.6); lamp.position.set(-2.3, 1.8, -1.6);
  scene.add(hemi, key, fill, lamp);

  const { backZ, ceilY } = ROOM;
  // houten vloer in planken
  for (let k = 0; k < 18; k++) scene.add(mesh(new THREE.BoxGeometry(0.5, 0.04, 14), mat(P.floor[k % 2], { roughness: 0.7 }), [-4.25 + k * 0.5, -0.02, backZ + 7]));
  backWall(scene);
  for (const s of [-1, 1]) scene.add(mesh(new THREE.BoxGeometry(0.2, ceilY, 14), mat(P.wallSide, { roughness: 0.9 }), [s * 4.5, ceilY / 2, backZ + 7]));
  scene.add(mesh(new THREE.BoxGeometry(9.2, 0.1, 14), mat(P.ceiling, { roughness: 0.9 }), [0, ceilY + 0.05, backZ + 7]));
  outside(scene);
  scene.add(sofa(), coffeeTable());
  decor(scene);
  buildGag(scene);
}

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const easeOutBack = (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };

export function updateWorld({ t, tl }) {
  if (!plan) plan = makePlan(tl);
  const gag = tl.gag === "fan_remote";
  const rot = plan.phiAt(t);
  fanParts.rotor.rotation.y = -rot;
  const w = plan.omega(t);
  fanParts.blur.material.opacity = clamp((w - 4) / 10, 0, 0.55);
  string.visible = false; remote.visible = gag;
  glass.visible = true; shards.forEach((s) => (s.visible = false)); fallingShards.forEach((s) => (s.visible = false));
  if (!gag) return;
  if (t < plan.attach) {
    // kwijt... maar hij ligt gewoon naast hem op de bank (kijkers zien het meteen)
    remote.position.set(-0.62, 0.52, 0.02); remote.rotation.set(0, 0.5, 0.05); remote.scale.setScalar(1.8);
  } else if (t < plan.snap) {
    const { tip, pt, phi } = hangPoint(t);
    const pop = 1.8 * easeOutBack(clamp((t - plan.attach) / 0.3, 0, 1));
    remote.position.copy(pt); remote.rotation.set(0, -phi, 0.3 * Math.sin(t * 3)); remote.scale.setScalar(Math.max(0.01, pop));
    string.visible = true; setString(tip, pt.clone().add(new THREE.Vector3(0, 0.03, 0)));
  } else {
    // touwtje knapt: in een boog door het raam, richting de buren
    const s0 = hangPoint(plan.snap), u = (t - plan.snap) / plan.flight;
    const tan = new THREE.Vector3(-Math.sin(s0.phi), 0, Math.cos(s0.phi)).multiplyScalar(-1);
    const { win, backZ } = ROOM;
    const A = s0.pt, C = A.clone().addScaledVector(tan, 1.4).add(new THREE.Vector3(0, 0.9, 0)), B = new THREE.Vector3(win.x, win.y, backZ);
    let pos;
    if (u <= 1) {
      pos = A.clone().multiplyScalar((1 - u) ** 2).addScaledVector(C, 2 * u * (1 - u)).addScaledVector(B, u * u);
    } else {
      const far = new THREE.Vector3(-1.8, 1.75, -7.8);   // het raam van de buurman
      pos = B.clone().lerp(far, clamp((u - 1) / 1.5, 0, 1));
    }
    remote.position.copy(pos); remote.rotation.set(t * 25, t * 17, 0); remote.scale.setScalar(1.8);
    remote.visible = u < 2.6;
    if (t >= plan.crash) {
      glass.visible = false;
      shards.forEach((s) => (s.visible = true));
      const d = t - plan.crash;
      if (d < 1.2) fallingShards.forEach((m, k) => {
        m.visible = true;
        const v = m.userData.v;
        m.position.set(win.x + v.x * d * 0.6, win.y + v.y * d - 4.9 * d * d, backZ + v.z * d);
        m.rotation.set(d * 9 + k, d * 7, d * 5);
        if (m.position.y < 0.02) m.visible = false;
      });
    }
  }
}

export const SET_PROPS = {};
