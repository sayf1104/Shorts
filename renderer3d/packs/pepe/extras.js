// =====================================================================
//  PEPE PARCHE — bijrollen (sinds video 5). Vast voor het hele kanaal, net als Pepe en Lola.
//  ROSA: Pepe's grote liefde. Slank, lang zwart haar met een roze bloem, geel zomerjurkje, rode lippen.
//  RAFA: de knappe rivaal. Lang, brede schouders, glanzende zwarte kuif, wit open overhemd, stralende glimlach.
//  Voeten op y=0, kijkt naar +z. Elk model: { group, slot, parts, headY, height, camScale, lookLift, update(st) }.
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh, buildFace, bodyMotion, arm } from "../../characters3d.js";

const sph = (r, w = 36, h = 24) => new THREE.SphereGeometry(r, w, h);
const rbox = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, r);

export const COLORS_EXTRA = {
  rosa: { skin: 0xe8b48e, cheek: 0xf08a8a, hair: 0x1e1a22, dress: 0xffd23f, dressDark: 0xe8b320, shoe: 0xd94a6a,
          lips: 0xc0392b, flower: 0xff6fa5 },
  rafa: { skin: 0xc68a5e, cheek: 0xd9806a, hair: 0x15110f, shirt: 0xffffff, pants: 0x2c3e66, shoe: 0x5a3a24, gold: 0xf2c14e },
};

function armPose(L, R, st, t) {
  const sw = Math.sin(t * 1.6 + st.seed) * 0.06;
  let l = { x: 0, z: -0.25 - sw }, r = { x: 0, z: 0.25 + sw };
  switch (st.emotion) {
    case "verliefd": l = { x: -1.3, z: 0.55 }; r = { x: -1.3, z: -0.55 }; break;        // handjes samen bij de borst
    case "blij": r = { x: -0.3, z: 2.3 + Math.sin(t * 7) * 0.2 }; break;                 // zwaaien
    case "geschokt": case "bang": l = { x: -0.5, z: -2.6 }; r = { x: -0.5, z: 2.6 }; break;
    case "sluw": l = { x: -1.0, z: 0.3 }; r = { x: -1.0, z: -0.3 }; break;
    case "boos": l = { x: 0, z: -0.9 }; r = { x: 0, z: 0.9 }; break;
  }
  L.rotation.set(l.x, 0, l.z); R.rotation.set(r.x, 0, r.z);
}

// ---------------------------------------------------------------------
export function buildRosa() {
  const c = COLORS_EXTRA.rosa;
  const group = new THREE.Group(), root = new THREE.Group(); group.add(root);
  for (const s of [-1, 1]) {
    root.add(mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.62, 16), mat(c.skin), [s * 0.09, 0.36, 0]));
    root.add(mesh(rbox(0.12, 0.08, 0.22, 0.035), mat(c.shoe, { roughness: 0.4 }), [s * 0.09, 0.04, 0.04]));
  }
  // klokkend zomerjurkje
  root.add(mesh(new THREE.CylinderGeometry(0.17, 0.34, 0.6, 32), mat(c.dress), [0, 0.88, 0]));
  root.add(mesh(new THREE.TorusGeometry(0.335, 0.025, 10, 40), mat(c.dressDark), [0, 0.59, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  root.add(mesh(new THREE.CapsuleGeometry(0.17, 0.22, 10, 28), mat(c.dress), [0, 1.27, 0], [1, 1, 0.8]));
  root.add(mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 30), mat(0xffffff), [0, 1.18, 0], [1, 1, 0.8], [Math.PI / 2, 0, 0]));   // ceintuurtje
  const armL = arm(c.skin, c.skin, 0.4, 0.05, 0.06), armR = arm(c.skin, c.skin, 0.4, 0.05, 0.06);
  armL.position.set(-0.2, 1.42, 0); armR.position.set(0.2, 1.42, 0);
  root.add(armL, armR);
  root.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.12, 16), mat(c.skin), [0, 1.52, 0]));
  const head = new THREE.Group(); head.position.set(0, 1.74, 0); root.add(head);
  head.add(mesh(sph(0.25), mat(c.skin, { roughness: 0.45 }), [0, 0, 0], [1, 1.08, 1]));
  const hair = mat(c.hair, { roughness: 0.55 });
  head.add(mesh(sph(0.27), hair, [0, 0.05, -0.05], [1.02, 1.0, 0.95]));                         // haar bovenop/achter
  head.add(mesh(new THREE.CapsuleGeometry(0.2, 0.45, 8, 20), hair, [0, -0.3, -0.12], [1.15, 1, 0.55]));   // lang haar op de rug
  for (const s of [-1, 1]) head.add(mesh(new THREE.CapsuleGeometry(0.07, 0.38, 6, 14), hair, [s * 0.22, -0.2, 0.02]));   // lokken langs het gezicht
  head.add(mesh(sph(0.26), hair, [0, 0.13, 0.04], [1, 0.45, 0.95]));                                // pony
  // roze bloem in het haar
  const fl = new THREE.Group(); fl.position.set(0.2, 0.17, 0.12); head.add(fl);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; fl.add(mesh(sph(0.045, 14, 10), mat(c.flower), [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0], [1, 1, 0.5])); }
  fl.add(mesh(sph(0.03, 12, 8), mat(0xffd60a), [0, 0, 0.02]));
  for (const s of [-1, 1]) head.add(mesh(sph(0.045), mat(c.cheek, { transparent: true, opacity: 0.55 }), [s * 0.15, -0.08, 0.2], [1, 0.75, 0.4]));
  head.add(mesh(sph(0.04), mat(0xd49a72), [0, -0.03, 0.25], [0.9, 1, 1]));
  const face = buildFace({ eyeR: 0.055, eyeGap: 0.095, eyeY: 0.05, eyeZ: 0.21, skin: c.skin, browColor: c.hair, browLen: 0.1,
                           browY: 0.15, mouthY: -0.13, mouthZ: 0.225, mouthW: 0.1, lipColor: c.lips });
  for (const s of [-1, 1]) face.add(mesh(rbox(0.06, 0.012, 0.01, 0.005), mat(0x1a120c), [s * 0.125, 0.1, 0.25], [1, 1, 1], [0, 0, s * 0.35]));   // wimpers
  head.add(face);
  const slot = new THREE.Group(); slot.position.set(0, 1.12, 0.32); root.add(slot);   // boeket voor de borst
  const model = {
    group, slot, parts: { root, head, armL, armR, face }, headY: 1.74, height: 2.05, camScale: 1.2, lookLift: 0.22,
    update(st) {
      bodyMotion(root, st);
      armPose(armL, armR, st, st.t);
      if (st.hold) { armL.rotation.set(-1.2, 0, 0.5); armR.rotation.set(-1.2, 0, -0.5); }
      head.position.y = 1.74 + (st.talking ? st.mouth * 0.02 : 0);
      head.rotation.z = st.emotion === "verliefd" ? 0.15 + Math.sin(st.t * 2) * 0.05 : 0;
      head.rotation.y = st.look * 0.25;
      face.update(st);
      model.headY = 1.74 + root.position.y;
    },
  };
  return model;
}

// ---------------------------------------------------------------------
export function buildRafa() {
  const c = COLORS_EXTRA.rafa;
  const group = new THREE.Group(), root = new THREE.Group(); group.add(root);
  for (const s of [-1, 1]) {
    root.add(mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.95, 18), mat(c.pants), [s * 0.13, 0.5, 0]));
    root.add(mesh(rbox(0.15, 0.09, 0.3, 0.04), mat(c.shoe, { roughness: 0.35 }), [s * 0.13, 0.045, 0.05]));
  }
  // V-vormig bovenlijf: brede schouders, smalle taille
  root.add(mesh(new THREE.CylinderGeometry(0.42, 0.24, 0.75, 32), mat(c.shirt, { roughness: 0.6 }), [0, 1.33, 0], [1, 1, 0.62]));
  root.add(mesh(sph(0.42), mat(c.shirt, { roughness: 0.6 }), [0, 1.66, 0], [1, 0.35, 0.62]));
  // open kraag: blote borst + gouden kettinkje
  root.add(mesh(new THREE.CircleGeometry(0.13, 3), mat(c.skin), [0, 1.6, 0.262], [1, 1.4, 1], [0, 0, -Math.PI / 2]));
  root.add(mesh(new THREE.TorusGeometry(0.1, 0.008, 6, 24), mat(c.gold, { metalness: 0.9, roughness: 0.2 }), [0, 1.6, 0.2], [1, 1.2, 1], [1.2, 0, 0]));
  const armL = arm(c.shirt, c.skin, 0.55, 0.085, 0.085), armR = arm(c.shirt, c.skin, 0.55, 0.085, 0.085);
  armL.position.set(-0.45, 1.68, 0); armR.position.set(0.45, 1.68, 0);
  root.add(armL, armR);
  root.add(mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 16), mat(c.skin), [0, 1.78, 0]));
  const head = new THREE.Group(); head.position.set(0, 2.02, 0.02); root.add(head);
  head.add(mesh(sph(0.26), mat(c.skin, { roughness: 0.42 }), [0, 0, 0], [0.95, 1.12, 1]));
  head.add(mesh(rbox(0.3, 0.12, 0.22, 0.05), mat(c.skin, { roughness: 0.45 }), [0, -0.2, 0.06]));   // sterke kaak
  const hair = mat(c.hair, { roughness: 0.25, metalness: 0.1 });
  head.add(mesh(sph(0.27), hair, [0, 0.09, -0.04], [1, 0.75, 1]));
  head.add(mesh(new THREE.CapsuleGeometry(0.11, 0.22, 8, 16), hair, [0.02, 0.27, 0.09], [1.5, 1, 1], [0.9, 0, 1.4]));   // glanzende kuif
  head.add(mesh(sph(0.05), mat(0xb27650), [0, -0.03, 0.26], [0.9, 1.1, 1]));
  const face = buildFace({ eyeR: 0.05, eyeGap: 0.1, eyeY: 0.05, eyeZ: 0.22, skin: c.skin, browColor: c.hair, browLen: 0.12,
                           browY: 0.15, mouthY: -0.15, mouthZ: 0.24, mouthW: 0.13 });
  head.add(face);
  // stralende tanden-glimlach (wit) + glinster
  const smile = mesh(rbox(0.12, 0.03, 0.02, 0.012), mat(0xffffff, { roughness: 0.1 }), [0, -0.15, 0.27]); head.add(smile);
  const slot = new THREE.Group(); slot.position.set(0, -0.62, 0.05); armR.add(slot);   // groot boeket in de rechterhand
  const model = {
    group, slot, parts: { root, head, armL, armR, face }, headY: 2.02, height: 2.35, camScale: 1.25, lookLift: 0.25,
    update(st) {
      bodyMotion(root, st);
      armPose(armL, armR, st, st.t);
      if (st.hold) armR.rotation.set(-1.2, 0, -0.35);
      smile.visible = st.emotion === "blij" || st.emotion === "verliefd" || st.emotion === "sluw";
      head.position.y = 2.02 + (st.talking ? st.mouth * 0.02 : 0);
      head.rotation.y = st.look * 0.25;
      face.update(st);
      model.headY = 2.02 + root.position.y;
    },
  };
  return model;
}
