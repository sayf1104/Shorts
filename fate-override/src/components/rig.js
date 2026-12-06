// =====================================================================
//  FATE OVERRIDE — stylised 3D human rig (shared by every episode).
//  One procedural rig: skeleton of pivot groups, rounded "premium toy" look,
//  animated face (eyes, lids, brows, mouth), hands with props.
//  Feet at (0,0,0), facing +Z.
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../vendor/addons/RoundedBoxGeometry.js";

const matCache = new Map();
export function mat(color, rough = 0.62, metal = 0, extra = {}) {
  const key = `${color}|${rough}|${metal}|${JSON.stringify(extra)}`;
  if (!matCache.has(key)) { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }); if (extra.transparent) m.depthWrite = false; matCache.set(key, m); }
  return matCache.get(key);
}
function mesh(geo, m, shadow = true) {
  const o = new THREE.Mesh(geo, m);
  o.castShadow = shadow; o.receiveShadow = true;
  return o;
}
const capsule = (r, len, m) => mesh(new THREE.CapsuleGeometry(r, len, 6, 16), m);
const sphere = (r, m, ws = 28, hs = 20) => mesh(new THREE.SphereGeometry(r, ws, hs), m);
const rbox = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const G = () => new THREE.Group();

// ---------------------------------------------------------------- props
export function makeProp(kind) {
  const g = G();
  if (kind === "handset") {
    const m = mat(0x1d1f24, 0.35);
    const bar = rbox(0.045, 0.2, 0.04, 0.015, m); g.add(bar);
    const e1 = rbox(0.06, 0.05, 0.05, 0.02, m); e1.position.set(0, 0.1, 0.02); g.add(e1);
    const e2 = e1.clone(); e2.position.y = -0.1; g.add(e2);
  } else if (kind === "paper") {
    const p = mesh(new THREE.BoxGeometry(0.2, 0.002, 0.26), mat(0xf2efe6, 0.9)); p.rotation.x = Math.PI / 2; g.add(p);
  } else if (kind === "bag") {
    const b = rbox(0.26, 0.3, 0.14, 0.05, mat(0x6b5a3e, 0.85)); b.position.y = -0.2; g.add(b);
    const h = mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16, Math.PI), mat(0x3b2f20, 0.7)); h.position.y = -0.05; g.add(h);
  } else if (kind === "magnifier") {
    const ring = mesh(new THREE.TorusGeometry(0.06, 0.01, 8, 24), mat(0x2a2a2a, 0.3, 0.6)); ring.position.y = 0.12; g.add(ring);
    const lens = mesh(new THREE.CircleGeometry(0.06, 24), mat(0xbfe4ff, 0.05, 0, { transparent: true, opacity: 0.25 })); lens.position.y = 0.12; g.add(lens);
    const h = capsule(0.012, 0.09, mat(0x3a2414, 0.6)); h.position.y = 0.03; g.add(h);
  } else if (kind === "camera") {
    const body = rbox(0.16, 0.11, 0.1, 0.02, mat(0xe8e2d6, 0.5)); g.add(body);
    const lens = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 20), mat(0x111111, 0.2, 0.4)); lens.rotation.x = Math.PI / 2; lens.position.z = 0.06; g.add(lens);
  } else if (kind === "lemon") {
    const l = sphere(0.05, mat(0xf5d020, 0.45)); l.scale.set(1, 0.8, 0.8); g.add(l);
  } else if (kind === "folder") {
    const p = mesh(new THREE.BoxGeometry(0.24, 0.01, 0.3), mat(0xc9a66b, 0.8)); p.rotation.x = Math.PI / 2; g.add(p);
  }
  return g;
}

// ---------------------------------------------------------------- the rig
export function createHuman(spec) {
  const s = Object.assign({
    skin: 0xe0ac85, shirt: 0x4a6fa5, pants: 0x2e3440, shoes: 0x1e1a17, hair: "short", hairColor: 0x2b1d14,
    build: 1, height: 1, hat: null, glasses: null, jacket: null, tie: null, hood: null, stubble: false,
    mustache: false, female: false, badge: false, eye: 0x4a2e1a,
  }, spec);
  const B = s.build;
  const skinM = mat(s.skin, 0.55);
  const shirtM = mat(s.shirt, 0.8);
  const topM = s.jacket != null ? mat(s.jacket, 0.75) : shirtM;
  const pantsM = mat(s.pants, 0.85);
  const shoeM = mat(s.shoes, 0.45);
  const hairM = mat(s.hairColor, 0.8);

  const root = G();
  const body = G(); body.scale.setScalar(s.height); root.add(body);
  const J = {};
  const hipY = 0.94;
  J.hips = G(); J.hips.position.y = hipY; body.add(J.hips);
  const pelvis = rbox(0.34 * B, 0.2, 0.22, 0.08, pantsM); pelvis.position.y = 0.0; J.hips.add(pelvis);

  J.spine = G(); J.hips.add(J.spine);
  const torso = capsule(0.165 * B, 0.27, topM); torso.scale.set(1, 1, 0.72); torso.position.y = 0.25; J.spine.add(torso);
  if (s.jacket != null) {
    // shirt "V" and lapels visible at the front
    const v = mesh(new THREE.ConeGeometry(0.07, 0.2, 3), shirtM); v.rotation.x = Math.PI; v.rotation.y = Math.PI; v.position.set(0, 0.37, 0.118); v.scale.set(1, 1, 0.25); J.spine.add(v);
  }
  if (s.tie != null) {
    const t = rbox(0.035, 0.2, 0.012, 0.006, mat(s.tie, 0.5)); t.position.set(0, 0.32, 0.128); J.spine.add(t);
  }
  if (s.badge) {
    const b = mesh(new THREE.CircleGeometry(0.022, 6), mat(0xe6c35c, 0.3, 0.8)); b.position.set(0.075 * B, 0.36, 0.122); J.spine.add(b);
  }
  if (s.lanyard) {
    const c = rbox(0.05, 0.065, 0.006, 0.004, mat(0xffffff, 0.5)); c.position.set(0, 0.25, 0.125); J.spine.add(c);
  }
  J.chest = G(); J.chest.position.y = 0.38; J.spine.add(J.chest);
  if (s.hood) {
    const hood = mesh(new THREE.TorusGeometry(0.1, 0.045, 10, 20), topM); hood.rotation.x = Math.PI / 2 + 0.3; hood.position.set(0, 0.08, -0.05); J.chest.add(hood);
  }
  J.neck = G(); J.neck.position.y = 0.1; J.chest.add(J.neck);
  const neckM = capsule(0.055, 0.06, skinM); neckM.position.y = 0.02; J.neck.add(neckM);
  J.head = G(); J.head.position.y = 0.07; J.neck.add(J.head);

  // ---- head + face
  const HC = 0.15; // head center height inside head group
  const head = sphere(0.155, skinM, 36, 28); head.scale.set(0.95, 1.08, 1); head.position.y = HC; J.head.add(head);
  const jaw = sphere(0.118, skinM); jaw.scale.set(0.98, 0.78, 0.92); jaw.position.set(0, HC - 0.045, 0.0); J.head.add(jaw);
  for (const sx of [-1, 1]) {
    const ear = sphere(0.04, skinM, 14, 10); ear.scale.set(0.45, 1, 0.7); ear.position.set(sx * 0.148, HC, -0.005); J.head.add(ear);
  }
  const nose = sphere(0.028, mat(new THREE.Color(s.skin).multiplyScalar(0.93).getHex(), 0.5), 16, 12);
  nose.scale.set(1, 1.05, 1.25); nose.position.set(0, HC - 0.01, 0.158); J.head.add(nose);

  const face = { eyes: [], lids: [], brows: [] };
  const white = mat(0xfbfbf7, 0.25), iris = mat(s.eye, 0.3), pupilM = mat(0x050505, 0.2), glint = mat(0xffffff, 0.1, 0, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  for (const sx of [-1, 1]) {
    const eg = G(); eg.position.set(sx * 0.054, HC + 0.022, 0.123); J.head.add(eg);
    const ball = sphere(0.031, white, 20, 14); eg.add(ball);
    const look = G(); eg.add(look);
    const ir = sphere(0.0175, iris, 16, 12); ir.position.z = 0.0245; ir.scale.z = 0.5; look.add(ir);
    const pu = sphere(0.0105, pupilM, 12, 10); pu.position.z = 0.0298; pu.scale.z = 0.4; look.add(pu);
    const gl = sphere(0.004, glint, 6, 6); gl.position.set(0.006, 0.007, 0.0335); look.add(gl);
    face.eyes.push({ look, pu });
    const lid = mesh(new THREE.SphereGeometry(0.0345, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), skinM, false); eg.add(lid);
    face.lids.push(lid);
    const brow = rbox(0.058, 0.014, 0.02, 0.006, hairM); brow.position.set(sx * 0.056, HC + 0.074, 0.138); J.head.add(brow);
    brow.userData.sx = sx; face.brows.push(brow);
  }
  const mouth = G(); mouth.position.set(0, HC - 0.068, 0.142); J.head.add(mouth);
  const inner = sphere(0.026, mat(0x4a1a1a, 0.6), 16, 12); inner.scale.set(1.2, 0.2, 0.35); mouth.add(inner);
  const teeth = rbox(0.036, 0.009, 0.01, 0.003, mat(0xf4f1ea, 0.3)); teeth.position.set(0, 0.008, 0.006); mouth.add(teeth);
  const lip = mesh(new THREE.TorusGeometry(0.032, 0.0065, 6, 18, Math.PI * 0.78), mat(new THREE.Color(s.skin).multiplyScalar(0.7).getHex(), 0.5), false);
  lip.rotation.z = Math.PI * 1.11; lip.position.z = 0.004; mouth.add(lip);
  face.mouth = { g: mouth, inner, teeth, lip };
  if (s.stubble) {
    const st = mesh(new THREE.SphereGeometry(0.158, 28, 16, -Math.PI * 0.05, Math.PI * 1.1, Math.PI * 0.58, Math.PI * 0.32),
      mat(0x2b2420, 0.95, 0, { transparent: true, opacity: 0.35 }), false);
    st.scale.set(0.96, 1.08, 1.01); st.position.y = HC; st.rotation.y = -Math.PI * 0.5 + Math.PI; J.head.add(st);
    st.rotation.y = Math.PI * 0.5 - Math.PI * 0.55 + Math.PI * 0.05;
  }
  if (s.mustache) {
    const mu = capsule(0.012, 0.05, hairM); mu.rotation.z = Math.PI / 2; mu.position.set(0, HC - 0.045, 0.158); J.head.add(mu);
  }
  // hair
  const hairCap = (thetaLen, scale = 1.06) => {
    const h = mesh(new THREE.SphereGeometry(0.158, 32, 18, 0, Math.PI * 2, 0, thetaLen), hairM);
    h.scale.set(0.98 * scale, 1.08 * scale, 1.02 * scale); h.position.set(0, HC + 0.005, -0.006); return h;
  };
  if (s.hair === "short" || s.hair === "bun" || s.hair === "long") {
    const h = hairCap(Math.PI * 0.42); h.rotation.x = -0.32; J.head.add(h);
    const back = hairCap(Math.PI * 0.55, 1.04); back.rotation.x = -1.2; J.head.add(back);
  } else if (s.hair === "buzz") {
    const h = hairCap(Math.PI * 0.4, 1.02); h.rotation.x = -0.3; J.head.add(h);
  } else if (s.hair === "grey") {
    const h = hairCap(Math.PI * 0.55, 1.03); h.rotation.x = -1.25; J.head.add(h);
  }
  if (s.hair === "bun") { const b = sphere(0.07, hairM); b.position.set(0, HC + 0.12, -0.12); J.head.add(b); }
  if (s.hair === "long") { const b = rbox(0.28, 0.3, 0.08, 0.04, hairM); b.position.set(0, HC - 0.1, -0.1); J.head.add(b); }
  // hats
  if (s.hat === "flatcap") {
    const c = mesh(new THREE.SphereGeometry(0.168, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(s.hatColor || 0x5a4a3a, 0.9));
    c.scale.set(1.05, 0.75, 1.15); c.position.set(0, HC + 0.04, 0.0); c.rotation.x = 0.12; J.head.add(c);
    const brim = mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.016, 24, 1, false, -Math.PI / 2, Math.PI), mat(s.hatColor || 0x5a4a3a, 0.9));
    brim.position.set(0, HC + 0.075, 0.1); brim.rotation.x = 0.25; J.head.add(brim);
  } else if (s.hat === "beanie") {
    const c = mesh(new THREE.SphereGeometry(0.17, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(s.hatColor || 0x8a2b2b, 0.95));
    c.position.set(0, HC + 0.03, -0.01); c.rotation.x = -0.15; J.head.add(c);
    const f = mesh(new THREE.TorusGeometry(0.162, 0.025, 8, 28), mat(s.hatColor || 0x8a2b2b, 0.95)); f.rotation.x = Math.PI / 2 - 0.15; f.position.set(0, HC + 0.04, -0.01); J.head.add(f);
  } else if (s.hat === "police" || s.hat === "cabbie" || s.hat === "cap") {
    const col = s.hat === "police" ? 0x1b2436 : (s.hatColor || 0x2f4f2f);
    const c = mesh(new THREE.CylinderGeometry(0.16, 0.165, 0.09, 28), mat(col, 0.7)); c.position.set(0, HC + 0.12, -0.005); c.rotation.x = -0.08; J.head.add(c);
    const brim = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.012, 24, 1, false, -Math.PI / 2, Math.PI), mat(s.hat === "police" ? 0x0a0a0a : col, 0.4));
    brim.position.set(0, HC + 0.085, 0.11); brim.rotation.x = 0.15; J.head.add(brim);
    if (s.hat === "police") { const b = mesh(new THREE.CircleGeometry(0.022, 6), mat(0xe6c35c, 0.3, 0.8)); b.position.set(0, HC + 0.13, 0.163); J.head.add(b); }
  }
  if (s.glasses === "shades") {
    const gm = mat(0x0b0b0e, 0.12, 0.3);
    for (const sx of [-1, 1]) { const l = rbox(0.07, 0.042, 0.012, 0.012, gm); l.position.set(sx * 0.055, HC + 0.022, 0.158); J.head.add(l); }
    const br = rbox(0.04, 0.008, 0.008, 0.003, gm); br.position.set(0, HC + 0.032, 0.162); J.head.add(br);
    face.hideEyes = true;
  } else if (s.glasses === "round") {
    const gm = mat(0x222222, 0.3, 0.5);
    for (const sx of [-1, 1]) { const l = mesh(new THREE.TorusGeometry(0.034, 0.004, 6, 20), gm); l.position.set(sx * 0.055, HC + 0.022, 0.158); J.head.add(l); }
  }

  // ---- arms
  const arm = (sx) => {
    const sh = G(); sh.position.set(sx * 0.205 * B, 0.0, 0); J.chest.add(sh);
    const ball = sphere(0.062 * Math.sqrt(B), topM, 16, 12); sh.add(ball);
    const up = capsule(0.055 * Math.sqrt(B), 0.2, topM); up.position.y = -0.14; sh.add(up);
    const el = G(); el.position.y = -0.29; sh.add(el);
    const fo = capsule(0.047 * Math.sqrt(B), 0.18, s.sleeves === "short" ? skinM : topM); fo.position.y = -0.12; el.add(fo);
    const cuff = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16), shirtM); cuff.position.y = -0.22; if (s.jacket != null) el.add(cuff);
    const wr = G(); wr.position.y = -0.255; el.add(wr);
    const palm = rbox(0.075, 0.085, 0.036, 0.016, skinM); palm.position.y = -0.045; wr.add(palm);
    const fingers = rbox(0.072, 0.06, 0.03, 0.014, skinM); fingers.position.set(0, -0.1, 0.006); fingers.rotation.x = 0.25; wr.add(fingers);
    const thumb = capsule(0.013, 0.035, skinM); thumb.position.set(-sx * 0.04, -0.04, 0.018); thumb.rotation.z = sx * 0.6; thumb.rotation.x = 0.4; wr.add(thumb);
    const hold = G(); hold.position.set(0, -0.08, 0.03); wr.add(hold);
    return { sh, el, wr, fingers, hold };
  };
  const L = arm(-1), R = arm(1);
  J.lSh = L.sh; J.lEl = L.el; J.lWr = L.wr; J.rSh = R.sh; J.rEl = R.el; J.rWr = R.wr;
  // ---- legs
  const leg = (sx) => {
    const th = G(); th.position.set(sx * 0.09 * B, -0.03, 0); J.hips.add(th);
    const up = capsule(0.075 * Math.sqrt(B), 0.28, pantsM); up.position.y = -0.2; th.add(up);
    const kn = G(); kn.position.y = -0.43; th.add(kn);
    const lo = capsule(0.062, 0.3, s.skirt ? skinM : pantsM); lo.position.y = -0.2; kn.add(lo);
    const an = G(); an.position.y = -0.43; kn.add(an);
    const shoe = rbox(0.11, 0.085, 0.25, 0.04, shoeM); shoe.position.set(0, -0.04, 0.045); an.add(shoe);
    return { th, kn, an };
  };
  const LL = leg(-1), RL = leg(1);
  J.lTh = LL.th; J.lKn = LL.kn; J.lAn = LL.an; J.rTh = RL.th; J.rKn = RL.kn; J.rAn = RL.an;
  if (s.skirt) {
    const sk = mesh(new THREE.CylinderGeometry(0.18 * B, 0.24 * B, 0.5, 24), pantsM); sk.position.y = -0.22; J.hips.add(sk);
  }

  // all body materials (for red dye tinting)
  const tintables = [];
  root.traverse((o) => { if (o.isMesh) tintables.push(o); });
  const h = { root, body, J, face, spec: s, hands: { l: L, r: R }, tintables, props: {}, hipY };
  return h;
}

// ---------------------------------------------------------------- red dye
const redCache = new Map();
export function setRed(h, amount) {
  if (h._red === amount) return;
  h._red = amount;
  for (const o of h.tintables) {
    if (!o.userData.baseMat) o.userData.baseMat = o.material;
    if (amount <= 0) { o.material = o.userData.baseMat; continue; }
    const base = o.userData.baseMat;
    const key = base.uuid + "|" + amount.toFixed(2);
    if (!redCache.has(key)) {
      const m = base.clone();
      m.color = base.color.clone().lerp(new THREE.Color(0xc4101c), 0.55 * amount);
      redCache.set(key, m);
    }
    o.material = redCache.get(key);
  }
}

// ---------------------------------------------------------------- props on hands
export function holdProp(h, side, kind) {
  const key = side + ":" + kind;
  for (const [k, p] of Object.entries(h.props)) p.visible = k === key && kind != null ? true : (k.startsWith(side + ":") ? false : p.visible);
  if (!kind) return null;
  if (!h.props[key]) {
    const p = makeProp(kind);
    h.hands[side].hold.add(p);
    h.props[key] = p;
  }
  h.props[key].visible = true;
  return h.props[key];
}
export function clearProps(h) { for (const p of Object.values(h.props)) p.visible = false; }

// ---------------------------------------------------------------- face
export const EMO = {
  neutral: { brow: 0, ang: 0, smile: 0.12, open: 0, lid: 0.12 },
  smug: { brow: -0.05, ang: -0.1, smile: 0.55, smirk: 0.45, open: 0, lid: 0.32 },
  shock: { brow: 1, ang: 0.25, smile: -0.15, open: 0.9, lid: -0.15, pupil: 0.75 },
  surprised: { brow: 0.85, ang: 0.1, smile: 0.15, open: 0.5, lid: 0 },
  worried: { brow: 0.45, ang: 0.85, smile: -0.45, open: 0.08, lid: 0.1 },
  nervous: { brow: 0.35, ang: 0.7, smile: -0.25, open: 0.05, lid: 0.05, dart: 1 },
  angry: { brow: -0.45, ang: -0.95, smile: -0.55, open: 0.2, lid: 0.25 },
  stern: { brow: -0.25, ang: -0.55, smile: -0.25, open: 0, lid: 0.25 },
  determined: { brow: -0.25, ang: -0.45, smile: -0.05, open: 0, lid: 0.2 },
  sad: { brow: 0.25, ang: 0.9, smile: -0.6, open: 0, lid: 0.4, gazeY: -0.35 },
  focused: { brow: -0.2, ang: -0.25, smile: 0, open: 0, lid: 0.28 },
  confused: { brow: 0.55, ang: 0.45, smile: -0.25, open: 0.25, lid: 0.05, asym: 0.6 },
  happy: { brow: 0.3, ang: 0, smile: 0.9, open: 0.35, lid: 0.15 },
};

function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export function applyFace(h, emoName, t, over = {}) {
  const e = Object.assign({ brow: 0, ang: 0, smile: 0, smirk: 0, open: 0, lid: 0.1, pupil: 1, gazeX: 0, gazeY: 0, asym: 0, dart: 0 }, EMO[emoName] || EMO.neutral, over);
  const f = h.face;
  // blink: every ~3.4 s, deterministic per character
  const seed = h.spec.seed || 1;
  const period = 3.1 + hash(seed) * 1.6;
  const ph = ((t + hash(seed * 3) * period) % period);
  const blink = ph < 0.14 ? Math.sin((ph / 0.14) * Math.PI) : 0;
  const lid = Math.min(1, Math.max(-0.3, e.lid + (1 - e.lid) * blink));
  f.lids.forEach((l) => { l.rotation.x = -1.2 + (lid + 0.15) * (Math.PI / 2 + 1.0); l.visible = !f.hideEyes; });
  // gaze with saccades
  let gx = e.gazeX, gy = e.gazeY;
  const sacc = Math.floor(t * (e.dart ? 2.2 : 0.6) + seed);
  gx += (hash(sacc) - 0.5) * (e.dart ? 0.9 : 0.25);
  gy += (hash(sacc + 7) - 0.5) * (e.dart ? 0.3 : 0.12);
  f.eyes.forEach((ey) => { ey.look.rotation.y = gx * 0.5; ey.look.rotation.x = -gy * 0.4; ey.pu.scale.setScalar(e.pupil); ey.pu.scale.z = 0.4; });
  f.brows.forEach((b) => {
    const sx = b.userData.sx;
    b.position.y = h.face.browBaseY ?? (h.face.browBaseY = b.position.y);
    b.position.y = h.face.browBaseY + e.brow * 0.018 + (sx > 0 ? e.asym * 0.012 : 0);
    b.rotation.z = -sx * e.ang * 0.38;
  });
  const m = f.mouth;
  const open = Math.max(0, e.open + (over.talk || 0));
  m.inner.scale.set(1.15 + Math.abs(e.smile) * 0.3, 0.12 + open * 1.1, 0.35);
  m.inner.position.y = -open * 0.012;
  m.teeth.visible = open > 0.15 && e.smile > 0.2;
  const sm = e.smile;
  m.lip.visible = Math.abs(sm) > 0.22;
  m.lip.scale.set(1 + Math.max(0, sm) * 0.25, Math.sign(sm || 1) * Math.max(0.3, Math.abs(sm)), 1);
  m.lip.position.y = sm >= 0 ? 0.012 * sm : -0.004;
  m.g.rotation.z = e.smirk * 0.25;
  m.g.position.x = e.smirk * 0.008;
}
