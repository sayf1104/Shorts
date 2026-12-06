// =====================================================================
//  PROPS — every object the actors touch. All procedural, no external assets.
// =====================================================================
import { THREE, mat, mesh, sph, rbox, box, cyl, cap, group, canvasTex, tex, rng, sign } from "./lib.js";

const metal = (c = 0xb8bcc2, r = 0.3) => mat(c, { metalness: 0.85, roughness: r });
const glass = () => new THREE.MeshPhysicalMaterial({ color: 0xcfe6f0, roughness: 0.05, metalness: 0, transmission: 0.0, transparent: true, opacity: 0.18 });

export function cellphone() {
  const g = group(mesh(rbox(0.05, 0.11, 0.016, 0.008), mat(0x1c1d22, { roughness: 0.3 })));
  g.add(mesh(new THREE.PlaneGeometry(0.04, 0.05), mat(0x7fd3ff, { emissive: 0x3aa0ff, emissiveIntensity: 0.6 }), [0, 0.02, 0.0085]));
  for (let k = 0; k < 9; k++) g.add(mesh(rbox(0.009, 0.006, 0.004, 0.002), mat(0x9a9aa0), [(k % 3 - 1) * 0.012, -0.018 - Math.floor(k / 3) * 0.01, 0.009]));
  return g;
}

export function deskPhone() {
  const base = group(mesh(rbox(0.22, 0.07, 0.18, 0.03), mat(0xe8e2d4, { roughness: 0.4 }), [0, 0.035, 0]));
  for (let k = 0; k < 12; k++) base.add(mesh(rbox(0.025, 0.01, 0.02, 0.004), mat(0x555a60), [(k % 3 - 1) * 0.035, 0.072, 0.06 - Math.floor(k / 3) * 0.028]));
  const handset = group(
    mesh(cap(0.022, 0.16, 10), mat(0xe8e2d4, { roughness: 0.4 }), [0, 0, 0], [1, 1, 0.8], [0, 0, Math.PI / 2]),
    mesh(sph(0.035, 16, 12), mat(0xe8e2d4, { roughness: 0.4 }), [-0.1, -0.015, 0], [1, 0.7, 0.9]),
    mesh(sph(0.035, 16, 12), mat(0xe8e2d4, { roughness: 0.4 }), [0.1, -0.015, 0], [1, 0.7, 0.9]));
  handset.position.set(0, 0.105, -0.03);
  base.add(handset);
  return { group: base, handset };
}

export const billTex = () => canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = "#b9d1a6"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#4f6e45"; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = "#4f6e45"; g.beginPath(); g.ellipse(w / 2, h / 2, 34, 42, 0, 0, 7); g.fill();
  g.font = "bold 40px Anton"; g.fillText("100", 18, 50); g.fillText("100", w - 80, h - 18);
});
export function cashStack(n = 1) {
  const g = new THREE.Group();
  const bm = new THREE.MeshStandardMaterial({ map: billTex(), roughness: 0.7 });
  const side = mat(0xc9dcb6, { roughness: 0.9 });
  for (let k = 0; k < n; k++) {
    const s = group(mesh(box(0.156, 0.03, 0.066), [side, side, bm, side, side, side]),
      mesh(box(0.03, 0.032, 0.068), mat(0xd9c38a, { roughness: 0.6 })));
    s.position.set((k % 2) * 0.17 - (n > 1 ? 0.085 : 0), Math.floor(k / 2) * 0.032, 0);
    g.add(s);
  }
  return g;
}

export function moneyBag() {
  const sack = mat(0xc8b38a, { roughness: 0.95 });
  const g = group(mesh(sph(0.16, 24, 18), sack, [0, 0.15, 0], [1, 1.05, 0.9]),
    mesh(cyl(0.05, 0.08, 0.08, 16), sack, [0, 0.31, 0]),
    mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 20), mat(0x6b4a2a), [0, 0.3, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  const s = sign("$", { w: 0.16, h: 0.16, bg: "#c8b38a", fg: "#2f5a2a", px: 300 });
  s.position.set(0, 0.16, 0.146); g.add(s);
  return g;
}

export function emptyBag() {
  const m = mat(0x2f3540, { roughness: 0.9, side: THREE.DoubleSide });
  const g = group(mesh(rbox(0.3, 0.32, 0.08, 0.03), m, [0, -0.2, 0]),
    mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 20, Math.PI), m, [0, -0.04, 0]));
  return g;
}

// pay stub: front = scribbled (illegible) demand note, back = generic stub with NAME / ADDRESS fields
export function payStub() {
  const front = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#f6f1e3"; g.fillRect(0, 0, w, h);
    const r = rng(21);
    g.strokeStyle = "#20304a"; g.lineWidth = 5; g.lineCap = "round";
    for (let line = 0; line < 3; line++) {
      g.beginPath(); let x = 40, y = 70 + line * 60; g.moveTo(x, y);
      while (x < w - 60) { x += 12 + r() * 10; g.quadraticCurveTo(x - 6, y - 18 * r(), x, y + (r() - 0.5) * 10); }
      g.stroke();
    }
  });
  const back = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = "#eef3ea"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#3d6b5a"; g.fillRect(0, 0, w, 70);
    g.fillStyle = "#fff"; g.font = "48px Anton"; g.fillText("EARNINGS STATEMENT", 30, 54);
    g.fillStyle = "#24302b"; g.font = "34px Anton";
    g.fillText("NAME", 40, 140); g.fillText("ADDRESS", 40, 230); g.fillText("PAY PERIOD", 40, 320); g.fillText("NET PAY", 600, 320);
    g.fillStyle = "#3a4440";
    g.fillRect(250, 108, 480, 40); g.fillRect(250, 198, 640, 40);  // redacted fields: no real data
    g.fillRect(250, 290, 250, 36); g.fillRect(760, 290, 200, 36);
    g.strokeStyle = "#9fb3a8"; g.lineWidth = 2;
    for (let y = 370; y < h - 20; y += 34) { g.beginPath(); g.moveTo(40, y); g.lineTo(w - 40, y); g.stroke(); }
    g.setLineDash([12, 10]); g.strokeStyle = "#7a8a80"; g.strokeRect(10, 10, w - 20, h - 20);
  });
  const g = new THREE.Group();
  const pf = mesh(new THREE.PlaneGeometry(0.24, 0.12), new THREE.MeshStandardMaterial({ map: front, roughness: 0.8 }), [0, 0, 0.0005]);
  const pb = mesh(new THREE.PlaneGeometry(0.24, 0.12), new THREE.MeshStandardMaterial({ map: back, roughness: 0.8 }), [0, 0, -0.0005], [1, 1, 1], [0, Math.PI, 0]);
  g.add(pf, pb);
  // highlighter boxes (animated by the engine): NAME and ADDRESS
  const hl = new THREE.MeshBasicMaterial({ color: 0xfff200, transparent: true, opacity: 0.0, depthWrite: false });
  const hlName = mesh(new THREE.PlaneGeometry(0.115, 0.016), hl.clone(), [0.0, 0.0, -0.0012], [1, 1, 1], [0, Math.PI, 0], false);
  const hlAddr = mesh(new THREE.PlaneGeometry(0.15, 0.016), hl.clone(), [-0.0, 0.0, -0.0012], [1, 1, 1], [0, Math.PI, 0], false);
  // positions on the back (mirrored x because the plane is rotated)
  hlName.position.set(0.12 - (250 + 240) / 1024 * 0.24, 0.06 - 128 / 512 * 0.12, -0.0012);
  hlAddr.position.set(0.12 - (250 + 320) / 1024 * 0.24, 0.06 - 218 / 512 * 0.12, -0.0012);
  hlName.scale.set(1.08, 1.5, 1); hlAddr.scale.set(1.08, 1.5, 1);
  g.add(hlName, hlAddr);
  return { group: g, hlName, hlAddr };
}

export function magnifier() {
  const g = group(mesh(new THREE.TorusGeometry(0.06, 0.008, 10, 32), metal(0xc9a04a, 0.25)),
    mesh(cyl(0.06, 0.06, 0.004, 32), new THREE.MeshPhysicalMaterial({ color: 0xe6f4ff, roughness: 0, transparent: true, opacity: 0.25 }), [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
    mesh(cyl(0.012, 0.014, 0.12, 12), mat(0x3a2414, { roughness: 0.5 }), [0, -0.12, 0]));
  return g;
}

export function lemon(scale = 1) {
  const lm = new THREE.MeshPhysicalMaterial({ map: tex.lemon(), roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3,
    bumpMap: tex.lemon(), bumpScale: 0.6 });
  const g = group(
    mesh(sph(0.045, 48, 32), lm, [0, 0, 0], [1, 0.82, 0.82]),
    mesh(sph(0.012, 16, 12), lm, [0.046, 0, 0], [1.2, 0.8, 0.8]),
    mesh(sph(0.009, 16, 12), lm, [-0.046, 0, 0], [1, 0.8, 0.8]),
    mesh(new THREE.SphereGeometry(0.02, 12, 8), mat(0x4e8b3a, { roughness: 0.5 }), [-0.05, 0.016, 0], [1.6, 0.25, 0.7], [0, 0, 0.5]));
  g.scale.setScalar(scale);
  return g;
}
export function lemonHalf(scale = 1) {
  const flesh = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#f7e27a"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff6c4"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
    for (let k = 0; k < 10; k++) {
      g.fillStyle = "#ffd93a"; g.beginPath(); g.moveTo(128, 128);
      g.arc(128, 128, 108, (k / 10) * Math.PI * 2 + 0.05, ((k + 1) / 10) * Math.PI * 2 - 0.05); g.closePath(); g.fill();
    }
    g.fillStyle = "#fff6c4"; g.beginPath(); g.arc(128, 128, 14, 0, 7); g.fill();
  });
  const lm = new THREE.MeshPhysicalMaterial({ map: tex.lemon(), roughness: 0.42, clearcoat: 0.6 });
  const g = group(mesh(new THREE.SphereGeometry(0.045, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), lm, [0, 0, 0], [0.82, 1, 0.82], [Math.PI, 0, 0]),
    mesh(new THREE.CircleGeometry(0.0368, 40), new THREE.MeshPhysicalMaterial({ map: flesh, roughness: 0.2, clearcoat: 1 }), [0, 0.0005, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]));
  g.scale.setScalar(scale);
  return g;
}

export function securityCam() {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.08, 0.08, 0.02, 0.01), mat(0xdedede), [0, 0, -0.01]));
  g.add(mesh(cyl(0.012, 0.012, 0.12, 10), mat(0xcfcfcf), [0, -0.06, 0.04], [1, 1, 1], [0.6, 0, 0]));
  const head = new THREE.Group(); head.position.set(0, -0.11, 0.09); g.add(head);
  head.add(mesh(rbox(0.11, 0.1, 0.26, 0.03), mat(0xeeeeee, { roughness: 0.4 }), [0, 0, 0.04]));
  head.add(mesh(rbox(0.13, 0.02, 0.3, 0.008), mat(0xd8d8d8), [0, 0.06, 0.06]));
  head.add(mesh(cyl(0.035, 0.035, 0.02, 24), mat(0x111111, { roughness: 0.1, metalness: 0.5 }), [0, 0, 0.18], [1, 1, 1], [Math.PI / 2, 0, 0]));
  head.add(mesh(sph(0.022, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0x223355, roughness: 0, metalness: 0.2, clearcoat: 1 }), [0, 0, 0.185], [1, 1, 0.4]));
  const led = mesh(sph(0.008, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff0000, emissiveIntensity: 2 }), [0.04, 0.03, 0.17]);
  head.add(led);
  return { group: g, head, led };
}

export function crtTV() {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.74, 0.58, 0.5, 0.06), mat(0x2a2a2e, { roughness: 0.5 }), [0, 0.29, -0.1]));
  g.add(mesh(rbox(0.6, 0.44, 0.02, 0.04), mat(0x111114, { roughness: 0.3 }), [0, 0.31, 0.155]));
  const screen = mesh(new THREE.PlaneGeometry(0.54, 0.4), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), [0, 0.31, 0.167]);
  g.add(screen);
  for (let k = 0; k < 2; k++) g.add(mesh(cyl(0.015, 0.015, 0.02, 12), mat(0x888888), [0.3, 0.12 + k * 0.05, 0.16], [1, 1, 1], [Math.PI / 2, 0, 0]));
  g.add(mesh(cyl(0.004, 0.004, 0.4), metal(), [-0.15, 0.75, -0.1], [1, 1, 1], [0, 0, 0.5]));
  g.add(mesh(cyl(0.004, 0.004, 0.4), metal(), [0.15, 0.75, -0.1], [1, 1, 1], [0, 0, -0.5]));
  return { group: g, screen };
}

function wheel() {
  return group(mesh(cyl(0.33, 0.33, 0.22, 28), mat(0x151515, { roughness: 0.8 }), [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]),
    mesh(cyl(0.2, 0.2, 0.23, 20), metal(0xaaaaaa, 0.35), [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]));
}
// generic sedan: body + cabin; interior seats visible through glass
export function car({ color = 0xf2c21b, police = false, taxi = false } = {}) {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
  const L = 4.6, Wd = 1.8;
  g.add(mesh(rbox(Wd, 0.6, L, 0.2), paint, [0, 0.62, 0]));
  // cabin pillars + roof
  const roofM = police ? mat(0xf4f4f4, { roughness: 0.3 }) : paint;
  g.add(mesh(rbox(Wd * 0.94, 0.08, 2.1, 0.06), roofM, [0, 1.86, -0.2]));
  for (const sx of [-1, 1]) for (const z of [-1.2, 0.0, 0.82])
    g.add(mesh(box(0.07, 0.95, 0.09), roofM, [sx * Wd * 0.45, 1.38, z - 0.2], [1, 1, 1], [z > 0.5 ? -0.3 : z < -1 ? 0.25 : 0, 0, 0]));
  const gl = new THREE.MeshPhysicalMaterial({ color: 0x9fc3d6, roughness: 0.02, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  for (const sx of [-1, 1]) g.add(mesh(new THREE.PlaneGeometry(2.0, 0.88), gl, [sx * Wd * 0.455, 1.38, -0.2], [1, 1, 1], [0, Math.PI / 2, 0], false));
  g.add(mesh(new THREE.PlaneGeometry(Wd * 0.88, 0.95), gl, [0, 1.38, 0.88], [1, 1, 1], [-0.3, 0, 0], false));
  g.add(mesh(new THREE.PlaneGeometry(Wd * 0.88, 0.95), gl, [0, 1.38, -1.4], [1, 1, 1], [0.25, Math.PI, 0], false));
  // interior
  const seat = mat(0x2b2b30, { roughness: 0.85 });
  for (const z of [0.25, -0.75]) {
    g.add(mesh(rbox(Wd * 0.82, 0.16, 0.55, 0.06), seat, [0, 0.66, z]));
    g.add(mesh(rbox(Wd * 0.82, 0.7, 0.14, 0.06), seat, [0, 1.05, z - 0.32], [1, 1, 1], [-0.12, 0, 0]));
  }
  g.add(mesh(rbox(Wd * 0.86, 0.25, 0.4, 0.06), mat(0x1d1d22, { roughness: 0.6 }), [0, 0.98, 1.0]));
  g.add(mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 28), mat(0x111111), [0.4, 1.1, 0.68], [1, 1, 1], [0.5, 0, 0]));
  for (const [x, z] of [[-0.82, 1.45], [0.82, 1.45], [-0.82, -1.45], [0.82, -1.45]]) { const w = wheel(); w.position.set(x, 0.33, z); g.add(w); }
  // lights
  for (const sx of [-1, 1]) {
    g.add(mesh(rbox(0.3, 0.12, 0.05, 0.03), new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xfff5cc, emissiveIntensity: 1.5 }), [sx * 0.62, 0.72, L / 2 - 0.01]));
    g.add(mesh(rbox(0.3, 0.12, 0.05, 0.03), new THREE.MeshStandardMaterial({ color: 0xaa1111, emissive: 0xff1111, emissiveIntensity: 0.8 }), [sx * 0.62, 0.72, -L / 2 + 0.01]));
  }
  g.add(mesh(rbox(Wd * 1.0, 0.14, 0.12, 0.05), metal(0x9a9a9a, 0.4), [0, 0.4, L / 2]));
  g.add(mesh(rbox(Wd * 1.0, 0.14, 0.12, 0.05), metal(0x9a9a9a, 0.4), [0, 0.4, -L / 2]));
  const out = { group: g, beacons: [] };
  if (police) {
    for (const sx of [-1, 1]) {
      const d = mesh(rbox(1.5, 0.48, 0.02, 0.05), mat(0xf4f4f4, { roughness: 0.35 }), [sx * (Wd / 2 + 0.005), 0.62, 0.2], [1, 1, 1], [0, sx * Math.PI / 2, 0]);
      g.add(d);
      const s = sign("POLICE", { w: 1.3, h: 0.3, bg: "#f4f4f4", fg: "#1b2a49", px: 200 });
      s.position.set(sx * (Wd / 2 + 0.02), 0.65, 0.2); s.rotation.y = sx * Math.PI / 2; g.add(s);
    }
    g.add(mesh(rbox(1.2, 0.1, 0.32, 0.04), mat(0x222222), [0, 1.94, -0.2]));
    const red = new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff0000, emissiveIntensity: 2 });
    const blue = new THREE.MeshStandardMaterial({ color: 0x2040ff, emissive: 0x1030ff, emissiveIntensity: 2 });
    const r = mesh(rbox(0.5, 0.13, 0.28, 0.05), red, [-0.32, 2.04, -0.2]);
    const b = mesh(rbox(0.5, 0.13, 0.28, 0.05), blue, [0.32, 2.04, -0.2]);
    g.add(r, b);
    const lr = new THREE.PointLight(0xff1a1a, 0, 14, 1.6); lr.position.set(-0.4, 2.3, -0.2);
    const lb = new THREE.PointLight(0x2244ff, 0, 14, 1.6); lb.position.set(0.4, 2.3, -0.2);
    g.add(lr, lb);
    out.beacons = [{ mesh: r, light: lr, m: red, phase: 0 }, { mesh: b, light: lb, m: blue, phase: Math.PI }];
  }
  if (taxi) {
    const ts = group(mesh(rbox(0.6, 0.22, 0.25, 0.05), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2b0, emissiveIntensity: 0.6 })));
    const s = sign("TAXI", { w: 0.55, h: 0.18, bg: "#fff6d0", fg: "#111111", px: 200 }); s.position.z = 0.127; ts.add(s);
    const s2 = s.clone(); s2.position.z = -0.127; s2.rotation.y = Math.PI; ts.add(s2);
    ts.position.set(0, 2.02, -0.2); g.add(ts);
    // checker stripe
    const chk = canvasTex(512, 32, (c, w, h) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? "#111" : "#f2c21b"; c.fillRect(i * 16, j * 16, 16, 16); } });
    for (const sx of [-1, 1]) g.add(mesh(new THREE.PlaneGeometry(3.6, 0.08), new THREE.MeshStandardMaterial({ map: chk }), [sx * (Wd / 2 + 0.006), 0.78, 0], [1, 1, 1], [0, sx * Math.PI / 2, 0], false));
  }
  // doors (rear right door can swing open): pivot at the front edge
  const door = new THREE.Group(); door.position.set(-Wd / 2 - 0.01, 0.62, -0.25);
  door.add(mesh(rbox(0.05, 0.56, 0.95, 0.03), paint, [0, 0, -0.47]));
  g.add(door); out.door = door;
  out.update = (t) => {
    for (const b of out.beacons) {
      const on = Math.max(0, Math.sin(t * 12 + b.phase)) > 0.25 ? 1 : 0.08;
      b.m.emissiveIntensity = 0.3 + 3 * on; b.light.intensity = 26 * on;
    }
  };
  return out;
}

export function handcuffs() {
  const m = metal(0xd0d4da, 0.2);
  return group(mesh(new THREE.TorusGeometry(0.045, 0.008, 10, 28), m, [-0.06, 0, 0]),
    mesh(new THREE.TorusGeometry(0.045, 0.008, 10, 28), m, [0.06, 0, 0]),
    mesh(cyl(0.004, 0.004, 0.04), m, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]));
}

// the "wrong item": deliberately an anonymous dark block, always censored on screen
export function mysteryItem() {
  return group(mesh(rbox(0.2, 0.12, 0.05, 0.02), mat(0x15161a, { roughness: 0.5, metalness: 0.3 })));
}

export function placard(num) {
  const g = group(mesh(rbox(0.36, 0.22, 0.02, 0.01), mat(0x111111)));
  const s = sign(String(num), { w: 0.33, h: 0.19, bg: "#111111", fg: "#ffffff", px: 300 });
  s.position.z = 0.012; g.add(s);
  return g;
}

export function table(w = 1.4, d = 0.8, h = 0.75, color = 0x6b4426) {
  const wm = new THREE.MeshStandardMaterial({ map: tex.wood("#6b4426", "#4e301a"), roughness: 0.55 });
  const g = group(mesh(rbox(w, 0.05, d, 0.02), wm, [0, h, 0]));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mesh(box(0.06, h, 0.06), mat(0x3e2614), [x * (w / 2 - 0.08), h / 2, z * (d / 2 - 0.08)]));
  return g;
}
export function chair(color = 0x5a3a22) {
  const m = mat(color, { roughness: 0.7 });
  const g = group(mesh(rbox(0.45, 0.05, 0.45, 0.02), m, [0, 0.45, 0]), mesh(rbox(0.45, 0.5, 0.05, 0.02), m, [0, 0.72, -0.2]));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mesh(box(0.04, 0.45, 0.04), m, [x * 0.19, 0.225, z * 0.19]));
  return g;
}
export function lamp(color = 0xffd9a0) {
  const g = group(mesh(cyl(0.08, 0.1, 0.03, 20), mat(0x2a2a2a), [0, 0.015, 0]),
    mesh(cyl(0.012, 0.012, 0.4, 10), metal(0x333333), [0, 0.2, 0]),
    mesh(new THREE.ConeGeometry(0.14, 0.16, 24, 1, true), mat(0x1f4a2a, { side: THREE.DoubleSide, roughness: 0.4 }), [0, 0.42, 0.05], [1, 1, 1], [0.5, 0, 0]),
    mesh(sph(0.03, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 3 }), [0, 0.39, 0.06]));
  const l = new THREE.SpotLight(color, 9, 4, 0.9, 0.6, 1.4); l.position.set(0, 0.4, 0.06); l.target.position.set(0, 0, 0.35);
  l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0005;
  g.add(l, l.target);
  return g;
}

// red dye cloud: dense small puffs + many soft smoke sprites. update(u) with u = seconds since burst.
export function dyeCloud(count = 90, radius = 0.9) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xc8142a, roughness: 1, transparent: true, opacity: 0.55, emissive: 0x3a0006, depthWrite: false });
  const n = Math.round(count * 0.5);
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), m, n);
  const r = rng(77);
  const dirs = [];
  for (let k = 0; k < count; k++) {
    const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
    dirs.push({ v: new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph) * 0.7 + 0.15, Math.sin(ph) * Math.sin(th)), s: 0.5 + r(), sp: 0.4 + r() * 0.9, rot: r() * 6 });
  }
  g.add(inst);
  const soft = tex.soft();
  const sprites = [];
  for (let k = 0; k < count; k++) {
    const mm = new THREE.SpriteMaterial({ map: soft, color: [0xd8183a, 0xb00c22, 0xff3a52][k % 3], transparent: true, opacity: 0.5, depthWrite: false });
    const s = new THREE.Sprite(mm); g.add(s); sprites.push({ s, d: dirs[k], mm });
  }
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  return {
    group: g,
    update(u, extra = 1) {
      g.visible = u >= 0;
      if (u < 0) return;
      const grow = 1 - Math.exp(-u * 5);
      for (let k = 0; k < n; k++) {
        const d = dirs[k];
        p.copy(d.v).multiplyScalar(radius * extra * grow * d.sp * 0.7);
        const s = (0.03 + 0.07 * grow) * d.s * extra;
        mtx.compose(p, q, sc.set(s, s, s)); inst.setMatrixAt(k, mtx);
      }
      inst.instanceMatrix.needsUpdate = true;
      m.opacity = 0.6 * Math.max(0.3, 1 - u * 0.25);
      sprites.forEach(({ s, d, mm }) => {
        s.position.copy(d.v).multiplyScalar(radius * extra * grow * d.sp);
        s.position.y += u * 0.15 * d.s;
        s.scale.setScalar((0.25 + 0.55 * grow) * d.s * extra);
        mm.rotation = d.rot + u * 0.3;
        mm.opacity = 0.42 * Math.min(1, u * 6) * Math.max(0.35, 1 - u * 0.12);
      });
    },
  };
}

// juice droplets for the lemon squeeze
export function droplets(n = 24) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xfff27a, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.9, emissive: 0x332a00 });
  const g = new THREE.Group(); const r = rng(5); const ds = [];
  for (let k = 0; k < n; k++) {
    const d = mesh(sph(0.006 + r() * 0.006, 10, 8), m, [0, 0, 0], [1, 1.4, 1], [0, 0, 0], false);
    g.add(d); ds.push({ d, v: new THREE.Vector3((r() - 0.5) * 0.9, 0.4 + r() * 0.8, 0.3 + r() * 0.8) });
  }
  return { group: g, update(u) { g.visible = u >= 0 && u < 1.6; ds.forEach(({ d, v }) => d.position.set(v.x * u * 0.4, v.y * u * 0.4 - 1.2 * u * u * 0.4, v.z * u * 0.4)); } };
}

export function couch() {
  const m = mat(0x6b4f3a, { roughness: 0.9 });
  return group(mesh(rbox(1.9, 0.42, 0.85, 0.12), m, [0, 0.3, 0]), mesh(rbox(1.9, 0.6, 0.25, 0.12), m, [0, 0.7, -0.33]),
    mesh(rbox(0.25, 0.55, 0.85, 0.1), m, [-0.9, 0.5, 0]), mesh(rbox(0.25, 0.55, 0.85, 0.1), m, [0.9, 0.5, 0]));
}
