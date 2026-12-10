// =====================================================================
//  PEPE PARCHE — losse voorwerpen (sinds video 6). Generiek, geen merken.
//  "hold": {"pepe": "gift"} + "gift": {"open": "kw0|true"}  = cadeaudoos (met de verloren afstandsbediening erin)
//  "set_prop": "tamal_plate"  = bord met lege tamalbladeren op de salontafel
//  "set_prop": "ia_speaker"   = slimme speaker op de salontafel; de ring licht op als "ia" praat
//  Sinds video 10 (brainrot): eigen figuurtje "Tamalini Tamalón" (tamal met sneakers en gouden ketting)
//    "tamalini": {"at": "table"} | {"hold": "pepe", "grab": t} | {"pos": [x,z,rotY], "walk": {"from","to","t"}}
//    "card": {"name": "...", "rarity": "SECRETO", "cash": "$1M/s", "t": 0, "swap": {"kw": 0, "rarity": "COMÚN", "cash": "$1/s"}}
//  Sinds de What-If-reeks:
//    "held": {"pepe": [[0, "remote"], [2.1, "tamal"]]}  voorwerp in de handen, wisselt op tijd t met een poef-wolkje
//            (remote | phone | tamal | bills | leaves); zet ook "hold": {"pepe": "x"} voor de armen
//    "ghost": {"pepe": true | [t0, t1]}  onzichtbaar: alleen een vage doorzichtige Pepe
//    "labels": [{"text": "$1,000,000", "pos": [x,y,z] | "on": "pepe", "dy": 0.5, "t": [a,b], "color": "#3BFF6F", "size": 80}]
//    "money_trees": true  biljetten aan de jacaranda's op het plein, "money_rain": t  biljetten dwarrelen vanaf t
//    "lasers": true (rode lasers om de salontafel), "alarm": t (rood knipperen), "base": {"text": "BASE DE PEPE", "pos": [x,z]}
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh } from "../../characters3d.js";

const rb = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, r);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const easeOutBack = (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const PR = {};
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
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

// ---------------------------------------------------------------------
//  Tamalini Tamalón: ons eigen brainrot-figuurtje (geen bestaand personage)
function buildTamalini() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const husk = mat(0xe8cf86, { roughness: 0.75 }), huskD = mat(0xc9a95c, { roughness: 0.8 }), masa = mat(0xf6d55c, { roughness: 0.6 });
  body.add(mesh(new THREE.CapsuleGeometry(0.15, 0.22, 8, 20), husk, [0, 0.38, 0], [1, 1, 0.8]));
  body.add(mesh(new THREE.ConeGeometry(0.09, 0.2, 14), huskD, [0, 0.67, 0], [1, 1, 0.7]));      // gedraaid puntje maïsblad
  body.add(mesh(new THREE.SphereGeometry(0.12, 18, 12), masa, [0, 0.36, 0.06], [1, 1.25, 0.62]));  // masa (buik)
  for (const s of [-1, 1]) body.add(mesh(new THREE.BoxGeometry(0.014, 0.42, 0.02), huskD, [s * 0.1, 0.4, 0.1], [1, 1, 1], [0, 0, s * 0.12]));
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.058, 0.5, 0.125);
    e.add(mesh(new THREE.SphereGeometry(0.05, 18, 12), mat(0xffffff, { roughness: 0.2 })));
    const p = mesh(new THREE.SphereGeometry(0.026, 12, 10), mat(0x111111, { roughness: 0.2 }), [s * -0.006, 0, 0.034]);
    e.add(p); e.userData.pupil = p; body.add(e); eyes.push(e);
  }
  for (const s of [-1, 1]) body.add(mesh(new THREE.BoxGeometry(0.06, 0.014, 0.01), mat(0x3a2414), [s * 0.06, 0.57, 0.15], [1, 1, 1], [0, 0, s * -0.3]));   // wenkbrauwen: zelfverzekerd
  body.add(mesh(new THREE.TorusGeometry(0.045, 0.009, 8, 16, Math.PI), mat(0x5a2a1a), [0, 0.43, 0.158], [1, 1, 1], [0, 0, Math.PI]));   // grijns
  const gold = mat(0xf2c14e, { metalness: 0.8, roughness: 0.25 });
  body.add(mesh(new THREE.TorusGeometry(0.125, 0.013, 8, 30), gold, [0, 0.28, 0.02], [1, 1, 1], [1.3, 0, 0]));   // gouden ketting
  body.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 20), gold, [0, 0.215, 0.135], [1, 1, 1], [1.45, 0, 0]));   // medaillon
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.15, 0.42, 0);
    a.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.15, 8), huskD, [0, -0.075, 0]));
    a.add(mesh(new THREE.SphereGeometry(0.028, 10, 8), masa, [0, -0.16, 0]));
    a.rotation.z = s * 0.7; body.add(a); arms.push(a);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * 0.065, 0.18, 0);
    l.add(mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.14, 8), huskD, [0, -0.07, 0]));
    const shoe = new THREE.Group(); shoe.position.set(0, -0.15, 0.03);
    shoe.add(mesh(rb(0.085, 0.055, 0.14, 0.022), mat(0xe63946, { roughness: 0.4 })));
    shoe.add(mesh(rb(0.09, 0.02, 0.145, 0.008), mat(0xffffff, { roughness: 0.5 }), [0, -0.026, 0]));
    shoe.add(mesh(new THREE.BoxGeometry(0.087, 0.012, 0.03), mat(0xffffff), [0, 0.012, 0.03]));
    l.add(shoe); g.add(l); legs.push(l);
  }
  const aura = new THREE.PointLight(0xffd66b, 0, 1.6, 1.5); aura.position.set(0, 0.5, 0.4); g.add(aura);
  g.visible = false;
  Object.assign(PR, { tam: g, tamBody: body, tamLegs: legs, tamArms: arms, tamEyes: eyes, tamAura: aura });
  return g;
}

// rode lasers om de salontafel (de "basis" van Lola)
function buildLasers() {
  const g = new THREE.Group(), x0 = -0.8, x1 = 0.8, z0 = 0.62, z1 = 1.7;
  const post = mat(0x2b2d42, { roughness: 0.5, metalness: 0.4 });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xff2030, transparent: true, opacity: 0.85 });
  const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  corners.forEach(([x, z]) => {
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.95, 12), post, [x, 0.475, z]));
    g.add(mesh(new THREE.SphereGeometry(0.045, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff3040 }), [x, 0.97, z]));
  });
  for (let k = 0; k < 4; k++) {
    const [ax, az] = corners[k], [bx, bz] = corners[(k + 1) % 4];
    const len = Math.hypot(bx - ax, bz - az);
    for (const y of [0.22, 0.47, 0.7]) {
      const b = mesh(new THREE.CylinderGeometry(0.007, 0.007, len, 6), beamMat, [(ax + bx) / 2, y, (az + bz) / 2], [1, 1, 1], [0, 0, Math.PI / 2]);
      b.rotation.set(0, -Math.atan2(bz - az, bx - ax), Math.PI / 2, "YXZ");
      g.add(b);
    }
  }
  const glow = new THREE.PointLight(0xff2030, 1.2, 2.5, 1.6); glow.position.set(0, 0.7, 1.15); g.add(glow);
  g.visible = false; Object.assign(PR, { lasers: g, beamMat, laserGlow: glow }); return g;
}

function signTex(text, bg = "#2b2d42", fg = "#7CFF6B") {
  const c = document.createElement("canvas"); c.width = 512; c.height = 160;
  const x = c.getContext("2d");
  x.fillStyle = bg; x.fillRect(0, 0, 512, 160);
  x.strokeStyle = fg; x.lineWidth = 10; x.strokeRect(8, 8, 496, 144);
  x.fillStyle = fg; x.font = "bold 64px 'Luckiest Guy', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText(text, 256, 86);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// basis van Pepe op het plein: grijs plateau met groene rand en een bordje
function buildBase() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.08, 40), mat(0x8d99ae, { roughness: 0.7 }), [0, 0.04, 0]));
  const ring = new THREE.MeshStandardMaterial({ color: 0x3bd16f, emissive: 0x3bd16f, emissiveIntensity: 0.8 });
  g.add(mesh(new THREE.TorusGeometry(0.86, 0.025, 8, 60), ring, [0, 0.085, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 10), mat(0x6e4527), [-0.75, 0.65, -0.55]));
  const signMat = new THREE.MeshBasicMaterial({ map: signTex("BASE DE PEPE") });
  g.add(mesh(new THREE.PlaneGeometry(0.9, 0.28), signMat, [-0.75, 1.35, -0.53]));
  g.visible = false; PR.base = g; return g;
}

// ---------------------------------------------------------------------
//  losse handvoorwerpen
function plainTamal() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CapsuleGeometry(0.075, 0.14, 8, 16), mat(0xe8cf86, { roughness: 0.75 }), [0, 0, 0], [1, 1, 0.8], [0, 0, Math.PI / 2]));
  g.add(mesh(new THREE.SphereGeometry(0.06, 14, 10), mat(0xf6d55c, { roughness: 0.6 }), [0, 0.02, 0.035], [1.6, 0.8, 0.6]));
  for (const s of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.045, 0.09, 10), mat(0xc9a95c, { roughness: 0.8 }), [s * 0.17, 0, 0], [1, 1, 0.6], [0, 0, s * -Math.PI / 2]));
  return g;
}
function phone() {
  const g = new THREE.Group();
  g.add(mesh(rb(0.09, 0.17, 0.012, 0.012), mat(0x1d1f24, { roughness: 0.3 })));
  g.add(mesh(new THREE.PlaneGeometry(0.078, 0.15), new THREE.MeshStandardMaterial({ color: 0x4cc9f0, emissive: 0x2a8cff, emissiveIntensity: 0.9 }), [0, 0, 0.007]));
  return g;
}
function bills() {
  const g = new THREE.Group(), green = mat(0x6dbb63, { roughness: 0.7 }), band = mat(0xf2e8c9);
  for (let k = 0; k < 3; k++) {
    g.add(mesh(rb(0.24, 0.05, 0.11, 0.008), green, [(k - 1) * 0.03, k * 0.05, (k % 2) * 0.02], [1, 1, 1], [0, (k - 1) * 0.2, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.035, 0.054, 0.114), band, [(k - 1) * 0.03, k * 0.05, (k % 2) * 0.02], [1, 1, 1], [0, (k - 1) * 0.2, 0]));
  }
  return g;
}
function leaves() {   // mand vol bladeren (Lola's spaarpot)
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.16, 18, 1, true), mat(0xb5833f, { roughness: 0.9, side: THREE.DoubleSide }), [0, 0, 0]));
  g.add(mesh(new THREE.TorusGeometry(0.16, 0.015, 8, 24), mat(0x8a5a2b), [0, 0.08, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  const cols = [0x4caf50, 0x6cc04a, 0x3d8b40, 0x9ccc65];
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4, r = (k % 3) * 0.05;
    g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), mat(cols[k % 4], { roughness: 0.8 }), [Math.cos(a) * r, 0.08 + (k % 4) * 0.02, Math.sin(a) * r], [1.3, 0.35, 0.8], [0.3 * k, k, 0]));
  }
  return g;
}
function buildHeld() {
  const items = { remote: remote(), phone: phone(), tamal: plainTamal(), bills: bills(), leaves: leaves() };
  items.remote.scale.setScalar(1.8); items.tamal.scale.setScalar(1.6); items.phone.scale.setScalar(1.6); items.bills.scale.setScalar(1.3); items.leaves.scale.setScalar(1.5);
  PR.held = {};
  for (const who of ["pepe", "lola", "rosa", "rafa"]) {
    const g = new THREE.Group();
    const set = {};
    for (const [k, f] of Object.entries(items)) { const c = f.clone(); c.visible = false; g.add(c); set[k] = c; }
    g.visible = false; PR.held[who] = { g, set };
  }
}

// biljetten aan de bomen (plein) + dwarrelende biljetten
const TREES = [[-2.6, -3.6, 0.95], [2.8, -3.4, 1.0], [-6.5, -1.5, 1.1], [6.6, -1.2, 1.05]];
function billMesh() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.PlaneGeometry(0.26, 0.12), new THREE.MeshStandardMaterial({ color: 0x7cc56f, roughness: 0.7, side: THREE.DoubleSide })));
  g.add(mesh(new THREE.CircleGeometry(0.035, 14), new THREE.MeshStandardMaterial({ color: 0xe8f5d0, side: THREE.DoubleSide }), [0, 0, 0.002]));
  return g;
}
function buildMoney() {
  const g = new THREE.Group(), rain = [];
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [x, z, s] of TREES) for (let k = 0; k < 22; k++) {
    const b = billMesh(); const a = r() * Math.PI * 2, rr = 0.4 + r() * 0.5;
    b.position.set(x + Math.cos(a) * rr * s, (1.6 + r() * 1.1) * s, z + Math.sin(a) * rr * 0.8 * s + 0.35);
    b.rotation.set(r() - 0.5, r() * 3, r() - 0.5); b.userData.ph = r() * 6; g.add(b);
  }
  for (let k = 0; k < 40; k++) { const b = billMesh(); b.userData.r = [r(), r(), r(), r()]; b.visible = false; rain.push(b); }
  const rg = new THREE.Group(); rain.forEach((b) => rg.add(b));
  g.visible = false; rg.visible = false;
  Object.assign(PR, { money: g, rain, rainGroup: rg });
  return [g, rg];
}

export function buildProps(scene) {
  scene.add(buildGift(), buildPlate(), buildSpeaker(), buildTamalini(), buildLasers(), buildBase());
  buildHeld();
  for (const h of Object.values(PR.held)) scene.add(h.g);
  scene.add(...buildMoney());
  PR.scene = scene;
}

// tijd in de scène: getal, of "kw1" = begin van keyword 1 (+ optioneel "kw1+0.2")
export function kwTime(sc, v) {
  if (typeof v === "number") return v;
  const m = /^kw(\d+)([+-][\d.]+)?$/.exec(v);
  if (!m) return 0;
  const w = sc.words.filter((x) => x.kw)[+m[1]];
  return (w ? w.start : sc.speech_start) - sc.start + (m[2] ? parseFloat(m[2]) : 0);
}

function heldAt(sc, who, tr) {
  const list = sc.held && sc.held[who];
  if (!list) return null;
  let cur = null, since = 0;
  for (const [t0r, name] of list) { const t0 = kwTime(sc, t0r); if (tr >= t0) { cur = name; since = tr - t0; } }
  return cur ? { name: cur, since } : null;
}

function updateHeld(t, sc, models) {
  const tr = t - sc.start;
  for (const [who, h] of Object.entries(PR.held)) {
    const m = models[who], cur = m && m.group.visible ? heldAt(sc, who, tr) : null;
    h.g.visible = !!cur;
    if (!cur) continue;
    if (h.g.parent !== m.slot) m.slot.add(h.g);
    const pop = cur.since < 0.35 && sc.held[who].length > 1 ? easeOutBack(clamp(cur.since / 0.3, 0, 1)) : 1;
    h.g.position.set(0, -0.02, 0.06); h.g.scale.setScalar(Math.max(0.01, pop));
    h.g.rotation.set(0.2, 0, 0);
    for (const [k, c] of Object.entries(h.set)) c.visible = k === cur.name;
    if (cur.name === "remote") h.set.remote.rotation.set(-0.9, 0.3, 0);
    if (cur.name === "phone") h.set.phone.rotation.set(-0.5, 0, 0);
  }
}

function updateGhost(t, sc, models) {
  const tr = t - sc.start;
  for (const [id, m] of Object.entries(models)) {
    if (!m.group) continue;
    const gs = sc.ghost && sc.ghost[id];
    const on = gs === true || (Array.isArray(gs) && tr >= gs[0] && tr <= gs[1]);
    if (!on && !m.group.userData.ghosted) continue;
    m.group.traverse((o) => {
      if (!o.isMesh) return;
      if (!o.userData.orig) { o.userData.orig = o.material; o.userData.ghostMat = o.material.clone(); Object.assign(o.userData.ghostMat, { transparent: true, opacity: 0.3, depthWrite: false }); }
      o.material = on ? o.userData.ghostMat : o.userData.orig;
      o.castShadow = !on;
    });
    m.group.userData.ghosted = on;
    if (on) m.group.userData.noFx = true;
  }
}

function updateMoney(t, sc) {
  const out = sc.background === "pueblo" || sc.background === "pueblo_tarde";
  PR.money.visible = out && !!sc.money_trees;
  if (PR.money.visible) PR.money.children.forEach((b) => (b.rotation.z = Math.sin(t * 2 + b.userData.ph) * 0.3));
  const tr = t - sc.start, on = sc.money_rain !== undefined && tr >= sc.money_rain;
  PR.rainGroup.visible = on;
  if (on) {
    const d = tr - sc.money_rain;
    PR.rain.forEach((b, k) => {
      const [r1, r2, r3, r4] = b.userData.r;
      const tt = (d * (0.35 + r1 * 0.2) + r2) % 1;
      b.visible = true;
      b.position.set(-3 + r3 * 6 + Math.sin(d * 2 + k) * 0.3, 4.2 - tt * 4.4, -1.5 + r4 * 3.2);
      b.rotation.set(d * (2 + r1 * 3), d * (1 + r2 * 2), Math.sin(d * 3 + k) * 0.8);
    });
  }
}

function walkPos(T, tr) {
  let x = T.pos ? T.pos[0] : 0, z = T.pos ? T.pos[1] : 0, ry = T.pos && T.pos.length > 2 ? T.pos[2] : 0, moving = false;
  if (T.walk) {
    const w = T.walk, from = w.from || [x, z], [a, b] = w.t, u = clamp((tr - a) / (b - a), 0, 1);
    x = from[0] + (w.to[0] - from[0]) * u; z = from[1] + (w.to[1] - from[1]) * u;
    if (tr > a) ry = Math.atan2(w.to[0] - from[0], w.to[1] - from[1]);
    moving = tr > a && tr < b;
  }
  return { x, z, ry, moving };
}

function updateTamalini(t, sc, models) {
  const T = sc.tamalini, g = PR.tam;
  g.visible = !!T;
  if (!T) return;
  const tr = t - sc.start;
  const holder = T.hold && models[T.hold] && tr >= (T.grab || 0) ? models[T.hold] : null;
  let moving = false, kick = false;
  if (holder) {
    if (g.parent !== holder.slot) holder.slot.add(g);
    g.position.set(0, -0.32, 0.12); g.rotation.set(0, 0, Math.sin(t * 9) * 0.12); g.scale.setScalar(0.85);
    kick = true;
  } else {
    if (g.parent !== PR.scene) PR.scene.add(g);
    if (T.at === "table" || (T.hold && !holder)) { g.position.copy(TABLE).add(V3(-0.05, 0, 0.02)); g.rotation.set(0, 0, 0); g.scale.setScalar(0.85); }
    else { const p = walkPos(T, tr); g.position.set(p.x, T.y || 0.0, p.z); g.rotation.set(0, p.ry, 0); g.scale.setScalar(T.s || 1); moving = p.moving; }
  }
  // dansje op de basis (brainrot-stijl: wiebelt op de maat), rennen of trappelen in de handen
  const legs = PR.tamLegs, arms = PR.tamArms, body = PR.tamBody;
  body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
  if (moving || kick) {
    const f = kick ? 14 : 16;
    legs.forEach((l, k) => (l.rotation.x = Math.sin(t * f + k * Math.PI) * 0.9));
    arms.forEach((a, k) => (a.rotation.x = Math.sin(t * f + k * Math.PI + 1) * 0.8));
    if (moving) body.position.y = Math.abs(Math.sin(t * f)) * 0.05;
  } else {
    legs.forEach((l) => (l.rotation.x = 0));
    const beat = Math.sin(t * Math.PI * 2 * 1.0);
    body.rotation.z = beat * 0.12; body.position.y = Math.abs(beat) * 0.03;
    arms.forEach((a, k) => (a.rotation.x = Math.sin(t * 6.3 + k * Math.PI) * 0.5));
  }
  const sw = cardSwap(sc, tr);
  PR.tamAura.intensity = sc.card && !sw ? 1.6 + 0.6 * Math.sin(t * 5) : 0;
  PR.tamEyes.forEach((e) => (e.scale.setScalar(sw ? 1.25 : 1)));   // ogen wijd open als hij ineens 1 peso waard is
}

function cardSwap(sc, tr) {
  const c = sc.card;
  if (!c || !c.swap) return false;
  let at = c.swap.t;
  if (c.swap.kw !== undefined) { const kws = sc.words.filter((w) => w.kw); const w = kws[c.swap.kw]; at = (w ? w.start : sc.speech_start) - sc.start + (c.swap.dt || 0); }
  return tr >= at ? tr - at + 1e-6 : false;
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
  updateTamalini(t, sc, models);
  updateHeld(t, sc, models);
  updateGhost(t, sc, models);
  updateMoney(t, sc);
  PR.lasers.visible = room && !!sc.lasers;
  if (PR.lasers.visible) {
    const al = sc.alarm !== undefined && t - sc.start >= sc.alarm;
    PR.beamMat.opacity = 0.6 + 0.3 * Math.abs(Math.sin(t * (al ? 25 : 7)));
    PR.laserGlow.intensity = al ? 2 + 2 * Math.abs(Math.sin(t * 12)) : 1.0;
  }
  PR.base.visible = !!sc.base && !room;
  if (PR.base.visible) PR.base.position.set(sc.base.pos[0], 0, sc.base.pos[1]);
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
  if (name === "tamalini") return PR.tam.getWorldPosition(v).add(new THREE.Vector3(0, 0.32 * PR.tam.scale.x, 0));
  if (name === "speaker") return PR.speaker.getWorldPosition(v).add(new THREE.Vector3(0, 0.2, 0));
  return null;
}

// ---------------------------------------------------------------------
//  schermlaag: spelkaartje boven Tamalini (naam, zeldzaamheid, geld per seconde), "+$" die opstijgt, alarm
const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;");
function labelsOverlay(t, sc, project) {
  let s = "";
  const tr = t - sc.start;
  for (const L of sc.labels || []) {
    const [a, b] = (L.t || [0, 999]).map((v) => kwTime(sc, v));
    if (tr < a || tr > b) continue;
    let w;
    if (L.on) { const m = PR.models && PR.models[L.on]; if (!m || !m.group.visible) continue; w = m.group.position.clone().add(V3(0, (m.headY || 1.5) + (L.dy ?? 0.55), 0)); }
    else w = V3(...L.pos);
    let [x, y, z] = project(w);
    if (z >= 1 || !isFinite(x)) continue;
    // lange tekst: kleiner maken tot hij binnen 820 px past, dan zo schuiven dat hij helemaal in beeld blijft (rechts vrij voor de app-knoppen)
    let size = L.size || 80;
    const est = (n) => [...L.text].length * n * 0.56;
    if (est(size) > 820) size = 820 / ([...L.text].length * 0.56);
    const half = est(size) / 2;
    x = half > 400 ? 500 : clamp(x, Math.max(220, 60 + half), Math.min(860, 930 - half)); y = clamp(y, 480, 1250);
    const p = easeOutBack(clamp((tr - a) / 0.3, 0, 1));
    const wob = Math.sin(t * 6) * 2;
    s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(L.rot ?? -4) + wob}) scale(${p.toFixed(3)})">
      <text text-anchor="middle" font-family="Luckiest Guy" font-size="${size}" fill="${L.color || "#fff"}" stroke="#000" stroke-width="${size * 0.18}" paint-order="stroke">${esc(L.text)}</text></g>`;
  }
  // poef-wolkje als een handvoorwerp verandert
  for (const [who, list] of Object.entries(sc.held || {})) {
    for (const [t0r] of list.slice(1)) {
      const d = tr - kwTime(sc, t0r);
      if (d < 0 || d > 0.8 || !PR.held[who].g.visible) continue;
      const [hx, hy, hz] = project(PR.held[who].g.getWorldPosition(new THREE.Vector3()));
      if (hz < 1) s += dustPuff(hx, hy, d / 0.8, 1.6);
    }
  }
  return s;
}

export function propsOverlay({ t, sc, project, models }) {
  PR.models = models;
  let s = labelsOverlay(t, sc, project);
  const tr = t - sc.start;
  if (sc.alarm !== undefined && tr >= sc.alarm) {
    const a = 0.16 + 0.16 * Math.abs(Math.sin((tr - sc.alarm) * 9));
    s += `<rect width="1080" height="1920" fill="#FF0018" opacity="${a.toFixed(2)}"/>`;
  }
  const c = sc.card;
  if (!c || !PR.tam.visible || tr < (c.t || 0)) return s;
  const top = PR.tam.getWorldPosition(new THREE.Vector3()).add(V3(0, 0.78 * PR.tam.scale.x, 0));
  const base = PR.tam.getWorldPosition(new THREE.Vector3()).add(V3(0, 0.4 * PR.tam.scale.x, 0));
  let [x, y, z] = project(top);
  const [, by] = project(base);
  if (z >= 1 || !isFinite(x) || x < 40 || x > 1040 || by > 1800 || by < 200) return s;   // Tamalini niet (goed) in beeld: geen kaartje
  const sw = cardSwap(sc, tr);
  const k = clamp((by - y) / 260, 0.55, 1.15);   // schaal met de afstand
  x = clamp(x, 300, 780); y = clamp(y - 20 * k, 330 + 230 * k, 1250);
  const pop = easeOutBack(clamp((tr - (c.t || 0)) / 0.35, 0, 1)) * (sw ? 1 + 0.25 * Math.exp(-sw * 6) * Math.sin(sw * 30) : 1);
  const rarity = sw ? c.swap.rarity : c.rarity, cash = sw ? c.swap.cash : c.cash;
  const rainbow = !sw;
  const sh = (t * 400) % 600;
  s += `<defs><linearGradient id="rb" gradientUnits="userSpaceOnUse" x1="${-300 + sh}" y1="0" x2="${300 + sh}" y2="0" spreadMethod="repeat">
      <stop offset="0" stop-color="#FF3B6B"/><stop offset="0.2" stop-color="#FFD60A"/><stop offset="0.4" stop-color="#3BD16F"/>
      <stop offset="0.6" stop-color="#3A86FF"/><stop offset="0.8" stop-color="#B15CFF"/><stop offset="1" stop-color="#FF3B6B"/></linearGradient></defs>
    <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(pop * k).toFixed(3)})" font-family="Luckiest Guy" text-anchor="middle">
      <text y="-150" font-size="70" fill="#fff" stroke="#000" stroke-width="14" paint-order="stroke">${esc(c.name)}</text>
      <text y="-72" font-size="68" fill="${rainbow ? "url(#rb)" : "#B8B8B8"}" stroke="#000" stroke-width="14" paint-order="stroke">${esc(rarity)}</text>
      <text y="6" font-size="${sw ? 64 : 76}" fill="${sw ? "#9FE6A0" : "#3BFF6F"}" stroke="#000" stroke-width="14" paint-order="stroke">${esc(cash)}</text>
    </g>`;
  // "+$" die uit Tamalini opstijgen
  const per = sw ? 0.9 : 0.45, label = sw ? "+$1" : "+$1M";
  for (let i = 0; i < 3; i++) {
    const ph = ((tr - (c.t || 0)) / per + i / 3) % 1;
    if (tr - (c.t || 0) < i * per / 3) continue;
    const [px, py] = project(base);
    const dx = Math.sin((Math.floor((tr - (c.t || 0)) / per + i / 3) + i) * 2.7) * 120 * k;
    s += `<text x="${(px + dx).toFixed(1)}" y="${(py - ph * 260 * k).toFixed(1)}" font-family="Luckiest Guy" font-size="${(sw ? 42 : 54) * k}" text-anchor="middle"
      fill="${sw ? "#B8B8B8" : "#3BFF6F"}" stroke="#000" stroke-width="${8 * k}" paint-order="stroke" opacity="${(1 - ph).toFixed(2)}">${label}</text>`;
  }
  return s;
}
