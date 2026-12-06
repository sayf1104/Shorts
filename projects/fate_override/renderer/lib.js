// Shared helpers: materials, meshes, procedural canvas textures, easing.
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../../renderer3d/vendor/addons/RoundedBoxGeometry.js";

export { THREE, RoundedBoxGeometry };

const cache = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o, (k, v) => (v && v.isTexture ? v.uuid : v));
  if (!cache.has(key)) {
    const M = o.physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const { physical, ...rest } = o;
    cache.set(key, new M({ color, roughness: 0.6, metalness: 0, ...rest }));
  }
  return cache.get(key);
}
export const freshMat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

export function mesh(geo, m, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0], shadow = true) {
  const x = new THREE.Mesh(geo, m);
  x.position.set(...pos); x.scale.set(...scale); x.rotation.set(...rot);
  x.castShadow = shadow; x.receiveShadow = true;
  return x;
}
export const sph = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
export const rbox = (w, h, d, r = 0.03, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, s = 24) => new THREE.CylinderGeometry(rt, rb, h, s);
export const cap = (r, l, s = 16) => new THREE.CapsuleGeometry(r, l, 6, s);

export function group(...kids) { const g = new THREE.Group(); kids.forEach((k) => k && g.add(k)); return g; }

// ---------- canvas textures ----------
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export const tex = {
  marble: (base = "#e9e4da", vein = "rgba(120,110,100,0.35)", tile = "#d9d2c5") => canvasTex(512, 512, (g, w, h) => {
    const r = rng(7);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = (i + j) % 2 ? base : tile; g.fillRect(i * 256, j * 256, 256, 256);
    }
    g.strokeStyle = vein; g.lineWidth = 1.5;
    for (let k = 0; k < 26; k++) {
      g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y);
      for (let s = 0; s < 8; s++) { x += (r() - 0.5) * 90; y += r() * 60; g.lineTo(x, y); }
      g.stroke();
    }
    g.strokeStyle = "rgba(60,50,40,0.35)"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.strokeRect(256, 256, 256, 256);
    g.strokeRect(256, 0, 256, 256); g.strokeRect(0, 256, 256, 256);
  }, [6, 6]),
  wood: (a = "#7a4a2a", b = "#5e3820") => canvasTex(256, 512, (g, w, h) => {
    const r = rng(3);
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 60; k++) {
      g.strokeStyle = `rgba(40,20,10,${0.08 + r() * 0.15})`; g.lineWidth = 1 + r() * 3;
      g.beginPath(); const x = r() * w; g.moveTo(x, 0);
      g.bezierCurveTo(x + (r() - 0.5) * 30, h / 3, x + (r() - 0.5) * 30, (2 * h) / 3, x + (r() - 0.5) * 20, h); g.stroke();
    }
    g.fillStyle = b; for (let k = 1; k < 4; k++) g.fillRect((k * w) / 4 - 1, 0, 2, h);
  }, [2, 1]),
  asphalt: (base = "#2b2d31") => canvasTex(512, 512, (g, w, h) => {
    const r = rng(11);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 6000; k++) { const v = 30 + r() * 40; g.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; g.fillRect(r() * w, r() * h, 2, 2); }
  }, [8, 8]),
  bricks: (a = "#8a4b3a", m = "#c9b9a8") => canvasTex(512, 512, (g, w, h) => {
    const r = rng(5);
    g.fillStyle = m; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 9; x++) {
      const v = (r() - 0.5) * 30;
      g.fillStyle = shade(a, v); g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28);
    }
  }, [3, 3]),
  wallpaper: (a = "#2f4a3e", b = "#355445") => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    g.fillStyle = b; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 14, h);
  }, [10, 4]),
  carpet: (a = "#6b2a2a") => canvasTex(256, 256, (g, w, h) => {
    const r = rng(9);
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 4000; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.15})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }, [6, 6]),
  lemon: () => canvasTex(512, 256, (g, w, h) => {
    const r = rng(13);
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "#ffe14a"); grd.addColorStop(0.5, "#ffd21f"); grd.addColorStop(1, "#e6b800");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 2500; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,250,200" : "190,140,0"},${0.15 + r() * 0.25})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 2.2, 0, 7); g.fill(); }
  }),
  soft: () => canvasTex(128, 128, (g, w, h) => {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.4, "rgba(255,255,255,0.6)"); grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }),
};

export function shade(hex, v) {
  const n = parseInt(hex.slice(1), 16);
  const c = (s) => Math.max(0, Math.min(255, ((n >> s) & 255) + v));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

// text sign as a canvas texture on a plane
export function sign(text, { w = 2, h = 0.5, bg = "#0f2a44", fg = "#f2d17a", font = "Anton", px = 160, border = null, align = "center" } = {}) {
  const W = 1024, H = Math.round((1024 * h) / w);
  const t = canvasTex(W, H, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (border) { g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(10, 10, W - 20, H - 20); }
    g.fillStyle = fg; g.textAlign = align; g.textBaseline = "middle";
    let size = px; g.font = `${size}px ${font}`;
    while (g.measureText(text).width > W * 0.9 && size > 10) { size -= 4; g.font = `${size}px ${font}`; }
    g.fillText(text, align === "center" ? W / 2 : 40, H / 2 + size * 0.05);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }));
}

// ---------- easing / math ----------
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
export const easeIn = (u) => Math.pow(clamp(u), 3);
export const easeInOut = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOutBack = (u) => { u = clamp(u); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
export const decay = (d, len) => (d < 0 || d > len ? 0 : 1 - d / len);
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
// smooth deterministic noise
export function noise1(t, seed = 0) {
  return Math.sin(t * 1.7 + seed) * 0.5 + Math.sin(t * 2.9 + seed * 1.3) * 0.3 + Math.sin(t * 5.3 + seed * 2.1) * 0.2;
}
