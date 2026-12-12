// =====================================================================
//  PEPE PARCHE — "MEXICO vs USA" (sinds video 22): kou.
//   decor "usa_nieve"  : besneeuwde Amerikaanse voortuin (houten huis met veranda, wit hekje, dennen, sneeuwpop,
//                        vallende sneeuw). Geen vlaggen, logo's of merken.
//   "layers": {"pepe": [van, naar, "kw0"]} of {"pepe": n} = aantal winterjassen over elkaar (dikker = bol),
//                        met muts + sjaal zodra n > 0. Elke jas een eigen kleur; kraagjes stapelen zich op tot de kin.
//   FOODS.pepe_ice     : Pepe (in zijn jassen) bevroren in een ijsblok (transformatie "into": "pepe_ice").
//   BRAD               : Amerikaanse buurman, bijpersonage (vast): groot, rozig verbrand, blond stekeltjeshaar,
//                        wit hemdje, rode zwembroek tot de knie, slippers, zonnebril op het hoofd. Altijd ontspannen.
//   "hold": {"brad": "icecream"} = groot ijshoorntje.
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh, buildFace, bodyMotion, arm } from "../../characters3d.js";

const sph = (r, w = 36, h = 24) => new THREE.SphereGeometry(r, w, h);
const rbox = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, r);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const easeOutBack = (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const F = {};
const COAT_COLORS = [0xd62828, 0x2a9d8f, 0x7b2cbf, 0xf77f00, 0x1d4ed8, 0x2b9348, 0xe63946, 0x6d597a, 0xffb703];

// ---------------------------------------------------------------------
//  Jassen: n schillen rond Pepe's buik, met gestikte ringen, eigen kraag en mouwen.
// ---------------------------------------------------------------------
function coatKit(root, armL, armR, head) {
  const kit = { shells: [], sleeves: [[], []], hat: new THREE.Group(), scarf: new THREE.Group() };
  for (let i = 0; i < 9; i++) {
    // dikker = vooral breder en lager: het gezicht blijft altijd vrij (verbinding met de kijker)
    const c = COAT_COLORS[i], r = 0.47 + i * 0.06, cy = 0.86 - 0.045 * i, sy = 1.02 - 0.03 * i;
    const g = new THREE.Group(); g.position.set(0, cy, 0);
    g.add(mesh(sph(r, 40, 28), mat(c, { roughness: 0.55 }), [0, 0, 0], [1, sy, 0.92]));
    for (const y of [-0.45, 0, 0.45]) {   // stiksels: dat maakt het een donsjas
      const rr = Math.sqrt(1 - y * y) * r;
      g.add(mesh(new THREE.TorusGeometry(rr * 1.0, 0.018 + i * 0.002, 8, 48), mat(new THREE.Color(c).multiplyScalar(0.75).getHex(), { roughness: 0.6 }), [0, y * r * sy, 0], [1, 0.92, 1], [Math.PI / 2, 0, 0]));
    }
    // kraag: elke jas een ring hoger, tot aan de kin
    g.add(mesh(new THREE.TorusGeometry(0.2 + i * 0.012, 0.06, 12, 36), mat(c, { roughness: 0.55 }), [0, 1.17 + i * 0.012 - cy, 0.03], [1, 1, 0.9], [Math.PI / 2 - 0.15, 0, 0]));
    // rits
    g.add(mesh(rbox(0.03, r * 1.3, 0.02, 0.01), mat(0xd8d8d8, { metalness: 0.6, roughness: 0.3 }), [0, 0, r * 0.92]));
    g.visible = false; root.add(g); kit.shells.push(g);
    [armL, armR].forEach((a, s) => {
      const sl = mesh(new THREE.CapsuleGeometry(0.1 + i * 0.03, 0.28, 8, 20), mat(c, { roughness: 0.55 }), [0, -0.2, 0]);
      sl.visible = false; a.add(sl); kit.sleeves[s].push(sl);
    });
  }
  // gebreide muts met pompon
  const hat = kit.hat; hat.position.set(0, 0.22, -0.02); head.add(hat);
  hat.add(mesh(new THREE.SphereGeometry(0.4, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xd62828, { roughness: 0.9 }), [0, 0, 0], [1.02, 0.95, 1]));
  hat.add(mesh(new THREE.TorusGeometry(0.39, 0.07, 12, 40), mat(0xffffff, { roughness: 0.95 }), [0, 0.02, 0], [1, 1, 0.98], [Math.PI / 2, 0, 0]));
  hat.add(mesh(sph(0.11), mat(0xffffff, { roughness: 1 }), [0, 0.41, 0]));
  for (let k = 0; k < 5; k++) hat.add(mesh(new THREE.TorusGeometry(0.33 - k * 0.055, 0.012, 6, 36), mat(0xb51f1f, { roughness: 0.9 }), [0, 0.1 + k * 0.06, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  hat.visible = false;
  // sjaal (gestreept) met afhangend eind
  const scarf = kit.scarf; head.add(scarf); scarf.position.set(0, -0.36, 0.02);
  scarf.add(mesh(new THREE.TorusGeometry(0.27, 0.08, 14, 40), mat(0x2b9348, { roughness: 0.9 }), [0, 0, 0], [1, 1, 0.9], [Math.PI / 2, 0, 0]));
  scarf.add(mesh(rbox(0.16, 0.42, 0.06, 0.03), mat(0x2b9348, { roughness: 0.9 }), [0.14, -0.22, 0.3], [1, 1, 1], [0.2, 0, 0.15]));
  for (const y of [-0.1, -0.3]) scarf.add(mesh(rbox(0.165, 0.05, 0.065, 0.02), mat(0xffffff, { roughness: 0.9 }), [0.14 + y * -0.03, y, 0.3 + y * -0.05], [1, 1, 1], [0.2, 0, 0.15]));
  scarf.visible = false;
  return kit;
}

// n kan een kommagetal zijn tijdens de overgang (nieuwe jas 'ploft' eroverheen)
function dressCoats(kit, n, armL, armR, shiver, t) {
  const full = Math.floor(n + 1e-6), frac = n - full;
  kit.shells.forEach((g, i) => {
    g.visible = i < Math.ceil(n - 1e-6);
    const s = i < full ? 1 : 0.6 + 0.4 * easeOutBack(frac);
    g.scale.setScalar(Math.max(0.01, s));
  });
  kit.sleeves.forEach((arr) => arr.forEach((sl, i) => (sl.visible = i === Math.ceil(n - 1e-6) - 1)));
  kit.hat.visible = kit.scarf.visible = n > 0.01;
  if (n > 0.01) {
    // armen om zichzelf heen (het is koud), wijder naarmate de jassen dikker worden; bibberen = kou
    const w = 0.4 + 0.06 * Math.min(n, 9);
    const sh = Math.sin(t * 46) * 0.035 * shiver;
    armL.position.x = -w; armR.position.x = w;
    armL.rotation.set(-0.9 + sh, 0, 0.75 + 0.05 * n); armR.rotation.set(-0.9 - sh, 0, -0.75 - 0.05 * n);
  } else { armL.position.x = -0.4; armR.position.x = 0.4; }
}

function layersAt(sc, id, t, kwTime) {
  const v = sc.layers && sc.layers[id];
  if (v === undefined) return 0;
  if (typeof v === "number") return v;
  const [a, b, at] = v;
  const t0 = sc.start + (kwTime ? kwTime(sc, at ?? "kw0") : 0);
  return a + (b - a) * clamp((t - t0) / 0.35, 0, 1);
}

// ---------------------------------------------------------------------
//  Decor: besneeuwde voortuin
// ---------------------------------------------------------------------
function pine(x, z, s) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.5, 12), mat(0x6b4226), [0, 0.25, 0]));
  for (let k = 0; k < 3; k++) {
    const r = 0.9 - k * 0.24, y = 0.6 + k * 0.55;
    g.add(mesh(new THREE.ConeGeometry(r, 0.9, 20), mat(0x1f5f3a, { roughness: 0.8 }), [0, y + 0.3, 0]));
    g.add(mesh(new THREE.ConeGeometry(r * 0.72, 0.42, 20), mat(0xffffff, { roughness: 0.9 }), [0, y + 0.58, 0]));
  }
  return g;
}

function buildNieve() {
  const g = new THREE.Group();
  // sneeuwgrond met zachte bulten
  const geo = new THREE.PlaneGeometry(30, 24, 60, 48);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, 0.06 * Math.sin(x * 1.3) * Math.cos(y * 1.1) + 0.04 * Math.sin(x * 3.1 + y)); }
  geo.computeVertexNormals();
  g.add(mesh(geo, mat(0xf4f8ff, { roughness: 0.95 }), [0, 0, -4], [1, 1, 1], [-Math.PI / 2, 0, 0]));
  // houten huis met veranda (lichtblauwe planken, witte kozijnen, warm licht binnen)
  const house = new THREE.Group(); house.position.set(0.4, 0, -6.2); g.add(house);
  for (let k = 0; k < 14; k++) house.add(mesh(new THREE.BoxGeometry(7, 0.24, 0.1), mat(k % 2 ? 0x9cc3d9 : 0x8db7cf, { roughness: 0.8 }), [0, 0.12 + k * 0.24, 0 - (k % 2) * 0.01]));
  const roof = mesh(new THREE.CylinderGeometry(0.01, 4.6, 1.8, 4, 1), mat(0x6b4f45, { roughness: 0.8 }), [0, 4.25, -0.3], [1, 1, 0.45], [0, Math.PI / 4, 0]);
  house.add(roof);
  house.add(mesh(new THREE.CylinderGeometry(0.01, 4.75, 0.5, 4, 1), mat(0xffffff, { roughness: 0.95 }), [0, 4.95, -0.3], [1, 1, 0.47], [0, Math.PI / 4, 0]));
  house.add(mesh(new THREE.BoxGeometry(7.4, 0.25, 0.6), mat(0xffffff, { roughness: 0.95 }), [0, 3.45, 0.15]));   // sneeuw op de dakrand
  for (const x of [-2.2, 2.2]) {
    house.add(mesh(new THREE.BoxGeometry(1.2, 1.1, 0.06), mat(0xffd27a, { emissive: 0xffb347, emissiveIntensity: 0.8 }), [x, 1.9, 0.08]));
    house.add(mesh(new THREE.BoxGeometry(1.36, 0.1, 0.1), mat(0xffffff), [x, 2.5, 0.1]));
    house.add(mesh(new THREE.BoxGeometry(1.36, 0.1, 0.1), mat(0xffffff), [x, 1.3, 0.1]));
    house.add(mesh(new THREE.BoxGeometry(0.08, 1.2, 0.1), mat(0xffffff), [x, 1.9, 0.11]));
    house.add(mesh(new THREE.BoxGeometry(1.36, 0.14, 0.3), mat(0xffffff, { roughness: 0.95 }), [x, 1.37, 0.2]));   // sneeuw op de vensterbank
  }
  house.add(mesh(rbox(1.0, 2.0, 0.1, 0.03), mat(0xb23a48, { roughness: 0.6 }), [0, 1.0, 0.08]));
  house.add(mesh(sph(0.05, 12, 8), mat(0xf2c14e, { metalness: 0.7, roughness: 0.3 }), [0.35, 1.0, 0.16]));
  // krans op de deur
  house.add(mesh(new THREE.TorusGeometry(0.22, 0.07, 10, 28), mat(0x2b6a3f), [0, 1.55, 0.16]));
  // wit hekje met sneeuwkapjes
  const fence = new THREE.Group(); fence.position.set(0, 0, -3.4); g.add(fence);
  for (let k = -12; k <= 12; k++) {
    fence.add(mesh(rbox(0.12, 0.8, 0.05, 0.02), mat(0xffffff, { roughness: 0.6 }), [k * 0.3, 0.4, 0]));
    fence.add(mesh(sph(0.075, 12, 8), mat(0xffffff, { roughness: 0.95 }), [k * 0.3, 0.82, 0], [1, 0.6, 1]));
  }
  for (const y of [0.25, 0.6]) fence.add(mesh(new THREE.BoxGeometry(7.4, 0.07, 0.04), mat(0xf2f2f2), [0, y, -0.04]));
  // dennen en sneeuwhopen
  [[-3.4, -4.6, 1.3], [3.6, -4.9, 1.5], [-5.2, -7.5, 1.8], [5.4, -7.2, 1.7], [-2.6, -9, 1.6]].forEach(([x, z, s]) => g.add(pine(x, z, s)));
  for (const [x, z, s] of [[-2.4, -2.2, 0.6], [2.6, -2.5, 0.75], [-3.5, 0.2, 0.5], [3.4, -0.4, 0.55]]) g.add(mesh(sph(1, 24, 16), mat(0xffffff, { roughness: 0.95 }), [x, 0, z], [s * 1.6, s * 0.55, s]));
  // sneeuwpop met wortelneus en sjaal
  const sm = new THREE.Group(); sm.position.set(-2.1, 0, -2.0); g.add(sm);
  sm.add(mesh(sph(0.42), mat(0xffffff, { roughness: 0.95 }), [0, 0.38, 0]));
  sm.add(mesh(sph(0.3), mat(0xffffff, { roughness: 0.95 }), [0, 0.95, 0]));
  sm.add(mesh(sph(0.21), mat(0xffffff, { roughness: 0.95 }), [0, 1.37, 0]));
  sm.add(mesh(new THREE.ConeGeometry(0.035, 0.22, 10), mat(0xf77f00), [0, 1.37, 0.27], [1, 1, 1], [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) sm.add(mesh(sph(0.025, 8, 6), mat(0x222222), [s * 0.07, 1.44, 0.19]));
  sm.add(mesh(new THREE.TorusGeometry(0.19, 0.05, 10, 24), mat(0xd62828), [0, 1.18, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  // vallende sneeuw: vlokjes in een doos rond de camera
  const flakes = [], fm = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const fg = new THREE.SphereGeometry(0.025, 6, 4);
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 320; k++) {
    const f = new THREE.Mesh(fg, fm); f.userData = { x: (r() - 0.5) * 7, z: -3 + r() * 6.5, y0: r() * 4.5, v: 0.35 + r() * 0.35, ph: r() * 6 };
    f.castShadow = false; g.add(f); flakes.push(f);
  }
  F.flakes = flakes;
  g.visible = false;
  return g;
}

// ---------------------------------------------------------------------
//  Brad, de Amerikaanse buurman
// ---------------------------------------------------------------------
export function buildBrad() {
  const c = { skin: 0xf2a98f, cheek: 0xff7f7f, hair: 0xf2d06b, tank: 0xffffff, shorts: 0xd62828, stripe: 0xffffff, flop: 0x2a9d8f };
  const group = new THREE.Group(), root = new THREE.Group(); group.add(root);
  for (const s of [-1, 1]) {
    root.add(mesh(new THREE.CapsuleGeometry(0.085, 0.55, 6, 16), mat(c.skin, { roughness: 0.45 }), [s * 0.15, 0.36, 0]));
    root.add(mesh(rbox(0.17, 0.035, 0.32, 0.015), mat(c.flop), [s * 0.15, 0.018, 0.05]));
    root.add(mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 16, Math.PI), mat(c.flop), [s * 0.15, 0.04, 0.12], [1, 1, 1], [-Math.PI / 2, 0, 0]));
    // zwembroek tot de knie
    root.add(mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.4, 20), mat(c.shorts, { roughness: 0.6 }), [s * 0.15, 0.78, 0]));
    root.add(mesh(new THREE.CylinderGeometry(0.152, 0.142, 0.05, 20), mat(c.stripe), [s * 0.15, 0.68, 0]));
  }
  root.add(mesh(sph(0.33), mat(c.shorts, { roughness: 0.6 }), [0, 0.98, 0], [1.05, 0.55, 0.85]));
  // brede romp in wit hemdje, buikje
  root.add(mesh(sph(0.42), mat(c.tank, { roughness: 0.7 }), [0, 1.34, 0], [1, 1.05, 0.8]));
  root.add(mesh(sph(0.3), mat(c.tank, { roughness: 0.7 }), [0, 1.18, 0.1], [1.05, 0.9, 0.9]));
  for (const s of [-1, 1]) root.add(mesh(sph(0.17), mat(c.skin, { roughness: 0.45 }), [s * 0.34, 1.66, 0], [1, 0.75, 0.9]));   // blote schouders
  const armL = arm(c.skin, c.skin, 0.48, 0.09, 0.095), armR = arm(c.skin, c.skin, 0.48, 0.09, 0.095);
  armL.position.set(-0.45, 1.65, 0); armR.position.set(0.45, 1.65, 0); root.add(armL, armR);
  root.add(mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.14, 16), mat(c.skin), [0, 1.8, 0]));
  const HY = 2.05;
  const head = new THREE.Group(); head.position.set(0, HY, 0); root.add(head);
  head.add(mesh(sph(0.28), mat(c.skin, { roughness: 0.45 }), [0, 0, 0], [1.05, 1.02, 1]));
  // blond stekeltjeshaar (flat-top)
  head.add(mesh(rbox(0.46, 0.13, 0.44, 0.06), mat(c.hair, { roughness: 0.85 }), [0, 0.24, -0.01]));
  for (let k = 0; k < 9; k++) head.add(mesh(new THREE.ConeGeometry(0.035, 0.08, 8), mat(c.hair, { roughness: 0.85 }), [-0.17 + (k % 5) * 0.085, 0.33, -0.12 + Math.floor(k / 5) * 0.2]));
  for (const s of [-1, 1]) head.add(mesh(sph(0.07), mat(c.skin), [s * 0.28, -0.02, 0], [0.5, 1, 0.9]));
  head.add(mesh(sph(0.075), mat(0xec8f78), [0, -0.03, 0.28], [1, 0.9, 0.9]));
  for (const s of [-1, 1]) head.add(mesh(sph(0.06), mat(c.cheek, { transparent: true, opacity: 0.6 }), [s * 0.17, -0.08, 0.22], [1, 0.7, 0.4]));
  // zonnebril op het voorhoofd
  const sg = new THREE.Group(); sg.position.set(0, 0.17, 0.23); sg.rotation.x = -0.5; head.add(sg);
  for (const s of [-1, 1]) sg.add(mesh(rbox(0.13, 0.07, 0.02, 0.02), mat(0x111111, { roughness: 0.15, metalness: 0.3 }), [s * 0.08, 0, 0]));
  sg.add(mesh(rbox(0.05, 0.015, 0.015, 0.005), mat(0x111111), [0, 0.01, 0]));
  const face = buildFace({ eyeR: 0.045, eyeGap: 0.1, eyeY: 0.05, eyeZ: 0.24, skin: c.skin, browColor: 0xd9b24f, browLen: 0.12,
                           browY: 0.14, mouthY: -0.16, mouthZ: 0.25, mouthW: 0.12 });
  head.add(face);
  const slot = new THREE.Group(); slot.position.set(0, -0.62, 0.05); armR.add(slot);
  const cone = new THREE.Group(); slot.add(cone); cone.visible = false;
  cone.add(mesh(new THREE.ConeGeometry(0.075, 0.26, 20), mat(0xd9a05b, { roughness: 0.8 }), [0, -0.1, 0], [1, 1, 1], [Math.PI, 0, 0]));
  for (const [y, col] of [[0.06, 0xff9ec7], [0.16, 0x8b5a2b], [0.25, 0xfff3d6]]) cone.add(mesh(sph(0.085, 20, 14), mat(col, { roughness: 0.5 }), [0, y, 0]));
  cone.add(mesh(sph(0.02, 8, 6), mat(0xd62828), [0, 0.33, 0]));
  cone.rotation.x = 0.6;
  const model = {
    group, slot, parts: { root, head, armL, armR, face }, headY: HY, height: 2.35, camScale: 1.22, lookLift: 0.22,
    update(st) {
      bodyMotion(root, st);
      const t = st.t, sw = Math.sin(t * 1.6 + st.seed) * 0.06;
      let l = { x: 0, z: -0.25 - sw }, r = { x: 0, z: 0.25 + sw };
      if (st.emotion === "blij") r = { x: -0.3, z: 2.2 };                    // zwaait/duim omhoog
      if (st.emotion === "geschokt" || st.emotion === "bang") { l = { x: -0.5, z: -2.6 }; r = { x: -0.5, z: 2.6 }; }
      if (st.talking && st.emotion === "neutraal") r = { x: -0.7 - st.mouth * 0.3, z: 0.4 };
      cone.visible = st.hold === "icecream";
      if (cone.visible) r = { x: -1.9, z: -0.5 };                          // ijsje bij de mond
      armL.rotation.set(l.x, 0, l.z); armR.rotation.set(r.x, 0, r.z);
      head.position.y = HY + (st.talking ? st.mouth * 0.02 : 0);
      head.rotation.y = st.look * 0.25;
      head.rotation.z = st.talking && st.calm ? Math.sin(t * 2.2 + st.seed) * 0.035 * st.mouth : 0;
      face.update(st);
      model.headY = HY + root.position.y;
    },
  };
  return model;
}

// ---------------------------------------------------------------------
//  Pepe bevroren in een ijsblok (transformatie-vorm)
// ---------------------------------------------------------------------
export function makePepeIce(buildPepe) {
  const inner = buildPepe();
  const group = new THREE.Group(); group.add(inner.group);
  const kit = coatKit(inner.parts.root, inner.parts.armL, inner.parts.armR, inner.parts.head);
  const ice = new THREE.MeshStandardMaterial({ color: 0x9fdcff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false, emissive: 0x3a7fb0, emissiveIntensity: 0.15 });
  const blk = new THREE.Mesh(new RoundedBoxGeometry(1.7, 2.4, 1.4, 4, 0.12), ice); blk.position.set(0, 1.2, 0.05); blk.renderOrder = 5;
  blk.userData.outlineParameters = { thickness: 0.004, color: [0.55, 0.8, 0.95] };
  group.add(blk);
  // witte randen + glansstrepen: zo lees je meteen "ijs"
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.7, 2.4, 1.4)), new THREE.LineBasicMaterial({ color: 0xffffff }));
  edge.position.copy(blk.position); group.add(edge);
  const gl = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
  for (const [x, y, w, h, r] of [[-0.55, 1.7, 0.12, 0.9, 0.5], [-0.35, 1.6, 0.05, 0.6, 0.5], [0.6, 0.7, 0.1, 0.6, 0.5]]) {
    const st = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gl); st.position.set(x, y, 0.81); st.rotation.z = r; st.renderOrder = 6; group.add(st);
  }
  // ijspegels aan de onderkant van de bovenrand + rijp op de grond
  for (let k = 0; k < 8; k++) group.add(mesh(new THREE.ConeGeometry(0.05, 0.22 + (k % 3) * 0.08, 8), new THREE.MeshStandardMaterial({ color: 0xe6f7ff, roughness: 0.1, transparent: true, opacity: 0.8 }), [-0.85 + k * 0.24, 2.3, 0.8], [1, 1, 1], [Math.PI, 0, 0]));
  group.add(mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.04, 32), mat(0xe9f6ff, { roughness: 0.3 }), [0, 0.02, 0.05]));
  const model = {
    group, headY: 1.52, height: 2.4, camScale: 1.3, lookLift: 0.3,
    update(st) {
      // stilstaand: bevroren midden in het bibberen, ogen wijd open
      inner.update({ ...st, t: 0, talking: false, mouth: 0, vis: null, emotion: "geschokt", since: 0.18 });
      dressCoats(kit, 3, inner.parts.armL, inner.parts.armR, 0, 0);
    },
  };
  return model;
}

// ---------------------------------------------------------------------
export function buildFrio(scene) {
  F.nieve = buildNieve(); scene.add(F.nieve);
}

export function updateFrio(t, sc, L, models, kwTime) {
  const snow = sc.background === "usa_nieve";
  F.nieve.visible = snow;
  if (snow) {
    L.hemi.intensity = 1.25; L.hemi.color.set(0xdfeeff); L.key.intensity = 1.6; L.key.color.set(0xe8f1ff);
    L.fill.intensity = 0.7; L.lamp.intensity = 0; L.scene.background.set(0xa9bdd1);
    const heavy = sc.snow === "heavy" ? 1.8 : 1;
    F.flakes.forEach((f, k) => {
      const u = f.userData, y = u.y0 - ((t * u.v * heavy) % 4.5);
      f.position.set(u.x + Math.sin(t * 0.8 + u.ph) * 0.15, y < 0 ? y + 4.5 : y, u.z);
      f.visible = heavy > 1 || k % 2 === 0;
    });
  }
  if (models.pepe_ice && models.pepe_ice.group.visible) models.pepe_ice.group.userData.noFx = true;
  // jassen op Pepe (alleen als hij in beeld is)
  const p = models.pepe;
  if (p) {
    if (!p.coats) p.coats = coatKit(p.parts.root, p.parts.armL, p.parts.armR, p.parts.head);
    const n = p.group.visible ? layersAt(sc, "pepe", t, kwTime) : 0;
    if (n > 0.01) p.group.userData.noFx = true;   // in de jassen: geen vraagtekens; het bibberen vertelt het al
    dressCoats(p.coats, n, p.parts.armL, p.parts.armR, sc.cast_emotion && sc.cast_emotion.pepe === "bang" || sc.speaker === "pepe" && sc.emotion === "bang" ? 1 : 0.4, t);
  }
  return snow;
}
