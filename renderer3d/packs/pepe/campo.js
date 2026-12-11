// =====================================================================
//  PEPE PARCHE — decor 4: bloemenveld buiten het dorp ("background": "campo").
//  Glooiend groen veld vol gekleurde bloemen, heuvels, een boom, houten hek, een steen (om over te struikelen)
//  en een modderplas. Het dorp met de kerk ligt klein in de verte.
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh } from "../../characters3d.js";

const rb = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, r);
export const FLOWER_COLORS = [0xff4f7b, 0xffd60a, 0xffffff, 0xb15cff, 0xff8c1a, 0x4cc9f0];
export const CAMPO = { rock: new THREE.Vector3(1.2, 0, 0.35), mud: new THREE.Vector3(1.9, 0, 0.35) };
const T = {};

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function skyTex() {
  const c = document.createElement("canvas"); c.width = 4; c.height = 256;
  const g = c.getContext("2d"), grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, "#5cb8f0"); grd.addColorStop(0.7, "#bfe6ff"); grd.addColorStop(1, "#fff3d6");
  g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function flowerMesh(color, s = 1) {   // één bloem: steel, blaadje, 6 bloemblaadjes, hartje
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.008 * s, 0.01 * s, 0.32 * s, 6), mat(0x4f8f2f), [0, 0.16 * s, 0]));
  g.add(mesh(new THREE.SphereGeometry(0.03 * s, 8, 6), mat(0x5fa83a), [0.03 * s, 0.12 * s, 0], [1.6, 0.4, 0.8], [0, 0, 0.6]));
  const head = new THREE.Group(); head.position.set(0, 0.33 * s, 0); g.add(head);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    head.add(mesh(new THREE.SphereGeometry(0.03 * s, 10, 8), mat(color, { roughness: 0.6 }), [Math.cos(a) * 0.035 * s, 0, Math.sin(a) * 0.035 * s], [1, 0.35, 1]));
  }
  head.add(mesh(new THREE.SphereGeometry(0.02 * s, 10, 8), mat(color === 0xffd60a ? 0xff8c1a : 0xffd60a), [0, 0.01 * s, 0]));
  g.userData.head = head;
  return g;
}

export function buildCampo() {
  const g = new THREE.Group(); g.visible = false;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false }));
  g.add(sky); T.sky = sky;
  g.add(mesh(new THREE.CircleGeometry(40, 48), mat(0x7dbb4b, { roughness: 0.95 }), [0, 0, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]));
  // glooiende heuvels
  [[-9, -16, 9, 0x8cc65a], [6, -18, 11, 0x6fae43], [16, -12, 7, 0x9cd06a], [-18, -10, 8, 0x77b64d], [0, -26, 14, 0x86c257]]
    .forEach(([x, z, r, col]) => g.add(mesh(new THREE.SphereGeometry(r, 40, 20), mat(col, { roughness: 0.95 }), [x, -r * 0.62, z], [1.6, 1, 1])));
  // het dorp in de verte: kerkje met twee torentjes + huisjes
  const town = new THREE.Group(); town.position.set(-6, 1.2, -19); g.add(town);
  town.add(mesh(new THREE.BoxGeometry(2, 1.6, 1), mat(0xf3e1c0), [0, 0.8, 0]));
  for (const s of [-1, 1]) { town.add(mesh(new THREE.BoxGeometry(0.5, 2.6, 0.5), mat(0xf3e1c0), [s * 0.8, 1.3, 0.1])); town.add(mesh(new THREE.SphereGeometry(0.3, 16, 10), mat(0xe07a3a), [s * 0.8, 2.7, 0.1])); }
  [[2.2, 0xf4a6c6], [3.4, 0xffd166], [-2.4, 0x4cc9f0], [-3.5, 0x90be6d]].forEach(([x, col]) => {
    town.add(mesh(new THREE.BoxGeometry(1, 0.9, 0.8), mat(col), [x, 0.45, 0.3]));
    town.add(mesh(new THREE.ConeGeometry(0.75, 0.5, 4), mat(0xc2523c), [x, 1.15, 0.3], [1, 1, 0.8], [0, Math.PI / 4, 0]));
  });
  // bloemen: honderden, behalve op het pad waar Pepe loopt (z tussen -0.3 en 0.9)
  const r = rng(7);
  for (let k = 0; k < 420; k++) {
    const x = (r() - 0.5) * 16, z = -7 + r() * 11;
    if (z > -0.45 && z < 1.0 && Math.abs(x) < 7) continue;
    const f = flowerMesh(FLOWER_COLORS[k % FLOWER_COLORS.length], 0.8 + r() * 0.5);
    f.position.set(x, 0, z); f.rotation.y = r() * 6; f.userData.ph = r() * 6;
    g.add(f); (T.flowers ||= []).push(f);
  }
  // graspolletjes
  for (let k = 0; k < 120; k++) {
    const x = (r() - 0.5) * 14, z = -6 + r() * 10;
    g.add(mesh(new THREE.ConeGeometry(0.05, 0.22, 5), mat(0x5e9e36), [x, 0.1, z], [1, 1, 1], [0, 0, (r() - 0.5) * 0.4]));
  }
  // boom
  const tree = new THREE.Group(); tree.position.set(-3.2, 0, -2.2); g.add(tree); T.tree = tree;
  tree.add(mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.4, 14), mat(0x7a4a2a), [0, 1.2, 0]));
  const crown = new THREE.Group(); crown.position.set(0, 2.6, 0); tree.add(crown); T.crown = crown;
  [[0, 0, 0, 1.2], [0.8, -0.2, 0.2, 0.85], [-0.8, -0.1, 0.1, 0.9], [0.2, 0.6, -0.2, 0.8]].forEach(([x, y, z, rr]) =>
    crown.add(mesh(new THREE.SphereGeometry(rr, 24, 16), mat(0x5aa83a, { roughness: 0.85 }), [x, y, z])));
  // houten hek achter het pad
  for (let k = 0; k < 9; k++) g.add(mesh(rb(0.1, 0.8, 0.1, 0.02), mat(0x9a6a3a), [-4 + k * 1.1, 0.4, -1.4]));
  for (const y of [0.35, 0.65]) g.add(mesh(rb(9, 0.07, 0.05, 0.02), mat(0xa8784a), [0.4, y, -1.38]));
  // de steen en de modderplas
  g.add(mesh(new THREE.DodecahedronGeometry(0.16, 1), mat(0x8a8a86, { roughness: 0.9 }), [CAMPO.rock.x, 0.08, CAMPO.rock.z], [1.3, 0.7, 1]));
  g.add(mesh(new THREE.CircleGeometry(0.75, 32), mat(0x6b4426, { roughness: 0.3, metalness: 0.1 }), [CAMPO.mud.x, 0.012, CAMPO.mud.z], [1.3, 0.6, 1], [-Math.PI / 2, 0, 0]));
  // licht voor het veld
  T.sun = new THREE.DirectionalLight(0xfff1d6, 1.2); T.sun.position.set(4, 8, 6); g.add(T.sun);
  return g;
}

// wind: bloemen en boom buigen mee
export function updateCampo(t, sc) {
  const w = sc.wind !== undefined ? Math.max(0, Math.min(1, (t - sc.start - sc.wind) / 0.3)) : 0;   // "wind": t = vlaag vanaf t s
  (T.flowers || []).forEach((f) => { f.rotation.z = -w * (0.45 + 0.25 * Math.sin(t * 9 + f.userData.ph)) + Math.sin(t * 1.5 + f.userData.ph) * 0.05; });
  if (T.crown) { T.crown.rotation.z = -(w * (0.18 + 0.06 * Math.sin(t * 7)) + 0.02 * Math.sin(t)); T.crown.position.x = 0.25 * w; }
}
