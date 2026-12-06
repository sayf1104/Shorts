// =====================================================================
//  SETS — environments with their own lighting. One is visible at a time.
//  Each: { group, bg, envIntensity, exposure, update(t) }
// =====================================================================
import { THREE, mat, mesh, sph, rbox, box, cyl, cap, group, canvasTex, tex, rng, sign, clamp } from "./lib.js";
import * as P from "./props.js";

const metal = (c = 0xc9a04a, r = 0.3) => mat(c, { metalness: 0.9, roughness: r });
export function gradientTex(top, bottom, mid) {
  return canvasTex(4, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, top); if (mid) grd.addColorStop(0.55, mid); grd.addColorStop(1, bottom);
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}
function shadowLight(l, size = 2048, ext = 8) {
  l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02;
  if (l.isDirectionalLight) Object.assign(l.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: 40 });
  return l;
}
function floorPlane(w, d, m) { return mesh(new THREE.PlaneGeometry(w, d), m, [0, 0, 0], [1, 1, 1], [-Math.PI / 2, 0, 0], false); }
function wall(w, h, m, pos, rotY = 0) { return mesh(new THREE.PlaneGeometry(w, h), m, pos, [1, 1, 1], [0, rotY, 0], false); }
function pendant(x, y, z, col = 0xffe2b0) {
  return group(mesh(cyl(0.005, 0.005, 1.2, 6), mat(0x222222), [x, y + 0.6, z]),
    mesh(sph(0.16, 20, 14), new THREE.MeshStandardMaterial({ color: 0xfff8e8, emissive: col, emissiveIntensity: 2.2 }), [x, y, z]));
}

// ------------------------------------------------------------------ BANK
export function bank(variant = "us") {
  const uk = variant === "uk";
  const g = new THREE.Group();
  const floorM = new THREE.MeshPhysicalMaterial({ map: uk ? tex.marble("#e6e1d6", "rgba(90,80,70,0.3)", "#2e2a28") : tex.marble(), roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  g.add(floorPlane(24, 18, floorM));
  const upper = uk ? new THREE.MeshStandardMaterial({ map: tex.wallpaper("#24443a", "#2b5045"), roughness: 0.85 }) : mat(0xefe3c8, { roughness: 0.9 });
  const wood = new THREE.MeshStandardMaterial({ map: tex.wood(uk ? "#4a2a1a" : "#7a4a2a", uk ? "#331c10" : "#5e3820"), roughness: 0.5 });
  // walls
  g.add(wall(16, 6, upper, [0, 3, -4.5]));
  g.add(wall(12, 6, upper, [-7, 3, 1], Math.PI / 2));
  g.add(wall(12, 6, upper, [7, 3, 1], -Math.PI / 2));
  g.add(mesh(box(16, 1.2, 0.08), wood, [0, 0.6, -4.45]));
  g.add(mesh(box(16, 0.08, 0.12), metal(0xb08a3a), [0, 1.22, -4.42]));
  g.add(mesh(box(16, 0.4, 0.3), mat(uk ? 0x1d362e : 0xe3d4b2), [0, 5.8, -4.4]));
  // ceiling
  g.add(mesh(new THREE.PlaneGeometry(16, 12), mat(uk ? 0x1d2a26 : 0xf2ead8, { roughness: 1 }), [0, 6, 1], [1, 1, 1], [Math.PI / 2, 0, 0], false));
  // pillars
  for (const x of [-5, 5]) {
    g.add(mesh(cyl(0.38, 0.38, 6, 32), mat(uk ? 0xd8d0c0 : 0xf4ecdc, { roughness: 0.35 }), [x, 3, -3.4]));
    g.add(mesh(rbox(1, 0.3, 1, 0.04), mat(0xd8cdb6), [x, 0.15, -3.4]));
    g.add(mesh(rbox(1, 0.3, 1, 0.04), mat(0xd8cdb6), [x, 5.85, -3.4]));
  }
  // sign + clock
  const s = sign(uk ? "CITY BANK  ·  CHEAPSIDE" : "FIRST COUNTY BANK", { w: 5.2, h: 0.62, bg: uk ? "#14231e" : "#0f2a44", fg: "#e9c56a", px: 170, border: "#b08a3a" });
  s.position.set(0, 4.3, -4.44); g.add(s);
  const clock = group(mesh(cyl(0.42, 0.42, 0.06, 40), mat(0xfaf7ef), [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
    mesh(new THREE.TorusGeometry(0.42, 0.04, 10, 40), metal(0xb08a3a, 0.25)),
    mesh(box(0.03, 0.3, 0.02), mat(0x111111), [0, 0.12, 0.04]), mesh(box(0.03, 0.22, 0.02), mat(0x111111), [0.08, -0.04, 0.05], [1, 1, 1], [0, 0, -2.2]));
  clock.position.set(-3.2, 4.3, -4.4); g.add(clock);
  // vault door
  const vault = group(mesh(cyl(1.3, 1.3, 0.3, 48), metal(0x9aa0a8, 0.35), [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
    mesh(new THREE.TorusGeometry(1.1, 0.06, 10, 40), metal(0x7c838c, 0.3), [0, 0, 0.16]),
    mesh(cyl(0.12, 0.12, 0.3, 20), metal(0xd0d4da, 0.2), [0, 0, 0.25], [1, 1, 1], [Math.PI / 2, 0, 0]));
  for (let k = 0; k < 3; k++) vault.add(mesh(cyl(0.025, 0.025, 0.9, 8), metal(0xd0d4da, 0.2), [0, 0, 0.32], [1, 1, 1], [0, 0, (k * Math.PI) / 3]));
  vault.position.set(3.4, 1.8, -4.3); g.add(vault);
  // counter
  const counter = new THREE.Group(); counter.position.z = -1.3; g.add(counter);
  counter.add(mesh(rbox(9, 1.05, 0.7, 0.03), wood, [0, 0.525, 0]));
  counter.add(mesh(rbox(9.1, 0.06, 0.8, 0.02), new THREE.MeshPhysicalMaterial({ map: tex.marble("#f1ece2"), roughness: 0.15, clearcoat: 1 }), [0, 1.08, 0]));
  for (let k = -4; k <= 4; k++) counter.add(mesh(rbox(0.9, 0.7, 0.02, 0.01), wood, [k * 1.0, 0.5, 0.36]));
  const gl = new THREE.MeshPhysicalMaterial({ color: 0xd8eef5, roughness: 0.02, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
  for (let k = -3; k <= 3; k += 2) counter.add(mesh(new THREE.PlaneGeometry(1.9, 0.85), gl, [k * 1.0, 1.62, 0.12], [1, 1, 1], [0, 0, 0], false));
  for (let k = -4; k <= 4; k += 2) counter.add(mesh(box(0.05, 0.95, 0.05), metal(), [k * 1.0, 1.58, 0.12]));
  counter.add(mesh(box(9.0, 0.05, 0.06), metal(), [0, 2.08, 0.12]));
  // window slots with gap at the teller positions (x = -1 and 1)
  // teller-side back counter
  g.add(mesh(rbox(9, 0.9, 0.5, 0.03), wood, [0, 0.45, -3.6]));
  // stanchions with velvet rope
  for (const x of [-2.2, -0.6, 1.0, 2.6]) g.add(group(mesh(cyl(0.03, 0.03, 0.95, 12), metal(), [x, 0.48, 1.4]), mesh(cyl(0.16, 0.18, 0.04, 20), metal(), [x, 0.02, 1.4]), mesh(sph(0.05, 12, 10), metal(), [x, 0.98, 1.4])));
  const rope = mat(0x8a1020, { roughness: 0.6 });
  for (const x of [-1.4, 0.2, 1.8]) g.add(mesh(new THREE.TorusGeometry(0.8, 0.025, 8, 24, Math.PI), rope, [x, 0.92, 1.4], [1, 0.25, 1], [0, 0, Math.PI]));
  // pendants
  for (const x of [-3.5, 0, 3.5]) for (const z of [-0.2, 2.6]) g.add(pendant(x, 4.6, z));
  // security camera in the corner (used for the CCTV angle)
  const cam = P.securityCam(); cam.group.position.set(5.6, 4.4, -1.0); cam.group.rotation.y = -0.9; cam.group.scale.setScalar(1.5); g.add(cam.group);
  // window with street outside (London: buses pass)
  let bus = null;
  if (uk) {
    const frame = mat(0x14231e);
    g.add(mesh(box(3.2, 0.1, 0.2), frame, [-4.8, 1.4, -4.4])); g.add(mesh(box(3.2, 0.1, 0.2), frame, [-4.8, 3.6, -4.4]));
    for (const x of [-6.35, -4.8, -3.25]) g.add(mesh(box(0.1, 2.3, 0.2), frame, [x, 2.5, -4.4]));
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.1), new THREE.MeshBasicMaterial({ colorWrite: false }));
    hole.position.set(-4.8, 2.5, -4.43); hole.renderOrder = -1; g.add(hole);
    // outside: street + facade, seen through the window (behind the wall, z < -4.5)
    const outside = new THREE.Group(); outside.position.z = -4.5; g.add(outside);
    outside.add(mesh(new THREE.PlaneGeometry(14, 3), mat(0x9fb3c4, { emissive: 0x9fb3c4, emissiveIntensity: 0.6 }), [-4.8, 3.5, -9]));
    outside.add(mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ map: tex.bricks("#b9a88e", "#d8ccb8"), emissive: 0x554433, emissiveIntensity: 0.4 }), [-4.8, 3, -8.5]));
    outside.add(floorPlane(14, 8, mat(0x3a3c40)));
    outside.children[outside.children.length - 1].position.set(-4.8, 0.6, -4.5);
    bus = new THREE.Group();
    const red = new THREE.MeshPhysicalMaterial({ color: 0xc8102e, roughness: 0.35, clearcoat: 1 });
    bus.add(mesh(rbox(5.2, 3.4, 1.6, 0.15), red, [0, 2.4, 0]));
    const win = mat(0x1a242c, { roughness: 0.1, metalness: 0.3 });
    for (const y of [2.0, 3.4]) bus.add(mesh(box(4.6, 0.65, 1.62), win, [0, y, 0]));
    bus.add(mesh(cyl(0.45, 0.45, 1.65, 20), mat(0x111111), [-1.6, 0.85, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
    bus.add(mesh(cyl(0.45, 0.45, 1.65, 20), mat(0x111111), [1.6, 0.85, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
    bus.position.set(-20, 0.2, -10.5); g.add(bus);
    const sunM = new THREE.PointLight(0xdfe8ff, 15, 12, 1.5); sunM.position.set(-4.8, 2.6, -3.6); g.add(sunM);
  }
  // lighting
  g.add(new THREE.HemisphereLight(uk ? 0xdfe8e0 : 0xfff3e0, uk ? 0x2a2a24 : 0x6a5a48, uk ? 0.55 : 0.75));
  const key = shadowLight(new THREE.DirectionalLight(uk ? 0xffe6c4 : 0xfff0d8, uk ? 1.9 : 2.2), 2048, 7);
  key.position.set(3.5, 7, 5); g.add(key, key.target);
  const spotA = new THREE.SpotLight(0xffd8a0, 30, 12, 0.55, 0.5, 1.5); spotA.position.set(-1, 5.6, 1.2); spotA.target.position.set(-1, 1, -1.3); g.add(spotA, spotA.target);
  const spotB = new THREE.SpotLight(0xffd8a0, 30, 12, 0.55, 0.5, 1.5); spotB.position.set(1, 5.6, 1.2); spotB.target.position.set(1, 1, -1.3); g.add(spotB, spotB.target);
  const fill = new THREE.PointLight(uk ? 0x9fc0ff : 0xaac8ff, 6, 14, 1.4); fill.position.set(-3, 2.5, 4); g.add(fill);
  return {
    group: g, cctv: cam, bg: new THREE.Color(uk ? 0x1d2a26 : 0xefe3c8), envIntensity: 0.6, exposure: 1.0,
    update(t) { if (bus) bus.position.x = -22 + ((t * 4.2) % 36); cam.led.material.emissiveIntensity = Math.sin(t * 6) > 0 ? 3 : 0.3; },
  };
}

// ------------------------------------------------------------------ STREET
export function street(variant = "night") {
  const night = variant === "night";
  const g = new THREE.Group();
  const asphalt = new THREE.MeshPhysicalMaterial({ map: tex.asphalt(night ? "#1e2024" : "#3a3c40"), roughness: night ? 0.28 : 0.85, clearcoat: night ? 0.7 : 0, clearcoatRoughness: 0.2 });
  g.add(floorPlane(60, 40, asphalt));
  // lane markings
  for (let x = -28; x < 30; x += 4) g.add(mesh(new THREE.PlaneGeometry(2, 0.14), mat(0xf0e6c0, { roughness: 0.6 }), [x, 0.005, 1.5], [1, 1, 1], [-Math.PI / 2, 0, 0], false));
  // sidewalk + facades
  g.add(mesh(box(60, 0.16, 4), mat(night ? 0x5a5a5e : 0xb8b2a8, { roughness: 0.9 }), [0, 0.08, -5.5]));
  const r = rng(night ? 3 : 4);
  const facadeCols = ["#8a4b3a", "#a8805a", "#6d5a4a", "#9a6a4a", "#7a7a72"];
  for (let k = -5; k <= 5; k++) {
    const w = 5, h = 7 + r() * 5, x = k * 5.2;
    const fm = new THREE.MeshStandardMaterial({ map: tex.bricks(facadeCols[(k + 10) % 5], "#c9b9a8"), roughness: 0.9 });
    g.add(mesh(box(w, h, 1), fm, [x, h / 2, -8]));
    for (let fy = 0; fy < 3; fy++) for (let fx = -1; fx <= 1; fx++) {
      const lit = night ? r() < 0.55 : false;
      const wm = new THREE.MeshStandardMaterial({ color: lit ? 0xffd890 : 0x2a3540, emissive: lit ? 0xffb050 : 0x000000, emissiveIntensity: lit ? 1.4 : 0, roughness: 0.1, metalness: 0.2 });
      g.add(mesh(box(0.9, 1.2, 0.05), wm, [x + fx * 1.4, 2.6 + fy * 2.0, -7.48]));
    }
  }
  // bank facade (center) with sign + glass doors
  const s = sign("FIRST COUNTY BANK", { w: 4.4, h: 0.6, bg: "#0f2a44", fg: "#e9c56a", px: 160, border: "#b08a3a" });
  s.position.set(0, 3.0, -7.45); g.add(s);
  g.add(mesh(box(2.2, 2.3, 0.06), new THREE.MeshStandardMaterial({ color: night ? 0xffe0a8 : 0x5a7080, emissive: night ? 0xffc070 : 0, emissiveIntensity: night ? 0.7 : 0, roughness: 0.05, metalness: 0.4 }), [0, 1.3, -7.47]));
  // street lamps
  const lamps = [];
  for (const x of [-9, 0.5, 10]) {
    g.add(mesh(cyl(0.06, 0.08, 5, 12), mat(0x2a2c30, { metalness: 0.6, roughness: 0.4 }), [x, 2.5, -4.2]));
    g.add(mesh(box(0.1, 0.1, 1.2), mat(0x2a2c30), [x, 5, -3.7]));
    g.add(mesh(sph(0.18, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffc470, emissiveIntensity: night ? 3 : 0.2 }), [x, 4.85, -3.2]));
    if (night) { const l = new THREE.PointLight(0xffb860, 40, 16, 1.6); l.position.set(x, 4.6, -3.2); g.add(l); lamps.push(l); }
  }
  // sky
  const bg = night ? gradientTex("#070b1a", "#2a2f5a", "#141a38") : gradientTex("#5aa6e0", "#eaf2f6", "#a8d0ec");
  if (night) {
    g.add(new THREE.HemisphereLight(0x5060a0, 0x101018, 0.45));
    const moon = shadowLight(new THREE.DirectionalLight(0x8ea0ff, 0.9), 2048, 10); moon.position.set(-6, 10, 6); g.add(moon, moon.target);
  } else {
    g.add(new THREE.HemisphereLight(0xcfe6ff, 0x6a5e50, 1.0));
    const sun = shadowLight(new THREE.DirectionalLight(0xfff1dc, 2.8), 2048, 10); sun.position.set(6, 12, 8); g.add(sun, sun.target);
  }
  return { group: g, bg, envIntensity: night ? 0.35 : 0.8, exposure: night ? 1.15 : 1.0, update() {} };
}

// ------------------------------------------------------------------ HIDEOUT (robbers' kitchen table)
export function hideout() {
  const g = new THREE.Group();
  g.add(floorPlane(12, 12, new THREE.MeshStandardMaterial({ map: tex.wood("#5a3a24", "#40281a"), roughness: 0.6 })));
  const wp = new THREE.MeshStandardMaterial({ map: tex.wallpaper("#4a3f5a", "#54486a"), roughness: 0.9 });
  g.add(wall(12, 4, wp, [0, 2, -3])); g.add(wall(12, 4, wp, [-3.5, 2, 0], Math.PI / 2)); g.add(wall(12, 4, wp, [3.5, 2, 0], -Math.PI / 2));
  // window (night) with blinds
  g.add(mesh(new THREE.PlaneGeometry(1.6, 1.2), mat(0x1a2450, { emissive: 0x18224a, emissiveIntensity: 1 }), [1.6, 2.0, -2.98]));
  for (let k = 0; k < 9; k++) g.add(mesh(box(1.7, 0.03, 0.04), mat(0xd8d0c0), [1.6, 1.45 + k * 0.14, -2.94]));
  const tb = P.table(1.5, 0.9); g.add(tb);
  // the plan: a crude drawing of a bank with a big "$" and "?" (no real instructions)
  const plan = canvasTex(512, 384, (c, w, h) => {
    c.fillStyle = "#1d4f8a"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#cfe3ff"; c.lineWidth = 6;
    c.strokeRect(120, 150, 270, 170); c.beginPath(); c.moveTo(100, 150); c.lineTo(255, 60); c.lineTo(410, 150); c.stroke();
    for (const x of [160, 220, 290, 350]) { c.beginPath(); c.moveTo(x, 170); c.lineTo(x, 300); c.stroke(); }
    c.fillStyle = "#ffd60a"; c.font = "140px Anton"; c.fillText("$", 30, 330); c.fillStyle = "#ff5a5a"; c.fillText("?", 430, 330);
  });
  g.add(mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshStandardMaterial({ map: plan, roughness: 0.8 }), [-0.1, 0.778, 0.02], [1, 1, 1], [-Math.PI / 2, 0, 0.12], false));
  const ph = P.cellphone(); ph.position.set(0.45, 0.785, 0.15); ph.rotation.set(-Math.PI / 2, 0, 0.5); g.add(ph);
  const mug = group(mesh(cyl(0.045, 0.04, 0.1, 20), mat(0xc23a2b)), mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16), mat(0xc23a2b), [0.05, 0, 0]));
  mug.position.set(-0.55, 0.83, -0.2); g.add(mug);
  const lp = P.lamp(0xffc880); lp.position.set(0.55, 0.775, -0.3); lp.rotation.y = -0.6; g.add(lp);
  g.add(new THREE.HemisphereLight(0x8070a0, 0x201810, 0.5));
  const key = shadowLight(new THREE.SpotLight(0xffcf90, 60, 10, 0.8, 0.5, 1.3), 2048); key.position.set(0, 3.6, 1.2); key.target.position.set(0, 0.7, 0); g.add(key, key.target);
  const rim = new THREE.PointLight(0x6080ff, 8, 8, 1.5); rim.position.set(1.6, 2.2, -2.5); g.add(rim);
  return { group: g, bg: new THREE.Color(0x1a1420), envIntensity: 0.3, exposure: 1.05, update() {} };
}

// ------------------------------------------------------------------ OFFICE (investigator)
export function office() {
  const g = new THREE.Group();
  g.add(floorPlane(12, 12, new THREE.MeshStandardMaterial({ map: tex.carpet("#3a3530"), roughness: 1 })));
  const wm = mat(0x6a6250, { roughness: 0.95 });
  g.add(wall(12, 4, wm, [0, 2, -2.5])); g.add(wall(12, 4, wm, [-3, 2, 0], Math.PI / 2));
  // cork board with pinned photos and red string
  const cork = canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = "#b5895a"; c.fillRect(0, 0, w, h);
    const r = rng(8);
    for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(80,50,20,${r() * 0.3})`; c.fillRect(r() * w, r() * h, 3, 3); }
    const pts = [[80, 70], [250, 60], [420, 90], [140, 220], [360, 230]];
    pts.forEach(([x, y]) => { c.fillStyle = "#f4f1e8"; c.fillRect(x - 45, y - 35, 90, 70); c.fillStyle = "#6a7a8a"; c.fillRect(x - 38, y - 28, 76, 50); });
    c.strokeStyle = "#c01818"; c.lineWidth = 3; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineTo(80, 70); c.stroke();
    pts.forEach(([x, y]) => { c.fillStyle = "#d02020"; c.beginPath(); c.arc(x, y - 30, 6, 0, 7); c.fill(); });
  });
  g.add(mesh(new THREE.PlaneGeometry(1.8, 1.12), new THREE.MeshStandardMaterial({ map: cork, roughness: 0.9 }), [0.3, 2.0, -2.48]));
  const desk = P.table(1.8, 0.9, 0.78); g.add(desk);
  const lp = P.lamp(0xffe0a8); lp.position.set(-0.6, 0.805, -0.25); lp.rotation.y = 0.5; g.add(lp);
  // file boxes
  g.add(mesh(rbox(0.4, 0.28, 0.32, 0.02), mat(0xc9b48a), [0.62, 0.95, -0.2]));
  g.add(mesh(rbox(0.4, 0.28, 0.32, 0.02), mat(0xb9a47a), [0.62, 1.23, -0.18], [1, 1, 1], [0, 0.15, 0]));
  // window light shafts (blinds) as soft stripes on the wall
  for (let k = 0; k < 6; k++) g.add(mesh(new THREE.PlaneGeometry(1.4, 0.08), new THREE.MeshBasicMaterial({ color: 0xffe8c0, transparent: true, opacity: 0.12, depthWrite: false }), [-1.4, 2.6 - k * 0.2, -2.47], [1, 1, 1], [0, 0, -0.35], false));
  g.add(new THREE.HemisphereLight(0x8090a0, 0x201a14, 0.35));
  const key = shadowLight(new THREE.SpotLight(0xfff0d0, 40, 9, 0.6, 0.6, 1.4), 2048); key.position.set(1.5, 3.5, 2.5); key.target.position.set(0, 0.8, 0); g.add(key, key.target);
  const cool = new THREE.PointLight(0x5070c0, 6, 8, 1.4); cool.position.set(-2.5, 2.5, 1.5); g.add(cool);
  return { group: g, bg: new THREE.Color(0x141210), envIntensity: 0.25, exposure: 1.05, update() {} };
}

// ------------------------------------------------------------------ LIVING ROOM (evening news)
export function living() {
  const g = new THREE.Group();
  g.add(floorPlane(12, 12, new THREE.MeshStandardMaterial({ map: tex.wood("#6a4a30", "#4a3220"), roughness: 0.55 })));
  g.add(mesh(new THREE.CircleGeometry(1.6, 40), new THREE.MeshStandardMaterial({ map: tex.carpet("#7a3a2a"), roughness: 1 }), [0, 0.005, 0.6], [1, 0.7, 1], [-Math.PI / 2, 0, 0], false));
  const wp = new THREE.MeshStandardMaterial({ map: tex.wallpaper("#5a5040", "#615746"), roughness: 0.9 });
  g.add(wall(12, 4, wp, [0, 2, -2.2])); g.add(wall(12, 4, wp, [-3, 2, 0], Math.PI / 2));
  const stand = group(mesh(rbox(1.1, 0.5, 0.5, 0.03), new THREE.MeshStandardMaterial({ map: tex.wood("#3e2a1a", "#2a1a10") }), [0, 0.25, 0]));
  stand.position.set(0, 0, -1.6); g.add(stand);
  const tv = P.crtTV(); tv.group.position.set(0, 0.5, -1.55); g.add(tv.group);
  const c = P.couch(); c.position.set(0, 0, 1.6); c.rotation.y = Math.PI; g.add(c);
  const lp = P.lamp(0xffb070); lp.position.set(-1.4, 0, -1.6); lp.scale.setScalar(2.2); g.add(lp);
  g.add(new THREE.HemisphereLight(0x6a6080, 0x1a1410, 0.35));
  const tvGlow = new THREE.PointLight(0x9fc4ff, 6, 5, 1.5); tvGlow.position.set(0, 0.85, -1.0); g.add(tvGlow);
  const key = shadowLight(new THREE.SpotLight(0xffc890, 20, 9, 0.8, 0.6, 1.4), 1024); key.position.set(-2, 3, 1); key.target.position.set(0, 0.6, -1.5); g.add(key, key.target);
  return { group: g, tv, bg: new THREE.Color(0x15110e), envIntensity: 0.25, exposure: 1.05, update(t) { tvGlow.intensity = 5 + Math.sin(t * 13) * 0.8 + Math.sin(t * 7.1) * 0.6; } };
}

// ------------------------------------------------------------------ STUDIO (lemon macro, dark void)
export function studio() {
  const g = new THREE.Group();
  g.add(floorPlane(30, 30, new THREE.MeshPhysicalMaterial({ color: 0x0b0b0d, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 })));
  const key = shadowLight(new THREE.SpotLight(0xfff2d0, 80, 8, 0.35, 0.5, 1.3), 2048); key.position.set(0.6, 2.2, 1.2); key.target.position.set(0, 0.05, 0); g.add(key, key.target);
  const rim = new THREE.SpotLight(0xffb040, 60, 8, 0.4, 0.6, 1.3); rim.position.set(-1.2, 0.8, -1.4); rim.target.position.set(0, 0.05, 0); g.add(rim, rim.target);
  g.add(new THREE.HemisphereLight(0x202028, 0x000000, 0.2));
  // drifting haze
  const hm = new THREE.SpriteMaterial({ map: tex.soft(), color: 0xfff0c0, transparent: true, opacity: 0.05, depthWrite: false });
  const haze = [];
  for (let k = 0; k < 14; k++) { const s = new THREE.Sprite(hm); s.scale.setScalar(1.5); g.add(s); haze.push(s); }
  return { group: g, bg: new THREE.Color(0x050506), envIntensity: 0.4, exposure: 1.1,
    update(t) { haze.forEach((s, k) => s.position.set(Math.sin(t * 0.2 + k) * 1.2, 0.3 + (k % 4) * 0.2, -1 + Math.cos(t * 0.15 + k * 2) * 0.8)); } };
}

// ------------------------------------------------------------------ LINEUP
export function lineup() {
  const g = new THREE.Group();
  g.add(floorPlane(20, 12, mat(0x4a4c52, { roughness: 0.7 })));
  const chart = canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = "#c9ccd2"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#2a2c30"; c.fillStyle = "#2a2c30"; c.font = "44px Anton";
    for (let k = 0; k <= 16; k++) {
      const y = h - k * (h / 16);
      c.lineWidth = k % 2 ? 2 : 6; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
      if (k % 2 === 0 && k > 0) { c.fillText(`${k / 2}'`, 20, y + 46); c.fillText(`${k / 2}'`, w - 70, y + 46); }
    }
  });
  chart.wrapS = THREE.RepeatWrapping; chart.repeat.set(3, 1);
  g.add(wall(12, 2.44 * 1.0 * 1.0 + 0.0, new THREE.MeshStandardMaterial({ map: chart, roughness: 0.8 }), [0, 1.22, -1.0]));
  g.add(wall(12, 3, mat(0x9a9ca2), [0, 3.94, -1.0]));
  g.add(new THREE.HemisphereLight(0xffffff, 0x404048, 0.7));
  const key = shadowLight(new THREE.DirectionalLight(0xfff6e8, 2.4), 2048, 6); key.position.set(0.5, 6, 6); g.add(key, key.target);
  const top = new THREE.SpotLight(0xffffff, 40, 10, 0.9, 0.5, 1.2); top.position.set(0, 4.5, 1.5); top.target.position.set(0, 1, -1); g.add(top, top.target);
  return { group: g, bg: new THREE.Color(0x1a1b1f), envIntensity: 0.5, exposure: 1.0, update() {} };
}

// ------------------------------------------------------------------ DARK (hook / loop backdrop)
export function dark() {
  const g = new THREE.Group();
  const bokeh = new THREE.Group(); g.add(bokeh);
  const r = rng(31);
  const cols = [0xff2a2a, 0x2a50ff, 0xffb040, 0xffffff];
  for (let k = 0; k < 26; k++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.soft(), color: cols[k % 4], transparent: true, opacity: 0.25 + r() * 0.35, depthWrite: false }));
    s.position.set((r() - 0.5) * 8, 0.5 + r() * 3.5, -4 - r() * 4); s.scale.setScalar(0.4 + r() * 0.9); bokeh.add(s);
  }
  g.add(new THREE.HemisphereLight(0x405080, 0x080808, 0.35));
  const key = new THREE.SpotLight(0xfff0e0, 30, 6, 0.5, 0.6, 1.2); key.position.set(0.8, 2.4, 2.2); key.target.position.set(0, 1.6, 0); g.add(key, key.target);
  const red = new THREE.PointLight(0xff1a2a, 0, 6, 1.4); red.position.set(-1.4, 1.9, -0.4); g.add(red);
  const blue = new THREE.PointLight(0x2a4cff, 0, 6, 1.4); blue.position.set(1.4, 1.9, -0.4); g.add(blue);
  return { group: g, bg: gradientTex("#05060c", "#1a1626", "#0b0c16"), envIntensity: 0.3, exposure: 1.1,
    update(t) { red.intensity = 7 * (Math.sin(t * 9) > 0 ? 1 : 0.15); blue.intensity = 7 * (Math.sin(t * 9) > 0 ? 0.15 : 1); bokeh.position.x = Math.sin(t * 0.3) * 0.2; } };
}
