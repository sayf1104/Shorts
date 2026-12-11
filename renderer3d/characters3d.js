// =====================================================================
//  3D-PERSONAGECOMPONENTEN — dezelfde Henk en Truus als in 2D
//  (zelfde kleuren, kenmerken en proporties), opgebouwd uit ronde 3D-vormen.
//  Wijzig ze nooit voor één video. Eenheden: meters, voeten op y=0, kijkt naar +z.
//  Elk component: { group, update(state) } met state = { t, mouth, emotion, look, talking, seed, since }
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/addons/RoundedBoxGeometry.js";

export const COLORS = {
  henk: { skin: 0xf2c29b, nose: 0xe8907a, cheek: 0xf07c7c, shirt: 0xc8423b, overall: 0x4e8b3a, button: 0xf7c948,
          boots: 0x6b4226, hat: 0xe8c468, band: 0xc8423b, mustache: 0x6b3e26 },
  truus: { skin: 0xf5d3b8, cheek: 0xf2a0a0, hair: 0xbfc0ca, cardigan: 0x7b4b94, blouse: 0xfbf6ee, skirt: 0x2f5d62,
           shoes: 0xc8423b, stocking: 0x8c8c99, pearl: 0xfff8e7, glasses: 0x2b1d14, lips: 0xb5485a },
};

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...opts }));
  return matCache.get(key);
}
export function mesh(geo, m, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const x = new THREE.Mesh(geo, m);
  x.position.set(...pos); x.scale.set(...scale); x.rotation.set(...rot);
  x.castShadow = true; x.receiveShadow = true;
  return x;
}
const sph = (r, w = 40, h = 28) => new THREE.SphereGeometry(r, w, h);
const rbox = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, r);

// ---------- emoties (zelfde betekenis als in 2D) ----------
const EMO = {
  neutraal:   { brow: 0,     browY: 0,      eye: 1.0,  pupil: 1.0,  corner: 0.4,  open: 0,    lid: 0 },
  boos:       { brow: 0.45,  browY: -0.015, eye: 0.95, pupil: 1.0,  corner: -0.8, open: 0.15, lid: 0.3 },
  blij:       { brow: -0.15, browY: 0.02,   eye: 1.0,  pupil: 1.0,  corner: 1,    open: 0.25, lid: 0 },
  geschokt:   { brow: -0.2,  browY: 0.05,   eye: 1.25, pupil: 0.6,  corner: 0,    open: 0.6,  lid: 0, oMouth: true },
  sluw:       { brow: 0.2,   browY: 0,      eye: 1.0,  pupil: 1.0,  corner: 0.8,  open: 0,    lid: 0.45, oneBrow: true },
  bang:       { brow: -0.4,  browY: 0.03,   eye: 1.2,  pupil: 0.55, corner: -0.5, open: 0.3,  lid: 0 },
  verdrietig: { brow: -0.35, browY: 0.01,   eye: 0.95, pupil: 1.0,  corner: -1,   open: 0,    lid: 0.25 },
  verliefd:   { brow: -0.12, browY: 0.04,   eye: 1.1,  pupil: 1.35, corner: 1,    open: 0.2,  lid: 0.08 },
  mysterieus: { brow: 0.15,  browY: 0,      eye: 1.0,  pupil: 1.0,  corner: 0.5,  open: 0,    lid: 0.35 },
};
export const emo = (e) => EMO[e] || EMO.neutraal;

function blinkAmount(t, seed) {
  const period = 3.3 + (seed % 7) * 0.17;
  const d = ((t + seed * 0.61) % period) - (period - 0.16);
  return d < 0 ? 0 : Math.sin((d / 0.16) * Math.PI);
}

// ---------- gedeeld gezicht ----------
// p: { eyeR, eyeGap, eyeY, eyeZ, skin, browColor, browLen, browY, mouthY, mouthZ, mouthW, lipColor }
export function buildFace(p) {
  const g = new THREE.Group();
  const white = mat(0xffffff, { roughness: 0.3 }), black = mat(0x1a120c, { roughness: 0.2 });
  const eyes = [];
  for (const side of [-1, 1]) {
    const e = new THREE.Group();
    e.position.set(side * p.eyeGap, p.eyeY, p.eyeZ);
    const ball = mesh(sph(p.eyeR), white);
    const pupil = mesh(sph(p.eyeR * 0.5), black, [0, 0, p.eyeR * 0.72], [1, 1, 0.5]);
    const shine = mesh(sph(p.eyeR * 0.14), white, [-p.eyeR * 0.15, p.eyeR * 0.2, p.eyeR * 0.98]);
    // ooglid: halve bol in huidkleur die van achter naar voren draait
    const lid = mesh(new THREE.SphereGeometry(p.eyeR * 1.08, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(p.skin));
    e.add(ball, pupil, shine, lid);
    g.add(e);
    eyes.push({ e, pupil, lid, side });
  }
  const brows = [-1, 1].map((side) => {
    const b = mesh(rbox(p.browLen, p.browLen * 0.26, p.browLen * 0.22, p.browLen * 0.1), mat(p.browColor));
    b.position.set(side * p.eyeGap, p.browY, p.eyeZ + p.eyeR * 0.6);
    g.add(b);
    return { b, side };
  });
  const lip = mat(p.lipColor || 0x5a1a1a);
  const mouthIn = mat(0x4a1414, { roughness: 0.8 });
  const mouthOpen = mesh(sph(p.mouthW * 0.5), mouthIn, [0, p.mouthY, p.mouthZ], [1, 0.3, 0.35]);
  const tongue = mesh(sph(p.mouthW * 0.22), mat(0xe0707a), [0, p.mouthY - p.mouthW * 0.08, p.mouthZ + p.mouthW * 0.12], [1.2, 0.6, 0.6]);
  const smile = mesh(new THREE.TorusGeometry(p.mouthW * 0.45, p.mouthW * 0.06, 10, 28, Math.PI * 0.7), lip, [0, p.mouthY, p.mouthZ + p.mouthW * 0.1]);
  const teeth = mesh(rbox(p.mouthW * 0.62, p.mouthW * 0.12, p.mouthW * 0.08, p.mouthW * 0.04), mat(0xffffff, { roughness: 0.3 }),
                     [0, p.mouthY + p.mouthW * 0.07, p.mouthZ + p.mouthW * 0.13]);
  g.add(mouthOpen, tongue, smile, teeth);
  // Rhubarb-vormen: [breedte, hoogte, tanden, tong]  A=M/B/P dicht · B=tanden (S,T,EE) · C=open (EH) · D=wijd (AA)
  // E=rond half (O) · F=getuit (OE, W) · G=F/V (tanden op lip) · H=L (tong omhoog) · X=rust
  const VIS = { A: [0.85, 0.07, 0, 0], B: [1.0, 0.32, 1, 0], C: [1.0, 0.58, 0, 0], D: [1.08, 0.95, 0, 1],
                E: [0.72, 0.62, 0, 0], F: [0.45, 0.46, 0, 0], G: [0.92, 0.26, 1, 0], H: [0.95, 0.6, 0, 2] };

  g.update = (st) => {
    const e = emo(st.emotion);
    const lidAmt = Math.max(e.lid, blinkAmount(st.t, st.seed));
    for (const { e: eg, pupil, lid } of eyes) {
      eg.scale.setScalar(e.eye);
      pupil.position.x = st.look * p.eyeR * 0.35;
      pupil.scale.set(e.pupil, e.pupil, 0.5);
      lid.rotation.x = -Math.PI / 2 + lidAmt * Math.PI * 0.98;
    }
    for (const { b, side } of brows) {
      let ang = e.brow, dy = e.browY;
      if (e.oneBrow && side === 1) { ang = -0.3; dy += 0.03; }
      b.rotation.z = -side * ang;
      b.position.y = p.browY + dy * (p.eyeR / 0.075);
    }
    teeth.visible = false;
    const v = st.vis && VIS[st.vis];
    if (v) {   // echte lip-sync: vaste mondvorm per klank
      mouthOpen.visible = true; smile.visible = false;
      mouthOpen.scale.set(v[0], v[1], 0.35);
      teeth.visible = !!v[2]; teeth.scale.x = v[0];
      tongue.visible = v[3] > 0;
      tongue.position.y = p.mouthY + (v[3] === 2 ? p.mouthW * 0.06 : -p.mouthW * 0.08);
      return;
    }
    const open = Math.min(1, e.open + st.mouth * 0.95);
    const showOpen = open > 0.08 || e.oMouth;
    mouthOpen.visible = tongue.visible = showOpen;
    smile.visible = !showOpen;
    if (showOpen) {
      const sy = e.oMouth ? 0.55 + open * 0.4 : 0.18 + open * 0.75;
      mouthOpen.scale.set(e.oMouth ? 0.6 : 1, sy, 0.35);
      tongue.visible = open > 0.35;
    } else {
      // corner > 0: lach (boog omlaag), < 0: frons (boog omhoog)
      smile.rotation.z = e.corner >= 0 ? Math.PI + Math.PI * 0.15 : Math.PI * 0.15;
      smile.scale.set(1, Math.max(0.15, Math.abs(e.corner)) * 0.8, 1);
      smile.position.y = p.mouthY + (e.corner >= 0 ? p.mouthW * 0.25 : -p.mouthW * 0.15) * Math.abs(e.corner);
    }
  };
  return g;
}

// ---------- lichaamsbeweging (ademen, emotiehouding) ----------
export function bodyMotion(root, st, baseScale = 1) {
  const t = st.t;
  const breath = Math.sin(t * 2 * Math.PI / 3.2 + st.seed);
  let sx = 1 + breath * 0.008, sy = 1 + breath * 0.016, dx = 0, dy = 0, rz = Math.sin(t * 1.3 + st.seed) * 0.012;
  if (st.emotion === "boos") { dx = Math.sin(t * 38) * 0.012; }
  if (st.emotion === "blij") { dy = Math.abs(Math.sin(t * 6)) * 0.05; }
  if (st.emotion === "bang") { dx = Math.sin(t * 45) * 0.01; }
  if (st.emotion === "geschokt") dy = Math.sin(Math.min(1, st.since / 0.35) * Math.PI) * 0.18;
  root.scale.set(sx * baseScale, sy * baseScale, sx * baseScale);
  root.position.x = dx; root.position.y = dy; root.rotation.z = rz;
}

export function arm(color, handColor, len, r, handR) {
  const pivot = new THREE.Group();
  pivot.add(mesh(new THREE.CapsuleGeometry(r, len, 8, 20), mat(color), [0, -len / 2 - r * 0.3, 0]));
  pivot.add(mesh(sph(handR), mat(handColor), [0, -len - r * 1.2, 0]));
  return pivot;
}

export function poseArms(L, R, st, kind) {
  const t = st.t, sw = Math.sin(t * 1.6) * 0.06;
  let l = { z: -0.25 - sw, x: 0 }, r = { z: 0.25 + sw, x: 0 };
  if (st.emotion === "boos") { l = { z: -2.6 + Math.sin(t * 22) * 0.15, x: 0 }; r = { z: 0.5, x: -0.4 }; }
  else if (st.emotion === "geschokt" || st.emotion === "bang") { l = { z: -2.5, x: -0.6 }; r = { z: 2.5, x: -0.6 }; }
  else if (st.emotion === "sluw" || st.emotion === "mysterieus") { const w = Math.sin(t * 9) * 0.08; l = { z: -0.15 + w, x: -0.9 }; r = { z: 0.15 - w, x: -0.9 }; }
  else if (st.emotion === "blij") { l = { z: -0.6 - Math.abs(Math.sin(t * 6)) * 0.3, x: 0 }; r = { z: 0.6 + Math.abs(Math.sin(t * 6)) * 0.3, x: 0 }; }
  if (kind === "truus" && (st.emotion === "geschokt" || st.emotion === "bang")) { l = { z: -0.5, x: -2.3 }; r = { z: 0.5, x: -2.3 }; }
  L.rotation.set(l.x, 0, l.z); R.rotation.set(r.x, 0, r.z);
}

// =====================================================================
//  BOER HENK
// =====================================================================
export function buildHenk() {
  const c = COLORS.henk;
  const group = new THREE.Group(), root = new THREE.Group();
  group.add(root);
  for (const s of [-1, 1]) {
    root.add(mesh(rbox(0.26, 0.16, 0.4, 0.07), mat(c.boots), [s * 0.17, 0.08, 0.05]));
    root.add(mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.42, 24), mat(c.overall), [s * 0.17, 0.36, 0]));
  }
  root.add(mesh(sph(0.55), mat(c.shirt), [0, 1.0, 0], [1, 0.95, 0.85]));
  // tuinbroek: onderste deel van de buik + slab + bandjes
  root.add(mesh(new THREE.SphereGeometry(0.565, 40, 28, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), mat(c.overall), [0, 1.0, 0], [1, 0.95, 0.85]));
  root.add(mesh(rbox(0.5, 0.42, 0.1, 0.04), mat(c.overall), [0, 1.17, 0.42], [1, 1, 1], [-0.25, 0, 0]));
  for (const s of [-1, 1]) {
    root.add(mesh(rbox(0.09, 0.42, 0.06, 0.02), mat(c.overall), [s * 0.22, 1.42, 0.3], [1, 1, 1], [-0.7, 0, s * 0.25]));
    root.add(mesh(sph(0.045), mat(c.button, { roughness: 0.3 }), [s * 0.17, 1.33, 0.48]));
  }
  const armL = arm(c.shirt, c.skin, 0.42, 0.12, 0.14), armR = arm(c.shirt, c.skin, 0.42, 0.12, 0.14);
  armL.position.set(-0.5, 1.32, 0); armR.position.set(0.5, 1.32, 0);
  root.add(armL, armR);

  const head = new THREE.Group();
  head.position.set(0, 1.78, 0.02);
  root.add(head);
  head.add(mesh(sph(0.4), mat(c.skin)));
  for (const s of [-1, 1]) {
    head.add(mesh(sph(0.08), mat(c.skin), [s * 0.39, -0.02, 0], [0.6, 1, 1]));
    head.add(mesh(sph(0.075), mat(c.cheek, { transparent: true, opacity: 0.7 }), [s * 0.24, -0.1, 0.3], [1, 0.8, 0.4]));
    head.add(mesh(sph(0.13), mat(c.mustache), [s * 0.12, -0.17, 0.34], [1.35, 0.55, 0.6], [0, 0, s * 0.3]));
  }
  head.add(mesh(sph(0.12), mat(c.nose), [0, -0.05, 0.4], [1, 0.85, 0.9]));
  const face = buildFace({ eyeR: 0.075, eyeGap: 0.14, eyeY: 0.07, eyeZ: 0.33, skin: c.skin, browColor: c.mustache, browLen: 0.17,
                           browY: 0.2, mouthY: -0.26, mouthZ: 0.33, mouthW: 0.18 });
  head.add(face);
  const hat = new THREE.Group();
  hat.position.set(0, 0.28, -0.02); hat.rotation.x = -0.08;
  hat.add(mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.04, 48), mat(c.hat, { roughness: 0.8 })));
  hat.add(mesh(new THREE.CylinderGeometry(0.27, 0.32, 0.28, 40), mat(c.hat, { roughness: 0.8 }), [0, 0.15, 0]));
  hat.add(mesh(new THREE.CylinderGeometry(0.325, 0.33, 0.07, 40), mat(c.band), [0, 0.06, 0]));
  head.add(hat);

  return {
    group, headY: 1.78, height: 2.4,
    update(st) {
      bodyMotion(root, st);
      poseArms(armL, armR, st, "henk");
      head.position.y = 1.78 + (st.talking ? st.mouth * 0.025 : 0);
      head.rotation.z = st.talking ? Math.sin(st.t * 7) * 0.04 : 0;
      head.rotation.y = st.look * 0.25;
      face.update(st);
    },
  };
}

// =====================================================================
//  TRUUS
// =====================================================================
export function buildTruus() {
  const c = COLORS.truus;
  const group = new THREE.Group(), root = new THREE.Group();
  group.add(root);
  for (const s of [-1, 1]) {
    root.add(mesh(sph(0.1), mat(c.shoes, { roughness: 0.3 }), [s * 0.11, 0.05, 0.05], [1, 0.6, 1.6]));
    root.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.55, 16), mat(c.stocking), [s * 0.1, 0.33, 0]));
  }
  root.add(mesh(new THREE.CylinderGeometry(0.2, 0.4, 0.78, 40), mat(c.skirt), [0, 0.92, 0]));
  root.add(mesh(new THREE.CapsuleGeometry(0.22, 0.32, 10, 32), mat(c.cardigan), [0, 1.48, 0], [1, 1, 0.85]));
  root.add(mesh(new THREE.ConeGeometry(0.1, 0.25, 3), mat(c.blouse), [0, 1.62, 0.17], [1, 1, 0.3], [Math.PI, 0, 0]));
  for (let k = 0; k < 9; k++) {
    const a = (k / 8 - 0.5) * 2.2;
    root.add(mesh(sph(0.022, 12, 8), mat(c.pearl, { roughness: 0.15 }), [Math.sin(a) * 0.12, 1.66 - Math.cos(a) * 0.06 + 0.06, 0.12 + Math.cos(a) * 0.05]));
  }
  for (const y of [1.45, 1.33]) root.add(mesh(sph(0.025, 12, 8), mat(c.pearl), [0.04, y, 0.19]));
  const armL = arm(c.cardigan, c.skin, 0.44, 0.07, 0.075), armR = arm(c.cardigan, c.skin, 0.44, 0.07, 0.075);
  armL.position.set(-0.25, 1.66, 0); armR.position.set(0.25, 1.66, 0);
  root.add(armL, armR);
  root.add(mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.18, 16), mat(c.skin), [0, 1.8, 0]));

  const head = new THREE.Group();
  head.position.set(0, 2.06, 0);
  root.add(head);
  head.add(mesh(sph(0.3), mat(c.skin), [0, 0, 0], [1, 1.15, 1]));
  head.add(mesh(new THREE.SphereGeometry(0.315, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(c.hair, { roughness: 0.9 }), [0, 0.02, -0.02], [1.02, 1.15, 1.02]));
  head.add(mesh(sph(0.16), mat(c.hair, { roughness: 0.9 }), [0, 0.4, -0.1]));
  for (const s of [-1, 1]) {
    head.add(mesh(new THREE.TorusGeometry(0.085, 0.012, 10, 32), mat(c.glasses, { roughness: 0.3 }), [s * 0.105, 0.04, 0.29]));
    head.add(mesh(sph(0.055), mat(c.cheek, { transparent: true, opacity: 0.6 }), [s * 0.18, -0.09, 0.24], [1, 0.8, 0.4]));
  }
  head.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8), mat(c.glasses), [0, 0.05, 0.3], [1, 1, 1], [0, 0, Math.PI / 2]));
  head.add(mesh(new THREE.ConeGeometry(0.045, 0.16, 20), mat(c.skin), [0, -0.04, 0.34], [1, 1, 1], [Math.PI / 2, 0, 0]));
  const face = buildFace({ eyeR: 0.05, eyeGap: 0.105, eyeY: 0.04, eyeZ: 0.255, skin: c.skin, browColor: 0x9798a6, browLen: 0.11,
                           browY: 0.15, mouthY: -0.19, mouthZ: 0.27, mouthW: 0.12, lipColor: c.lips });
  head.add(face);

  return {
    group, headY: 2.06, height: 2.6,
    update(st) {
      bodyMotion(root, st);
      poseArms(armL, armR, st, "truus");
      head.position.y = 2.06 + (st.talking ? st.mouth * 0.02 : 0);
      head.rotation.z = st.talking ? Math.sin(st.t * 6) * 0.04 : 0;
      head.rotation.y = st.look * 0.25;
      face.update(st);
    },
  };
}

// =====================================================================
//  VOEDSEL-VORMEN (wie liegt, wordt eten). Herkenbaar aan hun kenmerken.
// =====================================================================
function pumpkinBody(r) {
  const g = new THREE.Group();
  const orange = mat(0xf28c28, { roughness: 0.45 }), dark = mat(0xd9731c, { roughness: 0.5 });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    g.add(mesh(sph(r * 0.62), k % 2 ? orange : dark, [Math.sin(a) * r * 0.42, r * 0.8, Math.cos(a) * r * 0.42], [0.75, 1.05, 0.75], [0, a, 0]));
  }
  g.add(mesh(sph(r * 0.7), orange, [0, r * 0.82, 0], [1, 1.02, 1]));
  g.add(mesh(new THREE.CylinderGeometry(r * 0.07, r * 0.1, r * 0.35, 12), mat(0x5c7a22), [0, r * 1.55, 0], [1, 1, 1], [0.15, 0, 0.2]));
  return g;
}

export function buildPumpkinHenk() {
  const c = COLORS.henk, r = 0.62;
  const group = new THREE.Group(), root = new THREE.Group();
  group.add(root);
  root.add(pumpkinBody(r));
  for (const s of [-1, 1]) root.add(mesh(sph(0.13), mat(c.mustache), [s * 0.13, 0.55, 0.62], [1.4, 0.55, 0.6], [0, 0, s * 0.3]));
  root.add(mesh(sph(0.1), mat(0xe86f1c), [0, 0.66, 0.68]));
  const face = buildFace({ eyeR: 0.085, eyeGap: 0.17, eyeY: 0.82, eyeZ: 0.58, skin: 0xf28c28, browColor: c.mustache, browLen: 0.18,
                           browY: 0.98, mouthY: 0.44, mouthZ: 0.6, mouthW: 0.2 });
  root.add(face);
  const hat = new THREE.Group();
  hat.position.set(0.05, 0.96, -0.05); hat.rotation.set(-0.1, 0, 0.18);
  hat.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.035, 40), mat(c.hat, { roughness: 0.8 })));
  hat.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.24, 32), mat(c.hat, { roughness: 0.8 }), [0, 0.13, 0]));
  hat.add(mesh(new THREE.CylinderGeometry(0.265, 0.27, 0.06, 32), mat(c.band), [0, 0.05, 0]));
  root.add(hat);
  return { group, headY: 0.82, height: 1.4, update(st) { bodyMotion(root, st); face.update(st); root.rotation.y = st.look * 0.2; } };
}

export function buildPieTruus() {
  const c = COLORS.truus;
  const group = new THREE.Group(), root = new THREE.Group();
  group.add(root);
  const crust = mat(0xd9a05b, { roughness: 0.7 }), crustDark = mat(0xb87d3c, { roughness: 0.7 });
  root.add(mesh(new THREE.CylinderGeometry(0.62, 0.55, 0.42, 48), crust, [0, 0.21, 0]));
  root.add(mesh(new THREE.TorusGeometry(0.6, 0.07, 12, 48), crustDark, [0, 0.43, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.04, 48), mat(0xc0392b, { roughness: 0.4 }), [0, 0.43, 0]));
  for (let k = -2; k <= 2; k++) {
    root.add(mesh(rbox(0.09, 0.04, 1.05, 0.015), crust, [k * 0.21, 0.47, 0], [1, 1, Math.sqrt(1 - (k * 0.21 / 0.6) ** 2)]));
    root.add(mesh(rbox(1.05, 0.04, 0.09, 0.015), crust, [0, 0.49, k * 0.21], [Math.sqrt(1 - (k * 0.21 / 0.6) ** 2), 1, 1]));
  }
  root.add(mesh(sph(0.17), mat(c.hair, { roughness: 0.9 }), [0, 0.62, -0.1]));      // haar-knot van Truus
  const face = buildFace({ eyeR: 0.07, eyeGap: 0.15, eyeY: 0.26, eyeZ: 0.57, skin: 0xd9a05b, browColor: 0x9798a6, browLen: 0.13,
                           browY: 0.38, mouthY: 0.1, mouthZ: 0.6, mouthW: 0.15, lipColor: c.lips });
  root.add(face);
  for (const s of [-1, 1]) root.add(mesh(new THREE.TorusGeometry(0.11, 0.014, 10, 32), mat(c.glasses, { roughness: 0.3 }), [s * 0.15, 0.26, 0.63]));
  root.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 8), mat(c.glasses), [0, 0.27, 0.64], [1, 1, 1], [0, 0, Math.PI / 2]));
  return { group, headY: 0.4, height: 0.9, update(st) { bodyMotion(root, st); face.update(st); root.rotation.y = st.look * 0.2; } };
}

export function buildCabbageLiar() {
  const group = new THREE.Group(), root = new THREE.Group();
  group.add(root);
  const g1 = mat(0x8cc152, { roughness: 0.6 }), g2 = mat(0x6fa03c, { roughness: 0.6 });
  root.add(mesh(sph(0.45), g1, [0, 0.45, 0]));
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    root.add(mesh(sph(0.3), k % 2 ? g2 : g1, [Math.sin(a) * 0.3, 0.32 + (k % 3) * 0.08, Math.cos(a) * 0.3], [1, 0.9, 0.35], [0.2, a, 0]));
  }
  const face = buildFace({ eyeR: 0.07, eyeGap: 0.13, eyeY: 0.55, eyeZ: 0.43, skin: 0x8cc152, browColor: 0x3b5e1e, browLen: 0.13,
                           browY: 0.69, mouthY: 0.36, mouthZ: 0.44, mouthW: 0.14 });
  root.add(face);
  const hat = new THREE.Group();
  hat.position.set(0, 0.86, 0); hat.rotation.z = -0.15;
  const blk = mat(0x222222, { roughness: 0.5 });
  hat.add(mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 40), blk));
  hat.add(mesh(sph(0.24, 32, 16), blk, [0, 0.02, 0], [1, 0.85, 1]));
  hat.add(mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.05, 32), mat(0x8e4a6b), [0, 0.04, 0]));
  root.add(hat);
  return { group, headY: 0.55, height: 1.1, update(st) { bodyMotion(root, st); face.update(st); } };
}

export const BUILDERS = { henk: buildHenk, truus: buildTruus };
export const FOODS = { pumpkin_henk: buildPumpkinHenk, pie_truus: buildPieTruus };
export const PROP_BUILDERS = { cabbage_liar: buildCabbageLiar };
