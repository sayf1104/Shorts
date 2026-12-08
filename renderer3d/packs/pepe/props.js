// =====================================================================
//  PEPE PARCHE — losse voorwerpen (sinds video 6). Generiek, geen merken.
//  "hold": {"pepe": "gift"} + "gift": {"open": "kw0|true"}  = cadeaudoos (met de verloren afstandsbediening erin)
//  "set_prop": "tamal_plate"  = bord met lege tamalbladeren op de salontafel
//  "set_prop": "ia_speaker"   = slimme speaker op de salontafel; de ring licht op als "ia" praat
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh } from "../../characters3d.js";

const rb = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, r);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const easeOutBack = (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const PR = {};
const TABLE = new THREE.Vector3(0, 0.44, 1.15);   // bovenkant salontafel in de woonkamer

function remote() {
  const g = new THREE.Group();
  g.add(mesh(rb(0.09, 0.035, 0.26, 0.016), mat(0x222831, { roughness: 0.4 })));
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 14), mat(0xe63946, { roughness: 0.3, emissive: 0x550000 }), [0, 0.022, -0.085]));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++)
    g.add(mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 10), mat(r === 0 ? 0x4cc9f0 : 0xdddddd, { roughness: 0.4 }), [(c - 0.5) * 0.04, 0.021, -0.01 + r * 0.04]));
  return g;
}

function buildGift() {
  const W = 0.34, H = 0.24;
  const g = new THREE.Group(), red = mat(0xd62839, { roughness: 0.45 }), gold = mat(0xf2c14e, { metalness: 0.6, roughness: 0.3 });
  // doos zonder deksel (open bovenkant): 4 wanden + bodem, zodat je erin kunt kijken
  g.add(mesh(new THREE.BoxGeometry(W, 0.012, W), red, [0, 0.006, 0]));
  for (const [x, z, w, d] of [[0, W / 2, W, 0.012], [0, -W / 2, W, 0.012], [W / 2, 0, 0.012, W], [-W / 2, 0, 0.012, W]])
    g.add(mesh(new THREE.BoxGeometry(w, H, d), red, [x, H / 2, z]));
  g.add(mesh(new THREE.BoxGeometry(0.05, H + 0.002, W + 0.004), gold, [0, H / 2, 0]));   // lint over de wanden
  g.add(mesh(new THREE.BoxGeometry(W + 0.004, H + 0.002, 0.05), gold, [0, H / 2, 0]));
  g.add(mesh(new THREE.BoxGeometry(W - 0.03, 0.01, W - 0.03), mat(0xfff3d6), [0, 0.02, 0]));   // vloeipapier
  // deksel aan een scharnier achter
  const hinge = new THREE.Group(); hinge.position.set(0, H, -W / 2 - 0.01); g.add(hinge);
  const lid = new THREE.Group(); lid.position.set(0, 0, W / 2 + 0.01); hinge.add(lid);
  lid.add(mesh(rb(W + 0.03, 0.06, W + 0.03, 0.01), red, [0, 0.02, 0]));
  lid.add(mesh(new THREE.BoxGeometry(0.052, 0.062, W + 0.034), gold, [0, 0.02, 0]));
  lid.add(mesh(new THREE.BoxGeometry(W + 0.034, 0.062, 0.052), gold, [0, 0.02, 0]));
  for (const s of [-1, 1]) lid.add(mesh(new THREE.TorusGeometry(0.06, 0.02, 10, 24), gold, [s * 0.055, 0.08, 0], [1, 0.7, 0.5], [0, 0, s * 0.5]));   // strik
  lid.add(mesh(new THREE.SphereGeometry(0.03, 14, 10), gold, [0, 0.07, 0]));
  // stof: hij is al vijf jaar onderweg
  const dust = mesh(new THREE.CircleGeometry(0.17, 24), new THREE.MeshBasicMaterial({ color: 0xbfb6a8, transparent: true, opacity: 0.35 }), [0, 0.052, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  lid.add(dust);
  const r = remote(); r.position.set(0, 0.06, 0); r.rotation.set(0, 0.5, 0); r.scale.setScalar(1.3); g.add(r);
  const glow = new THREE.PointLight(0xffe6a0, 0, 1.4, 1.5); glow.position.set(0, 0.35, 0.05); g.add(glow);
  g.visible = false;
  Object.assign(PR, { gift: g, giftHinge: hinge, giftRemote: r, giftGlow: glow });
  return g;
}

function buildPlate() {
  const g = new THREE.Group(); g.position.copy(TABLE).add(new THREE.Vector3(0.12, 0, -0.02));
  g.add(mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.025, 40), mat(0xffffff, { roughness: 0.25 }), [0, 0.012, 0]));
  g.add(mesh(new THREE.CircleGeometry(0.06, 20), mat(0xb5321f, { roughness: 0.4 }), [0.05, 0.027, 0.04], [1.4, 1, 1], [-Math.PI / 2, 0, 0.6]));   // salsa-vlek
  for (let k = 0; k < 4; k++) {   // lege maïsbladeren
    const h = mesh(new THREE.ConeGeometry(0.05, 0.22, 10, 1, true, 0, Math.PI * 1.2), mat(0xe6cf8f, { roughness: 0.8, side: THREE.DoubleSide }),
      [Math.cos(k * 1.7) * 0.05, 0.04 + k * 0.012, Math.sin(k * 1.7) * 0.05], [1, 1, 0.35], [Math.PI / 2, k * 1.4, 0.2]);
    g.add(h);
  }
  // klein bordje-kaartje "EL ÚLTIMO" is niet nodig: de vraag staat in de kopregel
  g.visible = false; PR.plate = g; return g;
}

function buildSpeaker() {
  const g = new THREE.Group(); g.position.copy(TABLE).add(new THREE.Vector3(-0.32, 0, 0.02));
  g.add(mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.2, 36), mat(0x3a3f47, { roughness: 0.9 }), [0, 0.1, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.073, 0.073, 0.012, 36), mat(0x22252a, { roughness: 0.3 }), [0, 0.205, 0]));
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x2a6cff, emissive: 0x2a8cff, emissiveIntensity: 0.2, roughness: 0.3 });
  g.add(mesh(new THREE.TorusGeometry(0.066, 0.009, 10, 48), ringMat, [0, 0.21, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  const light = new THREE.PointLight(0x4a9cff, 0, 1.2, 1.5); light.position.set(0, 0.3, 0.05); g.add(light);
  g.scale.setScalar(1.6);
  g.visible = false; Object.assign(PR, { speaker: g, ringMat, speakerLight: light }); return g;
}

export function buildProps(scene) {
  scene.add(buildGift(), buildPlate(), buildSpeaker());
}

function kw0(sc) { const w = sc.words.find((x) => x.kw); return w ? w.start : sc.speech_start; }

export function updateProps(t, sc, tl, models) {
  const room = !sc.background || sc.background.startsWith("sala");
  // cadeau in de handen van wie hem vasthoudt
  const holder = Object.entries(sc.hold || {}).find(([, v]) => v === "gift");
  PR.gift.visible = !!(holder && models[holder[0]] && models[holder[0]].group.visible);
  if (PR.gift.visible) {
    const m = models[holder[0]];
    if (PR.gift.parent !== m.slot) m.slot.add(PR.gift);
    PR.gift.position.set(0, -0.05, 0.05); PR.gift.rotation.set(0.15, 0, 0);
    const st = sc.gift || {};
    let open = 0;
    if (st.open === true) open = 1;
    else if (st.open === "kw0") open = easeOutBack(clamp((t - kw0(sc) - (st.dt || 0)) / 0.4, 0, 1));
    PR.giftHinge.rotation.x = -2.0 * open;
    PR.giftRemote.position.y = 0.06 + 0.22 * clamp(open, 0, 1);    // springt omhoog uit de doos
    PR.giftRemote.rotation.y = 0.5 + open * 0.3 + (open > 0.9 ? Math.sin(t * 2) * 0.1 : 0);
    PR.giftRemote.visible = open > 0.05;
    PR.giftGlow.intensity = open * (2 + 0.5 * Math.sin(t * 9));
  }
  PR.plate.visible = room && sc.set_prop === "tamal_plate";
  PR.speaker.visible = room && sc.set_prop === "ia_speaker";
  if (PR.speaker.visible) {
    const talking = sc.speaker === "ia" && t >= sc.speech_start && t <= sc.speech_end + 0.05;
    const m = talking ? (tl.mouth[Math.round(t * tl.fps)] || 0) : 0;
    const flash = sc.fx && sc.fx.some((f) => f.type === "sparkle") && t > sc.speech_end ? 1 : 0;   // bericht verstuurd
    PR.ringMat.emissiveIntensity = 0.2 + (talking ? 1.4 + 2.5 * m : 0) + flash * (1.5 + Math.sin(t * 20));
    PR.speakerLight.intensity = (talking ? 1.2 + 2 * m : 0) + flash * 1.5;
  }
}

export function focusProp(name) {
  const v = new THREE.Vector3();
  if (name === "gift") return PR.gift.getWorldPosition(v).add(new THREE.Vector3(0, 0.2, 0));
  if (name === "plate") return PR.plate.getWorldPosition(v).add(new THREE.Vector3(0, 0.04, 0));
  if (name === "speaker") return PR.speaker.getWorldPosition(v).add(new THREE.Vector3(0, 0.2, 0));
  return null;
}
