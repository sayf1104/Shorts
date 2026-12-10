// =====================================================================
//  PEPE PARCHE — bijrollen voor "Pepe Learns English" (sinds video 16). Vast, net als Pepe en Lola.
//  EXAMINER (Mr. Brown): lang en mager, grijs zijhaar + kale kruin, ronde bril, beige vest, bruine das, clipboard.
//  OFFICER (Officer Jones): breed, donkerblauw uniform, pet met gouden embleem, badge, dikke grijze snor.
//  PEGGY: serveerster in de diner, roze jurkje, wit schortje, hoge blonde paardenstaart, klein wit kapje, notitieblokje.
//  Voeten op y=0, kijkt naar +z. Zelfde modelvorm als extras.js.
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh, buildFace, bodyMotion, arm } from "../../characters3d.js";

const sph = (r, w = 36, h = 24) => new THREE.SphereGeometry(r, w, h);
const rbox = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, r);

export const COLORS_EXTRA2 = {
  examiner: { skin: 0xf0c9a8, cheek: 0xe89a8a, hair: 0xb9b9b9, vest: 0xd8c39a, shirt: 0xffffff, tie: 0x7a4a2a, pants: 0x5a5a62, shoe: 0x3a2a1e, glasses: 0x2b1d14, board: 0xa0703f },
  officer: { skin: 0xe2b08a, cheek: 0xe08a7a, hair: 0x8f8f8f, uni: 0x22335c, uniDark: 0x18264a, gold: 0xf2c14e, shoe: 0x111111, belt: 0x111111 },
  peggy: { skin: 0xf3cfb0, cheek: 0xf29a9a, hair: 0xf4d36b, dress: 0xff8fb8, dressDark: 0xe86f9c, apron: 0xffffff, shoe: 0xffffff, lips: 0xd6336c, pad: 0xfff6c8 },
};

function armPose(L, R, st, t) {
  const sw = Math.sin(t * 1.6 + (st.seed || 0)) * 0.06;
  let l = { x: 0, z: -0.25 - sw }, r = { x: 0, z: 0.25 + sw };
  switch (st.emotion) {
    case "blij": r = { x: -0.3, z: 2.3 + Math.sin(t * 7) * 0.2 }; break;
    case "geschokt": case "bang": l = { x: -0.5, z: -2.6 }; r = { x: -0.5, z: 2.6 }; break;
    case "sluw": case "mysterieus": l = { x: -1.0, z: 0.3 }; r = { x: -1.0, z: -0.3 }; break;
    case "boos": l = { x: 0, z: -0.9 }; r = { x: -0.9, z: 0.2 + Math.sin(t * 9) * 0.15 }; break;   // wijsvinger
    case "verdrietig": l = { x: 0.1, z: -0.1 }; r = { x: 0.1, z: 0.1 }; break;
  }
  if (st.talking && st.emotion === "neutraal") r = { x: -0.7 - st.mouth * 0.3, z: 0.4 };   // praat met de handen
  L.rotation.set(l.x, 0, l.z); R.rotation.set(r.x, 0, r.z);
}

function finish(model, root, head, face, headY, extra) {
  model.update = (st) => {
    bodyMotion(root, st);
    armPose(model.parts.armL, model.parts.armR, st, st.t);
    if (extra) extra(st);
    head.position.y = headY + (st.talking ? st.mouth * 0.02 : 0);
    head.rotation.y = st.look * 0.25;
    head.rotation.z = st.emotion === "verdrietig" ? 0.12 : 0;
    face.update(st);
    model.headY = headY + root.position.y;
  };
  return model;
}

// ---------------------------------------------------------------------
export function buildExaminer() {
  const c = COLORS_EXTRA2.examiner;
  const group = new THREE.Group(), root = new THREE.Group(); group.add(root);
  for (const s of [-1, 1]) {
    root.add(mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.95, 16), mat(c.pants), [s * 0.1, 0.5, 0]));
    root.add(mesh(rbox(0.13, 0.08, 0.28, 0.035), mat(c.shoe, { roughness: 0.3 }), [s * 0.1, 0.04, 0.05]));
  }
  // smal bovenlijf: wit overhemd met beige vest en bruine das
  root.add(mesh(new THREE.CapsuleGeometry(0.22, 0.5, 10, 28), mat(c.vest), [0, 1.3, 0], [1, 1, 0.75]));
  root.add(mesh(new THREE.CircleGeometry(0.09, 3), mat(c.shirt), [0, 1.6, 0.168], [1, 1.5, 1], [0, 0, -Math.PI / 2]));
  root.add(mesh(rbox(0.06, 0.34, 0.02, 0.01), mat(c.tie), [0, 1.42, 0.175]));
  for (let k = 0; k < 3; k++) root.add(mesh(sph(0.014, 10, 8), mat(0x6b5330), [0.07, 1.4 - k * 0.1, 0.16]));
  const armL = arm(c.vest, c.skin, 0.5, 0.065, 0.07), armR = arm(c.vest, c.skin, 0.5, 0.065, 0.07);
  armL.position.set(-0.27, 1.62, 0); armR.position.set(0.27, 1.62, 0); root.add(armL, armR);
  // clipboard in de linkerhand
  const board = new THREE.Group(); board.position.set(0, -0.62, 0.08); armL.add(board);
  board.add(mesh(rbox(0.24, 0.32, 0.02, 0.01), mat(c.board), [0, 0, 0], [1, 1, 1], [-0.3, 0, 0]));
  board.add(mesh(new THREE.PlaneGeometry(0.2, 0.26), mat(0xffffff), [0, -0.01, 0.015], [1, 1, 1], [-0.3, 0, 0]));
  root.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 16), mat(c.skin), [0, 1.74, 0]));
  const HY = 1.98;
  const head = new THREE.Group(); head.position.set(0, HY, 0); root.add(head);
  head.add(mesh(sph(0.25), mat(c.skin, { roughness: 0.45 }), [0, 0, 0], [0.92, 1.15, 1]));
  const hair = mat(c.hair, { roughness: 0.8 });
  for (const s of [-1, 1]) head.add(mesh(sph(0.1), hair, [s * 0.21, 0.02, -0.06], [0.6, 1, 1.2]));   // grijs zijhaar
  head.add(mesh(sph(0.2), hair, [0, 0.0, -0.13], [1.05, 0.8, 0.6]));
  head.add(mesh(sph(0.05), mat(0xe0a888), [0, -0.04, 0.26], [0.8, 1.2, 1]));                    // spitse neus
  for (const s of [-1, 1]) head.add(mesh(sph(0.045), mat(c.cheek, { transparent: true, opacity: 0.45 }), [s * 0.14, -0.1, 0.2], [1, 0.7, 0.4]));
  const face = buildFace({ eyeR: 0.045, eyeGap: 0.09, eyeY: 0.05, eyeZ: 0.215, skin: c.skin, browColor: 0x8a8a8a, browLen: 0.1,
                           browY: 0.15, mouthY: -0.15, mouthZ: 0.23, mouthW: 0.1 });
  head.add(face);
  for (const s of [-1, 1]) head.add(mesh(new THREE.TorusGeometry(0.068, 0.011, 10, 32), mat(c.glasses, { roughness: 0.3 }), [s * 0.09, 0.05, 0.255]));
  head.add(mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.045, 8), mat(c.glasses), [0, 0.06, 0.265], [1, 1, 1], [0, 0, Math.PI / 2]));
  const slot = new THREE.Group(); slot.position.set(0, -0.62, 0.05); armR.add(slot);
  const model = { group, slot, parts: { root, head, armL, armR, face }, headY: HY, height: 2.25, camScale: 1.2, lookLift: 0.22 };
  return finish(model, root, head, face, HY, (st) => { if (st.emotion !== "geschokt") armL.rotation.set(-1.25, 0, 0.35); });
}

// ---------------------------------------------------------------------
export function buildOfficer() {
  const c = COLORS_EXTRA2.officer;
  const group = new THREE.Group(), root = new THREE.Group(); group.add(root);
  for (const s of [-1, 1]) {
    root.add(mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.85, 18), mat(c.uniDark), [s * 0.15, 0.45, 0]));
    root.add(mesh(rbox(0.16, 0.09, 0.3, 0.04), mat(c.shoe, { roughness: 0.2 }), [s * 0.15, 0.045, 0.05]));
  }
  // breed, rond uniform met riem, badge en gouden knopen
  root.add(mesh(sph(0.44), mat(c.uni, { roughness: 0.7 }), [0, 1.3, 0], [1, 1.05, 0.8]));
  root.add(mesh(new THREE.TorusGeometry(0.4, 0.035, 10, 40), mat(c.belt, { roughness: 0.3 }), [0, 1.0, 0], [1, 1, 0.8], [Math.PI / 2, 0, 0]));
  root.add(mesh(rbox(0.08, 0.06, 0.02, 0.01), mat(c.gold, { metalness: 0.8, roughness: 0.25 }), [0, 1.0, 0.33]));
  for (let k = 0; k < 4; k++) root.add(mesh(sph(0.018, 10, 8), mat(c.gold, { metalness: 0.8, roughness: 0.25 }), [0, 1.55 - k * 0.14, 0.355 - Math.abs(k - 1.5) * 0.01]));
  const badge = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 0.03 : 0.065; badge[k ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
  root.add(mesh(new THREE.ExtrudeGeometry(badge, { depth: 0.012, bevelEnabled: false }), mat(c.gold, { metalness: 0.85, roughness: 0.2 }), [-0.2, 1.48, 0.3], [1, 1, 1], [0, -0.35, 0]));
  const armL = arm(c.uni, c.skin, 0.5, 0.095, 0.085), armR = arm(c.uni, c.skin, 0.5, 0.095, 0.085);
  armL.position.set(-0.44, 1.6, 0); armR.position.set(0.44, 1.6, 0); root.add(armL, armR);
  root.add(mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.12, 16), mat(c.skin), [0, 1.74, 0]));
  const HY = 1.98;
  const head = new THREE.Group(); head.position.set(0, HY, 0); root.add(head);
  head.add(mesh(sph(0.27), mat(c.skin, { roughness: 0.45 }), [0, 0, 0], [1.05, 1.0, 1]));
  for (const s of [-1, 1]) head.add(mesh(sph(0.07), mat(c.hair, { roughness: 0.8 }), [s * 0.25, -0.02, -0.04], [0.6, 1, 1.2]));
  head.add(mesh(sph(0.07), mat(0xcf9672), [0, -0.03, 0.27], [1, 0.9, 0.9]));                   // grote ronde neus
  head.add(mesh(new THREE.CapsuleGeometry(0.045, 0.16, 6, 14), mat(c.hair, { roughness: 0.9 }), [0, -0.12, 0.25], [1, 1, 0.8], [0, 0, Math.PI / 2]));   // dikke snor
  for (const s of [-1, 1]) head.add(mesh(sph(0.05), mat(c.cheek, { transparent: true, opacity: 0.5 }), [s * 0.16, -0.07, 0.21], [1, 0.7, 0.4]));
  const face = buildFace({ eyeR: 0.045, eyeGap: 0.1, eyeY: 0.07, eyeZ: 0.225, skin: c.skin, browColor: 0x6a6a6a, browLen: 0.12,
                           browY: 0.17, mouthY: -0.18, mouthZ: 0.235, mouthW: 0.1 });
  head.add(face);
  // politiepet met klep en gouden embleem
  const cap = new THREE.Group(); cap.position.set(0, 0.2, 0); head.add(cap);
  cap.add(mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.14, 32), mat(c.uni, { roughness: 0.5 }), [0, 0.06, 0]));
  cap.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 32), mat(c.uniDark), [0, -0.03, 0]));
  cap.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 32, 1, false, -Math.PI / 2, Math.PI), mat(0x111111, { roughness: 0.2 }), [0, -0.05, 0.12], [1, 1, 1.2]));
  cap.add(mesh(sph(0.045, 14, 10), mat(c.gold, { metalness: 0.85, roughness: 0.2 }), [0, 0.04, 0.28], [1, 1, 0.4]));
  const slot = new THREE.Group(); slot.position.set(0, -0.62, 0.05); armR.add(slot);
  const model = { group, slot, parts: { root, head, armL, armR, face }, headY: HY, height: 2.3, camScale: 1.22, lookLift: 0.22 };
  return finish(model, root, head, face, HY, (st) => { if (st.hold) armR.rotation.set(-1.2, 0, -0.35); });
}

// ---------------------------------------------------------------------
export function buildPeggy() {
  const c = COLORS_EXTRA2.peggy;
  const group = new THREE.Group(), root = new THREE.Group(); group.add(root);
  for (const s of [-1, 1]) {
    root.add(mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.6, 16), mat(c.skin), [s * 0.09, 0.35, 0]));
    root.add(mesh(rbox(0.12, 0.09, 0.22, 0.035), mat(c.shoe, { roughness: 0.4 }), [s * 0.09, 0.045, 0.04]));
    root.add(mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.06, 14), mat(0xffffff), [s * 0.09, 0.12, 0]));   // sokjes
  }
  root.add(mesh(new THREE.CylinderGeometry(0.18, 0.33, 0.58, 32), mat(c.dress), [0, 0.86, 0]));
  root.add(mesh(new THREE.CapsuleGeometry(0.18, 0.22, 10, 28), mat(c.dress), [0, 1.26, 0], [1, 1, 0.8]));
  root.add(mesh(new THREE.TorusGeometry(0.19, 0.03, 8, 30), mat(c.apron), [0, 1.13, 0], [1, 1, 0.8], [Math.PI / 2, 0, 0]));
  // schortje met zakje
  root.add(mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.42, 24, 1, true, -1.1, 2.2), mat(c.apron, { side: THREE.DoubleSide }), [0, 0.9, 0.025]));
  root.add(mesh(rbox(0.14, 0.08, 0.02, 0.01), mat(c.dressDark), [0.0, 0.85, 0.3]));
  // kraagje
  root.add(mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 24), mat(c.apron), [0, 1.48, 0.02], [1, 1, 0.8], [Math.PI / 2, 0, 0]));
  const armL = arm(c.dress, c.skin, 0.4, 0.055, 0.06), armR = arm(c.skin, c.skin, 0.4, 0.05, 0.06);
  armL.position.set(-0.21, 1.42, 0); armR.position.set(0.21, 1.42, 0); root.add(armL, armR);
  // notitieblokje in de linkerhand
  const pad = new THREE.Group(); pad.position.set(0, -0.5, 0.06); armL.add(pad);
  pad.add(mesh(rbox(0.12, 0.16, 0.02, 0.006), mat(c.pad), [0, 0, 0], [1, 1, 1], [-0.4, 0, 0]));
  root.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.12, 16), mat(c.skin), [0, 1.53, 0]));
  const HY = 1.75;
  const head = new THREE.Group(); head.position.set(0, HY, 0); root.add(head);
  head.add(mesh(sph(0.25), mat(c.skin, { roughness: 0.45 }), [0, 0, 0], [1, 1.06, 1]));
  const hair = mat(c.hair, { roughness: 0.5 });
  head.add(mesh(sph(0.265), hair, [0, 0.06, -0.04], [1.02, 0.98, 0.95]));
  head.add(mesh(sph(0.26), hair, [0, 0.14, 0.05], [1, 0.42, 0.95]));                         // pony
  head.add(mesh(sph(0.07), hair, [0, 0.3, -0.12]));                                         // knotje
  const tail = new THREE.Group(); tail.position.set(0, 0.3, -0.18); head.add(tail);            // hoge paardenstaart
  tail.add(mesh(new THREE.CapsuleGeometry(0.08, 0.3, 8, 16), hair, [0, -0.15, -0.08], [1, 1, 1], [0.5, 0, 0]));
  head.add(mesh(new THREE.TorusGeometry(0.05, 0.018, 8, 20), mat(c.dressDark), [0, 0.3, -0.16], [1, 1, 1], [0.3, 0, 0]));   // strikje
  // wit kapje
  head.add(mesh(rbox(0.26, 0.07, 0.04, 0.02), mat(0xffffff), [0, 0.25, 0.1], [1, 1, 1], [-0.4, 0, 0]));
  for (const s of [-1, 1]) head.add(mesh(sph(0.045), mat(c.cheek, { transparent: true, opacity: 0.55 }), [s * 0.15, -0.08, 0.2], [1, 0.75, 0.4]));
  head.add(mesh(sph(0.035), mat(0xe8b08e), [0, -0.03, 0.25], [0.9, 1, 1]));
  const face = buildFace({ eyeR: 0.055, eyeGap: 0.095, eyeY: 0.05, eyeZ: 0.21, skin: c.skin, browColor: 0xc9a040, browLen: 0.1,
                           browY: 0.15, mouthY: -0.13, mouthZ: 0.225, mouthW: 0.1, lipColor: c.lips });
  for (const s of [-1, 1]) face.add(mesh(rbox(0.06, 0.012, 0.01, 0.005), mat(0x1a120c), [s * 0.125, 0.1, 0.25], [1, 1, 1], [0, 0, s * 0.35]));
  head.add(face);
  const slot = new THREE.Group(); slot.position.set(0, -0.52, 0.05); armR.add(slot);
  const model = { group, slot, parts: { root, head, armL, armR, face }, headY: HY, height: 2.05, camScale: 1.2, lookLift: 0.22 };
  return finish(model, root, head, face, HY, (st) => {
    tail.rotation.x = Math.sin(st.t * 3) * 0.12; tail.rotation.z = Math.sin(st.t * 2.3) * 0.1;
    if (st.emotion === "neutraal" || st.emotion === "blij") armL.rotation.set(-1.1, 0, 0.3);   // blokje omhoog
    if (st.hold) armR.rotation.set(-1.2, 0, -0.35);
  });
}
