// =====================================================================
//  PEPE PARCHE — decor: de woonkamer van Pepe (bank in het midden op x=0, z≈-0.2).
//  Fel speelgoedpalet. Door het raam (links achter) zie je het roze huis van de buren.
//  Gags per video via script.json -> "gag" (hier: "fan_remote").
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh } from "../../characters3d.js";
import { buildPueblo, updatePueblo, setPuebloDusk } from "./pueblo.js";
import { buildCampo, updateCampo } from "./campo.js";
import { buildStory, updateStory, storyCamera, storyOverlay } from "./story.js";
import { buildProps, updateProps, focusProp, propsOverlay } from "./props.js";
import { buildClub, updateClub, clubCamera, clubLights } from "./club.js";
import { updateHair } from "./hair.js";
import { buildUSA, updateUSA, USA_SETS } from "./usa.js";
import { buildFrio, updateFrio } from "./frio.js";
import { kwTime } from "./props.js";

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
  LIGHT.sky = sky.material;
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
  const lampG = new THREE.Group(), plantG = new THREE.Group(); scene.add(lampG, plantG);
  GROUPS.lamp = lampG; GROUPS.plant = plantG;
  lampG.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 24), mat(0x333333), [lx, 0.02, -1.8]));
  lampG.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.7, 10), mat(0x333333, { metalness: 0.5 }), [lx, 0.87, -1.8]));
  lampG.add(mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.36, 24, 1, true), mat(0xfff1c9, { emissive: 0xffd27a, emissiveIntensity: 0.5, side: THREE.DoubleSide }), [lx, 1.8, -1.8]));
  plantG.add(mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 20), mat(P.pot, { roughness: 0.6 }), [2.35, 0.18, -1.9]));
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9;
    plantG.add(mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(k % 2 ? P.plant : 0x3d8b40, { roughness: 0.8 }), [2.35 + Math.sin(a) * 0.18, 0.55 + (k % 3) * 0.16, -1.9 + Math.cos(a) * 0.14], [0.7, 1.3, 0.7]));
  }
  // vloerkleed
  scene.add(mesh(new THREE.CircleGeometry(1.9, 48), mat(P.rug, { roughness: 1 }), [0, 0.008, 0.7], [1.2, 1, 1], [-Math.PI / 2, 0, 0]));
  scene.add(mesh(new THREE.RingGeometry(1.35, 1.55, 48), mat(P.rug2, { roughness: 1 }), [0, 0.012, 0.7], [1.2, 1, 1], [-Math.PI / 2, 0, 0]));
}

// ---------- ventilator + afstandsbediening (gag "fan_remote") ----------
const fanParts = {};
const LIGHT = {};
const GROUPS = {};   // sofa, table, lamp, plant: om in te pakken (gag "plastic")
const SETS = {};     // room (woonkamer) en pueblo (dorpsplein)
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
  Object.assign(LIGHT, { scene, hemi, key, fill, lamp });

  // twee decors op dezelfde plek; per scène zichtbaar via "background": sala | sala_noche | sala_calor | pueblo
  const room = new THREE.Group(); scene.add(room); SETS.room = room;
  const { backZ, ceilY } = ROOM;
  // houten vloer in planken
  for (let k = 0; k < 18; k++) room.add(mesh(new THREE.BoxGeometry(0.5, 0.04, 14), mat(P.floor[k % 2], { roughness: 0.7 }), [-4.25 + k * 0.5, -0.02, backZ + 7]));
  backWall(room);
  for (const s of [-1, 1]) room.add(mesh(new THREE.BoxGeometry(0.2, ceilY, 14), mat(P.wallSide, { roughness: 0.9 }), [s * 4.5, ceilY / 2, backZ + 7]));
  room.add(mesh(new THREE.BoxGeometry(9.2, 0.1, 14), mat(P.ceiling, { roughness: 0.9 }), [0, ceilY + 0.05, backZ + 7]));
  outside(room);
  GROUPS.sofa = sofa(); GROUPS.table = coffeeTable();
  room.add(GROUPS.sofa, GROUPS.table);
  decor(room);
  buildGag(room);
  buildTin(scene);
  buildPlastic(room);
  SETS.pueblo = buildPueblo(); scene.add(SETS.pueblo);
  SETS.club = buildClub(); scene.add(SETS.club);
  SETS.campo = buildCampo(); scene.add(SETS.campo);
  buildUSA(scene);
  buildFrio(scene);   // usa_nieve + jassen + ijsblok ("Mexico vs USA")   // escuela | aeropuerto | diner ("Pepe Learns English")
  buildStory(scene);
  buildProps(scene);
}

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const easeOutBack = (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };

export function updateWorld({ t, sc, tl, models }) {
  if (!plan) plan = makePlan(tl);
  const dusk = sc.background === "pueblo_tarde", outdoor = sc.background === "pueblo" || dusk;
  const club = sc.background === "club", campo = sc.background === "campo";
  const usa = USA_SETS.includes(sc.background) || sc.background === "usa_nieve";
  SETS.room.visible = !outdoor && !club && !campo && !usa; SETS.pueblo.visible = outdoor; SETS.club.visible = club; SETS.campo.visible = campo;
  applyNight(sc);
  updateUSA(t, sc, LIGHT, kwTime);
  updateFrio(t, sc, LIGHT, models, kwTime);   // Mexico vs USA: sneeuwtuin + jassen
  if (outdoor) {   // zonnig dorpsplein (of in de schemering: warm laag licht, paarse lucht)
    const L = LIGHT;
    L.hemi.intensity = dusk ? 0.9 : 1.35; L.hemi.color.set(dusk ? 0xc9a0d8 : 0xdff1ff);
    L.key.intensity = dusk ? 2.0 : 2.8; L.key.color.set(dusk ? 0xffa060 : 0xfff1dc);
    L.fill.intensity = dusk ? 0.35 : 0.5; L.lamp.intensity = 0; L.scene.background.set(dusk ? 0x8a5a8a : 0x8fd3f4);
    setPuebloDusk(dusk);
    updatePueblo(t);
  }
  if (campo) {   // bloemenveld: helder zonlicht
    const L = LIGHT;
    L.hemi.intensity = 1.3; L.hemi.color.set(0xe8f6ff); L.key.intensity = 2.6; L.key.color.set(0xfff1dc);
    L.fill.intensity = 0.5; L.lamp.intensity = 0; L.scene.background.set(0x9fd8f5);
    updateCampo(t, sc);
  }
  updateStory(t, sc, tl, models);
  updateProps(t, sc, tl, models);
  updateHair(t, sc, tl, models);
  updateTin(t, sc, models);
  updatePlastic(t, sc, tl, models);
  if (club) { clubLights(LIGHT); updateClub(t, sc, tl, models); remote.visible = false; string.visible = false; return; }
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

// camera van het pack (trend-scènes met "cams"), anders null = automatische shots
export function cameraFor(sc, t, tl, models) { return sc.background === "club" ? clubCamera(sc, t, tl, models) : storyCamera(sc, t, tl, models); }
// schermeffecten van het verhaal (denkwolkje, regenwolkje, wind, stofwolk)
export function overlayFx(o) { return storyOverlay(o) + propsOverlay(o); }

// =====================================================================
//  NACHT ("background": "sala_noche"): donker, blauw maanlicht, alleen de staande lamp aan
// =====================================================================
function applyNight(sc) {
  const night = sc.background === "sala_noche";
  const L = LIGHT;
  if (sc.background === "sala_calor") {   // hittegolf: fel oranje zonlicht, alles warm
    L.hemi.intensity = 1.6; L.hemi.color.set(0xffd2a0);
    L.key.intensity = 3.4; L.key.color.set(0xffa860);
    L.fill.intensity = 0.3; L.lamp.intensity = 0;
    L.sky.color.set(0xffc890); L.scene.background.set(0xffb88a);
    return;
  }
  L.hemi.intensity = night ? 0.14 : 1.5; L.hemi.color.set(night ? 0x6070b0 : 0xfff4e0);
  L.key.intensity = night ? 0.32 : 2.4; L.key.color.set(night ? 0x7f95ff : 0xfff0d6);
  L.fill.intensity = night ? 0.12 : 0.55;
  L.lamp.intensity = night ? 9 : 6;
  L.sky.color.set(night ? 0x1a2150 : 0xffffff);
  L.scene.background.set(night ? 0x141a38 : 0xffd6b0);
}

// =====================================================================
//  HET BLAUWE KOEKJESBLIK (generiek ontwerp, geen merk). Inhoud: "hilos" (naaigerei) of "galletas".
//  Scèneveld "tin": {"contents": "hilos|galletas", "label": true, "open": "kw0|start|slow|true", "dt": 0, "glow": true}
//  Vastgehouden met "hold": {"pepe": "tin"}; Lola eet met "hold": {"lola": "cookie"}.
// =====================================================================
const TIN = {};
function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
const TIN_BLUE = "#1d4f9c";
function lidTexture() {
  return canvasTex(512, 512, (g, w) => {
    g.fillStyle = TIN_BLUE; g.fillRect(0, 0, w, w);
    g.strokeStyle = "#ffffff"; g.fillStyle = "#ffffff"; g.lineWidth = 7;
    g.beginPath(); g.arc(256, 256, 236, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(256, 256, 214, 0, Math.PI * 2); g.lineWidth = 3; g.stroke();
    for (let k = 0; k < 16; k++) {           // krullen langs de rand
      const a = (k / 16) * Math.PI * 2, x = 256 + Math.cos(a) * 180, y = 256 + Math.sin(a) * 180;
      g.lineWidth = 5; g.beginPath(); g.arc(x, y, 18, a, a + Math.PI * 1.5); g.stroke();
      g.beginPath(); g.arc(256 + Math.cos(a + 0.2) * 150, 256 + Math.sin(a + 0.2) * 150, 5, 0, Math.PI * 2); g.fill();
    }
    for (let k = 0; k < 8; k++) {            // rozet in het midden
      g.save(); g.translate(256, 256); g.rotate((k / 8) * Math.PI * 2);
      g.beginPath(); g.ellipse(0, -55, 18, 45, 0, 0, Math.PI * 2); g.lineWidth = 5; g.stroke(); g.restore();
    }
    g.beginPath(); g.arc(256, 256, 22, 0, Math.PI * 2); g.fill();
  });
}
function sideTexture() {
  return canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = TIN_BLUE; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#ffffff"; g.fillStyle = "#ffffff"; g.lineWidth = 5;
    g.fillRect(0, 10, w, 5); g.fillRect(0, h - 15, w, 5);
    for (let x = 32; x < w; x += 64) { g.beginPath(); g.arc(x, h / 2, 16, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(x + 32, h / 2, 4, 0, Math.PI * 2); g.fill(); }
  });
}
function labelTexture() {   // ducttape met stift: "COSTURA"
  return canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = "#c9ced4"; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.18; g.fillStyle = "#ffffff";
    for (let y = 6; y < h; y += 12) g.fillRect(0, y, w, 3);
    g.globalAlpha = 1; g.fillStyle = "#16120e";
    g.font = "118px 'Luckiest Guy', 'Fredoka', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.save(); g.translate(w / 2, h / 2 + 8); g.rotate(-0.04); g.fillText("COSTURA", 0, 0); g.restore();
  });
}

function buildTin(scene) {
  const R = 0.2, Ht = 0.13;
  const tin = new THREE.Group(); tin.visible = false; scene.add(tin);
  const metal = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.35, ...o });
  const gold = mat(0xe0b44c, { metalness: 0.8, roughness: 0.28 });
  const blue = metal({ color: 0x1d4f9c });
  tin.add(mesh(new THREE.CylinderGeometry(R, R, Ht, 64, 1, true), metal({ map: sideTexture(), side: THREE.DoubleSide }), [0, Ht / 2, 0]));
  tin.add(mesh(new THREE.CylinderGeometry(R, R, 0.01, 64), blue, [0, 0.005, 0]));
  tin.add(mesh(new THREE.CylinderGeometry(R * 0.985, R * 0.985, 0.006, 64), mat(0xd8dde3, { metalness: 0.7, roughness: 0.3 }), [0, 0.02, 0]));   // binnenbodem
  tin.add(mesh(new THREE.TorusGeometry(R, 0.008, 8, 64), gold, [0, Ht, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  // deksel scharniert aan de achterkant
  const hinge = new THREE.Group(); hinge.position.set(0, Ht, -R); tin.add(hinge);
  const lid = new THREE.Group(); lid.position.set(0, 0, R); hinge.add(lid);
  lid.add(mesh(new THREE.CylinderGeometry(R + 0.008, R + 0.008, 0.035, 64, 1, true), metal({ color: 0x1d4f9c, side: THREE.DoubleSide }), [0, 0.012, 0]));
  const top = mesh(new THREE.CircleGeometry(R + 0.008, 64), metal({ map: lidTexture() }), [0, 0.03, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  lid.add(top);
  lid.add(mesh(new THREE.CircleGeometry(R + 0.006, 64), mat(0xd8dde3, { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }), [0, -0.004, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  lid.add(mesh(new THREE.TorusGeometry(R + 0.008, 0.009, 8, 64), gold, [0, 0.03, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));

  // inhoud 1: naaigerei (klosjes garen, tomaat-speldenkussen, knopen, meetlint)
  const hilos = new THREE.Group(); hilos.position.y = 0.02; tin.add(hilos);
  const spool = (x, z, col, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0.035, z); g.rotation.set(Math.PI / 2, 0, ry);
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.065, 20), mat(col, { roughness: 0.85 })));
    for (const y of [-0.036, 0.036]) g.add(mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.008, 20), mat(0xe8d2a8, { roughness: 0.7 }), [0, y, 0]));
    hilos.add(g);
  };
  [[-0.09, -0.07, 0xe63946, 0.3], [0.0, -0.11, 0xffd166, -0.2], [0.1, -0.05, 0x2a9d8f, 0.9], [-0.11, 0.05, 0x9b5de5, -0.6], [0.07, 0.09, 0xffffff, 0.2]]
    .forEach(([x, z, c, r]) => spool(x, z, c, r));
  hilos.add(mesh(new THREE.SphereGeometry(0.055, 24, 16), mat(0xd62828, { roughness: 0.6 }), [0.0, 0.05, 0.03], [1, 0.8, 1]));          // tomaat
  hilos.add(mesh(new THREE.ConeGeometry(0.03, 0.02, 6), mat(0x2d6a4f), [0.0, 0.095, 0.03]));
  for (let k = 0; k < 5; k++) {
    const a = k * 1.3;
    hilos.add(mesh(new THREE.SphereGeometry(0.008, 10, 8), mat([0xffd166, 0x4cc9f0, 0xffffff, 0x06d6a0, 0xf72585][k], { roughness: 0.3 }), [Math.cos(a) * 0.04, 0.1, 0.03 + Math.sin(a) * 0.04]));
    hilos.add(mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 6), mat(0xdddddd, { metalness: 0.9, roughness: 0.2 }), [Math.cos(a) * 0.03, 0.08, 0.03 + Math.sin(a) * 0.03], [1, 1, 1], [Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5]));
  }
  for (let k = 0; k < 6; k++) hilos.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 16), mat([0xf4a261, 0x264653, 0xe9c46a, 0xffffff, 0xe76f51, 0x8ecae6][k], { roughness: 0.4 }), [-0.04 + (k % 3) * 0.05, 0.075 + (k % 2) * 0.005, 0.12 - Math.floor(k / 3) * 0.04], [1, 1, 1], [0.2 * k, 0, 0.15]));
  hilos.add(mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 24), mat(0xffd60a, { roughness: 0.5 }), [0.12, 0.03, 0.06], [1, 1, 1], [Math.PI / 2, 0, 0]));

  // inhoud 2: koekjes in papieren cupjes
  const galletas = new THREE.Group(); galletas.position.y = 0.02; tin.add(galletas);
  const cookie = (x, z, kind) => {
    const g = new THREE.Group(); g.position.set(x, 0.035, z);
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.03, 24, 1, true), mat(0xffffff, { roughness: 0.9, side: THREE.DoubleSide })));
    if (kind === 0) {
      g.add(mesh(new THREE.CylinderGeometry(0.043, 0.045, 0.022, 28), mat(0xe2a957, { roughness: 0.75 }), [0, 0.012, 0]));
      for (let k = 0; k < 7; k++) g.add(mesh(new THREE.SphereGeometry(0.004, 6, 4), mat(0xffffff, { roughness: 0.3 }), [Math.cos(k) * 0.025, 0.024, Math.sin(k * 1.7) * 0.025]));
    } else {
      for (const s of [-1, 1]) g.add(mesh(new THREE.TorusGeometry(0.022, 0.009, 10, 24), mat(0xd18f3f, { roughness: 0.7 }), [s * 0.015, 0.02, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
    }
    galletas.add(g);
  };
  [[-0.1, -0.06, 0], [0.0, -0.11, 1], [0.1, -0.06, 0], [-0.1, 0.06, 1], [0.0, 0.0, 0], [0.1, 0.06, 1], [0.0, 0.12, 0]].forEach(([x, z, k]) => cookie(x, z, k));

  // inhoud 3: het aguinaldo (stapeltjes groene biljetten, losse briefjes en muntjes; generiek, geen echt geld)
  const billetes = new THREE.Group(); billetes.position.y = 0.02; tin.add(billetes);
  const bill = mat(0x6dbb63, { roughness: 0.7 }), band = mat(0xf2e6c9, { roughness: 0.7 });
  [[-0.07, -0.06, 0.3, 4], [0.06, -0.07, -0.4, 5], [0.0, 0.05, 0.1, 6], [-0.1, 0.07, -0.9, 3], [0.11, 0.06, 0.8, 4]].forEach(([x, z, ry, n]) => {
    const st = new THREE.Group(); st.position.set(x, 0.005, z); st.rotation.y = ry; billetes.add(st);
    for (let k = 0; k < n; k++) st.add(mesh(new THREE.BoxGeometry(0.13, 0.009, 0.065), bill, [Math.sin(k * 2.1) * 0.004, k * 0.01, Math.cos(k * 1.3) * 0.003]));
    st.add(mesh(new THREE.BoxGeometry(0.025, n * 0.01 + 0.004, 0.068), band, [0, n * 0.005, 0]));
  });
  for (let k = 0; k < 3; k++) billetes.add(mesh(new THREE.BoxGeometry(0.13, 0.004, 0.065), bill, [-0.03 + k * 0.04, 0.08 + k * 0.012, 0.0], [1, 1, 1], [0.5 - k * 0.4, k, 0.3]));
  for (let k = 0; k < 6; k++) billetes.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.005, 18), mat(0xe0b44c, { metalness: 0.85, roughness: 0.25 }), [Math.cos(k * 1.1) * 0.12, 0.03 + (k % 3) * 0.006, Math.sin(k * 1.1) * 0.12], [1, 1, 1], [0.2 * k, 0, 0.1]));

  // etiket van ducttape aan de voorkant (tekst wordt pas getekend als het lettertype geladen is)
  const label = mesh(new THREE.PlaneGeometry(0.27, 0.085), mat(0xc9ced4, { roughness: 0.5, metalness: 0.3 }), [0, 0.07, R + 0.004], [1, 1, 1], [0, 0, -0.04]);
  label.castShadow = false; tin.add(label);
  // schatglans uit het kiertje
  const glow = new THREE.PointLight(0xffc24a, 0, 1.6, 1.5); glow.position.set(0, 0.2, 0.05); tin.add(glow);
  const glowDisc = mesh(new THREE.CircleGeometry(R * 0.95, 48), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0 }), [0, Ht - 0.004, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  glowDisc.castShadow = false; tin.add(glowDisc);
  Object.assign(TIN, { tin, hinge, hilos, galletas, billetes, label, glow, glowDisc });

  // koekje met een hap eruit, voor Lola
  const c = new THREE.Group();
  c.add(mesh(new THREE.CylinderGeometry(0.055, 0.057, 0.022, 32, 1, false, 0.5, Math.PI * 2 - 1.0), mat(0xe2a957, { roughness: 0.75 }), [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  for (let k = 0; k < 6; k++) c.add(mesh(new THREE.SphereGeometry(0.005, 6, 4), mat(0xffffff), [Math.cos(k * 1.9) * 0.03, Math.sin(k * 1.9) * 0.03, 0.012]));
  c.visible = false; scene.add(c);
  TIN.cookie = c;
}

function sceneKw0(sc) { const w = sc.words.find((x) => x.kw); return w ? w.start : sc.speech_start; }

function updateTin(t, sc, models) {
  const { tin, hinge, hilos, galletas, billetes, label, glow, glowDisc, cookie } = TIN;
  if (label && !label.userData.done && document.fonts && document.fonts.check("40px 'Luckiest Guy'")) {
    label.material = new THREE.MeshStandardMaterial({ map: labelTexture(), roughness: 0.55, metalness: 0.25 });
    label.userData.done = true;
  }
  const held = sc.hold && sc.hold.pepe === "tin" && models.pepe;
  tin.visible = !!held;
  if (held && tin.parent !== models.pepe.slot) models.pepe.slot.add(tin);
  const st = sc.tin || {};
  hilos.visible = (st.contents || "hilos") === "hilos";
  galletas.visible = st.contents === "galletas";
  billetes.visible = st.contents === "billetes";
  label.visible = !!st.label;
  let open = 0, gl = 0;
  const t0 = (st.open === "start" ? sc.start + 0.05 : sceneKw0(sc)) + (st.dt || 0);
  if (st.open === true) open = 1;
  else if (st.open === "kw0" || st.open === "start") open = easeOutBack(clamp((t - t0) / 0.35, 0, 1));
  else if (st.open === "slow") open = 0.13 * clamp((t - t0) / Math.max(0.5, sc.end - t0), 0, 1) ** 1.5;
  if (st.glow) gl = st.open === "slow" ? clamp((t - t0) / 0.6, 0, 1) : 1;
  hinge.rotation.x = -1.95 * open;
  glow.intensity = gl * (2.2 + 0.4 * Math.sin(t * 13));
  glowDisc.material.opacity = gl * 0.95;
  glowDisc.visible = gl > 0.01;
  // Lola's koekje
  const eat = sc.hold && sc.hold.lola === "cookie" && models.lola;
  cookie.visible = !!eat;
  if (eat && cookie.parent !== models.lola.slot) models.lola.slot.add(cookie);
}

export function focus(name, models) {
  const v = new THREE.Vector3();
  const pf = focusProp(name); if (pf) return pf;
  if (name === "label") return TIN.label.getWorldPosition(v);
  TIN.tin.getWorldPosition(v);
  return v.add(new THREE.Vector3(0, 0.08, 0));
}

// =====================================================================
//  GAG "plastic": alles ingepakt in glimmend plastic (zoals bij oma).
//  Inpakken op het eerste keyword van de scène met "wrap": true; daarna blijft het ingepakt.
//  Vlek op de bank (koffie), Pepe "stuck" (vastgeplakt), "age": {"pepe": "old"} + spinnenwebben, Lola's ijsje.
// =====================================================================
const PL = { shells: [] };
function buildPlastic(scene) {
  const plastic = new THREE.MeshPhysicalMaterial({ color: 0xf2f8ff, transparent: true, opacity: 0.32, roughness: 0.06, metalness: 0,
                                                   clearcoat: 1, clearcoatRoughness: 0.04, depthWrite: false, side: THREE.DoubleSide });
  PL.mat = plastic;
  for (const name of ["sofa", "table", "lamp", "plant"]) {
    const src = GROUPS[name], shell = new THREE.Group();
    src.updateMatrixWorld(true);
    src.traverse((o) => {
      if (!o.isMesh) return;
      const m = new THREE.Mesh(o.geometry, plastic);
      o.matrixWorld.decompose(m.position, m.quaternion, m.scale);
      m.scale.multiplyScalar(1.035); m.castShadow = false; m.renderOrder = 2;
      shell.add(m);
    });
    // middelpunt van de groep: daaromheen 'krimpt' het plastic
    const box = new THREE.Box3().setFromObject(src), c = box.getCenter(new THREE.Vector3());
    // glansstrepen: maakt meteen duidelijk dat er plastic omheen zit
    if (name === "sofa") {
      const gl = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
      for (const [x, y, z, w, h, r] of [[-0.75, 0.82, -0.29, 0.07, 0.5, 0.5], [-0.6, 0.8, -0.29, 0.03, 0.4, 0.5], [0.55, 0.82, -0.29, 0.07, 0.5, 0.5],
                                        [0.7, 0.8, -0.29, 0.03, 0.4, 0.5], [-1.2, 0.5, 0.5, 0.05, 0.35, 0.3], [1.2, 0.5, 0.5, 0.05, 0.35, 0.3]]) {
        const st = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gl);
        st.position.set(x, y, z); st.rotation.z = r; st.renderOrder = 3; shell.add(st);
      }
    }
    const pivot = new THREE.Group(); pivot.position.copy(c); shell.position.sub(c); pivot.add(shell);
    pivot.visible = false; scene.add(pivot); PL.shells.push(pivot);
  }
  // koffievlek op het linkerkussen
  const stain = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), new THREE.MeshStandardMaterial({ color: 0x5a3416, roughness: 0.9, transparent: true, opacity: 0.85 }));
  stain.rotation.x = -Math.PI / 2; stain.position.set(-0.55, 0.49, 0.0); stain.scale.set(1.2, 0.8, 1);
  stain.visible = false; scene.add(stain); PL.stain = stain;
  // plastic sliert tussen Pepe's broek en de bank als hij vastzit
  const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1, 24, 1, true), plastic);
  strand.visible = false; scene.add(strand); PL.strand = strand;
  // spinnenwebben (honderd jaar later)
  const web = new THREE.Group(), wm = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  const addWeb = (cx, cy, cz, r, rot) => {
    const g = new THREE.Group(); g.position.set(cx, cy, cz); g.rotation.set(...rot);
    for (let k = 0; k < 7; k++) {
      const a = (k / 6) * Math.PI / 2;
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * r, -Math.sin(a) * r, 0)]), wm));
    }
    for (let ring = 1; ring <= 4; ring++) {
      const pts = [];
      for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI / 2, rr = (ring / 4) * r * (0.9 + 0.1 * Math.sin(k)); pts.push(new THREE.Vector3(Math.cos(a) * rr, -Math.sin(a) * rr, 0)); }
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wm));
    }
    web.add(g);
  };
  addWeb(-1.33, 1.95, 0.2, 0.75, [0, 0, 0]);                 // van Pepe's hoofd naar de armleuning
  addWeb(1.33, 1.95, 0.2, 0.75, [0, Math.PI, 0]);
  addWeb(-0.3, 2.06, 0.05, 0.55, [0, 0, 0.6]);               // op zijn hoofd
  web.visible = false; scene.add(web); PL.web = web;
  // ijsje voor Lola
  const ice = new THREE.Group();
  ice.add(mesh(new THREE.ConeGeometry(0.05, 0.16, 20), mat(0xd9a05b, { roughness: 0.8 }), [0, -0.06, 0], [1, 1, 1], [Math.PI, 0, 0]));
  ice.add(mesh(new THREE.SphereGeometry(0.055, 20, 14), mat(0xff9ec7, { roughness: 0.5 }), [0, 0.04, 0]));
  ice.add(mesh(new THREE.SphereGeometry(0.05, 20, 14), mat(0xfff3d6, { roughness: 0.5 }), [0, 0.11, 0]));
  ice.add(mesh(new THREE.SphereGeometry(0.012, 8, 6), mat(0xd62828), [0, 0.165, 0]));
  ice.visible = false; scene.add(ice); PL.ice = ice;
}

function updatePlastic(t, sc, tl, models) {
  const on = tl.gag === "plastic";
  PL.stain.visible = on;
  const wrapSc = on && tl.scenes.find((s) => s.wrap);
  const tw = wrapSc ? sceneKw0(wrapSc) : Infinity;
  const u = clamp((t - tw) / 0.45, 0, 1);
  PL.shells.forEach((sh, k) => {
    sh.visible = on && t >= tw - 0.02;
    const d = clamp(u * 1.3 - k * 0.1, 0, 1);              // één voor één, krimpt strak om het voorwerp
    sh.scale.setScalar(1.35 - 0.35 * easeOutBack(d));
  });
  PL.mat.opacity = 0.32 + 0.1 * Math.sin(t * 2);
  // vastgeplakt
  const pepe = models.pepe, stuck = on && sc.cast_pose && sc.cast_pose.pepe === "stuck" && pepe;
  PL.strand.visible = false;
  if (stuck && pepe.lift > 0.01) {
    const h = pepe.lift + 0.04;
    PL.strand.visible = true; PL.strand.position.set(0, 0.47 + h / 2, 0.02); PL.strand.scale.set(1 - pepe.lift, h, 1 - pepe.lift);
  }
  PL.web.visible = !!(on && sc.age && sc.age.pepe === "old");   // let op: three.js tekent alles behalve visible === false
  const eat = sc.hold && sc.hold.lola === "icecream" && models.lola;
  PL.ice.visible = !!eat;
  if (eat && PL.ice.parent !== models.lola.slot) models.lola.slot.add(PL.ice);
}
