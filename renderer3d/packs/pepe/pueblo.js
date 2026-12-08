// =====================================================================
//  PEPE PARCHE — decor 2: het dorpsplein ("background": "pueblo").
//  Kleurrijke gevels met bogen en balkons, kerk met twee klokkentorens, papel picado (gekleurde papieren vlaggetjes),
//  jacaranda's, lantaarns, bankje in het midden (x=0, zelfde zithoogte als de bank: Pepe kan er "sit" op).
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh } from "../../characters3d.js";

const rb = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, r);
const FACADES = [0xf4a6c6, 0xffd166, 0x4cc9f0, 0xf79d4d, 0x90be6d, 0xb388eb, 0xff6b6b];
const FLAGS = [0xff3b6b, 0xffd60a, 0x3bd16f, 0x3a86ff, 0xff8c1a, 0xb15cff, 0x00c2d1];
const flags = [];

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

let skyMesh = null, skyDay = null, skyDusk = null;
function skyTex(stops = [[0, "#4fb3ee"], [1, "#cdeeff"]]) {
  const c = document.createElement("canvas"); c.width = 4; c.height = 256;
  const g = c.getContext("2d"), grd = g.createLinearGradient(0, 0, 0, 256);
  for (const [o, col] of stops) grd.addColorStop(o, col);
  g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// papel picado: wit patroon met uitgesneden gaatjes (alpha), kleur via het materiaal
function picadoTex() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 160;
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 140);
  for (let x = 0; x < 128; x += 16) { g.beginPath(); g.arc(x + 8, 140, 8, 0, Math.PI); g.fill(); }   // geschulpte onderrand
  g.globalCompositeOperation = "destination-out";
  g.beginPath(); g.arc(64, 70, 22, 0, Math.PI * 2); g.fill();
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.ellipse(64 + Math.cos(a) * 36, 70 + Math.sin(a) * 36, 6, 11, a, 0, Math.PI * 2); g.fill(); }
  for (let x = 14; x < 128; x += 25) { g.fillRect(x, 14, 9, 9); g.fillRect(x, 118, 9, 9); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function facade(x, z, w, h, color, r, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const wall = mat(color, { roughness: 0.85 }), trim = mat(0xfff6e6, { roughness: 0.7 }), wood = mat(0x7a4a2a, { roughness: 0.7 });
  g.add(mesh(rb(w, h, 1.2, 0.05), wall, [0, h / 2, 0]));
  g.add(mesh(rb(w + 0.12, 0.18, 1.3, 0.04), trim, [0, h + 0.05, 0]));                 // daklijst
  for (let k = 0; k < Math.floor(w / 0.5); k++) g.add(mesh(rb(0.22, 0.14, 0.1, 0.03), trim, [-w / 2 + 0.3 + k * 0.5, h + 0.2, 0.55]));
  // boogdeur
  const door = new THREE.Shape(); door.moveTo(-0.32, 0); door.lineTo(-0.32, 0.9); door.absarc(0, 0.9, 0.32, Math.PI, 0, true); door.lineTo(0.32, 0); door.closePath();
  const dx = (r() - 0.5) * (w - 1.0);
  g.add(mesh(new THREE.ShapeGeometry(door), wood, [dx, 0, 0.61]));
  g.add(mesh(new THREE.TorusGeometry(0.36, 0.05, 8, 24, Math.PI), trim, [dx, 0.9, 0.62]));
  // ramen met luiken + balkon met bloempotten
  const wins = w > 1.8 ? [-w / 4, w / 4] : [0];
  for (const wx of wins) {
    const wy = h * 0.68;
    g.add(mesh(rb(0.42, 0.62, 0.05, 0.02), mat(0x2d3a5a, { roughness: 0.2, metalness: 0.2 }), [wx, wy, 0.61]));
    for (const s of [-1, 1]) g.add(mesh(rb(0.2, 0.64, 0.04, 0.02), mat([0x2a9d8f, 0xe76f51, 0x3a86ff][Math.floor(r() * 3)]), [wx + s * 0.33, wy, 0.63]));
    g.add(mesh(rb(0.62, 0.05, 0.3, 0.02), trim, [wx, wy - 0.36, 0.73]));
    for (let k = -1; k <= 1; k++) {
      g.add(mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.1, 12), mat(0xc0663b), [wx + k * 0.18, wy - 0.28, 0.76]));
      g.add(mesh(new THREE.SphereGeometry(0.07, 12, 8), mat(r() > 0.5 ? 0xe63946 : 0xff70a6, { roughness: 0.7 }), [wx + k * 0.18, wy - 0.18, 0.77]));
    }
    g.add(mesh(new THREE.TorusGeometry(0.32, 0.012, 6, 24, Math.PI), mat(0x222222, { metalness: 0.5 }), [wx, wy - 0.33, 0.88], [1, 0.5, 1]));
  }
  return g;
}

function church(z) {
  const g = new THREE.Group(); g.position.set(0, 0, z);
  const wall = mat(0xf6e3c0, { roughness: 0.85 }), trim = mat(0xd9a05b, { roughness: 0.7 }), dome = mat(0xe76f51, { roughness: 0.5 });
  g.add(mesh(rb(3.2, 4.4, 2, 0.06), wall, [0, 2.2, 0]));
  const top = new THREE.Shape(); top.moveTo(-1.6, 0); top.quadraticCurveTo(0, 2.2, 1.6, 0); top.closePath();   // gebogen geveltop
  g.add(mesh(new THREE.ExtrudeGeometry(top, { depth: 0.3, bevelEnabled: false }), wall, [0, 4.4, 0.85]));
  for (const s of [-1, 1]) {
    g.add(mesh(rb(1.0, 6.4, 1.0, 0.05), wall, [s * 2.0, 3.2, 0.3]));
    g.add(mesh(rb(1.1, 0.16, 1.1, 0.04), trim, [s * 2.0, 6.45, 0.3]));
    g.add(mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 20, Math.PI), trim, [s * 2.0, 5.5, 0.82]));
    g.add(mesh(rb(0.5, 0.6, 0.05, 0.02), mat(0x3b2a20), [s * 2.0, 5.3, 0.8]));
    g.add(mesh(new THREE.SphereGeometry(0.12, 14, 10), mat(0xe0b44c, { metalness: 0.8, roughness: 0.3 }), [s * 2.0, 5.2, 0.86], [1, 1.2, 1]));   // klok
    g.add(mesh(new THREE.SphereGeometry(0.52, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), dome, [s * 2.0, 6.5, 0.3]));
    g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 8), mat(0x2b1d14), [s * 2.0, 7.2, 0.3]));
    g.add(mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), mat(0x2b1d14), [s * 2.0, 7.3, 0.3]));
  }
  const door = new THREE.Shape(); door.moveTo(-0.5, 0); door.lineTo(-0.5, 1.2); door.absarc(0, 1.2, 0.5, Math.PI, 0, true); door.lineTo(0.5, 0); door.closePath();
  g.add(mesh(new THREE.ShapeGeometry(door), mat(0x6e3f22), [0, 0, 1.01]));
  g.add(mesh(new THREE.CircleGeometry(0.4, 32), mat(0x7fc8f8, { roughness: 0.2, emissive: 0x224466, emissiveIntensity: 0.3 }), [0, 3.2, 1.01]));
  g.add(mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 32), trim, [0, 3.2, 1.02]));
  return g;
}

function jacaranda(x, z, s, r) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.7, 10), mat(0x6b4226, { roughness: 0.9 }), [0, 0.85, 0]));
  for (let k = 0; k < 7; k++) g.add(mesh(new THREE.SphereGeometry(0.5 + r() * 0.3, 20, 14), mat([0x9d6cdb, 0xb388eb, 0x8a5bd1][k % 3], { roughness: 0.85 }), [(r() - 0.5) * 1.2, 2.0 + r() * 0.7, (r() - 0.5) * 0.9]));
  return g;
}

function lantern(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const iron = mat(0x2b2b2b, { metalness: 0.5, roughness: 0.4 });
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.6, 10), iron, [0, 1.3, 0]));
  g.add(mesh(new THREE.ConeGeometry(0.2, 0.18, 4), iron, [0, 2.95, 0], [1, 1, 1], [0, Math.PI / 4, 0]));
  g.add(mesh(rb(0.24, 0.3, 0.24, 0.03), mat(0xfff1b0, { emissive: 0xffc94a, emissiveIntensity: 0.5 }), [0, 2.72, 0]));
  return g;
}

function bench() {
  const g = new THREE.Group(); g.position.set(0, 0, -0.2);
  const wood = mat(0xb5733f, { roughness: 0.7 }), iron = mat(0x2b2b2b, { metalness: 0.5, roughness: 0.4 });
  for (let k = 0; k < 4; k++) g.add(mesh(rb(2.3, 0.05, 0.13, 0.02), wood, [0, 0.43, -0.25 + k * 0.16]));
  for (let k = 0; k < 3; k++) g.add(mesh(rb(2.3, 0.12, 0.05, 0.02), wood, [0, 0.66 + k * 0.17, -0.42], [1, 1, 1], [-0.12, 0, 0]));
  for (const x of [-1.05, 1.05]) {
    g.add(mesh(rb(0.06, 0.45, 0.6, 0.02), iron, [x, 0.22, -0.05]));
    g.add(mesh(rb(0.06, 0.6, 0.06, 0.02), iron, [x, 0.8, -0.44], [1, 1, 1], [-0.12, 0, 0]));
    g.add(mesh(rb(0.08, 0.06, 0.55, 0.02), iron, [x, 0.62, -0.1]));
  }
  return g;
}

export function buildPueblo() {
  const P = new THREE.Group(); P.visible = false;
  const r = rng(23);
  skyDay = skyTex(); skyDusk = skyTex([[0, "#3b3a78"], [0.45, "#b05a8a"], [0.75, "#ff8a5c"], [1, "#ffc98a"]]);   // schemering ("pueblo_tarde")
  const sky = mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ map: skyDay, side: THREE.BackSide, fog: false }), [0, 0, 0]);
  skyMesh = sky;
  sky.castShadow = sky.receiveShadow = false; P.add(sky);
  // plein: warme tegels/keien
  P.add(mesh(new THREE.CircleGeometry(40, 64), mat(0xe8cfa6, { roughness: 0.95 }), [0, -0.01, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]));
  for (let k = 0; k < 160; k++) {
    const x = (r() - 0.5) * 12, z = -7 + r() * 14;
    P.add(mesh(new THREE.CylinderGeometry(0.15 + r() * 0.1, 0.17 + r() * 0.1, 0.02, 8), mat(r() > 0.5 ? 0xd9b98a : 0xf0dcb8, { roughness: 0.95 }), [x, 0.005, z], [1, 1, 0.75]));
  }
  // gevels in een boog achter het plein
  const row = [[-5.4, -5.2, 2.0, 3.0, 0.45], [-3.4, -5.9, 2.0, 3.4, 0.2], [-1.3, -6.3, 2.0, 2.8, 0.05], [1.3, -6.3, 2.0, 3.2, -0.05],
               [3.4, -5.9, 2.0, 2.9, -0.2], [5.4, -5.2, 2.0, 3.3, -0.45], [-7.2, -3.8, 2.0, 3.0, 0.9], [7.2, -3.8, 2.0, 3.1, -0.9]];
  row.forEach(([x, z, w, h, ry], k) => P.add(facade(x, z, w, h, FACADES[k % FACADES.length], r, ry)));
  P.add(church(-11));
  for (const [x, z, s] of [[-2.6, -3.6, 0.95], [2.8, -3.4, 1.0], [-6.5, -1.5, 1.1], [6.6, -1.2, 1.05]]) P.add(jacaranda(x, z, s, r));
  P.add(lantern(-1.8, -1.6), lantern(1.9, -1.6));
  // potten met cactus en bloemen
  for (const [x, z] of [[-1.35, -0.4], [1.35, -0.4]]) {
    P.add(mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.32, 16), mat(0xc0663b, { roughness: 0.7 }), [x, 0.16, z]));
    P.add(mesh(new THREE.CapsuleGeometry(0.09, 0.35, 6, 12), mat(0x3d8b40, { roughness: 0.8 }), [x, 0.55, z]));
    P.add(mesh(new THREE.CapsuleGeometry(0.05, 0.14, 6, 10), mat(0x3d8b40, { roughness: 0.8 }), [x + 0.12, 0.55, z], [1, 1, 1], [0, 0, -0.9]));
    P.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), mat(0xff70a6), [x, 0.82, z]));
  }
  P.add(bench());
  // papel picado: slingers over het plein
  const tex = picadoTex();
  const strings = [[-4.5, 3.6, -1.2, 4.5, 3.3, -1.2], [-4.5, 3.4, -3.2, 4.5, 3.7, -3.2], [-4.5, 3.8, -5.0, 4.5, 3.5, -5.0]];
  strings.forEach(([x0, y0, z0, x1, y1, z1], si) => {
    const n = 22;
    const pts = [];
    for (let k = 0; k <= n; k++) { const u = k / n; pts.push(new THREE.Vector3(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 0.45, z0)); }
    P.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x555555 })));
    for (let k = 0; k < n; k++) {
      const a = pts[k], b = pts[k + 1];
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.42), new THREE.MeshStandardMaterial({ color: FLAGS[(k + si * 3) % FLAGS.length], map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }));
      f.geometry.translate(0, -0.21, 0);
      f.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, a.z);
      f.castShadow = true;
      f.userData.ph = k * 0.7 + si;
      P.add(f); flags.push(f);
    }
  });
  return P;
}

export function setPuebloDusk(on) { if (skyMesh) skyMesh.material.map = on ? skyDusk : skyDay; }

export function updatePueblo(t) {
  for (const f of flags) f.rotation.x = Math.sin(t * 2.2 + f.userData.ph) * 0.25;   // wapperen in de wind
}
