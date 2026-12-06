// Exterior sets: town street with bank (fairfield / chicago / norwalk / london / pittsburgh),
// taxi interior, city skyline.
import * as THREE from "three";
import { Stage } from "./stage.js";
import { setRed } from "../components/rig.js";
import * as C from "./common.js";

const { G, mat, mesh, box, rbox, cyl, sph } = C;

const LOOKS = {
  fairfield: { sky: [0x9fb8cf, 0xdfe6ea], sun: 0xfff1dc, sunI: 2.2, ground: "#9a9a92", walls: ["#e9e4d8", "#9b4a36", "#d8d0c0", "#7d8a96"], bare: true, snow: false, lamp: "us", bank: "#e9e2d2", trimC: 0xf4f1ea },
  chicago: { sky: [0x7d8ea3, 0xc9d1d8], sun: 0xe6eeff, sunI: 1.4, ground: "#8d8f94", walls: ["#7a4434", "#5b3a2c", "#8c8a86", "#4f5862"], bare: true, snow: true, lamp: "us", bank: "#c9c4b8", trimC: 0xdedad2 },
  norwalk: { sky: [0x8fbbe6, 0xe9eef0], sun: 0xfff0d6, sunI: 2.6, ground: "#a3a39b", walls: ["#d9cdb8", "#a85a3c", "#e8e2d4", "#6e8a9a"], bare: false, snow: false, lamp: "us", bank: "#dcd6ca", trimC: 0x2f5e3a },
  london: { sky: [0x98a6b2, 0xd2d6d8], sun: 0xeef2f6, sunI: 1.5, ground: "#8e8c86", walls: ["#d8d2c4", "#c9c2b2", "#b9b2a2", "#e0dbcf"], bare: true, snow: false, lamp: "london", bank: "#d6cfbf", trimC: 0x1d3a5f },
  pittsburgh: { sky: [0xa9b9c9, 0xe2e6e8], sun: 0xfff3e0, sunI: 1.9, ground: "#94948e", walls: ["#8a4a36", "#6f3b2c", "#b8ad98", "#5a6470"], bare: true, snow: false, lamp: "us", bank: "#cfc6b4", trimC: 0xe8e2d6 },
};

function facadeBank(L, variant) {
  const g = G();
  const stone = mat(new THREE.Color(L.bank).getHex(), 0.8);
  const body = box(9, 6.5, 6, stone); body.position.set(0, 3.25, -3.0); g.add(body);
  const base = box(9.4, 0.5, 0.8, stone); base.position.set(0, 0.25, 0.4); g.add(base);
  for (let i = 0; i < 3; i++) { const step = box(4 - i * 0.3, 0.16, 0.5, stone); step.position.set(0, 0.08 + i * 0.16, 1.2 - i * 0.35); g.add(step); }
  const colM = mat(0xf0ece2, 0.6);
  for (const x of [-3.4, -1.8, 1.8, 3.4]) { const c = cyl(0.28, 0.32, 4.6, colM, 20); c.position.set(x, 2.8, 0.45); g.add(c); }
  const pedi = box(9.2, 0.9, 1.2, colM); pedi.position.set(0, 5.5, 0.4); g.add(pedi);
  const sign = mesh(new THREE.PlaneGeometry(4.6, 0.62), new THREE.MeshStandardMaterial({ map: C.textTex("BANK", { w: 1024, h: 140, size: 120, font: "Oswald", weight: "700", color: "#1d2a3a", spacing: 40, bg: "#f0ece2" }), roughness: 0.6 }), false, false);
  sign.position.set(0, 5.5, 1.01); g.add(sign);
  const door = box(1.7, 2.6, 0.08, mat(0x1d2a33, 0.15, 0.4, { emissive: 0x2a3540, emissiveIntensity: 0.3 })); door.position.set(0, 1.78, 0.04); g.add(door);
  const frame = box(1.9, 2.8, 0.06, mat(0xb8a160, 0.3, 0.8)); frame.position.set(0, 1.8, 0.0); g.add(frame);
  for (const x of [-3.4 + 0.8, 2.6]) { const w = box(1.4, 1.9, 0.06, mat(0x22303a, 0.1, 0.5, { emissive: 0xffd9a0, emissiveIntensity: 0.25 })); w.position.set(x, 2.3, 0.02); g.add(w); }
  return g;
}
function building(w, h, d, color, seed, lit = 0.2) {
  const g = G();
  const tex = C.windowsTex(Math.max(2, Math.round(w / 1.6)), Math.max(2, Math.round(h / 2.4)), color, "#2a3440", lit, seed);
  const m = mat(0xffffff, 0.85, 0, { map: tex });
  const b = box(w, h, d, [m, m, mat(0x3a3a3a, 0.9), m, m, m]); b.position.y = h / 2; g.add(b);
  b.material = [m, m, mat(0x3a3a3a, 0.9), m, m, m];
  const cornice = box(w + 0.3, 0.3, d + 0.3, mat(0x6b6b66, 0.7)); cornice.position.y = h + 0.15; g.add(cornice);
  return g;
}

export function buildTown(variant = "fairfield") {
  const L = LOOKS[variant] || LOOKS.fairfield;
  const st = new Stage("town", variant);
  const s = st.scene;
  const night = { v: false };
  const sky = C.skyDome(L.sky[0], L.sky[1], 160); s.add(sky);
  s.fog = new THREE.Fog(new THREE.Color(L.sky[1]).getHex(), 30, 110);
  // ground: sidewalk / road / far sidewalk
  const swTex = C.canvasTex(512, 512, (c, w, h) => { C.noiseFill(c, w, h, L.ground, 0.1, 3, 2); c.strokeStyle = "rgba(0,0,0,0.18)"; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 128); c.lineTo(w, i * 128); c.stroke(); } }, { repeat: [30, 2] });
  const sw = mesh(new THREE.PlaneGeometry(120, 8), mat(0xffffff, 0.85, 0, { map: swTex }), false, true); sw.rotation.x = -Math.PI / 2; sw.position.set(0, 0.0, 4); s.add(sw);
  const roadTex = C.canvasTex(1024, 256, (c, w, h) => { C.noiseFill(c, w, h, "#3b3d40", 0.12, 9, 2); c.fillStyle = "#e8c547"; for (let x = 0; x < w; x += 128) c.fillRect(x, h / 2 - 4, 70, 8); }, { repeat: [12, 1] });
  const road = mesh(new THREE.PlaneGeometry(120, 9), mat(0xffffff, 0.75, 0, { map: roadTex }), false, true); road.rotation.x = -Math.PI / 2; road.position.set(0, -0.02, 12.5); s.add(road);
  const curb = box(120, 0.15, 0.25, mat(0x9a9a96, 0.8)); curb.position.set(0, 0.05, 8.0); s.add(curb);
  const sw2 = mesh(new THREE.PlaneGeometry(120, 8), mat(0xffffff, 0.85, 0, { map: swTex }), false, true); sw2.rotation.x = -Math.PI / 2; sw2.position.set(0, 0.0, 21); s.add(sw2);
  if (L.snow) {
    const snowM = mat(0xf4f7fb, 0.9);
    const r = C.rng(4);
    for (let i = 0; i < 26; i++) { const p = sph(0.6 + r() * 0.8, snowM, 12, 8); p.scale.y = 0.18; p.position.set((r() - 0.5) * 50, 0.02, 1 + r() * 6.5); if (Math.abs(p.position.x) < 3 && p.position.z < 4) p.position.x += 6; s.add(p); }
    const sb = box(120, 0.25, 0.6, snowM); sb.position.set(0, 0.12, 7.6); s.add(sb);
  }
  // bank + neighbours (back row), shops across the road (front row, mostly off camera)
  const bank = facadeBank(L, variant); s.add(bank);
  const r = C.rng(variant.length * 7);
  let x = 4.6;
  for (let i = 0; i < 6; i++) { const w = 5 + r() * 3, h = 7 + r() * 7; const b = building(w, h, 8, L.walls[i % 4], i + 3); b.position.set(x + w / 2, 0, -4); s.add(b); x += w + 0.1; }
  x = -4.6;
  for (let i = 0; i < 6; i++) { const w = 5 + r() * 3, h = 7 + r() * 7; const b = building(w, h, 8, L.walls[(i + 2) % 4], i + 13); b.position.set(x - w / 2, 0, -4); s.add(b); x -= w + 0.1; }
  x = -40;
  const plaza = G(); s.add(plaza);
  for (let i = 0; i < 12; i++) { const w = 6 + r() * 2, h = variant === "norwalk" ? 4.5 : 8 + r() * 8; const b = building(w, h, 8, L.walls[(i + 1) % 4], i + 30, 0.3); b.position.set(x + w / 2, 0, 29); b.rotation.y = Math.PI; plaza.add(b); x += w + 0.4; }
  if (variant === "norwalk") {
    const awn = box(60, 0.15, 1.6, mat(0x2f5e3a, 0.6)); awn.position.set(-10, 3.3, 24.4); s.add(awn);
    const ps = mesh(new THREE.PlaneGeometry(6, 1.1), new THREE.MeshStandardMaterial({ map: C.textTex("SHOPPING PLAZA", { w: 1024, h: 190, size: 120, font: "Oswald", weight: "700", color: "#fff", bg: "#2f5e3a" }) }), false, false);
    ps.position.set(-3, 4.3, 24.6); ps.rotation.y = Math.PI; s.add(ps);
    const store = mesh(new THREE.PlaneGeometry(3.4, 0.7), new THREE.MeshStandardMaterial({ map: C.textTex("STORE", { w: 512, h: 110, size: 80, font: "Oswald", weight: "700", color: "#222", bg: "#f2e3b5" }) }), false, false);
    store.position.set(6, 3.0, 24.55); store.rotation.y = Math.PI; s.add(store);
  }
  // street furniture
  for (let i = -5; i <= 5; i++) { const l = C.streetLamp(L.lamp); l.position.set(i * 9 + 2.5, 0, 7.4); s.add(l); }
  for (let i = -4; i <= 4; i++) { if (Math.abs(i) <= 1) continue; const t = C.tree(L.bare, i + 9); t.position.set(i * 7.3 - 1, 0, 6.6); s.add(t); }
  if (L.lamp === "us") { const h = C.hydrant(); h.position.set(-5.5, 0, 7.2); s.add(h); }
  if (variant === "london") { const pb = C.phoneBox(); pb.position.set(-11.5, 0, 6.9); s.add(pb); }
  const benchO = C.bench(); benchO.position.set(6.5, 0, 6.8); benchO.rotation.y = Math.PI; s.add(benchO);
  // parked cars along the far curb
  const carCols = [0x6d7b8a, 0x8a2f2f, 0x2f4a6d, 0xb8b8b0, 0x2d2d30];
  for (let i = 0; i < 5; i++) { const c = C.makeCar("sedan", carCols[i]); c.position.set(-22 + i * 11 + (i > 1 ? 9 : 0), 0, 16.2); c.rotation.y = Math.PI / 2; s.add(c); }
  // vehicles for this set
  const taxi = C.makeCar("taxi"); s.add(taxi); taxi.visible = false;
  const police = [C.makeCar("police"), C.makeCar("police")];
  police.forEach((p, i) => { C.addPoliceLights(p); s.add(p); p.position.set(3 + i * 5.2, 0, 10.6); p.rotation.y = Math.PI / 2 + (i ? 0.25 : -0.15); });
  const bike = C.bicycle(); s.add(bike); bike.visible = false;
  // a piece of paper on the sidewalk (Chicago)
  const paper = mesh(new THREE.PlaneGeometry(0.2, 0.26), mat(0xf3efe4, 0.9, 0, { side: THREE.DoubleSide })); paper.position.set(0.25, 0.012, 3.25); s.add(paper);
  // red dye smoke from the taxi
  const smoke = C.puffCloud(40, 0xd0141e, 4); s.add(smoke);
  // lights
  const hemi = new THREE.HemisphereLight(L.sky[0], 0x55524c, 1.0); s.add(hemi);
  const sun = C.sunLight(L.sun, L.sunI, [-14, 24, 22], 26, 2048); s.add(sun, sun.target);
  sun.target.position.set(0, 0, 6);
  st.spots = {
    street_l: { x: -10, z: 4.6 }, street_l2: { x: -10.8, z: 5.4 }, sidewalk: { x: -0.5, z: 3.3, h: Math.PI }, sidewalk2: { x: 0.4, z: 3.8, h: Math.PI },
    door: { x: -0.35, z: 1.25, h: Math.PI }, door2: { x: 0.45, z: 1.55, h: Math.PI }, street_r: { x: 12, z: 4.6 },
    police_a: { x: 3.0, z: 7.2, h: 0.3 }, police_b: { x: 4.2, z: 7.3, h: 0.1 }, police_o: { x: 3.6, z: 8.4, h: Math.PI },
    curb_far: { x: -4.5, z: 5.5 }, taxi_door: { x: -2.4, z: 7.6 }, bank_door: { x: 0, z: 1.4 }, taxi_door2: { x: 0.9, z: 7.6 },
    plaza_curb: { x: 2.0, z: 18.0, h: 0.4 }, ped_a: { x: -4, z: 20.0 }, ped_b: { x: 6, z: 20.0 },
    store_door: { x: 6.0, z: 22.6, h: Math.PI + 0.3 }, store_off: { x: 6.9, z: 21.8, h: -2.2 }, taxi_side: { x: -2.3, z: 7.3, h: Math.PI - 0.3 },
  };
  st.cams = {
    est: { pos: [-7, 7.5, 20], look: [0, 2.8, 0], fov: 40, ap: 0.03 },
    street: { pos: [-6.5, 1.5, 9.2], look: [-3, 1.3, 4.2], fov: 36, ap: 0.08, follow: true },
    bank: { pos: [0.6, 1.9, 10.5], look: [0, 2.9, 0], fov: 36, ap: 0.05 },
    door: { pos: [2.6, 1.55, 6.2], look: [-0.2, 1.3, 2.2], fov: 34, ap: 0.12, follow: true },
    parking: { pos: [9.5, 2.0, 13.5], look: [4.5, 1.1, 9.5], fov: 34, ap: 0.08 },
    police: { pos: [7.5, 1.6, 12.6], look: [3.6, 1.25, 7.6], fov: 34, ap: 0.12 },
    police_cu: { pos: [5.0, 1.62, 9.6], look: [3.5, 1.5, 7.3], fov: 32, ap: 0.3 },
    police_lights: { pos: [5.8, 1.55, 12.6], look: [3.0, 1.45, 10.6], fov: 30, ap: 0.5 },
    sidewalk_low: { pos: [0.9, 0.28, 4.55], look: [0.25, 0.05, 3.25], fov: 32, ap: 0.6 },
    street_empty: { pos: [3, 1.6, 11], look: [-6, 1.6, 5], fov: 36, ap: 0.05 },
    follow: { vehicle: true, pos: [-3.5, 2.0, -7.5], look: [0, 1.0, 1.5], fov: 38, ap: 0.08 },
    low_road: { vehicle: true, pos: [3.5, 0.5, 6.0], look: [0, 0.9, 0], fov: 40, ap: 0.08 },
    curb: { pos: [-6.5, 1.6, 10.5], look: [-3, 1.2, 7.6], fov: 34, ap: 0.1 },
    side_stop: { pos: [5, 1.6, 6.5], look: [1.5, 1.0, 11.5], fov: 36, ap: 0.08 },
    plaza: { pos: [-1.5, 1.6, 13.0], look: [2.0, 1.3, 18.0], fov: 34, ap: 0.15 },
    plaza_wide: { pos: [-5, 2.6, 11.5], look: [1.5, 1.2, 19.5], fov: 38, ap: 0.06 },
    store: { pos: [2.0, 1.8, 16.0], look: [6.0, 1.6, 23.5], fov: 36, ap: 0.08 },
    store_cu: { pos: [4.6, 1.6, 19.6], look: [6.2, 1.4, 22.4], fov: 32, ap: 0.25 },
  };
  st.isSubject = (n) => !["officer", "pedestrian"].includes(n);
  st.update = (shot, tau, T) => {
    const p = shot.p || {};
    st.placeCast(shot, tau);
    // taxi behaviour
    taxi.visible = !!p.taxi; smoke.visible = !!p.smoke;
    let tx = -2.5, tz = 9.6, ry = Math.PI / 2, vx = 0;
    if (p.taxi === "drive") { tx = -24 + tau * 8; vx = 8; tz = 10.6; }
    if (p.taxi === "parked") { tx = -1.2; tz = 9.4; }
    if (p.taxi === "parked_bank") { tx = 1.6; tz = 9.4; }
    if (p.taxi === "stop") { const k = Math.min(1, tau / 0.7); tx = -6 + 7 * (1 - Math.pow(1 - k, 2)); tz = 10.6; vx = 7 * (1 - k); taxi.rotation.z = 0; }
    if (p.taxi === "leave") { tx = 1 + Math.max(0, tau - 0.6) * Math.max(0, tau - 0.6) * 4; tz = 10.6; vx = 6; }
    taxi.position.set(tx, 0, tz); taxi.rotation.y = ry;
    taxi.userData.wheels.forEach((w) => (w.rotation.x = -T * vx * 2.8));
    if (p.taxi === "stop") taxi.rotation.x = Math.sin(Math.min(1, tau / 0.7) * Math.PI) * 0.03;
    st.vehiclePos = taxi.position;
    if (p.smoke) { smoke.position.set(tx, 1.2, tz); smoke.userData.update(Math.max(0, tau - 0.1), 2.2, 0.85); }
    // police
    const pol = p.police === "on" || p.police === "hidden";
    police.forEach((c, i) => { c.visible = p.police === "on" || (p.police === "hidden" && i === 0); C.updatePolice(c, T + i * 0.17, p.police === "on"); });
    if (shot.cam && shot.cam.startsWith("store")) { police[0].position.set(3.5, 0, 18.5); police[1].visible = false; } else police[0].position.set(3, 0, 10.6);
    if (p.police === "hidden") police[0].position.set(14, 0, 16.5);
    bike.visible = !!p.bike;
    if (p.bike && st.actors.london) { const a = st.actors.london.root; bike.position.copy(a.position); bike.rotation.y = a.rotation.y; }
    paper.visible = !!p.paper; paper.rotation.set(-Math.PI / 2 + Math.sin(T * 3) * 0.08, 0, Math.sin(T * 1.7) * 0.2); paper.position.y = 0.012 + Math.max(0, Math.sin(T * 2.2)) * 0.02;
    // night variant
    const n = !!p.night;
    if (n !== night.v) {
      night.v = n;
      sky.material.uniforms.top.value.set(n ? 0x070a18 : L.sky[0]); sky.material.uniforms.hz.value.set(n ? 0x1b2238 : L.sky[1]); sky.material.uniforms.bottom.value.set(n ? 0x1b2238 : L.sky[1]);
      s.fog.color.set(n ? 0x0d1020 : L.sky[1]); sun.intensity = n ? 0.15 : L.sunI; hemi.intensity = n ? 0.25 : 1.0;
    }
  };
  return st;
}
export const buildTaxiExt = (v) => buildTown(v || "norwalk");

// ---------------------------------------------------------------- TAXI INTERIOR
export function buildTaxiInt() {
  const st = new Stage("taxi_int");
  const s = st.scene;
  s.background = new THREE.Color(0xbcc8d2);
  s.fog = new THREE.Fog(0xbcc8d2, 6, 30);
  const shell = G(); s.add(shell);
  const trim = mat(0x2a2b2e, 0.7), seatM = mat(0x3b3430, 0.85), dash = mat(0x1f2022, 0.6);
  const floor = box(1.7, 0.05, 3.2, trim); floor.position.set(0, 0.28, -0.3); shell.add(floor);
  const roof = box(1.7, 0.05, 2.6, mat(0x8d8a84, 0.95)); roof.position.set(0, 1.62, -0.4); shell.add(roof);
  const dashB = rbox(1.7, 0.35, 0.5, 0.08, dash); dashB.position.set(0, 0.92, 0.95); shell.add(dashB);
  const wheel = mesh(new THREE.TorusGeometry(0.19, 0.022, 10, 28), mat(0x111, 0.5)); wheel.position.set(-0.4, 1.0, 0.62); wheel.rotation.x = -0.35; shell.add(wheel);
  const meter = rbox(0.15, 0.06, 0.06, 0.015, mat(0x111, 0.4)); meter.position.set(0.18, 1.12, 0.74); shell.add(meter);
  const meterTxt = mesh(new THREE.PlaneGeometry(0.13, 0.04), new THREE.MeshBasicMaterial({ map: C.textTex("$ 4.60", { w: 256, h: 80, size: 60, font: "Oswald", color: "#ff3b2b", bg: "#140404" }) }), false, false);
  meterTxt.position.set(0.18, 1.12, 0.708); meterTxt.rotation.y = Math.PI; shell.add(meterTxt);
  const mirror = rbox(0.24, 0.07, 0.03, 0.02, mat(0x222, 0.3)); mirror.position.set(0, 1.45, 0.78); shell.add(mirror);
  const mglass = mesh(new THREE.PlaneGeometry(0.21, 0.05), mat(0x9fb6c8, 0.05, 0.9)); mglass.position.set(0, 1.45, 0.763); mglass.rotation.y = Math.PI; shell.add(mglass);
  const mkSeat = (x, z, w) => { const g = G(); const b = rbox(w, 0.18, 0.55, 0.06, seatM); b.position.set(0, 0.56, 0); g.add(b); const bk = rbox(w, z > 0 ? 0.5 : 0.65, 0.16, 0.06, seatM); bk.position.set(0, z > 0 ? 0.87 : 0.95, -0.3); bk.rotation.x = -0.12; g.add(bk); g.position.set(x, 0, z); shell.add(g); return g; };
  mkSeat(-0.4, 0.28, 0.6); mkSeat(0.4, 0.28, 0.6); mkSeat(0, -0.7, 1.5);
  const partition = mesh(new THREE.PlaneGeometry(1.6, 0.5), mat(0xd0e4ee, 0.05, 0, { transparent: true, opacity: 0.12, side: THREE.DoubleSide }), false, false); partition.position.set(0, 1.25, -0.05); shell.add(partition);
  const doorL = box(0.05, 0.75, 2.6, trim); doorL.position.set(-0.85, 0.65, -0.3); shell.add(doorL);
  const doorR = box(0.05, 0.75, 2.6, trim); doorR.position.set(0.85, 0.65, -0.3); shell.add(doorR);
  for (const z of [0.86, -1.42]) { const p = box(1.7, 0.08, 0.05, trim); p.position.set(0, 1.58, z); shell.add(p); }
  for (const x of [-0.85, 0.85]) for (const z of [0.85, -0.25, -1.4]) { const p = box(0.05, 0.62, 0.06, trim); p.position.set(x, 1.3, z); shell.add(p); }
  // outside world scrolling past
  const outside = G(); s.add(outside);
  const r = C.rng(17);
  const blocks = [];
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1;
    const b = box(2 + r() * 3, 4 + r() * 8, 3 + r() * 4, mat(new THREE.Color().setHSL(0.08 + r() * 0.1, 0.25, 0.45 + r() * 0.2).getHex(), 0.9), false);
    b.position.set(side * (6 + r() * 3), b.geometry.parameters.height / 2, -40 + i * 4); outside.add(b); blocks.push(b);
  }
  const ground = mesh(new THREE.PlaneGeometry(40, 200), mat(0x45474a, 0.9), false, true); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; s.add(ground);
  // red dye cloud
  const dye = C.puffCloud(70, 0xd8101c, 12); dye.position.set(0.35, 0.75, -0.62); s.add(dye);
  const dyeL = new THREE.PointLight(0xff2020, 0, 3); dyeL.position.set(0.3, 1.0, -0.5); s.add(dyeL);
  // lights
  s.add(new THREE.HemisphereLight(0xdfeaff, 0x3a3530, 1.2));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.0); sun.position.set(3, 4, 2); s.add(sun);
  const dome = new THREE.PointLight(0xffd9a8, 1.2, 3); dome.position.set(0, 1.5, -0.3); s.add(dome);
  st.spots = { driver: { x: -0.4, z: 0.32, y: 0.18, h: 0 }, pass: { x: 0.38, z: -0.6, y: 0.18, h: 0 } };
  st.home = { driver: "driver", tolliver: "pass" };
  st.sitting = new Set(["driver", "tolliver"]);
  st.cams = {
    front: { pos: [0.05, 1.42, 1.15], look: [0.05, 1.02, -0.6], fov: 52, ap: 0.12 },
    rear_pass: { pos: [-0.15, 1.52, 0.45], look: [0.38, 1.2, -0.6], fov: 44, ap: 0.35 },
    driver_cu: { pos: [0.3, 1.18, 1.05], look: [-0.4, 1.15, 0.32], fov: 36, ap: 0.35 },
    mirror: { pos: [0.12, 1.4, 1.05], look: [0.2, 1.1, -0.6], fov: 34, ap: 0.25 },
    bag_macro: { pos: [-0.15, 1.52, 0.45], look: [0.38, 1.22, -0.6], fov: 32, ap: 0.6 },
    side: { pos: [1.55, 1.1, -0.4], look: [0, 1.0, -0.2], fov: 44, ap: 0.15, hideDoorR: true },
  };
  st.redWho = "tolliver";
  st.update = (shot, tau, T) => {
    const p = shot.p || {};
    st.placeCast(shot, tau);
    doorR.visible = shot.cam !== "side";
    const moving = p.dye == null || p.dye > -1;
    blocks.forEach((b, i) => { const L = 88; b.position.z = ((-40 + i * 4 + T * (moving ? 9 : 0)) % L + L) % L - 44; });
    shell.position.y = Math.sin(T * 13) * 0.004 + (p.dye != null && tau - p.dye > 0 && tau - p.dye < 0.3 ? Math.sin((tau - p.dye) * 60) * 0.01 : 0);
    // dye: burst time relative to shot start; negative -> it already happened
    if (p.dye != null) {
      const age = tau - p.dye;
      dye.visible = age > 0; dye.userData.update(age, 1.1, 0.9, [-0.95, 0.75, -0.45, 0.85, -0.9, 0.9]);
      dyeL.intensity = age > 0 ? Math.max(0.8, 6 * Math.exp(-age * 2)) : 0;
      const tol = st.actors.tolliver; if (tol && tol.root.visible) setRed(tol, Math.max(p.red || 0, Math.round(Math.min(1, Math.max(0, age / 0.6)) * 8) / 8));
    } else { dye.visible = false; dyeL.intensity = 0; }
  };
  return st;
}

// ---------------------------------------------------------------- SKYLINE
export function buildSkyline(variant = "chicago") {
  const st = new Stage("skyline", variant);
  const s = st.scene;
  const pit = variant === "pittsburgh";
  s.add(C.skyDome(pit ? 0x41557a : 0x2a3a62, pit ? 0xf2b07a : 0xf5a65b, 400, pit ? 0xf7c48d : 0xf7b06a));
  s.fog = new THREE.Fog(pit ? 0xd9a07a : 0xc98a5e, 60, 380);
  const water = mesh(new THREE.PlaneGeometry(800, 400), mat(pit ? 0x2c3a4a : 0x24364d, 0.15, 0.4), false, true); water.rotation.x = -Math.PI / 2; water.position.set(0, 0, 80); s.add(water);
  const land = mesh(new THREE.PlaneGeometry(800, 300), mat(0x1c1f24, 0.9), false, true); land.rotation.x = -Math.PI / 2; land.position.set(0, 0.05, -150); s.add(land);
  const r = C.rng(pit ? 77 : 33);
  for (let i = 0; i < 90; i++) {
    const tall = r() < 0.18;
    const w = 6 + r() * 10, h = tall ? 60 + r() * (pit ? 70 : 140) : 12 + r() * 40, d = 6 + r() * 10;
    const tex = C.windowsTex(Math.round(w / 1.5), Math.round(h / 3), ["#2c313b", "#3a3f48", "#4a4540", "#262a33"][i % 4], "#1b2029", 0.35, i);
    tex.repeat.set(1, 1);
    const b = box(w, h, d, mat(0xffffff, 0.6, 0.2, { map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 }), false);
    b.position.set((r() - 0.5) * 300, h / 2, -40 - r() * 120); s.add(b);
    if (tall && r() < 0.5) { const sp = cyl(0.3, 0.6, 18, mat(0x222, 0.5), 8); sp.position.set(b.position.x, h + 9, b.position.z); s.add(sp); }
  }
  if (pit) { // yellow arch bridges over the river
    for (const bx of [-60, 40]) {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(bx - 40, 4, 10), new THREE.Vector3(bx, 22, 10), new THREE.Vector3(bx + 40, 4, 10)]);
      const arch = mesh(new THREE.TubeGeometry(curve, 40, 0.9, 8), mat(0xf2c12e, 0.4, 0.4), false); s.add(arch);
      const deck = box(84, 1, 6, mat(0xd9ad2a, 0.5, 0.3), false); deck.position.set(bx, 6, 10); s.add(deck);
    }
  }
  s.add(new THREE.HemisphereLight(0xffc48a, 0x1a2030, 0.8));
  const sun = new THREE.DirectionalLight(0xffb070, 2.2); sun.position.set(-50, 30, -80); s.add(sun);
  st.cams = { pan: { pos: [-20, 24, 150], look: [0, 30, -60], fov: 38, ap: 0.0 } };
  st.update = () => {};
  return st;
}
