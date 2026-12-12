// =====================================================================
//  PEPE PARCHE — personages (3D speelgoed/klei-look). Vast voor het hele kanaal:
//  nooit aanpassen voor één video. Voeten op y=0, kijkt naar +z, eenheden in meters.
//  Elk component: { group, headY, height, update(state) }; state.pose = "stand" | "sit".
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh, buildFace, bodyMotion, arm } from "../../characters3d.js";
import { buildRosa, buildRafa } from "./extras.js";
import { buildExaminer, buildOfficer, buildPeggy } from "./extras2.js";
import { buildBrad, makePepeIce } from "./frio.js";

export const COLORS = {
  pepe: { skin: 0xe9b48c, nose: 0xe0937a, cheek: 0xf08a7a, hair: 0x3a2618, shirt: 0xf5b700, shirtDark: 0xd99a00,
          shorts: 0x2b7fd9, sock: 0xffffff, sandal: 0x7a4a2a, belt: 0x6b3f22, tape: 0xb9c2cc, bandaid: 0xfaf3e3, pad: 0xf2b8b0 },
  lola: { skin: 0xc98c66, cheek: 0xe07a6a, hair: 0x8c2f1e, top: 0xff6b6b, jeans: 0x3c5a99, shoe: 0xffffff,
          gold: 0xf2c14e, lips: 0xc0392b },
};

const sph = (r, w = 40, h = 28) => new THREE.SphereGeometry(r, w, h);
const rbox = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, r);

// Armen per emotie; zittend iets lager. "blij" = duim omhoog-achtig zwaaien, "sluw" = handen wrijven.
function poseArms(L, R, st) {
  const t = st.t, sw = Math.sin(t * 1.6) * 0.06;
  let l = { z: -0.35 - sw, x: 0 }, r = { z: 0.35 + sw, x: 0 };
  switch (st.emotion) {
    case "boos": l = { z: -2.5 + Math.sin(t * 20) * 0.18, x: -0.3 }; r = { z: 2.5 - Math.sin(t * 20 + 1) * 0.18, x: -0.3 }; break;
    case "geschokt": case "bang": l = { z: -2.7, x: -0.5 }; r = { z: 2.7, x: -0.5 }; break;
    case "sluw": case "mysterieus": { const w = Math.sin(t * 10) * 0.1; l = { z: 0.25 + w, x: -1.1 }; r = { z: -0.25 - w, x: -1.1 }; break; }
    case "blij": l = { z: -0.5, x: 0 }; r = { z: 2.2 + Math.sin(t * 7) * 0.25, x: -0.4 }; break;
    case "verdrietig": l = { z: -0.12, x: 0.1 }; r = { z: 0.12, x: 0.1 }; break;
  }
  L.rotation.set(l.x, 0, l.z); R.rotation.set(r.x, 0, r.z);
}

// Been met knie: dij + scheen, zodat het personage ook kan zitten.
function leg(skin, shortColor, sock, shoe, thigh, shin, r) {
  const hip = new THREE.Group();
  hip.add(mesh(new THREE.CylinderGeometry(r * 1.35, r * 1.3, thigh * 0.7, 20), mat(shortColor), [0, -thigh * 0.35, 0]));
  hip.add(mesh(new THREE.CapsuleGeometry(r, thigh * 0.5, 6, 16), mat(skin), [0, -thigh * 0.6, 0]));
  const knee = new THREE.Group(); knee.position.y = -thigh; hip.add(knee);
  knee.add(mesh(new THREE.CapsuleGeometry(r * 0.95, shin * 0.5, 6, 16), mat(skin), [0, -shin * 0.3, 0]));
  knee.add(mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.0, shin * 0.55, 16), mat(sock, { roughness: 0.9 }), [0, -shin * 0.7, 0]));
  knee.add(mesh(rbox(r * 2.6, 0.06, r * 4.2, 0.025), mat(shoe), [0, -shin - 0.01, r * 0.9]));
  for (const s of [-1, 1]) knee.add(mesh(rbox(0.03, 0.05, r * 2.2, 0.012), mat(shoe), [s * r * 0.9, -shin + 0.04, r * 0.7], [1, 1, 1], [0, 0, s * 0.3]));
  return { hip, knee };
}

function sitLegs(legs, st) {
  const sit = st.pose === "sit" || st.pose === "stuck";
  const swing = sit ? Math.sin(st.t * 3 + st.seed) * 0.12 : 0;   // bungelende beentjes op de bank
  legs.forEach(({ hip, knee }, k) => {
    hip.rotation.x = sit ? -Math.PI / 2 + 0.05 : 0;
    knee.rotation.x = sit ? Math.PI / 2 - 0.25 + (k ? swing : -swing) : 0;
  });
}

// =====================================================================
//  PEPE PARCHE — klein, rond, kaal met zijhaar, borstelige wenkbrauwen,
//  pleister-kruis op zijn hoofd, geel hemdje, blauwe short, witte sokken in sandalen,
//  gereedschapsriem met ducttape. Zelfverzekerd en lui ("lo arreglo yo").
// =====================================================================
export function buildPepe() {
  const c = COLORS.pepe;
  const group = new THREE.Group(), root = new THREE.Group();
  group.add(root);
  const legs = [-1, 1].map((s) => {
    const l = leg(c.skin, c.shorts, c.sock, c.sandal, 0.22, 0.24, 0.075);
    l.hip.position.set(s * 0.16, 0.47, 0);
    root.add(l.hip);
    return l;
  });
  // korte broek + buik in hemdje
  root.add(mesh(sph(0.36), mat(c.shorts), [0, 0.56, 0], [1.05, 0.62, 0.92]));
  root.add(mesh(sph(0.42), mat(c.shirt), [0, 0.86, 0], [1, 1, 0.88]));
  for (const s of [-1, 1]) root.add(mesh(rbox(0.1, 0.36, 0.06, 0.02), mat(c.shirt), [s * 0.17, 1.16, 0.18], [1, 1, 1], [-0.45, 0, s * 0.1]));
  root.add(mesh(new THREE.CircleGeometry(0.1, 24), mat(c.shirtDark), [0, 1.13, 0.27], [1.3, 0.7, 1], [-0.35, 0, 0]));
  // gereedschapsriem met rol ducttape en moersleutel
  root.add(mesh(new THREE.TorusGeometry(0.37, 0.035, 10, 48), mat(c.belt), [0, 0.64, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  root.add(mesh(rbox(0.1, 0.07, 0.03, 0.01), mat(0xd9b44a, { metalness: 0.6, roughness: 0.3 }), [0, 0.64, 0.36]));
  root.add(mesh(new THREE.TorusGeometry(0.075, 0.035, 12, 28), mat(c.tape, { metalness: 0.5, roughness: 0.35 }), [0.36, 0.56, 0.12], [1, 1, 1], [0, Math.PI / 2 - 0.4, 0]));
  root.add(mesh(rbox(0.035, 0.2, 0.02, 0.01), mat(0x9aa4ad, { metalness: 0.8, roughness: 0.3 }), [-0.33, 0.52, 0.18], [1, 1, 1], [0, 0, 0.2]));
  root.add(mesh(new THREE.TorusGeometry(0.035, 0.014, 8, 16, Math.PI * 1.5), mat(0x9aa4ad, { metalness: 0.8, roughness: 0.3 }), [-0.35, 0.41, 0.18], [1, 1, 1], [0, 0, 0.2]));

  const armL = arm(c.skin, c.skin, 0.3, 0.075, 0.1), armR = arm(c.skin, c.skin, 0.3, 0.075, 0.1);
  armL.position.set(-0.4, 1.06, 0); armR.position.set(0.4, 1.06, 0);
  root.add(armL, armR);

  const head = new THREE.Group();
  head.position.set(0, 1.52, 0.02);
  root.add(head);
  head.add(mesh(sph(0.38), mat(c.skin, { roughness: 0.4 }), [0, 0, 0], [1.02, 0.98, 0.96]));
  // zijhaar en achterhoofd (kaal bovenop), oren
  for (const s of [-1, 1]) {
    head.add(mesh(sph(0.15), mat(c.hair, { roughness: 0.95 }), [s * 0.31, -0.02, -0.08], [0.55, 0.9, 1.1]));
    head.add(mesh(sph(0.075), mat(c.skin), [s * 0.38, -0.02, 0.02], [0.55, 1, 0.9]));
    head.add(mesh(sph(0.07), mat(c.cheek, { transparent: true, opacity: 0.6 }), [s * 0.22, -0.11, 0.3], [1, 0.75, 0.4]));
  }
  head.add(mesh(sph(0.3), mat(c.hair, { roughness: 0.95 }), [0, -0.04, -0.17], [1.05, 0.85, 0.6]));
  // grote neus + dun snorretje
  head.add(mesh(sph(0.105), mat(c.nose), [0, -0.05, 0.38], [1, 0.9, 0.95]));
  for (const s of [-1, 1]) head.add(mesh(new THREE.CapsuleGeometry(0.028, 0.1, 6, 12), mat(c.hair), [s * 0.075, -0.155, 0.355], [1, 1, 0.8], [0, 0, s * 1.35]));
  // pleister-kruis bovenop het kale hoofd = het handelsmerk ("parche")
  const band = new THREE.Group(); band.position.set(0.13, 0.275, 0.27); band.rotation.set(-0.8, 0.2, -0.3); head.add(band);
  for (const a of [0.7, -0.7]) {
    band.add(mesh(rbox(0.34, 0.014, 0.085, 0.03), mat(c.bandaid, { roughness: 0.75 }), [0, 0, 0], [1, 1, 1], [0, a, 0]));
  }
  band.add(mesh(rbox(0.085, 0.016, 0.06, 0.02), mat(c.pad, { roughness: 0.9 }), [0, 0.002, 0]));
  // vroeger had Pepe een flinke kuif: plukken haar die er één voor één af kunnen (gag "pelos", zie hair.js)
  const tufts = [];
  [[0.0, 0.36, 0.14, 0.15], [-0.14, 0.33, 0.1, 0.13], [0.14, 0.33, 0.1, 0.13], [0.0, 0.38, -0.02, 0.15],
   [-0.17, 0.3, -0.08, 0.13], [0.17, 0.3, -0.08, 0.13], [0.0, 0.31, -0.18, 0.14]].forEach(([x, y, z, r]) => {
    const tf = mesh(sph(r, 20, 14), mat(0x3a2618, { roughness: 0.9 }), [x, y, z], [1.15, 0.8, 1.1]);
    tf.userData.base = tf.position.clone(); tf.visible = false;
    head.add(tf); tufts.push(tf);
  });
  // het allerlaatste haar: één lange, krullende haar recht omhoog (cold open van "cada mentira, un pelo")
  const lone = new THREE.Group(); lone.position.set(0.02, 0.385, 0.02); lone.visible = false; lone.scale.setScalar(1.35); head.add(lone);
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.02, 0.12, 0], [-0.05, 0.24, 0.02], [0.03, 0.33, 0.03], [0.1, 0.36, 0.02], [0.12, 0.3, 0.01]]
    .map((v) => new THREE.Vector3(...v)));
  lone.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.022, 10), mat(0x24160d, { roughness: 0.7 })));
  const face = buildFace({ eyeR: 0.07, eyeGap: 0.135, eyeY: 0.07, eyeZ: 0.31, skin: c.skin, browColor: c.hair, browLen: 0.19,
                           browY: 0.2, mouthY: -0.24, mouthZ: 0.32, mouthW: 0.17 });
  head.add(face);
  // oud (honderd jaar later): lange witte baard
  const beard = new THREE.Group(); beard.visible = false; head.add(beard);
  for (let k = 0; k < 9; k++) {
    const a = (k / 8 - 0.5) * 2.2;
    beard.add(mesh(sph(0.11 - Math.abs(a) * 0.02, 20, 14), mat(0xf2f2f2, { roughness: 0.95 }), [Math.sin(a) * 0.24, -0.27 - Math.cos(a) * 0.08, 0.22 + Math.cos(a) * 0.08]));
  }
  for (let k = 0; k < 5; k++) beard.add(mesh(sph(0.1 - k * 0.012, 20, 14), mat(0xf2f2f2, { roughness: 0.95 }), [Math.sin(k) * 0.03, -0.42 - k * 0.1, 0.3 - k * 0.01]));

  // vasthouden: voorwerp (bv. het blik) voor de buik, beide handen eromheen. Het pack hangt het object aan 'slot'.
  const slot = new THREE.Group(); slot.position.set(0, 0.9, 0.52); root.add(slot);
  const model = {
    group, slot, tufts, lone, band, parts: { root, head, armL, armR, face, legs }, headY: 1.52, height: 2.1, camScale: 1.3, lookLift: 0.32,
    update(st) {
      sitLegs(legs, st);
      bodyMotion(root, st);
      if (st.pose === "sit" || st.pose === "stuck") root.position.y += 0.03;
      // vastgeplakt aan het plastic: probeert op te staan en schiet terug
      model.lift = st.pose === "stuck" ? 0.16 * Math.max(0, Math.sin(st.t * 5.5)) ** 0.7 : 0;
      root.position.y += model.lift;
      const old = st.age === "old";
      beard.visible = old;
      mat(c.hair).color.set(old ? 0xeeeeee : c.hair);
      poseArms(armL, armR, st);
      if (st.hold) {
        const shake = st.emotion === "geschokt" ? Math.sin(st.t * 40) * 0.04 : 0;
        armL.rotation.set(-1.15 + shake, 0, 0.62); armR.rotation.set(-1.15 - shake, 0, -0.62);
      }
      head.position.y = 1.52 + (st.talking ? st.mouth * 0.025 : 0);
      // calm: hoofd beweegt mee met de stem (luider = meer), niet met een vaste wiebel
      head.rotation.z = st.talking ? (st.calm ? Math.sin(st.t * 2.2 + st.seed) * 0.035 * st.mouth : Math.sin(st.t * 7) * 0.05) : 0;
      head.rotation.y = st.look * 0.25;
      face.update(st);
      model.headY = 1.52 + root.position.y;
    },
  };
  return model;
}

// =====================================================================
//  LOLA — de vrouw van Pepe, slank, grote krullenbos (donkerrood), gouden
//  oorringen, koraalrood topje, spijkerbroek, witte sneakers. Nuchter, snel geïrriteerd.
// =====================================================================
export function buildLola() {
  const c = COLORS.lola;
  const group = new THREE.Group(), root = new THREE.Group();
  group.add(root);
  for (const s of [-1, 1]) {
    root.add(mesh(rbox(0.15, 0.1, 0.26, 0.04), mat(c.shoe, { roughness: 0.5 }), [s * 0.11, 0.05, 0.04]));
    root.add(mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.78, 18), mat(c.jeans), [s * 0.1, 0.48, 0]));
  }
  root.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.24, 32), mat(c.jeans), [0, 0.92, 0]));
  root.add(mesh(new THREE.CapsuleGeometry(0.2, 0.3, 10, 32), mat(c.top), [0, 1.22, 0], [1, 1, 0.8]));
  const armL = arm(c.top, c.skin, 0.42, 0.06, 0.07), armR = arm(c.top, c.skin, 0.42, 0.06, 0.07);
  armL.position.set(-0.23, 1.4, 0); armR.position.set(0.23, 1.4, 0);
  root.add(armL, armR);
  root.add(mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.14, 16), mat(c.skin), [0, 1.52, 0]));

  const head = new THREE.Group();
  head.position.set(0, 1.76, 0);
  root.add(head);
  head.add(mesh(sph(0.27), mat(c.skin, { roughness: 0.45 }), [0, 0, 0], [1, 1.08, 1]));
  // krullenbos: bolletjes rondom en bovenop
  const hair = mat(c.hair, { roughness: 0.85 });
  // de krullenbos is één groep: kan er in één keer af (gag "pelos": het blijkt een pruik)
  const wig = new THREE.Group(); head.add(wig);
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2, ring = k % 2;
    const x = Math.sin(a) * (0.3 + ring * 0.04), z = Math.cos(a) * 0.26 - 0.08, y = 0.12 + Math.cos(a * 2) * 0.05 - ring * 0.12;
    if (z > 0.12 && y < 0.15) continue;   // gezicht vrij
    wig.add(mesh(sph(0.12 + (k % 3) * 0.015, 20, 14), hair, [x, y, z]));
  }
  for (let k = 0; k < 7; k++) wig.add(mesh(sph(0.14, 20, 14), hair, [Math.sin(k * 0.9) * 0.18, 0.27 + (k % 2) * 0.05, Math.cos(k * 0.9) * 0.12 - 0.05]));
  for (let k = 0; k < 4; k++) wig.add(mesh(sph(0.08, 16, 12), hair, [-0.15 + k * 0.1, 0.23, 0.2]));   // pony-krulletjes
  for (const s of [-1, 1]) {
    head.add(mesh(new THREE.TorusGeometry(0.06, 0.012, 10, 28), mat(c.gold, { metalness: 0.8, roughness: 0.25 }), [s * 0.26, -0.17, 0.02], [1, 1, 1], [0, Math.PI / 2, 0]));
    head.add(mesh(sph(0.05), mat(c.cheek, { transparent: true, opacity: 0.55 }), [s * 0.16, -0.09, 0.22], [1, 0.75, 0.4]));
  }
  head.add(mesh(sph(0.05), mat(0xbd7a55), [0, -0.04, 0.27], [0.9, 1, 1]));
  const face = buildFace({ eyeR: 0.055, eyeGap: 0.1, eyeY: 0.05, eyeZ: 0.225, skin: c.skin, browColor: 0x5a1e12, browLen: 0.11,
                           browY: 0.16, mouthY: -0.15, mouthZ: 0.24, mouthW: 0.11, lipColor: c.lips });
  // wimpers: maakt haar meteen herkenbaar als vrouw, ook klein in beeld
  for (const s of [-1, 1]) face.add(mesh(rbox(0.06, 0.012, 0.01, 0.005), mat(0x1a120c), [s * 0.13, 0.1, 0.27], [1, 1, 1], [0, 0, s * 0.35]));
  head.add(face);

  const slot = new THREE.Group(); slot.position.set(0, -0.56, 0.04); armR.add(slot);   // koekje in de rechterhand
  const crumbs = new THREE.Group();
  for (let k = 0; k < 6; k++) crumbs.add(mesh(sph(0.012, 8, 6), mat(0xd9a05b), [Math.sin(k * 2.4) * 0.07, -0.21 - (k % 3) * 0.02, 0.24 + Math.cos(k) * 0.01]));
  crumbs.visible = false; head.add(crumbs);
  const model = {
    group, slot, wig, parts: { root, head, armL, armR, face }, headY: 1.76, height: 2.15, camScale: 1.2, lookLift: 0.22,
    update(st) {
      bodyMotion(root, st);
      // handen in de zij bij boos, anders zoals Pepe
      const t = st.t;
      if (st.emotion === "boos") {
        armL.rotation.set(0, 0, -0.9); armR.rotation.set(-0.6, 0, 2.4 + Math.sin(t * 14) * 0.2);   // vinger wijzen/zwaaien
      } else poseArms(armL, armR, st);
      crumbs.visible = st.hold === "cookie";
      if (st.hold === "cookie" || st.hold === "icecream") {
        armR.rotation.set(-1.9 + Math.sin(t * 2) * 0.05, 0, -0.45);       // koekje bij de mond
        if (!st.talking && st.hold === "cookie") st = { ...st, mouth: 0.35 * Math.abs(Math.sin(t * 8)) };   // kauwen
      }
      head.position.y = 1.76 + (st.talking ? st.mouth * 0.02 : 0);
      head.rotation.z = st.talking ? (st.calm ? Math.sin(t * 2.2 + st.seed) * 0.035 * st.mouth : Math.sin(t * 6) * 0.05) : (st.emotion === "boos" ? 0.12 : 0);
      head.rotation.y = st.look * 0.25;
      face.update(st);
      model.headY = 1.76 + root.position.y;
    },
  };
  return model;
}

export const BUILDERS = { pepe: buildPepe, lola: buildLola, rosa: buildRosa, rafa: buildRafa,
  examiner: buildExaminer, officer: buildOfficer, peggy: buildPeggy, brad: buildBrad };
export const FOODS = { pepe_ice: () => makePepeIce(buildPepe) };
export const PROP_BUILDERS = {};
