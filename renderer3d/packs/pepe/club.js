// =====================================================================
//  PEPE PARCHE — decor 3: ingang van een club bij nacht ("background": "club").
//  Rode verlichte deuropening met trap, gouden paaltjes met rood koord, bodyguards in het zwart,
//  publiek met telefoons, straatlantaarns. Voor trend-video's op de beat (script "mode": "trend").
//  Scènevelden:
//    "stage": "push" | "meet" | "party" | "end"   (posities + camera van iedereen)
//    "cams": [[tel, "naam"], ...]                  camera-wissels op tellen binnen de scène
//    "dance": {"pepe": "rap"|"dance"|"cool"|"shades", "lola": "push"|"hype"|"dance"}
//    "outfit": {"pepe": "star"}                    zonnebril + gouden ketting
//    "hold": {"lola": "speaker"}                   speaker in de ene hand, telefoon in de andere
//  Het tempo komt uit timeline.bpm (tel 1 op t = 0).
// =====================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "../../vendor/addons/RoundedBoxGeometry.js";
import { mat, mesh } from "../../characters3d.js";

const rb = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, r);
const sph = (r, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (u) => u * u * (3 - 2 * u);
const C = {};   // alles wat per frame verandert

function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------------
function bodyguard(skin, seed) {
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const black = mat(0x15161a, { roughness: 0.6 }), suit = mat(0x1d1f25, { roughness: 0.55 });
  for (const s of [-1, 1]) {
    root.add(mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.9, 16), black, [s * 0.17, 0.45, 0]));
    root.add(mesh(rb(0.2, 0.1, 0.32, 0.04), mat(0x0a0a0a, { roughness: 0.3 }), [s * 0.17, 0.05, 0.05]));
  }
  root.add(mesh(sph(0.5), suit, [0, 1.35, 0], [1, 1.05, 0.72]));                // brede torso
  root.add(mesh(rb(0.16, 0.5, 0.02, 0.01), mat(0xffffff), [0, 1.55, 0.35], [1, 1, 1], [-0.25, 0, 0]));   // hemd
  root.add(mesh(rb(0.06, 0.42, 0.03, 0.01), mat(0x0a0a0a), [0, 1.52, 0.37], [1, 1, 1], [-0.25, 0, 0]));   // das
  const arms = [];
  for (const s of [-1, 1]) {   // armen over elkaar (gekruist), schouders breed
    const a = new THREE.Group(); a.position.set(s * 0.5, 1.68, 0.05); root.add(a);
    a.add(mesh(new THREE.CapsuleGeometry(0.13, 0.42, 6, 14), suit, [0, -0.28, 0]));
    const fore = new THREE.Group(); fore.position.set(0, -0.55, 0); a.add(fore);
    fore.add(mesh(new THREE.CapsuleGeometry(0.12, 0.38, 6, 14), suit, [0, -0.22, 0]));
    fore.add(mesh(sph(0.11), mat(skin, { roughness: 0.5 }), [0, -0.5, 0]));
    arms.push({ a, fore, s });
  }
  const head = new THREE.Group(); head.position.set(0, 2.08, 0.02); root.add(head);
  head.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 20), mat(skin, { roughness: 0.5 }), [0, -0.2, 0]));
  head.add(mesh(sph(0.27), mat(skin, { roughness: 0.42 }), [0, 0, 0], [1, 1.08, 1]));
  const dark = mat(0x050505, { roughness: 0.08, metalness: 0.4 });
  for (const s of [-1, 1]) head.add(mesh(rb(0.17, 0.08, 0.04, 0.03), dark, [s * 0.1, 0.03, 0.24], [1, 1, 1], [0, s * 0.18, 0]));
  head.add(mesh(rb(0.06, 0.02, 0.03, 0.01), dark, [0, 0.05, 0.27]));
  head.add(mesh(rb(0.12, 0.025, 0.02, 0.01), mat(0x5a2a1a), [0, -0.15, 0.25]));   // strenge mond
  head.add(mesh(sph(0.04), mat(0x111111), [0.27, -0.02, 0]));                      // oortje
  head.add(mesh(new THREE.TorusGeometry(0.06, 0.007, 6, 16, Math.PI), mat(0xdddddd), [0.25, -0.12, -0.03], [1, 1.6, 1], [0, Math.PI / 2, 0]));
  return { group: g, root, head, arms, seed };
}

function crossArms(gd, k = 1) {
  for (const { a, fore, s } of gd.arms) {
    a.rotation.set(-0.35 * k, 0, s * 0.25);
    fore.rotation.set(-1.75 * k, 0, -s * 1.2 * k);
  }
}

function fan(color, x, z, phone, seed) {   // publiek: eenvoudig silhouet, soms met telefoon omhoog
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const m = mat(color, { roughness: 0.8 });
  g.add(mesh(new THREE.CapsuleGeometry(0.24, 0.9, 8, 16), m, [0, 0.95, 0]));
  g.add(mesh(sph(0.2), mat([0xc98c66, 0xe9b48c, 0x8d5a3b][seed % 3], { roughness: 0.6 }), [0, 1.72, 0]));
  g.add(mesh(sph(0.21), mat(0x1a120c, { roughness: 0.9 }), [0, 1.8, -0.04], [1, 0.8, 1]));
  let screen = null;
  if (phone) {
    const arm = new THREE.Group(); arm.position.set(0.22, 1.4, 0); arm.rotation.set(-0.3, 0, 2.6); g.add(arm);
    arm.add(mesh(new THREE.CapsuleGeometry(0.06, 0.45, 6, 12), m, [0, -0.28, 0]));
    screen = mesh(rb(0.09, 0.17, 0.015, 0.01), new THREE.MeshBasicMaterial({ color: 0xdfe8ff }), [0, -0.6, 0.02], [1, 1, 1], [0.3, 0, 0]);
    arm.add(screen);
  }
  g.userData.seed = seed;
  return g;
}

function speakerModel() {   // draagbare speaker (generiek, geen merk): cilinder met grille en hengsel
  const g = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 32), mat(0x1b1c20, { roughness: 0.5 }), [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
  g.add(body);
  const grille = mat(0x3a3d44, { roughness: 0.9 });
  const cones = [];
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.TorusGeometry(0.12, 0.018, 10, 32), mat(0x0d0d0f, { roughness: 0.4 }), [s * 0.17, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0]));
    const cone = mesh(new THREE.CircleGeometry(0.1, 32), mat(0x2a2c31, { roughness: 0.7 }), [s * 0.172, 0, 0], [1, 1, 1], [0, s * Math.PI / 2, 0]);
    g.add(cone); cones.push(cone);
  }
  g.add(mesh(new THREE.CylinderGeometry(0.131, 0.131, 0.24, 32, 1, true), grille, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]));
  const glow = mesh(rb(0.12, 0.02, 0.02, 0.008), new THREE.MeshBasicMaterial({ color: 0xff2a4d }), [0, 0.13, 0.03]);
  g.add(glow);
  g.add(mesh(new THREE.TorusGeometry(0.11, 0.015, 8, 24, Math.PI), mat(0x111111), [0, 0.12, 0], [1.3, 1, 1]));   // hengsel
  return { g, cones, glow };
}

function phoneModel() {   // telefoon met muziekspeler-scherm (generieke speler: hoes, golfvorm, play-knop)
  const g = new THREE.Group();
  g.add(mesh(rb(0.09, 0.18, 0.014, 0.012), mat(0x101012, { roughness: 0.3, metalness: 0.3 })));
  const tex = canvasTex(180, 360, (x, w, h) => {
    x.fillStyle = "#121420"; x.fillRect(0, 0, w, h);
    const grd = x.createLinearGradient(20, 40, 160, 180); grd.addColorStop(0, "#ff3b6b"); grd.addColorStop(1, "#ffd60a");
    x.fillStyle = grd; x.fillRect(25, 40, 130, 130);
    x.fillStyle = "#fff"; x.font = "bold 22px sans-serif"; x.fillText("DEMBOW", 45, 115);
    x.fillStyle = "#fff"; x.fillRect(25, 195, 110, 10); x.fillStyle = "#888"; x.fillRect(25, 215, 80, 8);
    for (let k = 0; k < 26; k++) { const hh = 8 + Math.abs(Math.sin(k * 1.7)) * 30; x.fillStyle = k < 15 ? "#ffd60a" : "#555"; x.fillRect(25 + k * 5, 265 - hh / 2, 3, hh); }
    x.fillStyle = "#fff"; x.beginPath(); x.arc(90, 320, 20, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#121420"; x.beginPath(); x.moveTo(84, 309); x.lineTo(84, 331); x.lineTo(102, 320); x.fill();
  });
  g.add(mesh(new THREE.PlaneGeometry(0.08, 0.165), new THREE.MeshBasicMaterial({ map: tex }), [0, 0, 0.0075]));
  return g;
}

function starOutfit() {   // zonnebril + gouden ketting voor Pepe (hoofd- en lijfdeel apart)
  const glasses = new THREE.Group();
  const dark = mat(0x08080a, { roughness: 0.05, metalness: 0.5 });
  for (const s of [-1, 1]) {
    glasses.add(mesh(rb(0.2, 0.11, 0.04, 0.045), dark, [s * 0.13, 0, 0], [1, 1, 1], [0, s * 0.22, 0]));
    glasses.add(mesh(rb(0.02, 0.025, 0.3, 0.008), mat(0x111111), [s * 0.235, 0.02, -0.15], [1, 1, 1], [0, s * 0.08, 0]));
  }
  glasses.add(mesh(rb(0.08, 0.025, 0.03, 0.01), dark, [0, 0.03, 0.02]));
  // glinster op de glazen
  const shine = mesh(rb(0.05, 0.012, 0.005, 0.004), new THREE.MeshBasicMaterial({ color: 0xffffff }), [-0.17, 0.025, 0.03], [1, 1, 1], [0, 0, 0.5]);
  glasses.add(shine);
  const chain = new THREE.Group();
  const gold = mat(0xf2c14e, { metalness: 0.9, roughness: 0.22 });
  chain.add(mesh(new THREE.TorusGeometry(0.25, 0.025, 10, 40), gold, [0, 0, 0], [1, 1.1, 1], [1.2, 0, 0]));
  chain.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 24), gold, [0, -0.2, 0.12], [1, 1, 1], [Math.PI / 2 - 0.4, 0, 0]));
  const p = canvasTex(64, 64, (x) => { x.fillStyle = "#c8921f"; x.fillRect(0, 0, 64, 64); x.fillStyle = "#fff3c4"; x.font = "bold 48px sans-serif"; x.fillText("P", 17, 49); });
  chain.add(mesh(new THREE.CircleGeometry(0.065, 24), new THREE.MeshStandardMaterial({ map: p, metalness: 0.6, roughness: 0.3 }), [0, -0.2, 0.133], [1, 1, 1], [-0.4, 0, 0]));
  return { glasses, shine, chain };
}

function pinkShirt() {   // open roze overhemd van mesh, korte mouwen (de 'artiesten'-look)
  const tex = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = "#f6c9c4"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#e8aea8";
    for (let i = 0; i < w; i += 8) for (let j = 0; j < h; j += 8) x.fillRect(i + ((j / 8) % 2) * 4, j, 3, 3);   // mesh-gaatjes
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 4);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide });
  const body = new THREE.Group();
  const gap = 0.46;
  body.add(mesh(new THREE.SphereGeometry(0.455, 48, 28, Math.PI / 2 + gap, Math.PI * 2 - 2 * gap, 0.28, 1.62), m, [0, 0.86, 0], [1, 1, 0.9]));
  for (const sgn of [-1, 1]) {   // revers / kraag langs de open voorkant
    body.add(mesh(rb(0.06, 0.34, 0.03, 0.012), m, [sgn * 0.19, 1.08, 0.3], [1, 1, 1], [-0.5, sgn * 0.35, sgn * 0.12]));
  }
  const sleeves = [0, 1].map(() => mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.2, 24, 1, true), m, [0, -0.07, 0]));
  return { body, sleeves };
}

function filmerArm() {   // iemand uit het publiek die zijn telefoon omhoog houdt om te filmen (zoals in het origineel)
  const g = new THREE.Group();
  g.add(mesh(new THREE.CapsuleGeometry(0.07, 0.5, 6, 14), mat(0x2a2d38, { roughness: 0.8 }), [0, -0.35, 0]));
  g.add(mesh(sph(0.075), mat(0xc98c66), [0, 0.0, 0]));
  const scr = canvasTex(90, 180, (x, w, h) => {
    const grd = x.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "#ff4040"); grd.addColorStop(1, "#5a0010");
    x.fillStyle = grd; x.fillRect(0, 0, w, h);
    x.fillStyle = "#f6c9c4"; x.beginPath(); x.ellipse(45, 95, 18, 30, 0, 0, Math.PI * 2); x.fill();   // Pepe klein op het scherm
    x.fillStyle = "#e9b48c"; x.beginPath(); x.arc(45, 60, 13, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#111"; x.fillRect(36, 57, 18, 5);
    x.fillStyle = "#fff"; x.beginPath(); x.arc(45, 165, 8, 0, Math.PI * 2); x.fill();
  });
  g.add(mesh(rb(0.1, 0.2, 0.015, 0.012), mat(0x111111), [0, 0.1, 0]));
  g.add(mesh(new THREE.PlaneGeometry(0.09, 0.185), new THREE.MeshBasicMaterial({ map: scr }), [0, 0.1, 0.009]));
  return g;
}

// ---------------------------------------------------------------------
export function buildClub() {
  const g = new THREE.Group(); g.visible = false;
  // straat + stoep
  g.add(mesh(new THREE.PlaneGeometry(40, 40), mat(0x24252b, { roughness: 0.95 }), [0, 0, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]));
  g.add(mesh(new THREE.BoxGeometry(30, 0.06, 4), mat(0x4a4a52, { roughness: 0.9 }), [0, 0.03, 0.2]));
  for (let k = -7; k <= 7; k++) g.add(mesh(new THREE.BoxGeometry(0.02, 0.065, 4), mat(0x3a3a42), [k * 1.1, 0.03, 0.2]));
  // rode loper
  g.add(mesh(new THREE.BoxGeometry(1.7, 0.07, 3.6), mat(0x9e0f1c, { roughness: 0.85 }), [0, 0.035, 0.1]));
  // gevel (donker) met verlichte ingang
  const wall = mat(0x2c2a33, { roughness: 0.85 }), trim = mat(0xc9a24a, { metalness: 0.7, roughness: 0.3 });
  g.add(mesh(new THREE.BoxGeometry(6.5, 7, 0.4), wall, [-4.35, 3.5, -1.8]));
  g.add(mesh(new THREE.BoxGeometry(6.5, 7, 0.4), wall, [4.35, 3.5, -1.8]));
  g.add(mesh(new THREE.BoxGeometry(2.2, 4.1, 0.4), wall, [0, 4.95, -1.8]));
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.12, 2.9, 0.5), trim, [s * 1.1, 1.45, -1.6]));
  g.add(mesh(new THREE.BoxGeometry(2.32, 0.12, 0.5), trim, [0, 2.9, -1.6]));
  // binnen: rode gang met trap omhoog
  const red = mat(0xd4142b, { roughness: 0.6, emissive: 0x6a0010, emissiveIntensity: 0.9 });
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.2, 4, 5), red, [s * 1.05, 2, -4.3]));
  g.add(mesh(new THREE.BoxGeometry(2.2, 0.2, 5), red, [0, 3.9, -4.3]));
  g.add(mesh(new THREE.BoxGeometry(2.2, 4, 0.2), red, [0, 2, -6.8]));
  for (let k = 0; k < 9; k++) g.add(mesh(new THREE.BoxGeometry(1.9, 0.18, 0.4), mat(0xa8101f, { roughness: 0.7, emissive: 0x400008 }), [0, 0.09 + k * 0.2, -2.3 - k * 0.42]));
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++)   // gouden spotjes in de gang
    g.add(mesh(sph(0.05), new THREE.MeshBasicMaterial({ color: 0xfff1c0 }), [s * 0.9, 3.6, -2.6 - k * 1.1]));
  // neonbord boven de deur
  const neon = canvasTex(512, 160, (x, w, h) => {
    x.fillStyle = "#0b0b10"; x.fillRect(0, 0, w, h);
    x.shadowColor = "#ff2a6d"; x.shadowBlur = 26; x.fillStyle = "#ff5c8a";
    x.font = "bold 92px 'Luckiest Guy', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("LA RUMBA", w / 2, h / 2 + 6); x.fillText("LA RUMBA", w / 2, h / 2 + 6);
  });
  C.neonTex = neon;
  C.neon = mesh(new THREE.PlaneGeometry(2.3, 0.72), new THREE.MeshBasicMaterial({ map: neon }), [0, 3.45, -1.58]);
  g.add(C.neon);
  // gouden paaltjes met rood fluwelen koord langs de loper
  const rope = mat(0xb3001b, { roughness: 0.7 });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const z = 1.6 - k * 1.25;
      g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 12), trim, [s * 1.05, 0.5, z]));
      g.add(mesh(sph(0.06), trim, [s * 1.05, 0.98, z]));
      g.add(mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.05, 20), trim, [s * 1.05, 0.03, z]));
      if (k < 2) {
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * 1.05, 0.9, z), new THREE.Vector3(s * 1.05, 0.62, z - 0.62), new THREE.Vector3(s * 1.05, 0.9, z - 1.25));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.03, 8), rope));
      }
    }
  }
  // straatlantaarns + verre gebouwen met verlichte ramen (stad bij nacht)
  for (const x of [-3.2, 3.4]) {
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 12), mat(0x1a1a1a), [x, 1.8, 0.9]));
    g.add(mesh(sph(0.2), new THREE.MeshBasicMaterial({ color: 0xffd38a }), [x, 3.7, 0.9]));
  }
  const winTex = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = "#1b1d2c"; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      x.fillStyle = (r * 7 + c * 3) % 5 < 2 ? "#ffcf7a" : "#2c3046"; x.fillRect(12 + c * 41, 12 + r * 41, 24, 28);
    }
  });
  for (const [x, z, w, h, ry] of [[-9, 6, 6, 9, 1.2], [9, 6, 6, 10, -1.2], [-7, -4, 4, 9, 0], [7, -4, 4, 9, 0]]) {
    const b = mesh(new THREE.BoxGeometry(w, h, 3), [mat(0x1b1d2c), mat(0x1b1d2c), mat(0x1b1d2c), mat(0x1b1d2c),
      new THREE.MeshBasicMaterial({ map: winTex, color: 0xbbbbbb }), mat(0x1b1d2c)], [x, h / 2, z], [1, 1, 1], [0, ry, 0]);
    g.add(b);
  }
  // lichten
  C.red = new THREE.PointLight(0xff1a33, 6, 7, 1.4); C.red.position.set(0, 2.2, -1.3); g.add(C.red);
  C.red2 = new THREE.PointLight(0xff3355, 2, 6, 1.6); C.red2.position.set(0, 1.4, 1.6); g.add(C.red2);
  C.warm = new THREE.PointLight(0xffc27a, 4, 9, 1.5); C.warm.position.set(-3.2, 3.4, 1.5); g.add(C.warm);
  C.warm2 = new THREE.PointLight(0xffc27a, 4, 9, 1.5); C.warm2.position.set(3.4, 3.4, 1.5); g.add(C.warm2);
  C.face = new THREE.PointLight(0xfff0e6, 5, 4.5, 1.2); C.face.position.set(0.2, 2.3, -0.7); g.add(C.face);   // gezichtslicht voor wie naar de deur kijkt
  C.front = new THREE.SpotLight(0xfff2e8, 30, 14, 0.55, 0.6, 1.0); C.front.position.set(0.5, 3.2, 5); C.front.target.position.set(0, 1.2, 0); g.add(C.front, C.front.target);

  // bodyguards
  C.guards = [bodyguard(0x6e4630, 1), bodyguard(0xd9a07a, 2), bodyguard(0x8d5a3b, 3), bodyguard(0xc98c66, 4)];
  C.guards.forEach((gd) => g.add(gd.group));
  // publiek achter het koord
  C.fans = [];
  [[-2.7, 0.6, 1, 0x3a2a55], [-3.3, 1.6, 0, 0x553322], [-2.8, 2.6, 1, 0x1f3a4a], [2.8, 0.9, 1, 0x4a1f2a],
   [3.3, 2.0, 1, 0x2a2a2a], [2.9, 3.0, 0, 0x5a4a20], [-3.4, -0.3, 0, 0x2a3a2a], [3.5, -0.2, 1, 0x3a3a55]]
    .forEach(([x, z, p, col], k) => { const f = fan(col, x, z, p, k); C.fans.push(f); g.add(f); });
  // props voor Lola en Pepe (worden aan de modellen gehangen bij het eerste frame)
  C.speaker = speakerModel(); C.phone = phoneModel(); C.star = starOutfit();
  C.shirt = pinkShirt(); C.phoneR = phoneModel(); C.speakerL = speakerModel();
  C.filmer = filmerArm(); C.filmer.visible = false; g.add(C.filmer);
  C.step = mesh(rb(2.4, 0.45, 1.1, 0.03), mat(0x9e0f1c, { roughness: 0.85 }), [0, 0.225, -0.6]); g.add(C.step);   // trede voor de deur
  return g;
}

// ---------------------------------------------------------------------
//  Posities per "stage". Pepe staat voor de deur, Lola komt via de loper aan.
// ---------------------------------------------------------------------
const GUARD_POS = {
  push: [[-1.45, -0.4, 0.25], [1.5, -0.5, -0.25], [-0.75, 2.25, 0.5], [0.85, 2.6, -0.5]],
  meet: [[-1.45, -0.4, 0.25], [1.5, -0.5, -0.25], [-2.5, -0.15, 0.5], [2.55, -0.05, -0.5]],
  // zoals in het origineel: bodyguards vlak achter de ster en op de trap erachter
  main: [[-1.0, -0.85, 0.2, 0.45], [1.05, -0.95, -0.2, 0.45], [-0.45, -2.75, 0.1, 0.5], [0.55, -3.15, -0.1, 0.7]],
};

function place(model, x, z, ry, y = 0) { model.group.position.set(x, y, z); model.group.rotation.y = ry; }

export function updateClub(t, sc, tl, models) {
  const pepe = models.pepe, lola = models.lola;
  const bpm = tl.bpm || 118, beat = (t * bpm) / 60, bi = Math.floor(beat), ph = beat - bi;
  const kick = Math.exp(-ph * 6);                    // 1 op elke tel, zakt snel weg
  const local = ((t - sc.start) * bpm) / 60;        // tellen sinds begin scène
  const stage = sc.stage || "meet";
  const dance = sc.dance || {};
  const party = stage === "party" || stage === "end";

  // eenmalig: props aan de modellen hangen
  if (!C.attached && pepe && lola) {
    C.attached = true;
    lola.slot.add(C.speaker.g); C.speaker.g.scale.setScalar(0.85); C.speaker.g.position.set(0, -0.06, 0.04);
    const ph2 = new THREE.Group(); ph2.position.set(0, -0.55, 0.06); lola.parts.armL.add(ph2); ph2.add(C.phone);
    C.phone.rotation.set(-1.3, 0, 0);
    pepe.parts.head.add(C.star.glasses); C.star.glasses.position.set(0, 0.075, 0.37);
    pepe.parts.root.add(C.star.chain); C.star.chain.position.set(0, 1.08, 0.1);
    pepe.parts.root.add(C.shirt.body);
    pepe.parts.armL.add(C.shirt.sleeves[0]); pepe.parts.armR.add(C.shirt.sleeves[1]);
    // telefoon in de hand aan de camerakant (goed zichtbaar), speaker laag in de andere hand
    lola.slot.add(C.phoneR); C.phoneR.position.set(0, -0.03, 0.05);
    C.phoneR.rotation.set(1.1, 0, -0.3); C.phoneR.scale.setScalar(1.35);
    const sl = new THREE.Group(); sl.position.set(0, -0.6, 0.03); lola.parts.armL.add(sl); sl.add(C.speakerL.g);
    C.speakerL.g.rotation.set(0, Math.PI / 2, 0); C.speakerL.g.scale.setScalar(0.95);
  }
  const star = !!(sc.outfit && sc.outfit.pepe === "star");
  C.star.glasses.visible = star; C.star.chain.visible = star;
  C.shirt.body.visible = star; C.shirt.sleeves.forEach((m) => (m.visible = star));
  const fanHold = !!(sc.hold && sc.hold.lola === "fan");   // zoals de fan: telefoon rechts, speaker links laag
  C.phoneR.visible = fanHold; C.speakerL.g.visible = fanHold;
  C.speakerL.cones.forEach((c) => c.scale.setScalar(1 + 0.14 * kick));
  C.speakerL.glow.material.color.setHSL(((beat * 0.25) % 1), 0.9, 0.55);
  // basis terugzetten (dansen draait/verschuift onderdelen)
  for (const m of [pepe, lola]) if (m) { m.parts.root.rotation.x = 0; m.parts.root.rotation.y = 0; m.parts.head.rotation.x = 0; }
  if (pepe) { pepe.parts.armL.position.set(-0.4, 1.06, 0); pepe.parts.armR.position.set(0.4, 1.06, 0); }
  C.step.visible = stage === "main" || stage === "exit";
  C.filmer.visible = false;
  const hasSpk = !!(sc.hold && sc.hold.lola === "speaker");
  C.speaker.g.visible = hasSpk; C.phone.visible = hasSpk;
  C.speaker.cones.forEach((c) => c.scale.setScalar(1 + 0.12 * kick));
  C.speaker.glow.material.color.setHSL(((beat * 0.25) % 1), 0.9, 0.55);
  C.shine && (C.star.shine.visible = star);

  // lichten pulseren op de beat (in de party harder)
  C.red.intensity = 5 + (party ? 5 : 1.5) * kick;
  C.red2.intensity = 1.6 + (party ? 2.5 : 0.6) * kick;

  // ---------- posities ----------
  if (pepe) {
    if (stage === "main") place(pepe, 0, -0.45, 0.05, 0.45);
    else if (stage === "exit") {   // de ster loopt weg, de trap op
      const u = ease(clamp((local - 1) / 4, 0, 1));
      place(pepe, 0.1 * u, -0.45 - 1.4 * u, 0.05 + Math.PI * ease(clamp((local - 0.5) / 1, 0, 1)), 0.45 + 0.15 * u);
    } else place(pepe, 0, -0.35, 0.12);
  }
  if (lola) {
    if (stage === "push") {
      const u = ease(clamp(local / 7, 0, 1));
      const z = 3.9 - 2.65 * u, x = 0.15 + Math.sin(local * Math.PI) * 0.12;   // zigzag tussen de bodyguards door
      place(lola, x, z, Math.PI + Math.sin(local * Math.PI) * 0.25);
    } else if (stage === "main") place(lola, 0.9, 0.5, Math.PI - 0.4);
    else if (stage === "exit") place(lola, 0.9, 0.5, Math.PI - 0.4 + (Math.PI + 0.4) * ease(clamp((local - 1.5) / 1.2, 0, 1)));   // draait zich om naar de camera
    else place(lola, 0.8, 1.15, Math.atan2(-0.8, -1.5));
  }
  const gp = GUARD_POS[stage === "push" ? "push" : stage === "main" || stage === "exit" ? "main" : "meet"];
  C.guards.forEach((gd, k) => {
    const [x, z, ry, y = 0] = gp[k];
    gd.group.position.set(x, y, z); gd.group.rotation.y = ry;
    let shove = 0;
    if (stage === "push" && k >= 2 && lola) {   // Lola duwt zich erlangs: de bodyguard wordt opzij gedrukt
      const dz = lola.group.position.z - z;
      shove = Math.exp(-dz * dz * 6) * 0.35;
      gd.group.position.x += Math.sign(x) * shove;
    }
    gd.root.rotation.z = -Math.sign(x) * shove * 0.5;
    if (party) {   // bodyguards gaan ook los: knikken en armen in de lucht op de beat
      const up = k % 2 === bi % 2;
      for (const { a, fore, s } of gd.arms) { a.rotation.set(-0.2, 0, s * (up ? 2.6 : 1.9)); fore.rotation.set(-0.5, 0, 0); }
      gd.root.position.y = Math.abs(Math.sin(beat * Math.PI)) * 0.08;
      gd.head.rotation.x = 0.2 * kick;
    } else {
      crossArms(gd);
      gd.root.position.y = 0;
      gd.head.rotation.x = stage === "meet" ? 0.08 * kick : 0;   // stiekem een beetje meeknikken
      gd.head.rotation.y = stage === "push" ? Math.sin(t * 1.5 + k) * 0.3 : 0;
    }
  });
  C.fans.forEach((f, k) => {
    f.position.y = Math.abs(Math.sin((beat + k * 0.5) * Math.PI)) * (party ? 0.12 : 0.04);
    f.rotation.z = Math.sin(beat * Math.PI + k) * (party ? 0.08 : 0.03);
  });

  // ---------- dansen / rappen ----------
  if (pepe && dance.pepe) applyPepe(pepe, dance.pepe, t, beat, kick, local);
  if (lola && dance.lola) applyLola(lola, dance.lola, t, beat, kick, local);
  if (lola && C.phoneR.visible) {   // scherm altijd naar de camera (zoals in het origineel: je ziet de speler)
    lola.group.updateMatrixWorld(true);
    C.phoneR.lookAt(sc.cams && sc.cams.some((c) => c[1] === "end_lola") && local >= 2 ? new THREE.Vector3(0.95, 1.9, 2.5) : new THREE.Vector3(0.8, 2.45, 3.5));
  }
  // iemand uit het publiek houdt even zijn telefoon omhoog om te filmen (tel 20-24 van het hoofdshot)
  if (sc.filmer) {
    const [b0, b1] = sc.filmer, u = clamp((local - b0) / 0.8, 0, 1) * clamp((b1 - local) / 0.8, 0, 1);
    if (u > 0) { C.filmer.visible = true; C.filmer.position.set(0.86, 1.45 + 0.6 * ease(u), 2.35); C.filmer.rotation.set(0.15, -0.25, -0.2 + Math.sin(t * 3) * 0.05); C.filmer.scale.setScalar(0.85); }
  }
}

function applyPepe(m, mode, t, beat, kick, local) {
  const { root, head, armL, armR } = m.parts;
  const bounce = Math.abs(Math.sin(beat * Math.PI));
  C.star.glasses.position.set(0, 0.075, 0.37); C.star.glasses.rotation.set(0, 0, 0);
  if (mode === "cool") {          // armen over elkaar, knikt mee
    armL.rotation.set(-1.2, 0, 1.1); armR.rotation.set(-1.25, 0, -1.15);
    head.rotation.x = 0.1 * kick; root.position.y = 0;
  } else if (mode === "rap") {     // rapt mee: knikken op de tel, rechterhand 'chopt' de beat, links wijst af en toe
    root.position.y = bounce * 0.035;
    root.rotation.y = Math.sin(beat * Math.PI * 0.5) * 0.12;
    head.rotation.x = 0.16 * kick - 0.04;
    const chop = Math.sin(beat * Math.PI * 2) * 0.35;
    armR.rotation.set(-1.0 + chop, 0.3, 1.0 + chop * 0.5);
    const point = Math.floor(beat / 2) % 2 === 0;
    armL.rotation.set(point ? -1.5 : -0.4, 0, point ? -0.35 : -0.9 - 0.3 * kick);
  } else if (mode === "dance") {   // los: heupen, armen om en om omhoog
    root.position.y = bounce * 0.07;
    root.rotation.z = Math.sin(beat * Math.PI) * 0.12;
    root.rotation.y = Math.sin(beat * Math.PI * 0.5) * 0.25;
    head.rotation.x = 0.18 * kick;
    const up = Math.floor(beat) % 2 === 0;
    armL.rotation.set(-0.3, 0, up ? -2.6 : -1.4); armR.rotation.set(-0.3, 0, up ? 1.4 : 2.6);
  } else if (mode === "bulin") {   // de bewegingen uit het origineel, op volgorde (tellen in de scène)
    const b = local, s = Math.sin(beat * Math.PI);
    head.rotation.x = 0.12 * kick; armL.rotation.set(-0.55, 0, -0.35); armR.rotation.set(-0.55, 0, 0.35);
    if (b < 8) {                 // 1. rapt mee: open hand zwaait heen en weer voor de borst
      armR.rotation.set(-1.25, 0, 0.45 + 0.55 * Math.sin(beat * Math.PI));
      root.rotation.y = 0.12 * s; root.position.y = bounce * 0.025;
    } else if (b < 12) {         // 2. buigt naar de telefoon van de fan
      const u = ease(clamp((b - 8) / 0.6, 0, 1));
      root.rotation.x = 0.22 * u; head.rotation.x = 0.3 * u + 0.08 * kick;
      armR.rotation.set(-0.9, 0, 0.5 + 0.3 * s); armL.rotation.set(-0.8, 0, -0.2);
    } else if (b < 16) {         // 3. hand naar zijn hoofd (wrijft over zijn kale kop)
      armR.rotation.set(-0.45, 0, 2.75 + Math.sin(t * 14) * 0.08);
      head.rotation.x = 0.18; head.rotation.z = -0.12;
      armL.rotation.set(-0.7, 0, -0.3);
    } else if (b < 20) {         // 4. lacht omlaag en wijst naar de fan
      root.rotation.x = 0.12; head.rotation.x = 0.32 + Math.sin(t * 22) * 0.04;
      armR.rotation.set(-1.35, 0, 0.12 + 0.1 * kick); armL.rotation.set(-0.5, 0, 0.75);
    } else if (b < 24) {         // 5. "dame hombro": schouders om en om omhoog op de tel
      const sh = Math.sign(s) * Math.min(1, Math.abs(s) * 2.5);
      armL.position.y = 1.06 + 0.07 * sh; armR.position.y = 1.06 - 0.07 * sh;
      root.rotation.z = 0.1 * sh; root.position.y = bounce * 0.04;
      armL.rotation.set(-0.7, 0, -0.55 - 0.15 * sh); armR.rotation.set(-0.7, 0, 0.55 - 0.15 * sh);
    } else if (b < 28) {         // 6. draait opzij en buigt naar het oor van de fan
      const u = ease(clamp((b - 24) / 0.8, 0, 1));
      root.rotation.y = 0.75 * u; root.rotation.x = 0.16 * u; head.rotation.x = 0.1;
      armR.rotation.set(-0.9, 0, 0.3); armL.rotation.set(-0.6, 0, -0.3);
    } else {                     // 7. lacht breed, knikt, hand op de schouder van de fan
      head.rotation.x = -0.18 + 0.14 * kick;
      armR.rotation.set(-1.45, 0, -0.15); armL.rotation.set(-0.5, 0, 0.7);
      root.position.y = Math.abs(Math.sin(t * 16)) * 0.02;
    }
  } else if (mode === "shades") {  // slotshot: bril langzaam omlaag over de neus, sluwe blik in de camera
    const u = ease(clamp((local - 0.5) / 1.6, 0, 1));
    armR.rotation.set(-1.7 * u - 0.3 * (1 - u), 0, 0.5 + 1.0 * u);
    armL.rotation.set(-1.2, 0, 1.1);
    C.star.glasses.position.set(0, 0.075 - 0.1 * u, 0.37 + 0.05 * u); C.star.glasses.rotation.x = 0.35 * u;
    head.rotation.x = 0.1 * u; head.rotation.y = 0; root.rotation.y = -0.12;
  }
}

function applyLola(m, mode, t, beat, kick, local) {
  const { root, head, armL, armR } = m.parts;
  const bounce = Math.abs(Math.sin(beat * Math.PI));
  if (mode === "push") {           // dringt naar voren: speaker hoog, telefoon vooruit, schouders schuiven
    root.position.y = Math.abs(Math.sin(t * 9)) * 0.05;
    root.rotation.z = Math.sin(t * 4.5) * 0.08;
    armR.rotation.set(-0.3, 0, 2.7 + 0.15 * kick);
    armL.rotation.set(-1.45, 0, -0.15);
  } else if (mode === "hype") {    // speaker omhoog pompen op de tel, telefoon naar Pepe
    root.position.y = bounce * 0.05;
    armR.rotation.set(-1.25 - 0.25 * kick, 0, -0.25);      // speaker vooruit naar Pepe, pompt op de tel
    armL.rotation.set(-0.4, 0, -2.5 - 0.15 * kick);       // telefoon hoog in de lucht
    head.rotation.x = 0.12 * kick;
  } else if (mode === "fan") {     // zoals de fan: telefoon voor zich (scherm zichtbaar), speaker laag, knikt mee
    root.position.y = bounce * 0.025;
    armR.rotation.set(-0.55, 0, 1.05);                  // telefoon opzij omhoog, scherm naar de camera
    armL.rotation.set(-0.42 - 0.06 * kick, 0, -0.15);   // speaker laag
    head.rotation.x = 0.1 * kick + 0.05;
  } else if (mode === "fan_push") { // dringt door het publiek, telefoon en speaker voor zich uit
    root.position.y = Math.abs(Math.sin(t * 9)) * 0.05;
    root.rotation.z = Math.sin(t * 4.5) * 0.08;
    armR.rotation.set(-1.0, 0, 0.2); armL.rotation.set(-0.55, 0, -0.15);
  } else if (mode === "dance") {
    root.position.y = bounce * 0.08;
    root.rotation.z = -Math.sin(beat * Math.PI) * 0.1;
    armR.rotation.set(-0.3, 0, 2.3 + 0.4 * Math.sin(beat * Math.PI));
    armL.rotation.set(-1.2, 0, -0.4 - 0.4 * kick);
    head.rotation.x = 0.15 * kick;
  }
}

// ---------------------------------------------------------------------
//  Camera's (overschrijven de automatische shots in een trend-scène). Kleine 'handheld'-beweging.
// ---------------------------------------------------------------------
export function clubCamera(sc, t, tl, models) {
  if (!sc.cams) return null;
  const bpm = tl.bpm || 118, local = ((t - sc.start) * bpm) / 60;
  let name = sc.cams[0][1], since = local - sc.cams[0][0];
  for (const [b, n] of sc.cams) if (local >= b) { name = n; since = local - b; }
  const lola = models.lola, L = lola ? lola.group.position : new THREE.Vector3(0.55, 0, 1.1);
  const hh = (a) => new THREE.Vector3(Math.sin(t * 2.1) * a + Math.sin(t * 5.3) * a * 0.4, Math.cos(t * 1.7) * a + Math.sin(t * 6.1) * a * 0.3, 0);
  const sec = (since * 60) / bpm;
  let pos, look, fov = 36;
  switch (name) {
    case "pov":      // achter Lola aan, schokkerig (zoals de telefoon in het origineel)
      pos = new THREE.Vector3(L.x - 0.15, 2.35, L.z + 3.1).add(hh(0.06)); look = new THREE.Vector3(0, 1.35, -1.2); fov = 42; break;
    case "ots":      // over Lola's schouder naar Pepe
      pos = new THREE.Vector3(0.3, 2.05, 4.6).add(hh(0.025)); look = new THREE.Vector3(0.2, 1.2, -0.35); break;
    case "pepe":     // Pepe van voren, Lola's speaker aan de rand
      pos = new THREE.Vector3(-0.7, 1.5, 4.7 - 0.08 * sec).add(hh(0.015)); look = new THREE.Vector3(0.05, 1.12, -0.35); break;
    case "pepe_close":
      pos = new THREE.Vector3(-0.35, 1.55, 3.3 - 0.06 * sec).add(hh(0.012)); look = new THREE.Vector3(0, 1.3, -0.35); break;
    case "low":      // laag en schuin omhoog: Pepe als superster met de rode deur erachter
      pos = new THREE.Vector3(-1.3, 0.45, 3.8).add(hh(0.015)); look = new THREE.Vector3(0, 1.4, -0.35); break;
    case "fan_ots":    // HET shot uit het origineel: vlak achter de rechterschouder van de fan, schokkerig
      pos = new THREE.Vector3(0.8, 2.45, 3.5).add(hh(0.035)).add(new THREE.Vector3(0, 0, -0.03 * sec)); look = new THREE.Vector3(0.28, 1.72, -0.45); fov = 44; break;
    case "end_lola":   // de fan draait zich om naar de camera met een enorme grijns
      pos = new THREE.Vector3(0.95, 1.9, 2.5).add(hh(0.03)); look = new THREE.Vector3(0.85, 1.65, 0.2); fov = 44; break;
    case "lola_face":   // over Pepe's kale hoofd heen, recht op Lola die meerapt
      pos = new THREE.Vector3(-0.35, 2.75, -1.4).add(hh(0.015)); look = new THREE.Vector3(0.8, 1.6, 1.15); fov = 38; break;
    case "two":      // zijkant: beiden in beeld
      pos = new THREE.Vector3(-1.7, 1.85, 4.7).add(hh(0.02)); look = new THREE.Vector3(0.35, 1.15, 0.35); break;
    case "wide":
      pos = new THREE.Vector3(0.3, 2.5, 8.8 - 0.2 * sec).add(hh(0.02)); look = new THREE.Vector3(0, 1.3, -0.3); fov = 40; break;
    case "guard":    // een dansende bodyguard
      pos = new THREE.Vector3(-0.5, 2.0, 2.7).add(hh(0.02)); look = new THREE.Vector3(-1.35, 1.65, -0.4); break;
    case "final":    // close-up op Pepe: bril omlaag
      pos = new THREE.Vector3(0.0, 1.5, 2.45 - 0.05 * sec); look = new THREE.Vector3(0, 1.4, -0.35); fov = 34; break;
    default: return null;
  }
  return { pos, look, fov, name };
}

export function clubLights(LIGHT) {   // nacht: gedimd blauw maanlicht, de rode deur doet de rest
  LIGHT.hemi.intensity = 0.7; LIGHT.hemi.color.set(0x6a72b8);
  LIGHT.key.intensity = 0.8; LIGHT.key.color.set(0x8fa0ff);
  LIGHT.fill.intensity = 0.25; LIGHT.lamp.intensity = 0;
  LIGHT.scene.background.set(0x0b0d1f);
}
