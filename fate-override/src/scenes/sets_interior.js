// Interior sets: bank (US / UK), security monitor room, living room with TV, investigator office.
import * as THREE from "three";
import { Stage } from "./stage.js";
import * as C from "./common.js";
import { makeProp } from "../components/rig.js";

const { G, mat, mesh, box, rbox, cyl, sph } = C;

// ---------------------------------------------------------------- CRT / TV screen material
export function screenMaterial(mode = "cctv") {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, osd: { value: null }, time: { value: 0 }, noise: { value: 0.0 }, mode: { value: mode === "tv" ? 1 : 0 }, on: { value: 1 }, linOut: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `
      uniform sampler2D map; uniform sampler2D osd; uniform float time; uniform float noise; uniform float mode; uniform float on; uniform float linOut;
      varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time*13.1) * 43758.5453); }
      void main(){
        vec2 uv = vUv; vec2 c = uv - 0.5; uv = 0.5 + c * (1.0 + 0.06 * dot(c,c));
        vec3 col = texture2D(map, uv).rgb;
        if (mode < 0.5) { float l = dot(col, vec3(0.3,0.59,0.11)); col = vec3(l) * vec3(0.86, 1.0, 0.9); }
        float n = h(floor(uv * vec2(320.0, 240.0)));
        col = mix(col, vec3(n), noise);
        col *= 0.82 + 0.18 * sin(uv.y * 900.0 + time * 6.0);
        col += 0.03 * n;
        vec4 o = texture2D(osd, vUv); col = mix(col, o.rgb, o.a);
        float v = smoothstep(0.75, 0.25, length(c)); col *= mix(0.55, 1.0, v);
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) col = vec3(0.0);
        col = col * on * 0.95; if (linOut < 0.5) col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2)); gl_FragColor = vec4(col, 1.0);
      }`,
  });
}
export function osdCanvas(lines) {
  const t = C.canvasTex(640, 480, () => {});
  t.userData.draw = (L) => {
    const g = t.userData.ctx; g.clearRect(0, 0, 640, 480);
    g.font = "26px 'Oswald'"; g.fillStyle = "rgba(255,255,255,0.92)"; g.shadowColor = "#000"; g.shadowBlur = 4;
    if (L.tl) g.fillText(L.tl, 22, 40);
    if (L.tr) { g.textAlign = "right"; g.fillText(L.tr, 618, 40); g.textAlign = "left"; }
    if (L.bl) g.fillText(L.bl, 22, 458);
    if (L.rec) { g.fillStyle = "#ff2b2b"; g.beginPath(); g.arc(600, 450, 9, 0, 7); g.fill(); g.fillStyle = "#fff"; g.textAlign = "right"; g.fillText("REC", 584, 459); g.textAlign = "left"; }
    if (L.banner) { g.fillStyle = "rgba(170,20,25,0.92)"; g.fillRect(0, 380, 640, 54); g.fillStyle = "#fff"; g.font = "30px 'Oswald'"; g.fillText(L.banner, 22, 418); g.fillStyle = "rgba(10,10,10,0.85)"; g.fillRect(0, 434, 640, 40); g.fillStyle = "#ffd60a"; g.font = "22px 'Oswald'"; g.fillText(L.sub || "", 22, 462); }
    t.needsUpdate = true;
  };
  return t;
}

// ---------------------------------------------------------------- desk phone
function deskPhone() {
  const g = G(); const m = mat(0x1d1f24, 0.35);
  const base = rbox(0.24, 0.07, 0.2, 0.03, m); base.position.y = 0.035; g.add(base);
  const pad = box(0.1, 0.005, 0.08, mat(0x2c2f36, 0.4)); pad.position.set(0.05, 0.072, 0.03); g.add(pad);
  const keys = [];
  for (let i = 0; i < 12; i++) { const k = box(0.018, 0.008, 0.014, mat(0xd8dade, 0.4, 0, { emissive: 0x7fc7ff, emissiveIntensity: 0 })); k.position.set(0.02 + (i % 3) * 0.028, 0.076, 0.0 + Math.floor(i / 3) * 0.02); g.add(k); keys.push(k); }
  const cradle = G(); cradle.position.set(-0.05, 0.085, 0); g.add(cradle);
  const hs = makeProp("handset"); hs.rotation.set(Math.PI / 2, 0, Math.PI / 2); cradle.add(hs);
  const led = sph(0.008, mat(0x300000, 0.3, 0, { emissive: 0xff2a2a, emissiveIntensity: 0 }), 8, 6); led.position.set(0.1, 0.075, -0.07); g.add(led);
  g.userData = { cradle, hs, keys, led };
  return g;
}
function wallClock() {
  const g = G();
  const face = mesh(new THREE.CircleGeometry(0.28, 48), mat(0xf6f3ea, 0.5)); g.add(face);
  const rim = mesh(new THREE.TorusGeometry(0.28, 0.025, 10, 48), mat(0x222, 0.3, 0.6)); g.add(rim);
  for (let i = 0; i < 12; i++) { const t = box(0.015, 0.05, 0.005, mat(0x222, 0.5)); const a = (i / 12) * Math.PI * 2; t.position.set(Math.sin(a) * 0.23, Math.cos(a) * 0.23, 0.005); t.rotation.z = -a; g.add(t); }
  const mk = (len, w, c) => { const p = G(); const b = box(w, len, 0.006, mat(c, 0.5)); b.position.y = len / 2 - 0.02; p.add(b); p.position.z = 0.01; g.add(p); return p; };
  g.userData = { hr: mk(0.13, 0.02, 0x111), mn: mk(0.2, 0.013, 0x111), sc: mk(0.22, 0.006, 0xc4101c) };
  return g;
}

// ---------------------------------------------------------------- BANK INTERIOR
export function buildBank(variant = "us") {
  const uk = variant === "uk";
  const st = new Stage("bank_int", variant);
  const s = st.scene;
  s.background = new THREE.Color(uk ? 0x1a1d1f : 0x20201e);
  const floorTex = C.tilesTex(uk ? "#c9c6be" : "#d9d2c3", uk ? "#a9a49a" : "#c4baa8", 8);
  const floor = mesh(new THREE.PlaneGeometry(16, 14), mat(0xffffff, 0.28, 0.0, { map: floorTex }), false, true); floor.rotation.x = -Math.PI / 2; floor.position.z = 2; s.add(floor);
  const wallC = uk ? 0x2f4a4a : 0xe7dfcf;
  const wallTex = C.canvasTex(512, 512, (c, w, h) => C.noiseFill(c, w, h, "#" + new THREE.Color(wallC).getHexString(), 0.05, 13, 3), { repeat: [3, 2] });
  const wm = mat(0xffffff, 0.85, 0, { map: wallTex });
  const back = mesh(new THREE.PlaneGeometry(16, 4), wm, false, true); back.position.set(0, 2, -3); s.add(back);
  const left = mesh(new THREE.PlaneGeometry(14, 4), wm, false, true); left.position.set(-6, 2, 2); left.rotation.y = Math.PI / 2; s.add(left);
  const right = left.clone(); right.position.x = 6; right.rotation.y = -Math.PI / 2; s.add(right);
  const front = mesh(new THREE.PlaneGeometry(16, 4), wm, false, true); front.position.set(0, 2, 8.5); front.rotation.y = Math.PI; s.add(front);
  const ceil = mesh(new THREE.PlaneGeometry(16, 14), mat(0xf2efe8, 0.9), false, false); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.4, 2); s.add(ceil);
  if (uk) { const pan = box(16, 1.1, 0.05, mat(0x5a3b22, 0.6)); pan.position.set(0, 0.55, -2.97); s.add(pan); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const l = box(1.2, 0.03, 0.6, mat(0xffffff, 0.3, 0, { emissive: 0xfff6e6, emissiveIntensity: 1.0 }), false); l.position.set(-4 + i * 4, 3.38, -1 + j * 3.2); s.add(l); }
  // counter + glass partition
  const wood = mat(uk ? 0x4b2f1c : 0x7a5235, 0.55), top = mat(uk ? 0x2a2a2c : 0xe8e4dc, 0.25, 0.05);
  const counter = box(9, 1.05, 0.7, wood); counter.position.set(0, 0.525, 0); s.add(counter);
  const ctop = box(9.1, 0.06, 0.8, top); ctop.position.set(0, 1.08, 0); s.add(ctop);
  const glassM = mat(0xcfe6f0, 0.05, 0.1, { transparent: true, opacity: 0.06 });
  glassM.depthWrite = false;
  const glass = mesh(new THREE.PlaneGeometry(9, 1.2), glassM, false, false); glass.position.set(0, 1.71, 0.02); s.add(glass);
  for (let x = -4.5; x <= 4.5; x += 2.25) { const f = box(0.06, 1.25, 0.06, mat(0x8c8f94, 0.3, 0.8)); f.position.set(x, 1.72, 0.02); s.add(f); }
  const slot = box(0.5, 0.04, 0.4, mat(0x6f7378, 0.3, 0.8)); slot.position.set(0, 1.12, 0.05); s.add(slot);
  // security shutter (UK) above window 0
  const shutter = G(); shutter.position.set(0, 2.35, 0.08); s.add(shutter);
  const slatM = mat(0x9aa0a6, 0.35, 0.85);
  for (let i = 0; i < 10; i++) { const sl = box(2.2, 0.12, 0.03, slatM); sl.position.y = -i * 0.125; shutter.add(sl); }
  shutter.visible = uk;
  const housing = box(9.1, 0.25, 0.25, mat(0x6f7378, 0.4, 0.7)); housing.position.set(0, 2.4, 0.06); s.add(housing);
  // back office: desks, monitors, phone, clock, sign
  const desk = box(8, 0.06, 0.6, top); desk.position.set(0, 0.95, -0.85); s.add(desk);
  for (const x of [-2.25, 0.35, 2.6]) { const mon = rbox(0.45, 0.3, 0.05, 0.02, mat(0x16181c, 0.3)); mon.position.set(x, 1.22, -1.0); mon.rotation.x = -0.1; s.add(mon); const scr = mesh(new THREE.PlaneGeometry(0.4, 0.25), mat(0x0a0a0a, 0.2, 0, { emissive: 0x3a6a9a, emissiveIntensity: 0.6 }), false, false); scr.position.set(x, 1.22, -0.973); scr.rotation.x = -0.1; s.add(scr); }
  const phone = deskPhone(); phone.position.set(-0.75, 0.98, -0.62); phone.rotation.y = 0.35; s.add(phone);
  const extraPhones = [deskPhone(), deskPhone()]; extraPhones[0].position.set(-1.25, 0.98, -0.75); extraPhones[1].position.set(-0.3, 0.98, -0.85); extraPhones.forEach((p) => { p.rotation.y = 0.2; s.add(p); });
  const clock = wallClock(); clock.position.set(-2.0, 2.55, -2.95); s.add(clock);
  const sign = mesh(new THREE.PlaneGeometry(2.6, 0.55), new THREE.MeshStandardMaterial({ map: C.textTex("BANK", { w: 1024, h: 216, size: 170, font: "Oswald", weight: "700", color: uk ? "#e8d9a6" : "#1d3550", spacing: 30 }), transparent: true, roughness: 0.5 }), false, false);
  sign.position.set(1.6, 2.65, -2.96); s.add(sign);
  // customer side: rope posts, plant, door, windows
  const postM = mat(0xc9a64a, 0.3, 0.9);
  for (let i = 0; i < 4; i++) { const p = cyl(0.04, 0.04, 0.95, postM, 12); p.position.set(-3.2, 0.475, 1.5 + i * 1.1); s.add(p); const b = cyl(0.16, 0.18, 0.04, postM, 20); b.position.set(-3.2, 0.02, 1.5 + i * 1.1); s.add(b); }
  const rope = cyl(0.025, 0.025, 3.3, mat(0x8a1622, 0.7), 8); rope.rotation.x = Math.PI / 2; rope.position.set(-3.2, 0.82, 3.15); s.add(rope);
  const pot = cyl(0.25, 0.2, 0.5, mat(0x3a3a3a, 0.6), 16); pot.position.set(5, 0.25, 6.5); s.add(pot);
  const plant = sph(0.6, mat(0x3f6b33, 0.8), 14, 10); plant.position.set(5, 1.0, 6.5); s.add(plant);
  const doorG = box(1.8, 2.5, 0.05, mat(0xbfe0ff, 0.05, 0.1, { emissive: 0xdfefff, emissiveIntensity: 0.8 })); doorG.position.set(0, 1.25, 8.45); s.add(doorG);
  for (const x of [-4, 4]) { const w = box(2.2, 1.6, 0.05, mat(0xcfe6ff, 0.1, 0, { emissive: 0xe8f3ff, emissiveIntensity: 0.9 })); w.position.set(x, 1.9, 8.45); s.add(w); }
  // CCTV camera in the corner (visible prop, also the feed viewpoint)
  const cc = C.securityCam(); cc.position.set(-5.6, 3.05, 7.6); cc.lookAt(0, 1.4, 2.5); s.add(cc);
  // lights
  s.add(new THREE.HemisphereLight(0xfff6e8, 0x5a5048, 0.55));
  const key = C.keyLight(0xfff1dc, 55, [2.5, 3.3, 3.5], [0, 1.2, 0], 0.75, true, 2048); s.add(key, key.target);
  const win = new THREE.DirectionalLight(0xdfeaff, 1.0); win.position.set(0, 3, 12); s.add(win);
  // counter items
  const note = makeProp("paper"); note.rotation.set(0, 0.2, 0); note.position.set(0.02, 1.115, 0.18); note.children[0].rotation.x = 0; s.add(note);
  st.spots = {
    teller: { x: 0, z: -0.62, h: 0 }, teller2: { x: 2.4, z: -0.62, h: 0 },
    window: { x: 0, z: 0.78, h: Math.PI }, window2: { x: 2.4, z: 0.78, h: Math.PI },
    door: { x: 0, z: 7.5, h: Math.PI }, queue: { x: -2.2, z: 3.2, h: Math.PI }, lobby: { x: 0.4, z: 3.1, h: Math.PI + 0.62 },
  };
  st.home = { teller: "teller", teller2: "teller2", cashier: "teller", infante: "window", london: "window", wheeler: "lobby" };
  st.cams = {
    wide: { pos: [3.6, 2.15, 6.0], look: [0, 1.25, 0.2], fov: 38, ap: 0.08 },
    teller_ms: { pos: [0.45, 1.55, 1.75], look: [0, 1.42, -0.62], fov: 32, ap: 0.25 },
    teller_cu: { pos: [0.18, 1.62, 0.62], look: [0, 1.6, -0.62], fov: 30, ap: 0.4 },
    teller_ecu: { pos: [0.06, 1.645, 0.12], look: [0, 1.64, -0.62], fov: 26, ap: 0.5 },
    ots_teller: { pos: [0.5, 1.75, -1.65], look: [0, 1.45, 0.8], fov: 34, ap: 0.3 },
    robber_ms: { rel: true, pos: [0.4, 1.5, -1.7], look: [0, 1.42, 0], fov: 32, ap: 0.25 },
    robber_cu: { rel: true, pos: [0.14, 1.64, -0.75], look: [0, 1.62, 0], fov: 30, ap: 0.4 },
    counter_macro: { pos: [0.42, 1.32, 0.85], look: [0, 1.1, 0.1], fov: 30, ap: 0.55 },
    phone_macro: { pos: [-0.52, 1.22, -0.18], look: [-0.75, 1.03, -0.62], fov: 30, ap: 0.6 },
    clock: { pos: [-1.75, 2.38, -2.15], look: [-2.0, 2.55, -2.95], fov: 30, ap: 0.4 },
    shutter: { pos: [1.4, 1.8, 2.1], look: [0, 1.65, 0], fov: 34, ap: 0.2 },
    cctv_wide: { pos: [-5.4, 2.95, 7.4], look: [0, 1.3, 2.4], fov: 62 },
    cctv_close: { pos: [-2.2, 2.6, 5.6], look: [0.4, 1.6, 3.1], fov: 40 },
  };
  st.update = (shot, tau, T) => {
    const p = shot.p || {};
    st.placeCast(shot, tau);
    // phone ringing / dial
    const ring = p.ring && (T % 2.0) < 1.0;
    for (const ph of [phone, ...extraPhones]) { ph.userData.cradle.position.y = 0.085 + (ring ? Math.abs(Math.sin(T * 60)) * 0.006 : 0); ph.userData.led.material.emissiveIntensity = ring ? 3 : 0; }
    extraPhones.forEach((ph) => (ph.visible = !!p.phones));
    phone.userData.keys.forEach((k, i) => (k.material.emissiveIntensity = p.dial && Math.floor(tau * 6) % 12 === i ? 2.5 : (p.dial ? 0.4 : 0)));
    const holding = Object.values(shot.cast || {}).some((c) => /phone_|hangup/.test(c));
    phone.userData.cradle.visible = !holding;
    // clock: deterministic "afternoon" time ticking
    const secs = 14 * 3600 + 22 * 60 + T;
    clock.userData.sc.rotation.z = -Math.floor(secs % 60) * (Math.PI / 30);
    clock.userData.mn.rotation.z = -((secs / 60) % 60) * (Math.PI / 30);
    clock.userData.hr.rotation.z = -((secs / 3600) % 12) * (Math.PI / 6);
    // shutter: 0 up, 1 drops during the shot, >=1.5 fully down
    let sh = 0;
    if (p.shutter >= 1.5) sh = 1; else if (p.shutter) sh = Math.min(1, Math.max(0, (tau - 0.15) / 0.45));
    shutter.visible = uk && sh > 0.001;
    shutter.position.y = 2.35 + (1 - sh) * 0.1; shutter.scale.y = Math.max(0.02, sh);
    note.visible = p.counter === "note";
    cc.userData.led.material.emissiveIntensity = (T % 1.2) < 0.6 ? 3 : 0.2;
  };
  st.feedCam = (name) => st.cams[name.endsWith("_cu") ? "cctv_close" : "cctv_wide"];
  return st;
}

// ---------------------------------------------------------------- MONITOR ROOM
export function buildMonitorRoom() {
  const st = new Stage("monitor_room");
  const s = st.scene;
  s.background = new THREE.Color(0x050608);
  s.fog = new THREE.FogExp2(0x050608, 0.1);
  const floor = mesh(new THREE.PlaneGeometry(12, 12), mat(0x111317, 0.6), false, true); floor.rotation.x = -Math.PI / 2; s.add(floor);
  const wall = mesh(new THREE.PlaneGeometry(12, 5), mat(0x15181d, 0.9), false, true); wall.position.set(0, 2.5, -0.9); s.add(wall);
  const desk = box(3.6, 0.07, 1.0, mat(0x1c1e22, 0.5)); desk.position.set(0, 0.76, 0.1); s.add(desk);
  const kb = rbox(0.5, 0.03, 0.18, 0.01, mat(0x222428, 0.5)); kb.position.set(0.1, 0.81, 0.35); s.add(kb);
  const mug = cyl(0.045, 0.04, 0.1, mat(0xa8322a, 0.5), 16); mug.position.set(0.85, 0.85, 0.35); s.add(mug);
  const screens = [];
  const mkMon = (x, y, w, h, main) => {
    const g = G(); g.position.set(x, y, -0.45); s.add(g);
    const body = rbox(w + 0.12, h + 0.12, 0.42, 0.04, mat(0x2a2c30, 0.45)); body.position.z = -0.18; g.add(body);
    const sm = screenMaterial("cctv");
    const scr = mesh(new THREE.PlaneGeometry(w, h), sm, false, false); scr.position.z = 0.031; g.add(scr);
    screens.push({ sm, main, osd: C.canvasTex(4, 4, () => {}) });
    return g;
  };
  mkMon(0, 1.12, 0.64, 0.48, true);
  [[-0.8, 1.05], [0.8, 1.05], [-0.8, 1.62], [0, 1.68], [0.8, 1.62]].forEach(([x, y]) => mkMon(x, y, 0.52, 0.39, false));
  const osd = osdCanvas();
  const glow = new THREE.PointLight(0x9fc3ff, 3.5, 4); glow.position.set(0, 1.3, 0.6); s.add(glow);
  const lamp = C.keyLight(0xffb36a, 18, [1.6, 1.8, 0.9], [0.6, 0.78, 0.2], 0.6, true, 1024); s.add(lamp, lamp.target);
  s.add(new THREE.AmbientLight(0x1a2030, 0.5));
  st.cams = {
    wide: { pos: [0.3, 1.38, 2.55], look: [0, 1.3, -0.4], fov: 34, ap: 0.18 },
    main: { pos: [0.05, 1.14, 0.75], look: [0, 1.12, -0.42], fov: 30, ap: 0.3 },
    screen: { feed: true, crt: true },
  };
  st.spots = { front: { x: 0.75, z: 1.15, h: -0.35 } };
  st.update = (shot, tau, T, env) => {
    const p = shot.p || {};
    const feed = p.feed || "static";
    const tex = env.feed(feed, T);
    const date = feed.includes("london") ? "2011" : feed.includes("wheeler") ? "01-06-1995" : "";
    osd.userData.draw({ tl: feed === "static" ? "NO SIGNAL" : "CAM 02", tr: date, bl: feed === "static" ? "" : timeCode(T), rec: feed !== "static" });
    screens.forEach((sc, i) => {
      sc.sm.uniforms.map.value = tex; sc.sm.uniforms.osd.value = sc.main ? osd : env.blankOsd;
      sc.sm.uniforms.time.value = T + i * 3.1; sc.sm.uniforms.noise.value = feed === "static" ? 0.95 : (sc.main ? 0.08 : 0.35 + (i % 2) * 0.3);
    });
  if (shot.cast && Object.keys(shot.cast).length) st.placeCast(shot, tau);   // optional presenter in front of the wall
  };
  return st;
}
export function timeCode(T) { const s = 10 * 3600 + 41 * 60 + 7 + Math.floor(T); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60; return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`; }

// ---------------------------------------------------------------- LIVING ROOM (TV broadcast)
export function buildLivingRoom() {
  const st = new Stage("living_room");
  const s = st.scene;
  s.background = new THREE.Color(0x0b0c10);
  const floor = mesh(new THREE.PlaneGeometry(10, 10), mat(0x4a3324, 0.7), false, true); floor.rotation.x = -Math.PI / 2; s.add(floor);
  const rug = mesh(new THREE.PlaneGeometry(2.6, 1.8), mat(0x6b2f2f, 0.95), false, true); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.005, -0.4); s.add(rug);
  const wallTex = C.canvasTex(512, 512, (c, w, h) => { c.fillStyle = "#3d4a3e"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(255,255,255,0.05)"; for (let x = 0; x < w; x += 32) { c.lineWidth = 6; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } }, { repeat: [4, 1] });
  const wm = mat(0xffffff, 0.9, 0, { map: wallTex });
  const wall = mesh(new THREE.PlaneGeometry(10, 3), wm, false, true); wall.position.set(0, 1.5, -2.6); s.add(wall);
  const wl = mesh(new THREE.PlaneGeometry(10, 3), wm, false, true); wl.position.set(-3, 1.5, 0); wl.rotation.y = Math.PI / 2; s.add(wl);
  // 1995 CRT television on a stand
  const stand = box(1.3, 0.55, 0.5, mat(0x3b2a1e, 0.6)); stand.position.set(0, 0.275, -2.1); s.add(stand);
  const tv = rbox(1.0, 0.78, 0.7, 0.08, mat(0x1b1c1f, 0.4)); tv.position.set(0, 0.95, -2.15); s.add(tv);
  const sm = screenMaterial("tv");
  const scr = mesh(new THREE.PlaneGeometry(0.8, 0.6), sm, false, false); scr.position.set(0, 0.97, -1.794); s.add(scr);
  const osd = osdCanvas();
  const couch = G(); couch.position.set(0, 0, 0.95); s.add(couch);
  const cm = mat(0x7a5a3c, 0.9);
  const seat = rbox(2.0, 0.45, 0.85, 0.12, cm); seat.position.y = 0.225; couch.add(seat);
  const bk = rbox(2.0, 0.7, 0.25, 0.12, cm); bk.position.set(0, 0.6, 0.38); couch.add(bk);
  for (const x of [-1.05, 1.05]) { const a = rbox(0.25, 0.6, 0.85, 0.1, cm); a.position.set(x, 0.35, 0); couch.add(a); }
  const side = box(0.45, 0.55, 0.45, mat(0x3b2a1e, 0.6)); side.position.set(1.5, 0.275, 1.0); s.add(side);
  const lampBase = cyl(0.08, 0.12, 0.4, mat(0xd8c8a0, 0.5), 16); lampBase.position.set(1.5, 0.75, 1.0); s.add(lampBase);
  const shade = cyl(0.14, 0.22, 0.25, mat(0xf4e3c0, 0.8, 0, { emissive: 0xffd99a, emissiveIntensity: 0.6 }), 20); shade.position.set(1.5, 1.05, 1.0); s.add(shade);
  const lampL = new THREE.PointLight(0xffc27a, 4, 5); lampL.position.set(1.5, 1.2, 1.0); s.add(lampL);
  const tvL = new THREE.SpotLight(0x8fb8ff, 10, 6, 0.9, 0.8); tvL.position.set(0, 1.0, -1.7); tvL.target.position.set(0, 0.9, 1); s.add(tvL, tvL.target);
  s.add(new THREE.AmbientLight(0x20263a, 0.6));
  st.spots = { couch: { x: -0.3, z: 0.9, h: Math.PI } };
  st.home = { viewer: "couch" };
  st.sitting = new Set(["viewer"]);
  st.cams = {
    wide: { pos: [2.1, 1.45, 2.9], look: [-0.3, 0.85, -0.9], fov: 36, ap: 0.12 },
    tv: { pos: [0.18, 1.0, -0.65], look: [0, 0.97, -1.8], fov: 30, ap: 0.35 },
    viewer_cu: { pos: [-0.12, 1.12, -0.25], look: [-0.3, 1.12, 0.85], fov: 30, ap: 0.4 },
  };
  st.update = (shot, tau, T, env) => {
    st.placeCast(shot, tau);
    sm.uniforms.map.value = env.feed(shot.p?.feed || "bank_wheeler", T);
    osd.userData.draw({ banner: "CRIME WATCH: CAN YOU IDENTIFY THIS MAN?", sub: "Local news · April 1995 · reenactment" });
    sm.uniforms.osd.value = osd; sm.uniforms.time.value = T; sm.uniforms.noise.value = 0.06;
    tvL.intensity = 8 + Math.sin(T * 7) * 1.5;
  };
  return st;
}

// ---------------------------------------------------------------- OFFICE / desk documents / interrogation
function docTexture(kind, hl, extra = {}) {
  return C.canvasTex(1024, 1320, (c, w, h) => {
    C.noiseFill(c, w, h, kind === "polaroid" ? "#f4f2ec" : "#f3efe4", 0.04, 21, 2);
    c.fillStyle = "#222"; c.textBaseline = "top";
    const bar = (x, y, ww, col = "#1c1c1c") => { c.fillStyle = col; c.fillRect(x, y, ww, 34); };
    if (kind === "stub_front") {
      c.font = "bold 64px Oswald"; c.fillText("EARNINGS STATEMENT", 70, 70);
      c.font = "34px Oswald"; c.fillStyle = "#555"; c.fillText("PAY PERIOD  12/2008", 70, 150);
      const rows = [["EMPLOYER", 360], ["NAME", 300], ["ADDRESS", 520], ["EMPLOYEE ID", 240]];
      rows.forEach(([lab, ww], i) => {
        const y = 260 + i * 120;
        const isHl = (hl === "name" && lab === "NAME") || (hl === "address" && lab === "ADDRESS") || (hl === "both" && (lab === "NAME" || lab === "ADDRESS"));
        if (isHl) { c.fillStyle = "rgba(255,214,10,0.75)"; c.fillRect(56, y - 14, 900, 78); }
        c.fillStyle = "#333"; c.font = "30px Oswald"; c.fillText(lab, 70, y);
        bar(330, y + 2, ww);
      });
      c.strokeStyle = "#999"; c.lineWidth = 3; c.beginPath(); c.moveTo(70, 760); c.lineTo(950, 760); c.stroke();
      c.font = "30px Oswald"; c.fillStyle = "#333";
      ["GROSS PAY", "DEDUCTIONS", "NET PAY"].forEach((l, i) => { c.fillText(l, 70, 800 + i * 70); bar(700, 802 + i * 70, 180, "#444"); });
      c.setLineDash([18, 12]); c.beginPath(); c.moveTo(0, 1060); c.lineTo(w, 1060); c.stroke(); c.setLineDash([]);
      c.font = "26px Oswald"; c.fillStyle = "#777"; c.fillText("DETACH AND RETAIN FOR YOUR RECORDS", 70, 1090);
      c.font = "22px Oswald"; c.fillText("Illustrative reconstruction · details withheld", 70, 1240);
    } else if (kind === "stub_back") {
      c.strokeStyle = "#1b2a4a"; c.lineWidth = 9; c.lineCap = "round";
      const r = C.rng(5);
      for (let line = 0; line < 4; line++) { c.beginPath(); let x = 110; const y = 380 + line * 150; c.moveTo(x, y); while (x < 900 - line * 120) { x += 18 + r() * 26; c.lineTo(x, y + (r() - 0.5) * 50); } c.stroke(); }
      c.font = "22px Oswald"; c.fillStyle = "#888"; c.fillText("handwriting obscured (reenactment)", 110, 1180);
    } else if (kind === "file_2003") {
      c.fillStyle = "#d7b98a"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#3a2a18"; c.font = "bold 70px Oswald"; c.fillText("CASE FILE", 80, 120);
      c.font = "44px Oswald"; c.fillText("BRIDGEPORT · 2003", 80, 220); c.fillText("BANK ROBBERY", 80, 290);
      c.save(); c.translate(560, 760); c.rotate(-0.2); c.strokeStyle = "#c4101c"; c.lineWidth = 12; c.strokeRect(-300, -90, 600, 180); c.fillStyle = "#c4101c"; c.font = "bold 96px Anton"; c.textAlign = "center"; c.fillText("PROBATION", 0, -50); c.restore();
    } else if (kind === "ink") {
      c.font = "bold 150px 'Oswald'"; c.textAlign = "center";
      const a = extra.ink ?? 0; // 0 invisible, 1 visible brown
      c.fillStyle = `rgba(120,70,20,${a})`; c.fillText("INVISIBLE", w / 2, 520);
      if (extra.wet) { c.fillStyle = `rgba(250,240,170,${extra.wet})`; c.fillText("INVISIBLE", w / 2, 520); }
    } else if (kind === "polaroid") {
      c.fillStyle = "#fbfaf6"; c.fillRect(0, 0, w, h);
      const g = c.createLinearGradient(0, 120, 0, 1000); g.addColorStop(0, "#efe9d8"); g.addColorStop(1, "#d8cfb8");
      c.fillStyle = g; c.fillRect(80, 80, w - 160, 900);
      c.fillStyle = "rgba(255,255,255,0.6)"; c.beginPath(); c.ellipse(600, 360, 260, 200, 0, 0, 7); c.fill();
      c.font = "34px 'Oswald'"; c.fillStyle = "#777"; c.fillText("overexposed · blank", 90, 1060);
    } else if (kind === "almanac") {
      c.fillStyle = "#1d3a6b"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffd60a"; c.font = "bold 120px Anton"; c.fillText("ALMANAC", 80, 160); c.font = "bold 200px Anton"; c.fillText("1996", 80, 320);
      c.fillStyle = "#fff"; c.font = "48px Oswald"; c.fillText("FACTS · RECORDS · ODD NEWS", 80, 600);
      c.font = "28px Oswald"; c.fillStyle = "rgba(255,255,255,0.6)"; c.fillText("illustrative cover", 80, 1220);
    } else if (kind === "paper1999") {
      c.fillStyle = "#111"; c.font = "bold 56px 'Oswald'"; c.fillText("Unskilled and Unaware of It:", 80, 120);
      c.font = "40px 'Oswald'"; c.fillText("How Difficulties in Recognizing One's Own", 80, 200); c.fillText("Incompetence Lead to Inflated Self-Assessments", 80, 250);
      c.font = "34px 'Oswald'"; c.fillStyle = "#444"; c.fillText("Justin Kruger and David Dunning · Cornell University", 80, 340);
      c.fillText("Journal of Personality and Social Psychology, 1999, 77(6)", 80, 390);
      c.fillStyle = "#bbb"; for (let i = 0; i < 16; i++) c.fillRect(80, 480 + i * 46, 860 - (i % 4) * 60, 18);
    }
  });
}

export function buildOffice() {
  const st = new Stage("office");
  const s = st.scene;
  s.background = new THREE.Color(0x0b0a09);
  s.fog = new THREE.FogExp2(0x0b0a09, 0.06);
  const floor = mesh(new THREE.PlaneGeometry(10, 10), mat(0x2a211b, 0.7), false, true); floor.rotation.x = -Math.PI / 2; s.add(floor);
  const wallTex = C.canvasTex(512, 512, (c, w, h) => C.noiseFill(c, w, h, "#4a4136", 0.06, 17, 3), { repeat: [2, 1] });
  const wall = mesh(new THREE.PlaneGeometry(10, 3.2), mat(0xffffff, 0.9, 0, { map: wallTex }), false, true); wall.position.set(0, 1.6, -2.1); s.add(wall);
  const wl = mesh(new THREE.PlaneGeometry(10, 3.2), mat(0xffffff, 0.9, 0, { map: wallTex }), false, true); wl.position.set(-2.6, 1.6, 0); wl.rotation.y = Math.PI / 2; s.add(wl);
  // desk
  const desk = G(); s.add(desk);
  const dtop = box(1.9, 0.06, 0.95, mat(0x4b2e1d, 0.45)); dtop.position.set(0, 0.76, -0.1); desk.add(dtop);
  for (const [x, z] of [[-0.85, 0.3], [0.85, 0.3], [-0.85, -0.5], [0.85, -0.5]]) { const l = box(0.06, 0.74, 0.06, mat(0x2f1d12, 0.5)); l.position.set(x, 0.37, z); desk.add(l); }
  const blotter = box(0.9, 0.006, 0.6, mat(0x1f3324, 0.8)); blotter.position.set(0, 0.793, 0.0); desk.add(blotter);
  // desk lamp
  const lampG = G(); lampG.position.set(-0.6, 0.79, -0.35); desk.add(lampG);
  const lb = cyl(0.09, 0.1, 0.03, mat(0x1d4a2e, 0.3, 0.5), 20); lampG.add(lb);
  const la = cyl(0.012, 0.012, 0.45, mat(0xb08d3a, 0.3, 0.9), 8); la.position.set(0, 0.22, 0); lampG.add(la);
  const lh = mesh(new THREE.CylinderGeometry(0.05, 0.13, 0.14, 20, 1, true), mat(0x1d4a2e, 0.3, 0.5, { side: THREE.DoubleSide })); lh.position.set(0.12, 0.44, 0.08); lh.rotation.z = -0.9; lampG.add(lh);
  const lamp = C.keyLight(0xffcf8a, 14, [-0.45, 1.25, -0.25], [0.05, 0.79, 0.05], 0.75, true, 2048); s.add(lamp, lamp.target);
  const heat = new THREE.PointLight(0xff9a4a, 0, 1.2); heat.position.set(0, 0.95, 0.05); s.add(heat);
  // window blinds light from the right
  const blindLight = new THREE.DirectionalLight(0x9db9e8, 0.8); blindLight.position.set(4, 3, 1); s.add(blindLight);
  s.add(new THREE.AmbientLight(0x2a2620, 0.7));
  // corkboard with pins and red string
  const board = G(); board.position.set(1.4, 1.65, -2.08); s.add(board);
  const cork = box(1.7, 1.1, 0.03, mat(0xa77b4f, 0.95)); board.add(cork);
  const r = C.rng(31); const pins = [];
  for (let i = 0; i < 7; i++) {
    const p = box(0.22, 0.28, 0.005, mat(i % 3 ? 0xf2efe6 : 0xdfe7f0, 0.9)); p.position.set(-0.65 + r() * 1.3, -0.35 + r() * 0.7, 0.02); p.rotation.z = (r() - 0.5) * 0.3; board.add(p);
    const pin = sph(0.015, mat(0xc4101c, 0.4), 8, 6); pin.position.set(p.position.x, p.position.y + 0.12, 0.035); board.add(pin); pins.push(pin.position.clone());
  }
  for (let i = 0; i < pins.length - 1; i++) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([pins[i], pins[i + 1]]), new THREE.LineBasicMaterial({ color: 0xc4101c })); board.add(l); }
  const cab = box(0.5, 1.3, 0.6, mat(0x5a5f63, 0.5, 0.5)); cab.position.set(-2.2, 0.65, -1.6); s.add(cab);
  // documents (one plane, texture swapped per shot)
  const docs = {};
  const docMesh = mesh(new THREE.PlaneGeometry(0.3, 0.387), new THREE.MeshStandardMaterial({ roughness: 0.85 }), true, true);
  docMesh.rotation.x = -Math.PI / 2; docMesh.position.set(0, 0.797, 0.02); desk.add(docMesh);
  const halfL = docMesh.clone(); halfL.material = docMesh.material.clone(); desk.add(halfL);
  const halfR = docMesh.clone(); halfR.material = docMesh.material.clone(); desk.add(halfR);
  const polaroidFrame = box(0.2, 0.004, 0.24, mat(0xfbfaf6, 0.8)); polaroidFrame.position.set(0.05, 0.795, 0.05); desk.add(polaroidFrame);
  const brush = cyl(0.006, 0.004, 0.22, mat(0x8a5a2b, 0.6), 8); brush.rotation.z = Math.PI / 2 - 0.4; brush.rotation.y = 0.5; desk.add(brush);
  const bowl = cyl(0.05, 0.035, 0.035, mat(0xffffff, 0.2, 0, { transparent: true, opacity: 0.6 }), 20); bowl.position.set(0.32, 0.81, 0.05); desk.add(bowl);
  const juice = cyl(0.045, 0.045, 0.002, mat(0xfff08a, 0.05), 20); juice.position.set(0.32, 0.82, 0.05); desk.add(juice);
  const mag = makeProp("magnifier"); mag.rotation.set(-1.25, 0, 0.2); mag.position.set(0.02, 0.9, 0.18); desk.add(mag);
  // interrogation props
  const interro = G(); s.add(interro);
  const tableI = box(1.4, 0.05, 0.8, mat(0x6a6e73, 0.4, 0.5)); tableI.position.set(0, 0.74, 0); interro.add(tableI);
  const lampI = C.keyLight(0xf3f6ff, 50, [0, 2.6, 0], [0, 0.7, 0], 0.7, true, 1024); interro.add(lampI, lampI.target);
  const hood = cyl(0.12, 0.3, 0.2, mat(0x222, 0.5, 0.5), 20); hood.position.set(0, 2.4, 0); interro.add(hood);
  st.spots = {
    desk: { x: 0, z: -0.85, h: 0, y: 0, sit: true }, board: { x: 0.85, z: -1.55, h: -Math.PI * 0.8 },
    i_suspect: { x: 0, z: 0.75, h: Math.PI, sit: true }, i_det: { x: 0.0, z: -0.75, h: 0 },
  };
  st.home = { detective: "desk", professor: "desk", wheeler: "i_suspect" };
  st.cams = {
    wide: { pos: [1.8, 1.65, 2.4], look: [0, 1.0, -0.4], fov: 36, ap: 0.12 },
    desk_top: { pos: [0.02, 1.55, 0.32], look: [0, 0.79, 0.03], fov: 32, ap: 0.12 },
    doc_macro: { pos: [0.11, 0.98, 0.3], look: [0, 0.795, 0.02], fov: 30, ap: 0.4 },
    doc_macro2: { pos: [-0.12, 0.96, 0.27], look: [-0.02, 0.795, 0.0], fov: 28, ap: 0.45 },
    detective_cu: { pos: [0.38, 1.3, 0.55], look: [0, 1.22, -0.85], fov: 30, ap: 0.35 },
    magnifier: { pos: [0.05, 1.12, 0.36], look: [0, 0.795, 0.03], fov: 30, ap: 0.35 },
    board: { pos: [0.55, 1.6, -0.3], look: [1.4, 1.62, -2.08], fov: 34, ap: 0.2 },
    interrogation: { pos: [1.7, 1.55, 1.7], look: [0, 1.0, 0], fov: 34, ap: 0.15 },
  };
  const texCache = {};
  const tex = (k, hl, ex) => { const key = k + "|" + (hl || "") + "|" + JSON.stringify(ex || {}); return texCache[key] || (texCache[key] = docTexture(k, hl, ex)); };
  st.update = (shot, tau, T) => {
    const p = shot.p || {};
    const isI = !!p.interrogation;
    interro.visible = isI; desk.visible = !isI; board.visible = !isI;
    st.sitting = new Set(isI ? ["wheeler"] : ["detective", "professor"]);
    const cast = { ...(shot.cast || {}) };
    if (isI && cast.detective) cast.detective = cast.detective.replace(/@.*/, "") + "@i_det";
    st.placeCast({ ...shot, cast }, tau);
    if (cast.professor && /@board/.test(cast.professor)) st.sitting.delete("professor");
    lamp.intensity = isI ? 0 : 14;
    heat.intensity = p.lamp && p.ink === "reveal" ? 2.5 + Math.sin(T * 9) * 0.3 : 0;
    // documents
    let doc = p.doc || null; docMesh.visible = !!doc; halfL.visible = halfR.visible = false; polaroidFrame.visible = false;
    brush.visible = bowl.visible = juice.visible = doc === "ink"; mag.visible = shot.cam === "magnifier";
    docMesh.rotation.set(-Math.PI / 2, 0, 0.08); docMesh.position.set(0, 0.797, 0.02); docMesh.scale.set(1, 1, 1);
    if (doc === "stub_flip") {
      const k = Math.min(1, Math.max(0, (tau - 0.05) / 0.45));
      docMesh.material.map = tex(k < 0.5 ? "stub_back" : "stub_front", null);
      docMesh.rotation.set(-Math.PI / 2, (k < 0.5 ? k : 1 - k) * Math.PI, 0.08);
      docMesh.position.y = 0.797 + Math.sin(k * Math.PI) * 0.08;
    } else if (doc === "stub_join") {
      docMesh.visible = false; halfL.visible = halfR.visible = true;
      const k = Math.min(1, tau / 1.6);
      for (const [hm, sx] of [[halfL, -1], [halfR, 1]]) {
        hm.material.map = tex("stub_front", null); hm.material.needsUpdate = true;
        hm.scale.set(0.5, 1, 1); hm.position.set(sx * (0.075 + (1 - k) * 0.12), 0.797, 0.02);
        hm.material.map.repeat.set(1, 1);
      }
      // show left / right halves of the texture via UV offset clones
      if (!halfL.userData.uvSet) {
        const uvL = halfL.geometry.clone(); const uvR = halfR.geometry.clone();
        const a = uvL.attributes.uv, b = uvR.attributes.uv;
        for (let i = 0; i < a.count; i++) { a.setX(i, a.getX(i) * 0.5); b.setX(i, 0.5 + b.getX(i) * 0.5); }
        halfL.geometry = uvL; halfR.geometry = uvR; halfL.userData.uvSet = true;
      }
    } else if (doc === "ink") {
      let ex = { ink: 0 };
      if (p.ink === "write") ex = { ink: 0, wet: Math.max(0, 1 - tau / 2.5) * 0.9 };
      if (p.ink === "fade") ex = { ink: 0, wet: Math.max(0, 0.35 - tau * 0.2) };
      if (p.ink === "reveal") ex = { ink: Math.min(1, Math.max(0, (tau - 0.4) / 2.0)) };
      const q = (v) => Math.round(v * 12) / 12;
      docMesh.material.map = tex("ink", null, { ink: q(ex.ink), wet: q(ex.wet || 0) });
    } else if (doc === "polaroid") {
      polaroidFrame.visible = true;
      docMesh.material.map = tex("polaroid", null); docMesh.scale.set(0.62, 0.62, 1); docMesh.position.set(0.05, 0.8, 0.05);
    } else if (doc) {
      docMesh.material.map = tex(doc, p.hl || null);
    }
    docMesh.material.needsUpdate = true;
    brush.position.set(-0.05 + Math.sin(tau * 1.5) * 0.08, 0.81, 0.02 + Math.cos(tau * 1.5) * 0.03);
    // shadow passing over the document (for "something" teaser)
    lamp.color.set(p.shadow ? 0xc89a60 : 0xffcf8a);
  };
  return st;
}
