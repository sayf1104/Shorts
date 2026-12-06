// Shared building blocks for all sets: canvas textures, sky, vehicles, street furniture, particles.
import * as THREE from "three";
import { RoundedBoxGeometry } from "../vendor/addons/RoundedBoxGeometry.js";
import { mat } from "../components/rig.js";
export { mat };

export const G = () => new THREE.Group();
export function mesh(geo, m, cast = true, recv = true) { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = recv; return o; }
export const box = (w, h, d, m, cast = true) => mesh(new THREE.BoxGeometry(w, h, d), m, cast);
export const rbox = (w, h, d, r, m, cast = true) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m, cast);
export const cyl = (rt, rb, h, m, seg = 20) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
export const sph = (r, m, w = 24, h = 16) => mesh(new THREE.SphereGeometry(r, w, h), m);
export function at(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }

// deterministic random
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------------------------------------------------------------- canvas textures
export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.linear ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  t.userData.canvas = c; t.userData.ctx = g;
  return t;
}
export function noiseFill(g, w, h, base, amt, seed = 7, size = 2) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < (w * h) / (size * size * 3); i++) {
    const v = (r() - 0.5) * amt;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    g.fillRect(r() * w, r() * h, size, size);
  }
}
export function textTex(text, o = {}) {
  const w = o.w || 1024, h = o.h || 256;
  return canvasTex(w, h, (g) => {
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = o.color || "#fff";
    g.font = `${o.weight || ""} ${o.size || 150}px ${o.font || "Oswald"}`;
    g.textAlign = o.align || "center"; g.textBaseline = "middle";
    if (o.spacing) g.letterSpacing = o.spacing + "px";
    g.fillText(text, o.align === "left" ? (o.x ?? 20) : w / 2, h / 2 + (o.dy || 0));
  });
}
export function windowsTex(cols, rows, wall, win, lit = 0.25, seed = 3, frame = "#222") {
  return canvasTex(512, 512, (g, w, h) => {
    noiseFill(g, w, h, wall, 0.08, seed);
    const r = rng(seed);
    const cw = w / cols, rh = h / rows;
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
      g.fillStyle = frame; g.fillRect(x * cw + cw * 0.18, y * rh + rh * 0.18, cw * 0.64, rh * 0.62);
      g.fillStyle = r() < lit ? "#ffd99a" : win; g.fillRect(x * cw + cw * 0.22, y * rh + rh * 0.22, cw * 0.56, rh * 0.54);
    }
  });
}
export function tilesTex(a, b, n = 8) {
  return canvasTex(512, 512, (g, w, h) => {
    const s = w / n;
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * s, y * s, s, s); }
    g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 2;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  }, { repeat: [4, 4] });
}

// ---------------------------------------------------------------- sky + light rigs
export function skyDome(top, bottom, radius = 150, horizon = null) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) }, hz: { value: new THREE.Color(horizon || bottom) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 bottom; uniform vec3 hz; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(hz, top, pow(clamp(h*1.6,0.0,1.0),0.7)) : bottom; gl_FragColor = vec4(c,1.0); }",
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), m);
  s.renderOrder = -1; s.castShadow = false; s.receiveShadow = false;
  return s;
}
export function keyLight(color, intensity, pos, target, angle = 0.5, shadow = true, mapSize = 1024) {
  const l = new THREE.SpotLight(color, intensity, 0, angle, 0.65, 1.2);
  l.position.set(...pos); l.target.position.set(...target);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(mapSize, mapSize); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 4; }
  return l;
}
export function sunLight(color, intensity, pos, size = 20, mapSize = 2048) {
  const l = new THREE.DirectionalLight(color, intensity);
  l.position.set(...pos); l.castShadow = true; l.shadow.mapSize.set(mapSize, mapSize);
  const c = l.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 1; c.far = 120;
  l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03;
  return l;
}

// volumetric-looking light cone (additive, no depth write)
export function lightCone(r, h, color, opacity = 0.07) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const g = new THREE.ConeGeometry(r, h, 40, 1, true);
  g.translate(0, -h / 2, 0);
  const o = new THREE.Mesh(g, m); o.castShadow = false; o.receiveShadow = false;
  return o;
}

// soft round sprite texture for particles
let _soft = null;
export function softTex() {
  if (_soft) return _soft;
  _soft = canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
  return _soft;
}
export function dust(n, box3, color = 0xffe2b0, size = 0.03, opacity = 0.6, seed = 5) {
  const r = rng(seed);
  const pos = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) { base.push([box3[0] + r() * (box3[3] - box3[0]), box3[1] + r() * (box3[4] - box3[1]), box3[2] + r() * (box3[5] - box3[2]), r() * 6.28]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color, size, map: softTex(), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const p = new THREE.Points(geo, m); p.frustumCulled = false;
  p.userData.update = (t) => {
    for (let i = 0; i < n; i++) {
      const b = base[i];
      pos[i * 3] = b[0] + Math.sin(t * 0.3 + b[3]) * 0.15;
      pos[i * 3 + 1] = b[1] + ((t * 0.05 + b[3]) % 1) * 0.3;
      pos[i * 3 + 2] = b[2] + Math.cos(t * 0.25 + b[3]) * 0.15;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return p;
}

// cloud of billboards (smoke / dye) driven by a time parameter
export function puffCloud(n, color, seed = 9) {
  const g = G(); const r = rng(seed); const items = [];
  const tex = softTex();
  for (let i = 0; i < n; i++) {
    const m = new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity: 0, depthWrite: false });
    const s = new THREE.Sprite(m); g.add(s);
    items.push({ s, dir: new THREE.Vector3(r() - 0.5, r() * 0.8, r() - 0.5).normalize(), sp: 0.4 + r() * 1.2, sz: 0.15 + r() * 0.4, d: r() * 0.25 });
  }
  g.userData.items = items;
  g.userData.update = (age, spread = 1, maxOp = 0.9, bounds = null) => {
    for (const it of items) {
      const a = age - it.d;
      if (a <= 0) { it.s.visible = false; continue; }
      it.s.visible = true;
      const k = 1 - Math.exp(-a * 2.2 * it.sp);
      const p = it.dir.clone().multiplyScalar(k * spread * it.sp);
      if (bounds) { p.x = Math.max(bounds[0], Math.min(bounds[1], p.x)); p.y = Math.max(bounds[2], Math.min(bounds[3], p.y)); p.z = Math.max(bounds[4], Math.min(bounds[5], p.z)); }
      it.s.position.copy(p);
      it.s.scale.setScalar(it.sz * (0.4 + k * 2.4));
      it.s.material.opacity = maxOp * Math.min(1, a * 6) * Math.max(0.25, 1 - a * 0.08);
    }
  };
  return g;
}

// ---------------------------------------------------------------- vehicles
export function makeCar(kind = "sedan", color = 0x6d7b8a) {
  const g = G();
  const body = kind === "taxi" ? 0xf2c218 : kind === "police" ? 0xf4f4f4 : color;
  const bm = mat(body, 0.32, 0.25);
  const lower = rbox(1.85, 0.62, 4.5, 0.18, bm); lower.position.y = 0.58; g.add(lower);
  const cab = rbox(1.6, 0.6, 2.4, 0.22, bm); cab.position.set(0, 1.12, -0.2); g.add(cab);
  const glass = mat(0x1a232c, 0.08, 0.6, { transparent: true, opacity: 0.85 });
  const ws = box(1.5, 0.48, 0.05, glass); ws.position.set(0, 1.14, 1.02); ws.rotation.x = -0.45; g.add(ws);
  const rw = box(1.5, 0.45, 0.05, glass); rw.position.set(0, 1.14, -1.42); rw.rotation.x = 0.45; g.add(rw);
  for (const sx of [-1, 1]) { const sw = box(0.04, 0.42, 2.0, glass); sw.position.set(sx * 0.81, 1.15, -0.2); g.add(sw); }
  const tire = mat(0x151515, 0.8), rim = mat(0xbfc4c9, 0.3, 0.8);
  g.userData.wheels = [];
  for (const [x, z] of [[-0.85, 1.45], [0.85, 1.45], [-0.85, -1.45], [0.85, -1.45]]) {
    const w = G(); w.position.set(x, 0.36, z);
    const t = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 24), tire); t.rotation.z = Math.PI / 2; w.add(t);
    const r = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.27, 12), rim); r.rotation.z = Math.PI / 2; w.add(r);
    g.add(w); g.userData.wheels.push(w);
  }
  const hl = mat(0xfff6dc, 0.2, 0, { emissive: 0xfff0c0, emissiveIntensity: 0.9 });
  const tl = mat(0x8a0d0d, 0.3, 0, { emissive: 0xff2020, emissiveIntensity: 0.5 });
  for (const sx of [-1, 1]) {
    const h = rbox(0.38, 0.14, 0.06, 0.04, hl); h.position.set(sx * 0.62, 0.72, 2.24); g.add(h);
    const tt = rbox(0.38, 0.14, 0.06, 0.04, tl); tt.position.set(sx * 0.62, 0.74, -2.24); g.add(tt);
  }
  if (kind === "taxi") {
    const sign = rbox(0.6, 0.22, 0.22, 0.05, mat(0xffffff, 0.4, 0, { emissive: 0xfff2b0, emissiveIntensity: 0.5 })); sign.position.set(0, 1.54, -0.2); g.add(sign);
    const t = textTex("TAXI", { w: 256, h: 96, size: 80, color: "#111", bg: "#fff6cf", font: "Anton" });
    for (const sz of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(0.5, 0.18), new THREE.MeshBasicMaterial({ map: t })); p.position.set(0, 1.54, -0.2 + sz * 0.112); if (sz < 0) p.rotation.y = Math.PI; g.add(p); }
    const chk = canvasTex(256, 32, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#111" : "#f2c218"; c.fillRect(i * 16, 0, 16, 16); c.fillStyle = i % 2 ? "#f2c218" : "#111"; c.fillRect(i * 16, 16, 16, 16); } });
    for (const sx of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(3.6, 0.12), new THREE.MeshBasicMaterial({ map: chk })); p.position.set(sx * 0.93, 0.7, 0); p.rotation.y = sx * Math.PI / 2; g.add(p); }
  }
  if (kind === "police") {
    const door = mat(0x15223a, 0.35, 0.2);
    for (const sx of [-1, 1]) { const d = box(0.02, 0.5, 2.2, door); d.position.set(sx * 0.93, 0.62, -0.1); g.add(d); }
    const bar = G(); bar.position.set(0, 1.5, -0.2); g.add(bar);
    const red = mat(0xff1a1a, 0.3, 0, { emissive: 0xff0000, emissiveIntensity: 0 });
    const blue = mat(0x1a4dff, 0.3, 0, { emissive: 0x0040ff, emissiveIntensity: 0 });
    const rL = rbox(0.55, 0.14, 0.26, 0.05, red); rL.position.x = -0.32; bar.add(rL);
    const bL = rbox(0.55, 0.14, 0.26, 0.05, blue); bL.position.x = 0.32; bar.add(bL);
    g.userData.lightbar = { red, blue };
  }
  return g;
}
export function updatePolice(car, t, on = true) {
  const lb = car.userData.lightbar; if (!lb) return;
  const ph = (t * 3.2) % 1;
  lb.red.emissiveIntensity = on ? (ph < 0.5 ? 3.5 : 0.2) : 0;
  lb.blue.emissiveIntensity = on ? (ph >= 0.5 ? 3.5 : 0.2) : 0;
  if (car.userData.lights) { car.userData.lights[0].intensity = on ? (ph < 0.5 ? 18 : 0.5) : 0; car.userData.lights[1].intensity = on ? (ph >= 0.5 ? 18 : 0.5) : 0; }
}
export function addPoliceLights(car) {
  const r = new THREE.PointLight(0xff2020, 0, 14, 1.6); r.position.set(-0.6, 1.9, -0.2); car.add(r);
  const b = new THREE.PointLight(0x2050ff, 0, 14, 1.6); b.position.set(0.6, 1.9, -0.2); car.add(b);
  car.userData.lights = [r, b];
}

// ---------------------------------------------------------------- street furniture
export function streetLamp(style = "us") {
  const g = G();
  const pm = mat(style === "london" ? 0x111214 : 0x3a3f45, 0.5, 0.6);
  const p = cyl(0.06, 0.09, 4.2, pm, 12); p.position.y = 2.1; g.add(p);
  if (style === "london") {
    const head = rbox(0.4, 0.5, 0.4, 0.05, pm); head.position.y = 4.4; g.add(head);
    const glow = box(0.3, 0.36, 0.3, mat(0xffe7a8, 0.4, 0, { emissive: 0xffd27a, emissiveIntensity: 1.2 })); glow.position.y = 4.4; g.add(glow);
  } else {
    const arm = box(0.08, 0.08, 1.2, pm); arm.position.set(0, 4.15, 0.55); g.add(arm);
    const head = rbox(0.5, 0.14, 0.3, 0.05, pm); head.position.set(0, 4.1, 1.1); g.add(head);
    const glow = box(0.42, 0.04, 0.24, mat(0xfff0cc, 0.4, 0, { emissive: 0xffe2a0, emissiveIntensity: 1.0 })); glow.position.set(0, 4.03, 1.1); g.add(glow);
  }
  return g;
}
export function tree(bare = false, seed = 1, leaf = 0x5c7f3a) {
  const g = G(); const r = rng(seed);
  const tm = mat(0x4a3526, 0.9);
  const tr = cyl(0.12, 0.2, 2.6, tm, 10); tr.position.y = 1.3; g.add(tr);
  if (bare) {
    for (let i = 0; i < 7; i++) {
      const b = cyl(0.03, 0.07, 1.6 + r(), tm, 6); b.position.y = 2.4 + r() * 0.6;
      b.rotation.z = (r() - 0.5) * 1.6; b.rotation.x = (r() - 0.5) * 1.2; b.translateY(0.7); g.add(b);
    }
  } else {
    const lm = mat(leaf, 0.85);
    for (let i = 0; i < 5; i++) { const s = sph(0.9 + r() * 0.5, lm, 16, 12); s.position.set((r() - 0.5) * 1.2, 3.1 + r() * 0.9, (r() - 0.5) * 1.2); g.add(s); }
  }
  return g;
}
export function hydrant() {
  const g = G(); const m = mat(0xb8261c, 0.5);
  const b = cyl(0.13, 0.15, 0.6, m, 14); b.position.y = 0.3; g.add(b);
  const t = sph(0.14, m, 14, 10); t.position.y = 0.62; g.add(t);
  return g;
}
export function bench() {
  const g = G(); const w = mat(0x6b4a2f, 0.8), m = mat(0x222, 0.5, 0.6);
  const s = box(1.6, 0.06, 0.45, w); s.position.y = 0.46; g.add(s);
  const bk = box(1.6, 0.4, 0.05, w); bk.position.set(0, 0.75, -0.2); g.add(bk);
  for (const x of [-0.7, 0.7]) { const l = box(0.06, 0.46, 0.4, m); l.position.set(x, 0.23, 0); g.add(l); }
  return g;
}
export function phoneBox() {
  const g = G(); const m = mat(0xb5121b, 0.45);
  const b = rbox(0.9, 2.5, 0.9, 0.05, m); b.position.y = 1.25; g.add(b);
  const glass = mat(0x223038, 0.1, 0.4, { transparent: true, opacity: 0.6 });
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const p = mesh(new THREE.PlaneGeometry(0.62, 1.6), glass); p.position.set(Math.sin(ry) * 0.46, 1.2, Math.cos(ry) * 0.46); p.rotation.y = ry; g.add(p); }
  const top = rbox(0.96, 0.2, 0.96, 0.06, m); top.position.y = 2.55; g.add(top);
  return g;
}
export function bicycle() {
  const g = G(); const fm = mat(0x1d5f8a, 0.4, 0.5), tm = mat(0x111, 0.8);
  for (const z of [-0.55, 0.55]) { const w = mesh(new THREE.TorusGeometry(0.33, 0.03, 8, 28), tm); w.position.set(0, 0.34, z); w.rotation.y = Math.PI / 2; g.add(w); }
  const f1 = cyl(0.025, 0.025, 1.0, fm, 8); f1.position.set(0, 0.62, 0); f1.rotation.x = Math.PI / 2; g.add(f1);
  const f2 = cyl(0.025, 0.025, 0.6, fm, 8); f2.position.set(0, 0.55, -0.18); f2.rotation.x = 0.35; g.add(f2);
  const seat = rbox(0.12, 0.05, 0.25, 0.02, tm); seat.position.set(0, 0.88, -0.25); g.add(seat);
  const bar = cyl(0.02, 0.02, 0.55, tm, 8); bar.position.set(0, 1.0, 0.45); bar.rotation.z = Math.PI / 2; g.add(bar);
  const stem = cyl(0.02, 0.02, 0.45, fm, 8); stem.position.set(0, 0.8, 0.48); g.add(stem);
  return g;
}

// generic wall-mounted security camera
export function securityCam() {
  const g = G();
  const hm = mat(0xdedfe2, 0.35, 0.1), dm = mat(0x2a2c30, 0.4, 0.3);
  const mount = rbox(0.14, 0.2, 0.08, 0.02, dm); mount.position.set(0, 0, -0.32); g.add(mount);
  const arm = cyl(0.025, 0.025, 0.3, dm, 10); arm.rotation.x = Math.PI / 2; arm.position.set(0, 0, -0.18); g.add(arm);
  const head = G(); g.add(head);
  const body = rbox(0.18, 0.16, 0.42, 0.04, hm); body.position.z = 0.05; head.add(body);
  const shade = box(0.22, 0.02, 0.48, hm); shade.position.set(0, 0.095, 0.08); head.add(shade);
  const lensRing = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 28), dm); lensRing.rotation.x = Math.PI / 2; lensRing.position.z = 0.27; head.add(lensRing);
  const lens = mesh(new THREE.CircleGeometry(0.048, 28), mat(0x05070a, 0.03, 0.9)); lens.position.z = 0.292; head.add(lens);
  const glint = mesh(new THREE.CircleGeometry(0.012, 12), mat(0xffffff, 0.1, 0, { emissive: 0x9fd8ff, emissiveIntensity: 1.5 })); glint.position.set(0.015, 0.015, 0.294); head.add(glint);
  const led = sph(0.012, mat(0x400000, 0.3, 0, { emissive: 0xff0000, emissiveIntensity: 2 }), 8, 6); led.position.set(0.06, -0.045, 0.27); head.add(led);
  g.userData.head = head; g.userData.led = led;
  return g;
}
