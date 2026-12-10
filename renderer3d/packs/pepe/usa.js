// =====================================================================
//  PEPE PARCHE — decors voor "Pepe Learns English" (sinds video 16):
//   "escuela"    : examenlokaal (lichtgroene muren, whiteboard "ENGLISH TEST", bureau, klok, raam)
//   "aeropuerto" : aankomsthal met douanebalie, bord "ARRIVALS / CUSTOMS", groot raam met vliegtuig, rijen-lint
//   "diner"      : Amerikaanse diner (zwart-wit geblokte vloer, rode banken, toonbank met krukken, neon "DINER", taartvitrine)
//  Allemaal rond de oorsprong: personages staan op z≈0, decor erachter (z ≤ -1). Geen echte merken, logo's of vlaggen.
//  Koffer met tamales (aflevering 4): scène "suitcase": "closed" | "open" (open = deksel open op het eerste keyword).
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh } from "../../characters3d.js";

const rb = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, r);
const BACK = -3;
const T = {};

function textTex(lines, { w = 1024, h = 256, bg = "#ffffff", fg = "#1a1a1a", font = "Luckiest Guy", size = 120, glow = null } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${size}px "${font}", sans-serif`;
  if (glow) { g.shadowColor = glow; g.shadowBlur = 30; }
  g.fillStyle = fg;
  lines.forEach((l, k) => g.fillText(l, w / 2, h / 2 + (k - (lines.length - 1) / 2) * size * 1.05));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sign = (lines, w, h, opts, pos, emissive = false) => {
  const tex = textTex(lines, opts);
  const m = emissive ? new THREE.MeshBasicMaterial({ map: tex, transparent: !opts.bg }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, transparent: !opts.bg });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(...pos); p.castShadow = false; return p;
};

function room(g, wall, floorFn, ceil = 0xf4f1ea) {
  floorFn(g);
  g.add(mesh(new THREE.BoxGeometry(12, 3.6, 0.2), mat(wall, { roughness: 0.9 }), [0, 1.8, BACK - 0.1]));
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.2, 3.6, 14), mat(wall, { roughness: 0.9 }), [s * 5.5, 1.8, BACK + 7]));
  g.add(mesh(new THREE.BoxGeometry(12, 0.1, 14), mat(ceil, { roughness: 0.9 }), [0, 3.65, BACK + 7]));
  g.add(mesh(new THREE.BoxGeometry(12, 0.18, 0.06), mat(0xffffff, { roughness: 0.6 }), [0, 0.09, BACK + 0.02]));   // plint
}

function windowPane(g, x, y, w, h, scenery) {
  g.add(mesh(rb(w + 0.16, h + 0.16, 0.08, 0.03), mat(0xffffff), [x, y, BACK + 0.02]));
  g.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: scenery }), [x, y, BACK + 0.07]));
  g.add(mesh(new THREE.BoxGeometry(0.05, h, 0.04), mat(0xffffff), [x, y, BACK + 0.09]));
  g.add(mesh(new THREE.BoxGeometry(w, 0.05, 0.04), mat(0xffffff), [x, y, BACK + 0.09]));
}

function sceneryTex(kind) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512;
  const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, 512);
  if (kind === "desert") { sky.addColorStop(0, "#5fb4ee"); sky.addColorStop(1, "#ffe3b0"); }
  else { sky.addColorStop(0, "#6cc0f2"); sky.addColorStop(1, "#d9f0ff"); }
  g.fillStyle = sky; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#ffffff";
  [[110, 120, 50], [160, 110, 38], [380, 170, 44], [420, 160, 30]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  if (kind === "desert") {
    g.fillStyle = "#d98f52"; g.beginPath(); g.moveTo(0, 330); g.lineTo(90, 250); g.lineTo(150, 250); g.lineTo(210, 330); g.fill();
    g.fillStyle = "#c97a42"; g.fillRect(300, 270, 120, 60); g.fillRect(320, 240, 80, 40);
    g.fillStyle = "#e9c98f"; g.fillRect(0, 330, 512, 182);
    g.fillStyle = "#555"; g.fillRect(0, 380, 512, 50); g.fillStyle = "#ffd60a"; for (let x = 10; x < 512; x += 70) g.fillRect(x, 402, 40, 6);
    g.fillStyle = "#3f8f3f"; g.fillRect(450, 250, 18, 90); g.fillRect(432, 280, 18, 10); g.fillRect(432, 262, 10, 26); g.fillRect(468, 270, 14, 10); g.fillRect(474, 250, 10, 28);
  } else if (kind === "airport") {
    g.fillStyle = "#9aa3ad"; g.fillRect(0, 360, 512, 152);
    g.fillStyle = "#ffffff"; g.fillRect(0, 430, 512, 6);
    // vliegtuig (generiek, geen maatschappij)
    g.fillStyle = "#f7f7f7"; g.beginPath(); g.ellipse(260, 300, 190, 36, 0, 0, 7); g.fill();
    g.fillStyle = "#e63946"; g.fillRect(90, 290, 350, 8);
    g.fillStyle = "#e9e9e9"; g.beginPath(); g.moveTo(230, 300); g.lineTo(150, 380); g.lineTo(210, 380); g.lineTo(300, 300); g.fill();
    g.fillStyle = "#e63946"; g.beginPath(); g.moveTo(90, 290); g.lineTo(60, 210); g.lineTo(110, 210); g.lineTo(150, 285); g.fill();
    g.fillStyle = "#4a6fa5"; for (let x = 180; x < 420; x += 26) { g.beginPath(); g.arc(x, 300, 7, 0, 7); g.fill(); }
    g.fillStyle = "#2b3a4a"; g.beginPath(); g.ellipse(430, 298, 18, 12, 0, 0, 7); g.fill();
  } else {   // school: groene heuvels en een boom
    g.fillStyle = "#8cc65a"; g.beginPath(); g.ellipse(150, 520, 300, 170, 0, 0, 7); g.fill();
    g.fillStyle = "#6fae43"; g.beginPath(); g.ellipse(430, 540, 260, 160, 0, 0, 7); g.fill();
    g.fillStyle = "#7a4a2a"; g.fillRect(360, 300, 20, 90); g.fillStyle = "#5aa83a"; g.beginPath(); g.arc(370, 280, 60, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------------
function buildEscuela() {
  const g = new THREE.Group(); g.visible = false;
  room(g, 0xcfe8c9, (r) => {
    for (let x = -6; x < 6; x += 0.6) for (let z = BACK; z < BACK + 14; z += 0.6)
      r.add(mesh(new THREE.BoxGeometry(0.59, 0.04, 0.59), mat(((x + z) * 10 | 0) % 2 ? 0xe9e2d0 : 0xd9d0bb, { roughness: 0.8 }), [x + 0.3, -0.02, z + 0.3]));
  });
  // whiteboard
  g.add(mesh(rb(3.2, 1.5, 0.06, 0.03), mat(0x9aa3ad, { metalness: 0.4, roughness: 0.4 }), [0.4, 1.95, BACK + 0.04]));
  g.add(sign(["ENGLISH TEST", "TODAY!"], 3.0, 1.3, { w: 1024, h: 444, bg: "#ffffff", fg: "#d62828", size: 150 }, [0.4, 1.95, BACK + 0.08]));
  g.add(mesh(rb(3.0, 0.05, 0.12, 0.02), mat(0x9aa3ad), [0.4, 1.17, BACK + 0.1]));
  [0xd62828, 0x1d4ed8, 0x15803d].forEach((col, k) => g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 10), mat(col), [-0.2 + k * 0.2, 1.21, BACK + 0.12], [1, 1, 1], [0, 0, Math.PI / 2])));
  windowPane(g, -3.3, 1.85, 1.5, 1.3, sceneryTex("school"));
  // klok
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 32), mat(0xffffff), [3.1, 2.6, BACK + 0.05], [1, 1, 1], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 32), mat(0x222222), [3.1, 2.6, BACK + 0.08]));
  g.add(mesh(new THREE.BoxGeometry(0.02, 0.18, 0.01), mat(0x222222), [3.1, 2.68, BACK + 0.1]));
  g.add(mesh(new THREE.BoxGeometry(0.13, 0.02, 0.01), mat(0x222222), [3.16, 2.6, BACK + 0.1]));
  // bureau van de examinator (achter, rechts) + leeg tafeltje voor Pepe (links)
  const desk = (x, z, w) => {
    g.add(mesh(rb(w, 0.07, 0.8, 0.02), mat(0xb9844f, { roughness: 0.6 }), [x, 0.76, z]));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.74, 10), mat(0x555a60, { metalness: 0.5 }), [x + sx * (w / 2 - 0.1), 0.37, z + sz * 0.3]));
  };
  desk(1.8, -1.6, 1.8);
  g.add(mesh(rb(0.5, 0.03, 0.36, 0.01), mat(0xffffff), [1.5, 0.81, -1.6], [1, 1, 1], [0, 0.2, 0]));
  g.add(mesh(rb(0.3, 0.2, 0.06, 0.01), mat(0x2b2b2b), [2.3, 0.9, -1.75]));   // stapel boeken
  [[0xd62828, 0.83], [0x1d4ed8, 0.88], [0xf2c14e, 0.93]].forEach(([col, y]) => g.add(mesh(rb(0.4, 0.05, 0.3, 0.01), mat(col), [2.3, y, -1.5])));
  desk(-2.4, -1.4, 1.2);
  // plant + vlag-loze wereldbol
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.4, 16), mat(0xc2523c), [-4.6, 0.2, -2.3]));
  g.add(mesh(new THREE.SphereGeometry(0.4, 16, 12), mat(0x4f9a3a), [-4.6, 0.75, -2.3], [1, 1.3, 1]));
  g.add(mesh(new THREE.SphereGeometry(0.18, 20, 14), mat(0x4cc9f0), [-2.6, 1.05, -1.4]));
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.06, 0.2, 10), mat(0x8a5a3b), [-2.6, 0.86, -1.4]));
  // plafondlampen
  for (const x of [-2, 2]) g.add(mesh(rb(1.4, 0.06, 0.4, 0.02), mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), [x, 3.55, 0]));
  return g;
}

// ---------------------------------------------------------------------
function buildAeropuerto() {
  const g = new THREE.Group(); g.visible = false;
  room(g, 0xe7ecf1, (r) => {
    for (let x = -6; x < 6; x += 1) for (let z = BACK; z < BACK + 14; z += 1)
      r.add(mesh(new THREE.BoxGeometry(0.98, 0.04, 0.98), mat(((x + z + 100) | 0) % 2 ? 0xd4d9df : 0xc5ccd4, { roughness: 0.25, metalness: 0.05 }), [x + 0.5, -0.02, z + 0.5]));
  }, 0xffffff);
  // groot raam over de hele achterwand met vliegtuig
  windowPane(g, -1.2, 1.9, 5.2, 2.2, sceneryTex("airport"));
  g.add(sign(["ARRIVALS"], 2.4, 0.6, { w: 1024, h: 256, bg: "#1d3557", fg: "#ffd60a", size: 150 }, [-1.2, 3.3, BACK + 0.1]));
  // douanebalie rechts achter
  const desk = new THREE.Group(); desk.position.set(1.9, 0, -1.3); g.add(desk);
  desk.add(mesh(rb(2.0, 1.1, 0.7, 0.04), mat(0x3d5a80, { roughness: 0.5 }), [0, 0.55, 0]));
  desk.add(mesh(rb(2.1, 0.06, 0.8, 0.02), mat(0xdfe5ec, { roughness: 0.3 }), [0, 1.13, 0]));
  desk.add(mesh(rb(0.06, 0.9, 0.06, 0.02), mat(0x9aa3ad, { metalness: 0.6 }), [0.9, 1.6, -0.2]));
  desk.add(mesh(rb(1.9, 0.5, 0.05, 0.02), new THREE.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.35, roughness: 0.05 }), [0, 1.45, 0.35]));
  desk.add(sign(["CUSTOMS"], 1.6, 0.4, { w: 1024, h: 256, bg: "#ffffff", fg: "#1d3557", size: 160 }, [0, 0.75, 0.36]));
  desk.add(mesh(rb(0.4, 0.28, 0.05, 0.02), mat(0x222831), [-0.5, 1.35, -0.1], [1, 1, 1], [-0.2, 0.3, 0]));   // computerscherm
  desk.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 14), mat(0xd62828), [0.5, 1.22, 0.1]));   // stempel
  // rij-lintpaaltjes links
  for (let k = 0; k < 4; k++) {
    const x = -4.2 + k * 1.1;
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 12), mat(0xc0c6cc, { metalness: 0.8, roughness: 0.2 }), [x, 0.48, -1.2]));
    g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20), mat(0xc0c6cc, { metalness: 0.8, roughness: 0.2 }), [x, 0.02, -1.2]));
    if (k < 3) g.add(mesh(new THREE.BoxGeometry(1.06, 0.06, 0.01), mat(0xd62828), [x + 0.55, 0.88, -1.2]));
  }
  // bagageband rechts aan de zijkant
  g.add(mesh(rb(1.0, 0.45, 4, 0.06), mat(0x4b5563), [4.6, 0.22, -0.5]));
  [0xf4a261, 0x2a9d8f, 0xe76f51].forEach((col, k) => g.add(mesh(rb(0.5, 0.35, 0.25, 0.05), mat(col), [4.6, 0.62, -1.8 + k * 1.1])));
  for (const x of [-3, 0, 3]) g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 24), mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), [x, 3.58, 0]));
  return g;
}

// ---------------------------------------------------------------------
function buildDiner() {
  const g = new THREE.Group(); g.visible = false;
  room(g, 0xf7e7c6, (r) => {
    for (let x = -6; x < 6; x += 0.5) for (let z = BACK; z < BACK + 14; z += 0.5)
      r.add(mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), mat((Math.round(x * 2) + Math.round(z * 2)) % 2 ? 0x1a1a1a : 0xf5f5f5, { roughness: 0.3 }), [x + 0.25, -0.02, z + 0.25]));
  });
  // rood-witte wandstrook + neon
  g.add(mesh(new THREE.BoxGeometry(12, 0.25, 0.02), mat(0xd62828), [0, 1.1, BACK + 0.02]));
  g.add(sign(["DINER"], 2.2, 0.7, { w: 1024, h: 320, bg: null, fg: "#ff4fa3", size: 230, glow: "#ff4fa3" }, [-1.6, 2.85, BACK + 0.06], true));
  g.add(sign(["OPEN 24H"], 1.0, 0.3, { w: 1024, h: 300, bg: null, fg: "#4cc9f0", size: 200, glow: "#4cc9f0" }, [2.6, 2.95, BACK + 0.06], true));
  windowPane(g, 2.6, 1.95, 1.7, 1.1, sceneryTex("desert"));
  // menubord
  g.add(sign(["MENU", "BURGER $9", "HOT DOG $6", "PIE $5"], 1.3, 1.1, { w: 600, h: 520, bg: "#2b2b2b", fg: "#ffffff", font: "Luckiest Guy", size: 84 }, [-3.9, 2.2, BACK + 0.04]));
  // toonbank met chroom en krukken (achter de personages)
  const counter = new THREE.Group(); counter.position.set(0, 0, -1.7); g.add(counter);
  counter.add(mesh(rb(6, 1.0, 0.7, 0.04), mat(0xd62828, { roughness: 0.45 }), [0, 0.5, 0]));
  counter.add(mesh(new THREE.BoxGeometry(6.05, 0.08, 0.72), mat(0xd9dee3, { metalness: 0.8, roughness: 0.2 }), [0, 0.3, 0.01]));
  counter.add(mesh(rb(6.2, 0.07, 0.85, 0.02), mat(0xf5f5f5, { roughness: 0.25 }), [0, 1.03, 0]));
  // taartvitrine + koffiekan + ketchup/mosterd
  counter.add(mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.05, 24), mat(0xd9dee3, { metalness: 0.7 }), [-1.8, 1.09, 0]));
  counter.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 24, 1, false, 0, 5.3), mat(0xe9a25f), [-1.8, 1.17, 0]));
  counter.add(mesh(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05 }), [-1.8, 1.11, 0]));
  counter.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.22, 16), mat(0x333333, { metalness: 0.4 }), [1.6, 1.17, 0]));
  counter.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 12), mat(0xd62828), [0.9, 1.15, 0.1]));
  counter.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 12), mat(0xffd60a), [1.0, 1.15, 0.1]));
  for (let k = 0; k < 6; k++) {
    const x = -2.6 + k * 1.05;
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 10), mat(0xd9dee3, { metalness: 0.8, roughness: 0.2 }), [x, 0.35, -1.05]));
    g.add(mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.1, 24), mat(0xd62828, { roughness: 0.4 }), [x, 0.72, -1.05]));
  }
  // rode bank links
  g.add(mesh(rb(0.5, 1.1, 1.8, 0.08), mat(0xd62828, { roughness: 0.4 }), [-5.0, 0.55, 0.2]));
  g.add(mesh(rb(1.2, 0.06, 1.2, 0.03), mat(0xf5f5f5), [-4.2, 0.76, 0.2]));
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.74, 10), mat(0xd9dee3, { metalness: 0.8 }), [-4.2, 0.37, 0.2]));
  for (const x of [-2.5, 0, 2.5]) {
    g.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.6, 6), mat(0x333333), [x, 3.3, -0.6]));
    g.add(mesh(new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xd62828, { side: THREE.DoubleSide }), [x, 2.95, -0.6], [1, 1, 1], [Math.PI, 0, 0]));
    g.add(mesh(new THREE.SphereGeometry(0.1, 12, 10), mat(0xfff3c4, { emissive: 0xffe08a, emissiveIntensity: 1 }), [x, 2.92, -0.6]));
  }
  return g;
}

// ---------------------------------------------------------------------
//  Koffer met tamales (douane): staat op de grond naast Pepe, deksel gaat open op het eerste keyword.
function buildSuitcase() {
  const g = new THREE.Group(); g.visible = false;
  g.add(mesh(rb(0.9, 0.28, 0.6, 0.05), mat(0x2a9d8f, { roughness: 0.5 }), [0, 0.14, 0]));
  g.add(mesh(rb(0.84, 0.03, 0.54, 0.01), mat(0x8a5a3b), [0, 0.27, 0]));
  const lid = new THREE.Group(); lid.position.set(0, 0.28, -0.3); g.add(lid);
  lid.add(mesh(rb(0.9, 0.12, 0.6, 0.05), mat(0x2a9d8f, { roughness: 0.5 }), [0, 0.06, 0.3]));
  lid.add(mesh(rb(0.25, 0.05, 0.08, 0.02), mat(0x333333), [0, 0.13, 0.62]));
  const pile = new THREE.Group(); g.add(pile);
  const husk = mat(0xe9cf8b, { roughness: 0.7 }), masa = mat(0xf6dc8c, { roughness: 0.6 });
  for (let k = 0; k < 40; k++) {
    const row = k % 8, layer = Math.floor(k / 8);
    const t = new THREE.Group(); t.position.set(-0.33 + row * 0.095, 0.3 + layer * 0.06, -0.18 + (layer % 2) * 0.2 + Math.sin(k) * 0.03);
    t.add(mesh(new THREE.CapsuleGeometry(0.035, 0.16, 6, 12), husk, [0, 0, 0], [1, 1, 0.8], [Math.PI / 2, 0, 0]));
    t.add(mesh(new THREE.CapsuleGeometry(0.025, 0.1, 6, 12), masa, [0, 0.02, 0], [1, 0.7, 0.8], [Math.PI / 2, 0, 0]));
    t.rotation.y = Math.sin(k * 1.7) * 0.3; pile.add(t);
  }
  pile.visible = false;
  Object.assign(T, { suitcase: g, lid, pile });
  return g;
}

export function buildUSA(scene) {
  const sets = { escuela: buildEscuela(), aeropuerto: buildAeropuerto(), diner: buildDiner() };
  for (const s of Object.values(sets)) scene.add(s);
  scene.add(buildSuitcase());
  T.sets = sets;
  T.light = new THREE.PointLight(0xfff2d8, 0, 14, 1.4); T.light.position.set(0, 3.2, 2.5); scene.add(T.light);
  return sets;
}

export const USA_SETS = ["escuela", "aeropuerto", "diner"];

export function updateUSA(t, sc, L, kwTime) {
  const which = USA_SETS.includes(sc.background) ? sc.background : null;
  for (const [k, s] of Object.entries(T.sets)) s.visible = k === which;
  T.light.intensity = which ? 5 : 0;
  if (which) {
    L.hemi.intensity = 1.45; L.hemi.color.set(which === "diner" ? 0xfff0dc : 0xf2f7ff);
    L.key.intensity = 2.2; L.key.color.set(which === "diner" ? 0xffe8cc : 0xffffff);
    L.fill.intensity = 0.6; L.lamp.intensity = 0;
    L.scene.background.set(which === "aeropuerto" ? 0xe7ecf1 : which === "diner" ? 0xf7e7c6 : 0xcfe8c9);
  }
  // koffer
  const s = sc.suitcase;
  T.suitcase.visible = !!s && which === "aeropuerto";
  if (T.suitcase.visible) {
    const pos = sc.suitcase_pos || [-0.2, 0, 0.9];
    T.suitcase.position.set(...pos);
    T.suitcase.rotation.y = 0.15;
    let open = 0;
    if (s === "open") {
      const t0 = kwTime ? kwTime(sc, sc.suitcase_at ?? "kw0") : 0;
      open = Math.max(0, Math.min(1, (t - sc.start - t0) / 0.35));
      open = 1 - (1 - open) ** 3;
    }
    T.lid.rotation.x = -open * 1.9;
    T.pile.visible = open > 0.05;
    T.pile.scale.setScalar(0.3 + 0.7 * Math.min(1, open * 1.2));
  }
  return !!which;
}
