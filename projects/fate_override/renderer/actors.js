// =====================================================================
//  ACTORS — stylized "premium toy" humanoids with a jointed rig, an expressive face,
//  outfit parameters and a pose library. Units: metres, feet at y=0, facing +z.
//  Character's left (L) is +x, right (R) is -x.
// =====================================================================
import { THREE, mat, mesh, sph, rbox, box, cyl, cap, group, clamp, lerp, smooth, noise1 } from "./lib.js";

const DYE = new THREE.Color(0xd3122a);
function tint(c, o) {
  const col = new THREE.Color(c);
  if (o.dye) col.lerp(DYE, 0.78);
  return col.getHex();
}

// ---------------- emotions ----------------
// bL/bR: brow angle (+ = angry inward), uL/uR: brow raise, eye: eye scale, lid: upper lid closure,
// pupil: pupil size, open: mouth open, smile: -1..1, skew: mouth sideways, w: mouth width
const EMO = {
  neutral:   { bL: 0, bR: 0, uL: 0, uR: 0, eye: 1, lid: 0.12, pupil: 1, open: 0, smile: 0.15, skew: 0, w: 1 },
  happy:     { bL: -0.1, bR: -0.1, uL: 0.01, uR: 0.01, eye: 1, lid: 0.15, pupil: 1, open: 0.15, smile: 1, skew: 0, w: 1.15 },
  smug:      { bL: 0.25, bR: -0.25, uL: -0.005, uR: 0.02, eye: 1, lid: 0.45, pupil: 1, open: 0, smile: 0.8, skew: 0.3, w: 1 },
  shocked:   { bL: -0.25, bR: -0.25, uL: 0.04, uR: 0.04, eye: 1.3, lid: 0, pupil: 0.55, open: 0.85, smile: 0, skew: 0, w: 0.7, o: true },
  confused:  { bL: 0.3, bR: -0.35, uL: -0.01, uR: 0.035, eye: 1.05, lid: 0.1, pupil: 0.9, open: 0.05, smile: -0.3, skew: 0.5, w: 0.8 },
  scared:    { bL: -0.45, bR: -0.45, uL: 0.03, uR: 0.03, eye: 1.25, lid: 0, pupil: 0.5, open: 0.35, smile: -0.7, skew: 0, w: 1.05 },
  sad:       { bL: -0.4, bR: -0.4, uL: 0.0, uR: 0.0, eye: 0.95, lid: 0.4, pupil: 1, open: 0, smile: -0.9, skew: 0, w: 0.9 },
  angry:     { bL: 0.5, bR: 0.5, uL: -0.015, uR: -0.015, eye: 0.95, lid: 0.3, pupil: 0.9, open: 0.2, smile: -0.8, skew: 0, w: 1.1 },
  disbelief: { bL: -0.2, bR: -0.2, uL: 0.03, uR: 0.03, eye: 1.15, lid: 0.35, pupil: 0.7, open: 0.25, smile: -0.4, skew: 0, w: 0.9 },
  focused:   { bL: 0.3, bR: 0.3, uL: -0.01, uR: -0.01, eye: 0.95, lid: 0.35, pupil: 1, open: 0, smile: 0, skew: 0, w: 0.85 },
  grin:      { bL: 0.15, bR: 0.15, uL: 0, uR: 0, eye: 1, lid: 0.3, pupil: 1, open: 0.3, smile: 1, skew: 0, w: 1.3, teeth: true },
};
export const EMOTIONS = Object.keys(EMO);
function mixEmo(a, b, u) {
  const A = EMO[a] || EMO.neutral, B = EMO[b] || EMO.neutral, r = {};
  for (const k in EMO.neutral) r[k] = lerp(A[k], B[k], u);
  r.o = u < 0.5 ? A.o : B.o; r.teeth = u < 0.5 ? A.teeth : B.teeth;
  return r;
}

// ---------------- poses ----------------
// side params: f (raise forward), out (abduct), tw (twist), el (elbow flex). Legs: f, kn.
const P = (o) => ({ sp: [0, 0], hd: [0, 0, 0], L: { f: 0.06, out: 0.1, tw: 0, el: 0.2 }, R: { f: 0.06, out: 0.1, tw: 0, el: 0.2 },
  LL: { f: 0, kn: 0 }, RL: { f: 0, kn: 0 }, y: 0, ...o });
const mirror = (s) => ({ ...s });
export const POSES = {
  idle: P({}),
  phone: P({ R: { ik: [0.03, 0.3, 0.03], pole: [1, -0.5, 0.2] }, hd: [0, 0, 0.12] }),
  phoneDesk: P({ L: { ik: [0.03, 0.3, 0.03], pole: [1, -0.5, 0.2] }, hd: [0, 0, -0.12], R: { f: 0.5, out: 0.05, tw: 0, el: 0.9 } }),
  handsUp: P({ L: { ik: [-0.14, 0.5, 0.04], pole: [1, 0.1, -0.2] }, R: { ik: [-0.14, 0.5, 0.04], pole: [1, 0.1, -0.2] }, hd: [-0.08, 0, 0] }),
  cuffed: P({ L: { ik: [0.16, -0.42, -0.2], pole: [1, 0, -0.3] }, R: { ik: [0.16, -0.42, -0.2], pole: [1, 0, -0.3] }, sp: [0.12, 0], hd: [0.25, 0, 0] }),
  point: P({ R: { f: 1.5, out: 0.1, tw: 0, el: 0.05 }, L: { f: 0.1, out: 0.15, tw: 0, el: 0.3 } }),
  pointL: P({ L: { f: 1.5, out: 0.1, tw: 0, el: 0.05 }, R: { f: 0.1, out: 0.15, tw: 0, el: 0.3 } }),
  shrug: P({ L: { f: 0.35, out: 0.55, tw: 0.9, el: 1.7 }, R: { f: 0.35, out: 0.55, tw: -0.9, el: 1.7 }, hd: [0, 0, 0.15] }),
  offer: P({ R: { ik: [0.06, -0.08, 0.5], pole: [1, -1, 0] }, sp: [0.08, 0] }),
  holdBoth: P({ L: { ik: [0.13, -0.15, 0.3], pole: [1, -1, 0] }, R: { ik: [0.13, -0.15, 0.3], pole: [1, -1, 0] }, hd: [0.25, 0, 0] }),
  holdBothUp: P({ L: { f: 1.25, out: 0.15, tw: -0.4, el: 1.3 }, R: { f: 1.25, out: 0.15, tw: 0.4, el: 1.3 }, hd: [0.05, 0, 0] }),
  hips: P({ L: { ik: [0.03, -0.42, -0.02], pole: [1, 0, -0.4] }, R: { ik: [0.03, -0.42, -0.02], pole: [1, 0, -0.4] }, sp: [-0.06, 0], hd: [-0.1, 0, 0] }),
  wipe: P({ R: { ik: [0.13, 0.22, 0.13], pole: [1, -0.8, 0] }, L: { ik: [0.13, 0.22, 0.13], pole: [1, -0.8, 0] }, hd: [0.05, 0, 0] }),
  panic: P({ L: { ik: [0.12, 0.42, 0.02], pole: [1, 0.3, 0] }, R: { ik: [0.12, 0.42, 0.02], pole: [1, 0.3, 0] } }),
  facepalm: P({ R: { ik: [0.2, 0.3, 0.16], pole: [1, -0.6, 0] }, hd: [0.35, 0, 0], sp: [0.12, 0] }),
  count: P({ L: { ik: [0.14, -0.2, 0.28], pole: [1, -1, 0] }, R: { ik: [0.14, -0.2, 0.28], pole: [1, -1, 0] }, hd: [0.35, 0, 0], sp: [0.08, 0] }),
  sit: P({ LL: { f: 1.5, kn: 1.5 }, RL: { f: 1.5, kn: 1.5 }, L: { ik: [0.06, -0.12, 0.42], pole: [1, -1, 0] }, R: { ik: [0.06, -0.12, 0.42], pole: [1, -1, 0] } }),
  sitCount: P({ LL: { f: 1.5, kn: 1.5 }, RL: { f: 1.5, kn: 1.5 }, L: { ik: [0.14, -0.22, 0.3], pole: [1, -1, 0] }, R: { ik: [0.14, -0.22, 0.3], pole: [1, -1, 0] }, hd: [0.4, 0, 0], sp: [0.1, 0] }),
  sitShock: P({ LL: { f: 1.5, kn: 1.5 }, RL: { f: 1.5, kn: 1.5 }, L: { ik: [-0.08, 0.32, 0.12], pole: [1, -0.3, 0] }, R: { ik: [-0.08, 0.32, 0.12], pole: [1, -0.3, 0] }, sp: [-0.12, 0], hd: [-0.15, 0, 0] }),
  sitTurn: P({ LL: { f: 1.5, kn: 1.5 }, RL: { f: 1.5, kn: 1.5 }, R: { f: 1.35, out: 0.3, tw: 0, el: 0.1 }, L: { f: 0.8, out: 0.1, tw: 0, el: 0.6 }, hd: [0, 0.5, 0] }),
  lean: P({ L: { f: 0.9, out: 0.2, tw: -0.2, el: 0.9 }, R: { f: 0.9, out: 0.2, tw: 0.2, el: 0.9 }, sp: [0.3, 0], hd: [-0.2, 0, 0] }),
  think: P({ R: { ik: [0.2, 0.17, 0.16], pole: [1, -1, 0] }, L: { ik: [0.14, -0.15, 0.2], pole: [1, -1, 0] }, hd: [0.05, 0, -0.12] }),
  magnify: P({ R: { ik: [0.17, 0.18, 0.33], pole: [1, -1, 0] }, L: { ik: [0.12, 0.05, 0.36], pole: [1, -1, 0] }, sp: [0.2, 0], hd: [0.2, 0, 0] }),
  squeeze: P({ R: { ik: [0.14, 0.42, 0.18], pole: [1, -0.4, 0] }, L: { ik: [0.15, 0.08, 0.3], pole: [1, -1, 0] }, hd: [-0.15, 0, 0] }),
  proud: P({ L: { ik: [0.03, -0.42, -0.02], pole: [1, 0, -0.4] }, R: { ik: [0.03, -0.42, -0.02], pole: [1, 0, -0.4] }, sp: [-0.12, 0], hd: [-0.25, 0, 0] }),
  showHands: P({ L: { ik: [-0.2, 0.0, 0.3], pole: [1, -1, 0] }, R: { ik: [-0.2, 0.0, 0.3], pole: [1, -1, 0] }, sp: [-0.05, 0] }),
  freeze: P({ LL: { f: 0.25, kn: 0.3 }, RL: { f: -0.2, kn: 0.1 }, L: { f: 0.5, out: 0.6, tw: 0, el: 1.2 }, R: { f: 0.5, out: 0.6, tw: 0, el: 1.2 }, sp: [-0.1, 0], hd: [-0.1, 0, 0] }),
  holdPlacard: P({ L: { f: 0.85, out: 0.05, tw: -0.5, el: 0.9 }, R: { f: 0.85, out: 0.05, tw: 0.5, el: 0.9 } }),
  stumble: P({ L: { f: 0.9, out: 1.2, tw: 0, el: 0.4 }, R: { f: 1.2, out: 0.9, tw: 0, el: 0.3 }, LL: { f: 0.6, kn: 0.5 }, RL: { f: -0.3, kn: 0.2 }, sp: [0.25, 0.1] }),
};
function blendSide(a, b, u) { if (a.ik || b.ik) return u < 0.5 ? a : b; const r = {}; for (const k in a) r[k] = lerp(a[k], b[k], u); return r; }
function blendPose(a, b, u) {
  return { sp: [lerp(a.sp[0], b.sp[0], u), lerp(a.sp[1], b.sp[1], u)], hd: a.hd.map((v, i) => lerp(v, b.hd[i], u)),
    L: blendSide(a.L, b.L, u), R: blendSide(a.R, b.R, u), LL: blendSide(a.LL, b.LL, u), RL: blendSide(a.RL, b.RL, u), y: lerp(a.y, b.y, u) };
}
// walk cycle overlay
function walkPose(base, ph, amt) {
  const p = JSON.parse(JSON.stringify(base));
  const s = Math.sin(ph);
  p.LL.f += s * 0.55 * amt; p.RL.f -= s * 0.55 * amt;
  p.LL.kn += Math.max(0, -Math.cos(ph)) * 0.9 * amt; p.RL.kn += Math.max(0, Math.cos(ph)) * 0.9 * amt;
  p.L.f -= s * 0.4 * amt; p.R.f += s * 0.4 * amt;
  p.y += -Math.abs(Math.cos(ph)) * 0.03 * amt;
  return p;
}

// ---------------- two-bone IK for arms ----------------
// s.ik = [inward, up, forward] target of the grip relative to the shoulder pivot (inward = toward body centre)
// s.pole = [out, up, forward] elbow hint (default: out, down, back)
const _v = { D: new THREE.Vector3(), P: new THREE.Vector3(), E: new THREE.Vector3(), u: new THREE.Vector3(), f: new THREE.Vector3(),
  x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(), m: new THREE.Matrix4() };
function solveIK(arm, s, t, seed) {
  const { sx, ua: A, fa: B } = arm, V = _v;
  const wob = noise1(t * 0.7, seed + sx) * 0.006;
  const T = new THREE.Vector3(-sx * s.ik[0] + wob, s.ik[1] + wob, s.ik[2]);
  let d = T.length();
  d = clamp(d, Math.abs(A - B) + 0.01, A + B - 0.005);
  V.D.copy(T).normalize();
  const pole = s.pole || [1, -0.6, -0.35];
  V.P.set(sx * pole[0], pole[1], pole[2]).normalize();
  V.P.addScaledVector(V.D, -V.P.dot(V.D)).normalize();
  const cosA = clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  V.E.copy(V.D).multiplyScalar(cosA * A).addScaledVector(V.P, sinA * A);
  V.u.copy(V.E).normalize();
  V.f.copy(V.D).multiplyScalar(d).sub(V.E).normalize();
  const cosE = clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1);
  const flex = Math.PI - Math.acos(cosE);
  V.y.copy(V.u).negate();
  V.z.copy(V.f).addScaledVector(V.u, -V.f.dot(V.u));
  if (V.z.lengthSq() < 1e-6) V.z.set(0, 0, 1); V.z.normalize();
  V.x.crossVectors(V.y, V.z).normalize();
  V.m.makeBasis(V.x, V.y, V.z);
  arm.sh.quaternion.setFromRotationMatrix(V.m);
  arm.el.rotation.set(-flex, 0, 0);
}

// ---------------- builder ----------------
// o: { skin, shirt, pants, shoes, jacket, hair, hairColor, hat, hatColor, facial, glasses, tie, vest, badge,
//      build (1 = normal, >1 stocky), height, eyes (iris colour), dye, glossy, nametag, female }
export function buildActor(o) {
  const C = (c) => tint(c, o);
  const build = o.build || 1, H = o.height || 1;
  const skinM = o.glossy
    ? new THREE.MeshPhysicalMaterial({ color: C(o.skin), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 })
    : mat(C(o.skin), { roughness: 0.55 });
  const M = (c, r = 0.7, extra = {}) => mat(C(c), { roughness: r, ...extra });
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const legLen = 0.8 * H, thigh = 0.41 * H, shin = 0.39 * H;
  const hips = new THREE.Group(); hips.position.y = legLen; body.add(hips);
  const spine = new THREE.Group(); hips.add(spine);
  const tw = 0.36 * build, td = 0.24 * Math.sqrt(build), th = 0.56 * H;
  // torso: shirt
  const shirt = M(o.shirt, 0.8);
  spine.add(mesh(rbox(tw, th, td, 0.1), shirt, [0, th / 2, 0]));
  spine.add(mesh(sph(0.5, 24, 16), o.jacket ? M(o.jacket, 0.85) : shirt, [0, th - 0.03, 0], [tw * 1.0, 0.16, td * 1.05]));  // shoulders
  // belly/pants top
  const pantsM = M(o.pants, 0.85);
  spine.add(mesh(rbox(tw * 1.02, 0.14, td * 1.04, 0.06), pantsM, [0, 0.03, 0]));
  spine.add(mesh(rbox(tw * 1.04, 0.035, td * 1.06, 0.015), M(0x2a2018, 0.5), [0, 0.1, 0]));  // belt
  if (o.jacket) {
    const jm = M(o.jacket, 0.85);
    for (const sx of [-1, 1]) spine.add(mesh(rbox(tw * 0.42, th * 0.98, td * 1.08, 0.08), jm, [sx * tw * 0.3, th / 2 + 0.01, 0]));
    spine.add(mesh(rbox(tw * 1.04, th * 0.98, td * 0.4, 0.08), jm, [0, th / 2 + 0.01, -td * 0.33]));
    if (o.hood) spine.add(mesh(new THREE.TorusGeometry(0.11, 0.045, 10, 20), jm, [0, th + 0.02, -td * 0.35], [1.2, 1, 1], [1.2, 0, 0]));
  }
  if (o.vest) {
    const vm = M(o.vest, 0.8);
    for (const sx of [-1, 1]) spine.add(mesh(rbox(tw * 0.4, th * 0.75, td * 1.08, 0.06), vm, [sx * tw * 0.31, th * 0.42, 0]));
    spine.add(mesh(rbox(tw * 1.04, th * 0.75, td * 0.4, 0.06), vm, [0, th * 0.42, -td * 0.33]));
  }
  if (o.tie) {
    spine.add(mesh(rbox(0.05, 0.3, 0.02, 0.01), M(o.tie, 0.5), [0, th - 0.2, td / 2 + 0.03], [1, 1, 1], [0, 0, 0]));
    spine.add(mesh(rbox(0.06, 0.05, 0.03, 0.01), M(o.tie, 0.5), [0, th - 0.05, td / 2 + 0.03]));
  }
  if (o.tie || o.vest) for (const sx of [-1, 1])
    spine.add(mesh(rbox(0.08, 0.05, 0.03, 0.01), M(o.collarColor || o.shirt, 0.8), [sx * 0.05, th - 0.02, td / 2 + 0.01], [1, 1, 1], [0, 0, sx * 0.5]));
  if (o.badge) spine.add(mesh(cyl(0.035, 0.035, 0.012, 6), mat(0xe8c34a, { metalness: 0.9, roughness: 0.25 }), [tw * 0.25, th * 0.72, td / 2 + 0.03], [1, 1, 1], [Math.PI / 2, 0, 0]));
  if (o.nametag) spine.add(mesh(rbox(0.09, 0.03, 0.01, 0.004), mat(0xf4f1e8), [-tw * 0.25, th * 0.72, td / 2 + 0.03]));
  if (o.buttons) for (let k = 0; k < 4; k++) spine.add(mesh(sph(0.012, 8, 6), mat(0xe8c34a, { metalness: 0.8, roughness: 0.3 }), [0, th * (0.2 + k * 0.18), td / 2 + 0.035]));

  // neck + head
  const neckY = th + 0.02;
  spine.add(mesh(cyl(0.055, 0.065, 0.1), skinM, [0, neckY + 0.02, 0]));
  const headPivot = new THREE.Group(); headPivot.position.y = neckY + 0.06; spine.add(headPivot);
  const head = new THREE.Group(); head.position.y = 0.17; headPivot.add(head);
  const face = buildHead(head, o, skinM, M, C);

  // arms
  const arms = {};
  for (const [side, sx] of [["L", 1], ["R", -1]]) {
    const sh = new THREE.Group(); sh.position.set(sx * (tw / 2 + 0.03), th - 0.06, 0); spine.add(sh);
    const sleeve = M(o.jacket || o.shirt, 0.8);
    const ua = 0.28 * H, fa = 0.26 * H, r = 0.052 * Math.sqrt(build);
    sh.add(mesh(cap(r, ua - r), sleeve, [0, -ua / 2, 0]));
    const el = new THREE.Group(); el.position.y = -ua; sh.add(el);
    el.add(mesh(cap(r * 0.9, fa - r), o.shortSleeve ? skinM : sleeve, [0, -fa / 2, 0]));
    const hand = new THREE.Group(); hand.position.y = -fa - 0.02; el.add(hand);
    const gloveM = o.gloves ? M(o.gloves, 0.6) : skinM;
    hand.add(mesh(sph(0.052, 16, 12), gloveM, [0, -0.02, 0], [0.9, 1.1, 0.75]));
    hand.add(mesh(cap(0.018, 0.04, 8), gloveM, [-sx * 0.045, 0, 0.02], [1, 1, 1], [0, 0, sx * 0.6]));  // thumb
    const grip = new THREE.Group(); grip.position.set(0, -0.06, 0.02); hand.add(grip);
    arms[side] = { sh, el, hand, grip, sx, ua, fa: fa + 0.08 };
  }
  // legs
  const legs = {};
  for (const [side, sx] of [["L", 1], ["R", -1]]) {
    const hp = new THREE.Group(); hp.position.set(sx * tw * 0.26, 0, 0); hips.add(hp);
    const r = 0.068 * Math.sqrt(build);
    hp.add(mesh(cap(r, thigh - r), pantsM, [0, -thigh / 2, 0]));
    const kn = new THREE.Group(); kn.position.y = -thigh; hp.add(kn);
    kn.add(mesh(cap(r * 0.88, shin - r), pantsM, [0, -shin / 2, 0]));
    kn.add(mesh(rbox(0.11, 0.08, 0.22, 0.035), M(o.shoes || 0x222222, 0.45), [0, -shin + 0.0, 0.04]));
    legs[side] = { hp, kn };
  }

  let curPose = POSES.idle;
  const api = {
    group: root, head, headPivot, arms, legs, spine, hips, face, height: legLen + neckY + 0.4,
    headY: () => legLen + neckY + 0.06 + 0.17,
    // st: { t, pose (object), emo, emo2, emoMix, talk (0..1), look: [yaw, pitch], seed, walk: {phase, amt}, breathe }
    update(st) {
      let p = st.pose || curPose;
      if (st.walk && st.walk.amt > 0) p = walkPose(p, st.walk.phase, st.walk.amt);
      const t = st.t, seed = st.seed || 0;
      const br = Math.sin(t * 2.1 + seed) * 0.012;
      hips.position.y = legLen + p.y;
      spine.rotation.set(p.sp[0] + br, 0, p.sp[1] + noise1(t * 0.4, seed) * 0.015);
      const look = st.look || [0, 0];
      headPivot.rotation.set(p.hd[0] - look[1] + noise1(t * 0.5, seed + 3) * 0.02, p.hd[1] + look[0] + noise1(t * 0.3, seed + 7) * 0.04, p.hd[2]);
      for (const k of ["L", "R"]) {
        const a = arms[k], s = p[k];
        if (s.ik) { solveIK(a, s, t, seed); continue; }
        a.sh.rotation.set(-s.f + noise1(t * 0.6, seed + (k === "L" ? 1 : 2)) * 0.02, s.tw, a.sx * s.out);
        a.el.rotation.set(-s.el, 0, 0);
      }
      for (const k of ["L", "R"]) {
        const l = legs[k], s = p[k + "L"];
        l.hp.rotation.set(-s.f, 0, 0);
        l.kn.rotation.set(s.kn, 0, 0);
      }
      face.update({ t, seed, emo: st.emoMix != null ? mixEmo(st.emo, st.emo2, st.emoMix) : mixEmo(st.emo, st.emo, 0),
        talk: st.talk || 0, eyeLook: st.eyeLook || [0, 0] });
    },
  };
  return api;
}

function buildHead(head, o, skinM, M, C) {
  const R = 0.165;
  head.add(mesh(sph(R, 40, 30), skinM, [0, 0, 0], [0.95, 1.08, 0.98]));
  head.add(mesh(sph(R * 0.72, 30, 20), skinM, [0, -R * 0.42, R * 0.18], [1.05, 0.75, 0.95]));  // jaw/cheeks
  for (const sx of [-1, 1]) head.add(mesh(sph(0.04, 16, 12), skinM, [sx * R * 0.95, -0.005, 0], [0.5, 1, 0.8]));  // ears
  // nose
  head.add(mesh(sph(0.036, 20, 14), skinM, [0, -0.03, R * 0.98], [o.bigNose ? 1.25 : 1, o.bigNose ? 1.15 : 0.95, 1]));
  // eyes
  const white = mat(0xffffff, { roughness: 0.25 }), irisM = mat(C(o.eyes || 0x5a3b22), { roughness: 0.3 }), black = mat(0x0c0806, { roughness: 0.15 });
  const lidM = skinM;
  const eyes = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * 0.06, 0.028, R * 0.9); head.add(g);
    const ball = mesh(sph(0.044, 24, 18), white, [0, 0, 0], [1, 1.1, 0.8], [0, 0, 0], false);
    const iris = new THREE.Group(); g.add(ball, iris);
    iris.add(mesh(sph(0.024, 18, 12), irisM, [0, 0, 0.029], [1, 1, 0.45], [0, 0, 0], false));
    const pupil = mesh(sph(0.013, 12, 10), black, [0, 0, 0.037], [1, 1, 0.4], [0, 0, 0], false);
    iris.add(pupil);
    iris.add(mesh(sph(0.0055, 8, 6), white, [-0.008, 0.009, 0.04], [1, 1, 1], [0, 0, 0], false));
    const lid = mesh(new THREE.SphereGeometry(0.048, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM, [0, 0, 0], [1, 1.12, 0.86], [0, 0, 0], false);
    const lowLid = mesh(new THREE.SphereGeometry(0.047, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM, [0, 0, 0], [1, 1.1, 0.84], [Math.PI * 1.08, 0, 0], false);
    g.add(lid, lowLid);
    eyes.push({ g, iris, pupil, lid, sx });
  }
  if (o.dye) {
    // dye splotches on the face
    const dm = mat(0xb00018, { roughness: 0.35 });
    [[0.08, 0.06, 0.14], [-0.1, -0.05, 0.12], [0.02, 0.11, 0.13], [-0.04, -0.1, 0.15]].forEach(([x, y, z]) =>
      head.add(mesh(sph(0.03, 10, 8), dm, [x, y, z], [1.2, 0.8, 0.35], [0, 0, 0], false)));
  }
  // brows
  const browM = mat(C(o.hairColor || 0x2a1d14), { roughness: 0.8 });
  const brows = [-1, 1].map((sx) => {
    const b = mesh(rbox(0.065, 0.018, 0.02, 0.008), browM, [sx * 0.06, 0.092, R * 0.93], [1, 1, 1], [0, 0, 0], false);
    head.add(b); return { b, sx };
  });
  // mouth
  const mouthG = new THREE.Group(); mouthG.position.set(0, -0.092, 0.146); head.add(mouthG);
  const inner = mesh(sph(0.05, 20, 14), mat(0x2a0709, { roughness: 0.9 }), [0, 0, 0], [1, 0.3, 0.4], [0, 0, 0], false);
  const teeth = mesh(rbox(0.06, 0.016, 0.01, 0.004), mat(0xfaf6ee, { roughness: 0.3 }), [0, 0.014, 0.016], [1, 1, 1], [0, 0, 0], false);
  const tongue = mesh(sph(0.018, 12, 8), mat(0xd05a64), [0, -0.012, 0.01], [1.3, 0.55, 0.6], [0, 0, 0], false);
  const lipM = mat(C(o.lips || 0x8a3a35), { roughness: 0.5 });
  const smile = mesh(new THREE.TorusGeometry(0.044, 0.009, 8, 24, Math.PI * 0.8), lipM, [0, 0, 0.012], [1, 1, 1], [0, 0, 0], false);
  mouthG.add(inner, teeth, tongue, smile);
  // hair & facial hair & hats & glasses
  const hairM = mat(C(o.hairColor || 0x2a1d14), { roughness: 0.85 });
  const hc = o.hatColor != null ? M(o.hatColor, 0.75) : null;
  if (o.hair === "short" || o.hair === "bun" || o.hair === "side") {
    head.add(mesh(new THREE.SphereGeometry(R * 1.04, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.42), hairM, [0, 0.012, -0.008], [0.97, 1.08, 1.0]));
    head.add(mesh(sph(R * 0.98, 24, 16), hairM, [0, 0.0, -0.035], [0.96, 1.02, 0.92]));
    if (o.hair === "bun") head.add(mesh(sph(0.07, 20, 14), hairM, [0, 0.13, -0.12]));
    if (o.hair === "side") head.add(mesh(sph(0.08, 16, 12), hairM, [0.06, 0.13, 0.06], [1.5, 0.5, 1]));
  }
  if (o.hair === "bald") head.add(mesh(sph(R * 0.98, 24, 16), hairM, [0, -0.03, -0.04], [0.98, 0.7, 0.92]));
  if (o.hat === "beanie") {
    head.add(mesh(new THREE.SphereGeometry(R * 1.08, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), hc, [0, 0.07, -0.01], [0.98, 1.05, 1.02]));
    head.add(mesh(new THREE.TorusGeometry(R * 1.0, 0.026, 10, 32), hc, [0, 0.085, -0.008], [1, 1, 1], [Math.PI / 2 + 0.1, 0, 0]));
  }
  if (o.hat === "cap" || o.hat === "capBack" || o.hat === "police") {
    const back = o.hat === "capBack";
    head.add(mesh(new THREE.SphereGeometry(R * 1.06, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.45), hc, [0, 0.075, 0], [0.98, 1.0, 1.0]));
    const brim = mesh(cyl(0.11, 0.11, 0.012, 24), hc, [0, 0.112, back ? -R * 1.0 : R * 0.98], [1, 1, 0.7], [back ? -0.25 : 0.25, 0, 0]);
    head.add(brim);
    if (o.hat === "police") {
      head.add(mesh(cyl(R * 1.18, R * 1.0, 0.09, 32), hc, [0, 0.14, 0.0], [1, 1, 1], [-0.12, 0, 0]));
      head.add(mesh(cyl(R * 1.01, R * 1.01, 0.03, 32), mat(0x111111), [0, 0.1, 0]));
      head.add(mesh(cyl(0.025, 0.025, 0.01, 6), mat(0xe8c34a, { metalness: 0.9, roughness: 0.3 }), [0, 0.14, R * 1.13], [1, 1, 1], [Math.PI / 2 - 0.12, 0, 0]));
      brim.material = mat(0x111111, { roughness: 0.3 });
    }
  }
  if (o.hat === "flatcap") {
    head.add(mesh(new THREE.SphereGeometry(R * 1.09, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.38), hc, [0, 0.05, 0.02], [1.0, 0.85, 1.12]));
    head.add(mesh(cyl(0.1, 0.11, 0.01, 24), hc, [0, 0.085, R * 0.95], [1, 1, 0.65], [0.22, 0, 0]));
  }
  if (o.hat === "driver") {
    head.add(mesh(cyl(R * 1.06, R * 1.04, 0.07, 32), hc, [0, 0.1, 0]));
    head.add(mesh(cyl(0.1, 0.1, 0.01, 24), mat(0x161616, { roughness: 0.3 }), [0, 0.07, R * 0.95], [1, 1, 0.6], [0.2, 0, 0]));
  }
  if (o.facial === "stubble" || o.facial === "beard") {
    const sm = new THREE.MeshStandardMaterial({ color: C(o.facialColor || 0x2a1d14), roughness: 1, transparent: true, opacity: o.facial === "beard" ? 0.95 : 0.4 });
    head.add(mesh(new THREE.SphereGeometry(R * 0.74, 30, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), sm, [0, -R * 0.4, R * 0.2], [1.08, 0.82, 0.98], [0, 0, 0], false));
  }
  if (o.facial === "mustache") {
    const mm = mat(C(o.facialColor || 0x3a2516), { roughness: 0.9 });
    for (const sx of [-1, 1]) head.add(mesh(cap(0.016, 0.04, 8), mm, [sx * 0.026, -0.058, R * 1.0], [1, 1, 1], [0, 0, sx * 1.2]));
  }
  if (o.glasses) {
    const gm = o.glasses === "shades" ? mat(0x0a0a0a, { roughness: 0.1, metalness: 0.4 }) : mat(0x222222, { roughness: 0.3 });
    for (const sx of [-1, 1]) {
      if (o.glasses === "shades") head.add(mesh(rbox(0.075, 0.048, 0.012, 0.012), gm, [sx * 0.058, 0.03, R * 0.98], [1, 1, 1], [0, 0, 0], false));
      else head.add(mesh(new THREE.TorusGeometry(0.035, 0.005, 8, 24), gm, [sx * 0.058, 0.025, R * 0.98], [1, 1, 1], [0, 0, 0], false));
    }
    head.add(mesh(box(0.04, 0.006, 0.006), gm, [0, 0.03, R * 1.0], [1, 1, 1], [0, 0, 0], false));
  }
  if (o.glossy) {
    // lemon juice droplets glistening on the face
    const dm = new THREE.MeshPhysicalMaterial({ color: 0xfff4a0, roughness: 0.05, transmission: 0.3, clearcoat: 1, transparent: true, opacity: 0.85 });
    [[0.09, 0.0, 0.13], [-0.1, -0.06, 0.12], [0.04, -0.1, 0.14], [-0.03, 0.1, 0.14], [0.11, -0.07, 0.1]].forEach(([x, y, z]) =>
      head.add(mesh(sph(0.009, 10, 8), dm, [x, y, z], [1, 1.3, 1], [0, 0, 0], false)));
  }

  const shades = o.glasses === "shades";
  return {
    update({ t, seed, emo, talk, eyeLook }) {
      // blink
      const period = 3.1 + (seed % 5) * 0.37, d = ((t + seed * 0.71) % period) - (period - 0.14);
      const blink = d < 0 ? 0 : Math.sin((d / 0.14) * Math.PI);
      const lidAmt = Math.max(emo.lid, blink);
      for (const e of eyes) {
        e.g.scale.setScalar(emo.eye);
        e.iris.position.set(eyeLook[0] * 0.012, eyeLook[1] * 0.01, 0);
        e.pupil.scale.set(emo.pupil, emo.pupil, 0.4);
        e.lid.rotation.x = -Math.PI * 0.5 - 0.35 + lidAmt * (Math.PI + 0.35);
        e.g.visible = !shades;
      }
      for (const { b, sx } of brows) {
        const ang = sx < 0 ? emo.bR : emo.bL, up = sx < 0 ? emo.uR : emo.uL;
        b.rotation.z = -sx * ang;
        b.position.y = 0.092 + up + (shades ? 0.02 : 0);
      }
      const open = clamp(emo.open + talk * 0.7);
      const show = open > 0.06 || !!emo.o;
      inner.visible = show; tongue.visible = show && open > 0.3; teeth.visible = show && (!!emo.teeth || open > 0.25);
      smile.visible = !show || !!emo.teeth;
      if (show) {
        const sy = emo.o ? 0.55 + open * 0.55 : 0.2 + open * 0.9;
        inner.scale.set(emo.o ? 0.6 : emo.w, sy, 0.4);
      }
      if (smile.visible) {
        const s = emo.smile;
        smile.rotation.z = s >= 0 ? Math.PI + Math.PI * 0.1 : Math.PI * 0.1;
        smile.scale.set(emo.w, Math.max(0.12, Math.abs(s)) * 0.7, 1);
        smile.position.y = (s >= 0 ? 0.026 : -0.016) * Math.abs(s) + (emo.teeth ? 0.005 : 0);
      }
      mouthG.position.x = emo.skew * 0.018;
      mouthG.rotation.z = -emo.skew * 0.18;
    },
  };
}

// ---------------- cast (original characters; no real-person likeness) ----------------
export const CAST = {
  robberA:   { skin: 0xe0ac87, shirt: 0x6d6f73, jacket: 0x55585e, hood: true, pants: 0x2b3a55, shoes: 0x1c1c1c, hat: "beanie", hatColor: 0x1d1d22, hair: "short", hairColor: 0x2b2018, facial: "stubble", eyes: 0x3b2a1a, build: 1.12 },
  robberB:   { skin: 0xc68a62, shirt: 0xf0f0ea, jacket: 0x3f6b3a, pants: 0x34405a, shoes: 0xe9e9e9, hat: "capBack", hatColor: 0xc23a2b, hair: "short", hairColor: 0x1a120c, eyes: 0x2a1a10, height: 0.97 },
  teller:    { skin: 0xf2c7a5, shirt: 0xfaf8f2, vest: 0x1f3557, pants: 0x1f3557, shoes: 0x2a1a14, hair: "bun", hairColor: 0x6b3d22, lips: 0xb24a52, eyes: 0x3d6b4a, nametag: true, collarColor: 0xffffff, height: 0.96 },
  cop:       { skin: 0xb27a55, shirt: 0x1b2a49, pants: 0x16213a, shoes: 0x111111, hat: "police", hatColor: 0x1b2a49, hair: "short", hairColor: 0x111111, badge: true, buttons: true, eyes: 0x2a1a10, build: 1.08, tie: 0x0d1424 },
  cop2:      { skin: 0xf0c4a2, shirt: 0x1b2a49, pants: 0x16213a, shoes: 0x111111, hat: "police", hatColor: 0x1b2a49, hair: "short", hairColor: 0x8a5a2a, badge: true, buttons: true, eyes: 0x3d5a7a, facial: "mustache", facialColor: 0x8a5a2a },
  robber4:   { skin: 0xeab48e, shirt: 0xd9c9a3, jacket: 0x7a5232, pants: 0x3d3428, shoes: 0x3a2414, hair: "bald", hairColor: 0x4a3626, facial: "mustache", facialColor: 0x4a3020, eyes: 0x4a3020, bigNose: true, build: 1.15 },
  detective: { skin: 0xd8a27c, shirt: 0xeeeeea, jacket: 0xb8a07a, tie: 0x6b1f1f, pants: 0x4a4038, shoes: 0x2a1a10, hair: "side", hairColor: 0x9a9a9a, glasses: "round", eyes: 0x3a2a1a, height: 1.02 },
  robber3:   { skin: 0x9a6a4a, shirt: 0xe8e2d0, jacket: 0x4f6c8f, pants: 0x2f2f35, shoes: 0x5a3a22, hat: "cap", hatColor: 0x2c2c30, hair: "short", hairColor: 0x2a2a2a, facial: "stubble", facialColor: 0x555555, eyes: 0x2a1a10, build: 1.05 },
  driver:    { skin: 0xd09a72, shirt: 0xc9b48a, vest: 0x3a3a3a, pants: 0x2c2c30, shoes: 0x1a1a1a, hat: "driver", hatColor: 0x2a2a2a, hair: "short", hairColor: 0x3a2a1a, facial: "mustache", facialColor: 0x2a1a10, eyes: 0x2a1a10, build: 1.1 },
  robber2:   { skin: 0xe8b896, shirt: 0x3b3b3b, jacket: 0x23262b, pants: 0x2c2c2c, shoes: 0x111111, hat: "flatcap", hatColor: 0x6b5a45, hair: "short", hairColor: 0x3a2a1a, facial: "stubble", glasses: "shades", build: 1.25 },
  cashierUK: { skin: 0xf3cfb3, shirt: 0xdfe8f2, tie: 0x6a1d2b, pants: 0x2a2f3a, shoes: 0x1a1a1a, hair: "side", hairColor: 0xb07a3a, glasses: "round", eyes: 0x3d6a8a, nametag: true },
  lemonMan:  { skin: 0xa8714c, shirt: 0xe0d6c0, jacket: 0x5a6b3a, pants: 0x2f3440, shoes: 0x3a2a1a, hair: "short", hairColor: 0x161210, eyes: 0x2a1a10, build: 1.05 },
};
CAST.robber3Dyed = { ...CAST.robber3, dye: true };
CAST.lemonManGlossy = { ...CAST.lemonMan, glossy: true };
