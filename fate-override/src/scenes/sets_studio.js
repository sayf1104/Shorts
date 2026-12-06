// Studio-style sets: lemon macro, spotlight void, CCTV close-up, countdown monoliths,
// explainer (Dunning-Kruger bars), science (light rays), money teaser, end screen.
import * as THREE from "three";
import { Stage } from "./stage.js";
import * as C from "./common.js";
import { createHuman } from "../components/rig.js";
import { animate } from "../components/actions.js";
import { CHARACTERS } from "../components/characters.js";

const { G, mat, mesh, box, rbox, cyl, sph } = C;

function darkFloor(color = 0x0d0e11, rough = 0.32, size = 60) {
  const f = mesh(new THREE.PlaneGeometry(size, size), mat(color, rough, 0.05), false, true);
  f.rotation.x = -Math.PI / 2; return f;
}
function bokehField(n, z0, z1, colors, seed = 4, spread = 6, y0 = 0.2, y1 = 3) {
  const g = G(); const r = C.rng(seed);
  for (let i = 0; i < n; i++) {
    const c = colors[i % colors.length];
    const s = sph(0.03 + r() * 0.06, mat(c, 0.5, 0, { emissive: c, emissiveIntensity: 1.6 + r() * 2 }), 8, 6);
    s.castShadow = false;
    s.position.set((r() - 0.5) * spread * 2, y0 + r() * (y1 - y0), z0 + r() * (z1 - z0));
    g.add(s);
  }
  return g;
}

// ---------------------------------------------------------------- lemon
function lemonGeometry() {
  const g = new THREE.SphereGeometry(0.1, 64, 48);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    // elongate on x, pointed nubs at both ends, pitted peel
    const ax = Math.abs(n.x);
    let s = 1 + 0.22 * Math.pow(ax, 6);
    s += 0.012 * Math.sin(n.y * 90) * Math.sin(n.z * 87) * Math.sin(n.x * 70);
    v.set(n.x * 0.125 * s, n.y * 0.088 * s, n.z * 0.088 * s);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
function lemonHalf() {
  const g = G();
  const peel = mat(0xf2c81c, 0.38);
  const shell = mesh(new THREE.SphereGeometry(0.09, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), peel);
  shell.scale.set(1, 1.3, 1); shell.rotation.x = -Math.PI / 2; g.add(shell);
  const faceTex = C.canvasTex(512, 512, (c, w) => {
    c.fillStyle = "#f6f0c8"; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill();
    c.fillStyle = "#f7d84a"; c.beginPath(); c.arc(256, 256, 226, 0, 7); c.fill();
    for (let i = 0; i < 10; i++) {
      const a0 = (i / 10) * Math.PI * 2 + 0.05, a1 = ((i + 1) / 10) * Math.PI * 2 - 0.05;
      const gr = c.createRadialGradient(256, 256, 20, 256, 256, 215);
      gr.addColorStop(0, "#fff3a0"); gr.addColorStop(1, "#f2c21a");
      c.fillStyle = gr; c.beginPath(); c.moveTo(256 + Math.cos((a0 + a1) / 2) * 18, 256 + Math.sin((a0 + a1) / 2) * 18);
      c.arc(256, 256, 212, a0, a1); c.closePath(); c.fill();
    }
    c.fillStyle = "#fffbe0"; c.beginPath(); c.arc(256, 256, 16, 0, 7); c.fill();
  });
  const face = mesh(new THREE.CircleGeometry(0.09, 48), mat(0xffffff, 0.15, 0, { map: faceTex }));
  face.scale.set(1, 1, 1); g.add(face); face.position.z = 0.001;
  return g;
}

export function buildVoidLemon() {
  const st = new Stage("void_lemon");
  const s = st.scene;
  s.background = new THREE.Color(0x050507);
  s.fog = new THREE.FogExp2(0x050507, 0.12);
  const floor = darkFloor(0x09090b, 0.18); s.add(floor);
  const lemon = mesh(lemonGeometry(), mat(0xf4c518, 0.36)); lemon.position.set(0, 0.088, 0); lemon.rotation.y = 0.5; s.add(lemon);
  const leaf = mesh(new THREE.SphereGeometry(0.05, 16, 8), mat(0x3f6b2a, 0.5)); leaf.scale.set(1, 0.12, 0.45); leaf.position.set(-0.14, 0.13, -0.02); leaf.rotation.z = 0.5; s.add(leaf);
  const half = lemonHalf(); half.position.set(0.24, 0.09, 0.06); half.rotation.set(0, -0.5, 0); s.add(half); half.visible = false;
  const half2 = lemonHalf(); half2.position.set(0.12, 0.065, 0.14); half2.rotation.set(-1.2, 0.3, 0); s.add(half2); half2.visible = false;
  s.add(bokehField(40, -6, -2.5, [0xffb347, 0x6fb7ff, 0xffd27a], 3, 3, 0.1, 1.6));
  const key = C.keyLight(0xffd59a, 60, [-0.8, 1.6, 0.6], [0, 0.05, 0], 0.4, true, 1024); s.add(key, key.target);
  const rim = C.keyLight(0x6aa8ff, 40, [0.6, 0.6, -1.0], [0, 0.08, 0], 0.5, false); s.add(rim, rim.target);
  s.add(new THREE.AmbientLight(0x202530, 0.6));
  // juice drops
  const drops = [];
  for (let i = 0; i < 6; i++) { const d = sph(0.004, mat(0xfff2a0, 0.05, 0, { transparent: true, opacity: 0.85 }), 10, 8); s.add(d); drops.push(d); }
  const ring = mesh(new THREE.RingGeometry(0.01, 0.014, 32), new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.6 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.001; s.add(ring);
  st.cams = {
    macro: { pos: [0.24, 0.1, 0.34], look: [0, 0.07, 0], fov: 30, ap: 0.6 },
    top: { pos: [0.02, 0.8, 0.3], look: [0, 0.03, 0], fov: 32, ap: 0.25 },
    wide: { pos: [0.0, 0.32, 1.25], look: [0.05, 0.1, 0], fov: 30, ap: 0.25 },
    slice: { pos: [0.28, 0.17, 0.42], look: [0.16, 0.07, 0.06], fov: 30, ap: 0.6 },
    end: { pos: [-0.9, 0.35, 1.3], look: [-0.4, 0.1, 0], fov: 30, ap: 0.3 },
  };
  st.update = (shot, tau) => {
    const p = shot.p || {};
    half.visible = half2.visible = !!p.cut; lemon.visible = !p.cut;
    lemon.rotation.y = 0.5 + tau * 0.05;
    const src = p.cut ? half.position : new THREE.Vector3(0.16, 0.16, -0.06);
    drops.forEach((d, i) => {
      const per = 1.1, ph = ((tau + i * per / drops.length) % per) / per;
      d.visible = !!p.drip;
      d.position.set(src.x + (p.cut ? 0 : 0), src.y + 0.12 - ph * (src.y + 0.12), src.z);
      d.scale.set(1, 1 + ph * 0.8, 1);
    });
    const rp = (tau % 1.1) / 1.1;
    ring.visible = !!p.drip; ring.position.set(src.x, 0.001, src.z); ring.scale.setScalar(1 + rp * 6); ring.material.opacity = 0.6 * (1 - rp);
  };
  return st;
}

// ---------------------------------------------------------------- spotlight void with a character
export function buildVoidFigure() {
  const st = new Stage("void_figure");
  const s = st.scene;
  s.background = new THREE.Color(0x060709);
  s.fog = new THREE.FogExp2(0x060709, 0.07);
  s.add(darkFloor(0x101115, 0.4));
  const spot = C.keyLight(0xffd8a0, 140, [0.3, 6.5, 1.2], [0, 1.0, 0], 0.32, true, 1024); s.add(spot, spot.target);
  const rim = new THREE.DirectionalLight(0x5f9dff, 2.4); rim.position.set(-1.5, 2.5, -4); s.add(rim);
  const fill = new THREE.DirectionalLight(0xffc89a, 0.35); fill.position.set(2, 1.5, 3); s.add(fill);
  s.add(new THREE.AmbientLight(0x1a2030, 0.5));
  const cone = C.lightCone(1.25, 6.4, 0xffd59a, 0.045); cone.position.set(0.3, 6.5, 1.2); cone.lookAt(0, 0, 0); cone.rotateX(-Math.PI / 2); s.add(cone);
  const pool = mesh(new THREE.CircleGeometry(1.3, 48), new THREE.MeshBasicMaterial({ color: 0xffcf8a, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false }), false, false);
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.002; s.add(pool);
  const dustP = C.dust(260, [-1.4, 0, -1.2, 1.4, 4.5, 1.6], 0xffe2b0, 0.025, 0.55); s.add(dustP);
  // prison bars (foreground, for "sent to prison" beats)
  const bars = G(); const bm = mat(0x1b1c20, 0.35, 0.8);
  for (let i = -6; i <= 6; i++) { const b = cyl(0.035, 0.035, 5, bm, 10); b.position.set(i * 0.32, 2.2, 1.6); bars.add(b); }
  const hb = box(4.2, 0.06, 0.06, bm); hb.position.set(0, 0.6, 1.6); bars.add(hb); const hb2 = hb.clone(); hb2.position.y = 3.2; bars.add(hb2);
  s.add(bars);
  // floating red-stained bills
  const cash = G(); const r = C.rng(8);
  const billTex = C.canvasTex(256, 110, (c, w, h) => { c.fillStyle = "#c8d6b8"; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(190,20,30,0.75)"; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(r() * w, r() * h, 6 + r() * 20, 0, 7); c.fill(); } c.strokeStyle = "#4b6a43"; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); });
  for (let i = 0; i < 18; i++) { const b = mesh(new THREE.PlaneGeometry(0.3, 0.13), mat(0xffffff, 0.8, 0, { map: billTex, side: THREE.DoubleSide })); b.position.set((r() - 0.5) * 2.4, 0.4 + r() * 2.2, (r() - 0.5) * 1.6); b.userData.ph = r() * 6; cash.add(b); }
  s.add(cash);
  // police line-up wall
  const wall = G(); s.add(wall);
  const wallTex = C.canvasTex(2048, 512, (c, w, h) => {
    c.fillStyle = "#1c1f25"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(255,255,255,0.35)"; c.fillStyle = "rgba(255,255,255,0.55)"; c.font = "28px Oswald";
    for (let i = 0; i <= 8; i++) { const y = h - (i / 8) * h; c.lineWidth = i % 2 ? 1.5 : 3; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); c.fillText(`${4 + i * 0.5}'`.replace(".5'", "'6\""), 10, y - 6); }
    c.font = "bold 80px Anton"; c.fillStyle = "rgba(255,214,10,0.9)";
    ["5", "4", "3", "2", "1"].forEach((n, k) => c.fillText(n, 150 + k * 395, 90));
  });
  const wallM = mesh(new THREE.PlaneGeometry(9, 2.25), mat(0xffffff, 0.85, 0, { map: wallTex }), false, true);
  wallM.position.set(0, 1.125, -1.0); wall.add(wallM);
  // security camera on a wall bracket (thumbnail / CCTV beats)
  const scam = C.securityCam(); scam.scale.setScalar(1.6); scam.position.set(-0.75, 2.25, -0.6); scam.rotation.set(0.35, 0.55, 0); s.add(scam);
  const scamLed = new THREE.PointLight(0xff2020, 0.6, 1.2); scamLed.position.set(-0.6, 2.2, -0.3); s.add(scamLed);
  st.cams = {
    wide: { pos: [0, 1.45, 5.6], look: [0, 1.15, 0], fov: 32, ap: 0.15 },
    ms: { pos: [0.15, 1.5, 2.7], look: [0, 1.38, 0], fov: 30, ap: 0.25 },
    cu: { pos: [0.06, 1.66, 1.05], look: [0, 1.64, 0], fov: 28, ap: 0.4 },
    back: { pos: [0.55, 1.75, -2.6], look: [0, 1.45, 0.5], fov: 34, ap: 0.2 },
    low: { pos: [0.55, 0.55, 2.2], look: [0, 1.45, 0], fov: 38, ap: 0.2 },
    lineup: { pos: [-3.2, 1.5, 3.3], look: [-3.2, 1.25, 0], fov: 30, ap: 0.15 },
    lineup_wide: { pos: [0, 1.5, 7.6], look: [0, 1.2, 0], fov: 32, ap: 0.1 },
  };
  const LINE = ["fair_a", "infante", "tolliver", "london", "wheeler"];
  st.update = (shot, tau, T) => {
    const p = shot.p || {};
    const cast = { ...(shot.cast || {}) };
    const lineup = "lineup" in cast;
    wall.visible = lineup;
    if (lineup) {
      const cue = cast.lineup; delete cast.lineup;
      LINE.forEach((n, k) => { cast[n] = cue; });
      st.spotFor = (n) => null;
    }
    st.placeCast({ ...shot, cast }, tau);
    if (lineup) LINE.forEach((n, k) => { const h = st.actors[n]; h.root.position.set(-3.2 + k * 1.6, 0, -0.3); h.root.rotation.y = 0; });
    spot.angle = lineup ? 0.75 : 0.32;
    cone.visible = pool.visible = !lineup;
    bars.visible = !!p.bars;
    scam.visible = scamLed.visible = !!p.cctv;
    cash.visible = !!p.cash;
    cash.children.forEach((b) => { b.rotation.set(Math.sin(T + b.userData.ph) * 0.8, T * 0.6 + b.userData.ph, 0.3); b.position.y += Math.sin(T * 2 + b.userData.ph) * 0.0006; });
    dustP.userData.update(T);
  };
  return st;
}

// ---------------------------------------------------------------- CCTV close-up
export function buildCCTV() {
  const st = new Stage("cctv");
  const s = st.scene;
  s.background = new THREE.Color(0x0b0d10);
  s.fog = new THREE.FogExp2(0x0b0d10, 0.09);
  const wallTex = C.canvasTex(512, 512, (c, w, h) => C.noiseFill(c, w, h, "#4a4d52", 0.18, 11, 2), { repeat: [3, 3] });
  const wall = mesh(new THREE.PlaneGeometry(14, 8), mat(0xffffff, 0.92, 0, { map: wallTex }), false, true); wall.position.set(0, 2.5, -0.42); s.add(wall);
  const ceil = mesh(new THREE.PlaneGeometry(14, 10), mat(0x2d2f33, 0.9), false, true); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.2; s.add(ceil);
  for (let i = 0; i < 6; i++) { const l = box(1.2, 0.03, 0.3, mat(0xffffff, 0.3, 0, { emissive: 0xdfeaff, emissiveIntensity: 2 }), false); l.position.set(-3 + i * 1.6, 3.18, 1.5 + (i % 2) * 2.5); s.add(l); }
  const cam = C.securityCam(); cam.position.set(0, 2.55, 0); s.add(cam);
  const key = C.keyLight(0xcfe2ff, 30, [1.5, 3.1, 2.0], [0, 2.5, 0], 0.5, true, 1024); s.add(key, key.target);
  const warm = new THREE.PointLight(0xffb070, 4, 6); warm.position.set(-1.2, 2.0, 1.2); s.add(warm);
  s.add(new THREE.AmbientLight(0x30343c, 0.8));
  st.cams = {
    cu: { pos: [0.32, 2.47, 0.95], look: [0, 2.55, 0.1], fov: 30, ap: 0.45 },
    side: { pos: [1.15, 2.3, 0.75], look: [0, 2.55, 0.05], fov: 32, ap: 0.3 },
    pov: { feed: true },
  };
  st.update = (shot, tau, T) => {
    const head = cam.userData.head;
    head.rotation.y = Math.sin(T * 0.35) * 0.35; head.rotation.x = 0.25 + Math.sin(T * 0.2) * 0.04;
    cam.userData.led.material.emissiveIntensity = (T % 1.2) < 0.6 ? 3 : 0.2;
  };
  return st;
}

// ---------------------------------------------------------------- countdown monoliths
export function buildCountdown() {
  const st = new Stage("countdown");
  const s = st.scene;
  s.background = new THREE.Color(0x07080a);
  s.fog = new THREE.FogExp2(0x07080a, 0.06);
  s.add(darkFloor(0x0c0d10, 0.22));
  s.add(new THREE.AmbientLight(0x1c2230, 0.6));
  const monos = [];
  for (let n = 5; n >= 1; n--) {
    const x = (3 - n) * 1.9;
    const g = G(); g.position.set(x, 0, 0); s.add(g);
    const slab = rbox(1.3, 3.2, 0.5, 0.06, mat(0x17191d, 0.5, 0.2)); slab.position.y = 1.6; g.add(slab);
    const mk = (on) => C.textTex(String(n), { w: 512, h: 1024, size: 760, font: "Anton", color: on ? "#FFD60A" : "#3a3d44", dy: 30 });
    const texOn = mk(true), texOff = mk(false);
    const face = mesh(new THREE.PlaneGeometry(1.1, 2.2), new THREE.MeshStandardMaterial({ map: texOff, transparent: true, emissive: 0xffffff, emissiveMap: texOff, emissiveIntensity: 0.0, roughness: 0.5 }), false, false);
    face.position.set(0, 1.7, 0.252); g.add(face);
    const hash = C.textTex("#", { w: 256, h: 256, size: 200, font: "Anton", color: "#FFD60A" });
    const light = C.keyLight(0xffd27a, 0, [x, 5.5, 2.2], [x, 1.4, 0], 0.32, n === 3, 1024); s.add(light, light.target);
    const cone = C.lightCone(1.1, 5.6, 0xffd27a, 0.0); cone.position.set(x, 5.5, 2.2); cone.lookAt(x, 0, 0); cone.rotateX(-Math.PI / 2); s.add(cone);
    monos.push({ n, x, g, face, texOn, texOff, light, cone });
  }
  s.add(C.dust(300, [-6, 0, -1, 6, 5, 3], 0xffe2b0, 0.03, 0.5));
  const dustP = s.children[s.children.length - 1];
  st.cams = {
    row: { pos: [-1.0, 1.7, 9.2], look: [0, 1.6, 0], fov: 34, ap: 0.12 },
    row_low: { pos: [0.6, 0.45, 6.5], look: [0, 1.9, 0], fov: 38, ap: 0.15 },
    num: { pos: [0.5, 1.75, 3.4], look: [0, 1.7, 0], fov: 30, ap: 0.35, relN: true },
  };
  st.update = (shot, tau, T) => {
    const p = shot.p || {};
    const lit = p.lit || (p.n ? [p.n] : []);
    for (const m of monos) {
      const on = lit.includes(m.n);
      const k = on ? Math.min(1, tau / 0.25) : 0;
      m.face.material.map = on ? m.texOn : m.texOff; m.face.material.emissiveMap = m.face.material.map;
      m.face.material.emissiveIntensity = on ? 0.9 * k : 0.05;
      m.light.intensity = on ? 90 * k : (p.n === 0 && !p.lit ? 12 : 4);
      m.cone.material.opacity = on ? 0.05 * k : 0.012;
    }
    if (p.n) { const x = (3 - p.n) * 1.9; st.camOffset = [x, 0, 0]; } else st.camOffset = [0, 0, 0];
    dustP.userData.update(T);
  };
  return st;
}

// ---------------------------------------------------------------- explainer: Dunning-Kruger bars / expected bag
export function buildExplainer() {
  const st = new Stage("explainer");
  const s = st.scene;
  s.background = new THREE.Color(0x0a0b0e);
  s.fog = new THREE.FogExp2(0x0a0b0e, 0.05);
  const gridTex = C.canvasTex(512, 512, (c, w, h) => { c.fillStyle = "#0d0f13"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(255,255,255,0.07)"; c.lineWidth = 2; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } }, { repeat: [10, 10] });
  const floor = mesh(new THREE.PlaneGeometry(40, 40), mat(0xffffff, 0.5, 0, { map: gridTex }), false, true); floor.rotation.x = -Math.PI / 2; s.add(floor);
  s.add(new THREE.AmbientLight(0x2a3040, 0.8));
  const key = C.keyLight(0xfff0d8, 70, [2, 6, 5], [0, 1, 0], 0.5, true, 1024); s.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x5f9dff, 1.5); rim.position.set(-3, 3, -4); s.add(rim);
  // bars: actual (white) vs self-estimate (yellow) for the bottom quartile (Kruger & Dunning 1999 abstract: 12th vs 62nd)
  const bars = G(); s.add(bars);
  const mkBar = (color, x) => { const g = G(); g.position.x = x; const b = rbox(0.9, 1, 0.9, 0.06, mat(color, 0.35, 0.1, { emissive: color, emissiveIntensity: 0.15 })); b.position.y = 0.5; g.add(b); bars.add(g); return g; };
  const actual = mkBar(0xf2f2f2, -1.1), est = mkBar(0xffd60a, 1.1);
  const avg = box(4.2, 0.02, 0.02, mat(0xff3b3b, 0.4, 0, { emissive: 0xff3b3b, emissiveIntensity: 1 }), false); avg.position.set(0, 2.0, 0.0); bars.add(avg);   // 50th percentile (4 m = 100th)
  // confidence vs ability gauges (step 1)
  const gauges = G(); s.add(gauges);
  const gConf = mkGauge(0xffd60a, -1.3), gAbil = mkGauge(0xf2f2f2, 1.3);
  function mkGauge(color, x) { const g = G(); g.position.x = x; const tube = mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.2, 32, 1, true), mat(0x9fb0c0, 0.1, 0.1, { transparent: true, opacity: 0.18, side: THREE.DoubleSide }), false); tube.position.y = 1.6; g.add(tube); const fill = cyl(0.38, 0.38, 1, mat(color, 0.35, 0, { emissive: color, emissiveIntensity: 0.25 }), 32); g.add(fill); g.userData.fill = fill; gauges.add(g); return g; }
  // expected-bag pedestal (London chapter)
  const bagG = G(); s.add(bagG);
  const ped = cyl(0.6, 0.7, 1.0, mat(0x1d2027, 0.45, 0.2), 40); ped.position.y = 0.5; bagG.add(ped);
  const bag = rbox(0.75, 0.6, 0.38, 0.12, mat(0x7a6446, 0.85)); bag.position.y = 1.32; bagG.add(bag);
  const handle = mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 24, Math.PI), mat(0x3b2f20, 0.7)); handle.position.y = 1.62; bagG.add(handle);
  const pound = C.textTex("£", { w: 256, h: 256, size: 200, font: "Anton", color: "#FFD60A" });
  const pl = mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: pound, transparent: true })); pl.position.set(0, 1.32, 0.2); bagG.add(pl);
  st.cams = { static: { pos: [0, 1.75, 8.2], look: [0, 1.55, 0], fov: 34, ap: 0.06 } };
  const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
  st.update = (shot, tau, T) => {
    const p = shot.p || {};
    bagG.visible = p.panel === "bag"; bars.visible = p.panel === "dk" && p.step >= 2; gauges.visible = p.panel === "dk" && p.step < 2;
    bagG.rotation.y = tau * 0.4;
    // heights in metres: 4 m == 100th percentile
    const k = Math.min(1, tau / 0.9);
    const eK = p.step >= 2 ? Math.min(1, Math.max(0, (tau - 3.2) / 1.0)) : 0;
    actual.scale.y = Math.max(0.01, 0.48 * (p.step > 2 ? 1 : k));
    est.scale.y = Math.max(0.01, p.step > 2 ? 2.48 : lerp(0.01, 2.48, eK));
    avg.visible = p.step >= 2;
    const sc = p.step === 1 ? Math.min(1, tau / 1.2) : 0.15;
    gConf.userData.fill.scale.y = 3.0 * (0.25 + 0.75 * sc) ; gConf.userData.fill.position.y = gConf.userData.fill.scale.y / 2;
    gAbil.userData.fill.scale.y = 3.0 * 0.25; gAbil.userData.fill.position.y = gAbil.userData.fill.scale.y / 2;
  };
  return st;
}

// ---------------------------------------------------------------- science: light -> face -> lens
export function buildScience() {
  const st = new Stage("science");
  const s = st.scene;
  s.background = new THREE.Color(0x08090c);
  s.fog = new THREE.FogExp2(0x08090c, 0.05);
  s.add(darkFloor(0x0e1014, 0.35));
  s.add(new THREE.AmbientLight(0x252b38, 0.8));
  const key = C.keyLight(0xffe3b0, 90, [-2.6, 3.6, 1.5], [-0.8, 1.5, 0], 0.4, true, 1024); s.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x5f9dff, 1.6); rim.position.set(1, 3, -4); s.add(rim);
  const h = createHuman(CHARACTERS.wheeler); h.root.position.set(-0.8, 0, 0); h.root.rotation.y = 0.7; s.add(h.root);
  // lemon-juice film on the face (thin translucent yellow shell)
  const film = mesh(new THREE.SphereGeometry(0.162, 32, 20, -0.9, 1.8, 0.5, 1.6), mat(0xfff07a, 0.05, 0, { transparent: true, opacity: 0.28 }), false, false);
  film.position.y = 0.15; film.scale.set(0.97, 1.09, 1.02); h.J.head.add(film);
  const cam = C.securityCam(); cam.position.set(1.6, 1.62, 0.2); cam.rotation.y = -Math.PI / 2 - 0.15; s.add(cam);
  const bulb = sph(0.12, mat(0xfff3d0, 0.2, 0, { emissive: 0xffe2a0, emissiveIntensity: 3 })); bulb.position.set(-2.6, 3.0, 1.2); s.add(bulb);
  // photons
  const pts = [new THREE.Vector3(-2.6, 3.0, 1.2), new THREE.Vector3(-0.68, 1.75, 0.12), new THREE.Vector3(1.38, 1.62, 0.17)];
  const photons = [];
  for (let i = 0; i < 26; i++) { const p = sph(0.025, mat(0xffd60a, 0.2, 0, { emissive: 0xffd60a, emissiveIntensity: 3 }), 8, 6); p.castShadow = false; s.add(p); photons.push(p); }
  const lineM = new THREE.LineBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.35 });
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineM); s.add(line);
  st.cams = {
    wide: { pos: [0.2, 1.8, 4.6], look: [0, 1.6, 0], fov: 34, ap: 0.1 },
    lens: { pos: [0.75, 1.68, 1.25], look: [1.45, 1.62, 0.18], fov: 30, ap: 0.4 },
  };
  st.update = (shot, tau, T) => {
    const p = shot.p || {};
    animate(h, "stand", "smug", T);
    photons.forEach((ph, i) => {
      ph.visible = !!p.rays; line.visible = !!p.rays;
      const u = ((T * 0.45 + i / photons.length) % 1);
      const seg = u < 0.5 ? 0 : 1, k = (u % 0.5) * 2;
      ph.position.lerpVectors(pts[seg], pts[seg + 1], k);
    });
    cam.userData.led.material.emissiveIntensity = (T % 1.2) < 0.6 ? 3 : 0.2;
  };
  return st;
}

// ---------------------------------------------------------------- money teaser (next episode)
export function buildMoney() {
  const st = new Stage("money");
  const s = st.scene;
  s.background = new THREE.Color(0x0b0905);
  s.fog = new THREE.FogExp2(0x0b0905, 0.06);
  s.add(darkFloor(0x15110a, 0.3));
  s.add(new THREE.AmbientLight(0x3a2c14, 0.8));
  const key = C.keyLight(0xffc659, 120, [0, 7, 3], [0, 1, 0], 0.45, true, 1024); s.add(key, key.target);
  const r = C.rng(21);
  const billTex = C.canvasTex(256, 110, (c, w, h) => { c.fillStyle = "#cfe0c0"; c.fillRect(0, 0, w, h); c.strokeStyle = "#3f6a3a"; c.lineWidth = 7; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = "#3f6a3a"; c.beginPath(); c.arc(w / 2, h / 2, 30, 0, 7); c.fill(); });
  const bills = [];
  for (let i = 0; i < 70; i++) { const b = mesh(new THREE.PlaneGeometry(0.32, 0.14), mat(0xffffff, 0.8, 0, { map: billTex, side: THREE.DoubleSide }), false, false); b.userData = { x: (r() - 0.5) * 6, z: (r() - 0.5) * 3, ph: r(), sp: 0.5 + r() * 0.6 }; s.add(b); bills.push(b); }
  const coins = [];
  for (let i = 0; i < 40; i++) { const c = cyl(0.06, 0.06, 0.012, mat(0xf2c14e, 0.25, 0.9), 24); c.position.set((r() - 0.5) * 2.4, 0.006 + Math.floor(i / 8) * 0.013, (r() - 0.5) * 1.2); s.add(c); coins.push(c); }
  // silhouette with a question mark (no specific story revealed)
  const sil = createHuman({ seed: 99, skin: 0x0a0a0a, shirt: 0x0a0a0a, pants: 0x0a0a0a, shoes: 0x0a0a0a, hair: "short", hairColor: 0x0a0a0a });
  sil.root.position.set(0, 0, -1.2); s.add(sil.root);
  const q = C.textTex("?", { w: 256, h: 256, size: 230, font: "Anton", color: "#FFD60A" });
  const qm = mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: q, transparent: true }), false, false); qm.position.set(0, 2.3, -1.2); s.add(qm);
  const back = C.keyLight(0xffe0a0, 60, [0, 2.5, -4], [0, 1.5, -1.2], 0.6, false); s.add(back, back.target);
  st.cams = { wide: { pos: [0.3, 1.5, 4.6], look: [0, 1.3, -0.5], fov: 34, ap: 0.18 }, up: { pos: [0.2, 0.4, 2.6], look: [0, 2.0, -1.2], fov: 40, ap: 0.2 } };
  st.update = (shot, tau, T) => {
    animate(sil, "stand", "neutral", T);
    bills.forEach((b) => { const u = (T * 0.18 * b.userData.sp + b.userData.ph) % 1; b.position.set(b.userData.x + Math.sin(T + b.userData.ph * 6) * 0.3, 4.5 - u * 4.6, b.userData.z); b.rotation.set(T * 2 * b.userData.sp, T * b.userData.sp + b.userData.ph * 6, Math.sin(T * 3) * 0.5); });
    qm.position.y = 2.3 + Math.sin(T * 2) * 0.05;
  };
  return st;
}

// ---------------------------------------------------------------- end screen background
export function buildEndscreen() {
  const st = buildVoidLemon();
  st.name = "endscreen";
  const base = st.update;
  st.cams = { static: { pos: [-0.75, 0.42, 1.55], look: [-0.62, 0.08, 0], fov: 30, ap: 0.4 } };
  st.update = (shot, tau, T) => base({ p: { drip: false } }, tau, T);
  return st;
}
