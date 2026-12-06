// =====================================================================
//  3D-DECOR — het dorp. Zelfde palet als in 2D. Hergebruik tussen video's.
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh } from "./characters3d.js";

const P = {
  skyTop: "#8FD0E8", skyBot: "#FDEBC8", grass: 0x7db04b, grassDark: 0x5e8f3a, cobble: 0xe2c9a0, cobbleDark: 0xc9ac80,
  wall: 0xf3e2c3, wall2: 0xe9c99b, roof: 0xc2523c, roof2: 0x8e4a6b, wood: 0xb9834f, woodDark: 0x8c5e33,
  window: 0x9ed8f0, leaf: [0xe8762b, 0xd9452b, 0xf2b33d, 0x6e9e45],
};

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function skyTexture() {
  const c = document.createElement("canvas"); c.width = 4; c.height = 512;
  const g = c.getContext("2d"), grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, P.skyTop); grd.addColorStop(1, P.skyBot);
  g.fillStyle = grd; g.fillRect(0, 0, 4, 512);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function house(x, z, w, h, d, wall, roof, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z); g.rotation.y = rotY;
  g.add(mesh(new RoundedBoxGeometry(w, h, d, 3, 0.06), mat(wall, { roughness: 0.85 }), [0, h / 2, 0]));
  const r = mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.75, 4), mat(roof, { roughness: 0.7 }), [0, h + h * 0.37, 0], [1, 1, d / w], [0, Math.PI / 4, 0]);
  g.add(r);
  for (const sx of [-0.27, 0.27]) {
    g.add(mesh(new RoundedBoxGeometry(w * 0.2, h * 0.24, 0.08, 2, 0.02), mat(P.window, { roughness: 0.15, metalness: 0.1, emissive: 0x223344, emissiveIntensity: 0.2 }), [sx * w, h * 0.68, d / 2 + 0.01]));
    g.add(mesh(new THREE.BoxGeometry(w * 0.24, 0.05, 0.12), mat(P.woodDark), [sx * w, h * 0.54, d / 2 + 0.03]));
  }
  g.add(mesh(new RoundedBoxGeometry(w * 0.2, h * 0.38, 0.08, 2, 0.03), mat(P.woodDark), [0, h * 0.19, d / 2 + 0.01]));
  g.add(mesh(new THREE.BoxGeometry(0.3, 0.7, 0.3), mat(0x9a6a5a), [w * 0.25, h + h * 0.55, -d * 0.1]));
  return g;
}

function church(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(mesh(new RoundedBoxGeometry(1.8, 5, 1.8, 3, 0.05), mat(P.wall2, { roughness: 0.85 }), [0, 2.5, 0]));
  g.add(mesh(new THREE.ConeGeometry(1.45, 3, 4), mat(0x5b7fa6, { roughness: 0.6 }), [0, 6.5, 0], [1, 1, 1], [0, Math.PI / 4, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 32), mat(0xffffff), [0, 3.9, 0.92], [1, 1, 1], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.05, 0.32, 0.03), mat(0x2b1d14), [0, 4.0, 0.97]));
  g.add(mesh(new THREE.BoxGeometry(0.22, 0.05, 0.03), mat(0x2b1d14), [0.09, 3.9, 0.97]));
  g.add(mesh(new THREE.BoxGeometry(0.06, 0.7, 0.06), mat(0x2b1d14), [0, 8.3, 0]));
  g.add(mesh(new THREE.BoxGeometry(0.4, 0.06, 0.06), mat(0x2b1d14), [0, 8.4, 0]));
  return g;
}

function tree(x, z, s, r) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.6, 12), mat(0x7a4e2d, { roughness: 0.9 }), [0, 0.8, 0]));
  for (let k = 0; k < 5; k++) {
    const col = P.leaf[Math.floor(r() * 3)];
    g.add(mesh(new THREE.SphereGeometry(0.6 + r() * 0.3, 24, 16), mat(col, { roughness: 0.8 }), [(r() - 0.5) * 0.9, 1.9 + r() * 0.8, (r() - 0.5) * 0.9]));
  }
  return g;
}

function fence(x0, x1, z) {
  const g = new THREE.Group(); const m = mat(P.wood, { roughness: 0.8 });
  for (let x = x0; x <= x1; x += 0.55) g.add(mesh(new RoundedBoxGeometry(0.12, 0.8, 0.06, 2, 0.02), m, [x, 0.4, z]));
  g.add(mesh(new THREE.BoxGeometry(x1 - x0 + 0.2, 0.08, 0.04), m, [(x0 + x1) / 2, 0.55, z + 0.04]));
  g.add(mesh(new THREE.BoxGeometry(x1 - x0 + 0.2, 0.08, 0.04), m, [(x0 + x1) / 2, 0.25, z + 0.04]));
  return g;
}

function lamp(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.6, 12), mat(0x2f3b45, { metalness: 0.4, roughness: 0.4 }), [0, 1.3, 0]));
  g.add(mesh(new THREE.SphereGeometry(0.18, 20, 14), mat(0xfff2b0, { emissive: 0xffd36b, emissiveIntensity: 0.4 }), [0, 2.7, 0]));
  return g;
}

export function buildWorld(scene) {
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(new THREE.Color(P.skyBot), 16, 48);

  const hemi = new THREE.HemisphereLight(0xcfe9ff, 0x8a6a45, 1.15);
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.4);
  sun.position.set(5, 9, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(0xffd9b0, 0.7); rim.position.set(-6, 4, -6);
  scene.add(hemi, sun, rim);

  const ground = mesh(new THREE.CircleGeometry(60, 64), mat(P.grass, { roughness: 0.95 }), [0, 0, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  scene.add(ground);
  scene.add(mesh(new THREE.CircleGeometry(6.5, 64), mat(P.cobble, { roughness: 0.9 }), [0, 0.005, -1], [1, 1, 1], [-Math.PI / 2, 0, 0]));
  const r = rng(11);
  for (let k = 0; k < 90; k++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 6.2;
    scene.add(mesh(new THREE.CylinderGeometry(0.16 + r() * 0.1, 0.18 + r() * 0.1, 0.02, 10), mat(P.cobbleDark, { roughness: 0.9 }), [Math.cos(a) * d, 0.012, -1 + Math.sin(a) * d], [1, 1, 0.7]));
  }
  // huizen in een boog achter het plein
  const houses = [[-7.5, -7, 2.6, 2.4, 2.4, P.wall, P.roof, 0.5], [-4.2, -8.5, 2.4, 2.2, 2.2, P.wall2, P.roof2, 0.2],
                  [3.6, -8.6, 2.6, 2.5, 2.3, P.wall, P.roof, -0.15], [6.9, -7.2, 2.4, 2.2, 2.4, P.wall2, P.roof2, -0.5],
                  [9.5, -4, 2.4, 2.3, 2.4, P.wall, P.roof, -1.0], [-9.8, -3.8, 2.5, 2.4, 2.4, P.wall2, P.roof, 1.0]];
  for (const h of houses) scene.add(house(...h));
  scene.add(church(0, -10.5));
  for (const [x, z, s] of [[-2.2, -7.2, 1], [2.0, -7.6, 1.1], [-6, -4.5, 0.9], [6.2, -4.2, 1], [-11, -9, 1.3], [11.5, -9, 1.2], [-3.5, -13, 1.4], [4, -13.5, 1.3]])
    scene.add(tree(x, z, s, r));
  scene.add(fence(-5, -2.8, -5.4), fence(2.8, 5, -5.6));
  scene.add(lamp(-3.6, -2.5), lamp(3.6, -2.5));
  // heuvels op de achtergrond
  for (const [x, z, s, c] of [[-14, -26, 12, 0x9cc06a], [10, -28, 14, 0x9cc06a], [0, -34, 16, 0x8cb35c]])
    scene.add(mesh(new THREE.SphereGeometry(1, 32, 16), mat(c, { roughness: 1 }), [x, -s * 0.55, z], [s, s, s * 0.6]));
}

// ---------- props ----------
export function buildTablePie() {
  const g = new THREE.Group();
  const wood = mat(P.wood, { roughness: 0.7 });
  g.add(mesh(new RoundedBoxGeometry(1.3, 0.08, 0.8, 3, 0.03), wood, [0, 0.82, 0]));
  for (const [x, z] of [[-0.55, -0.32], [0.55, -0.32], [-0.55, 0.32], [0.55, 0.32]]) g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 10), wood, [x, 0.4, z]));
  g.add(mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.04, 40), mat(0xffffff, { roughness: 0.25 }), [0, 0.88, 0]));
  const r = rng(5);
  for (let k = 0; k < 9; k++) g.add(mesh(new THREE.SphereGeometry(0.025, 8, 6), mat(0xd9a05b), [(r() - 0.5) * 0.4, 0.91, (r() - 0.5) * 0.4]));
  g.add(mesh(new RoundedBoxGeometry(0.03, 0.01, 0.3, 1, 0.004), mat(0xcccccc, { metalness: 0.9, roughness: 0.25 }), [0.4, 0.87, 0.1], [1, 1, 1], [0, 0.4, 0]));
  return { group: g, headY: 0.9, height: 1, update() {} };
}

export function buildFork() {
  const g = new THREE.Group();
  const steel = mat(0xdfe4ea, { metalness: 0.95, roughness: 0.18 });
  g.add(mesh(new RoundedBoxGeometry(0.16, 1.6, 0.06, 3, 0.03), steel, [0, 1.1, 0]));
  g.add(mesh(new RoundedBoxGeometry(0.42, 0.18, 0.06, 3, 0.03), steel, [0, 0.25, 0]));
  for (let k = 0; k < 4; k++) g.add(mesh(new RoundedBoxGeometry(0.05, 0.55, 0.05, 2, 0.02), steel, [-0.15 + k * 0.1, -0.1, 0]));
  return g;
}

export const SET_PROPS = { table_empty_pie: buildTablePie };
