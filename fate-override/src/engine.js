// =====================================================================
//  FATE OVERRIDE renderer: timeline.json -> frames.
//  window.setup(tl) once, then window.renderFrame(n, {clean}) per frame.
// =====================================================================
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/addons/RoomEnvironment.js";
import { Post } from "./components/post.js";
import { ease } from "./components/actions.js";
import * as Studio from "./scenes/sets_studio.js";
import * as Inter from "./scenes/sets_interior.js";
import * as Ext from "./scenes/sets_exterior.js";
import { Overlay } from "./graphics/overlay.js";

const W = 1920, H = 1080;
const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const post = new Post(renderer, W, H);
const camera = new THREE.PerspectiveCamera(35, W / H, 0.03, 600);
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const BUILD = {
  void_lemon: () => Studio.buildVoidLemon(), void_figure: () => Studio.buildVoidFigure(), cctv: () => Studio.buildCCTV(),
  countdown: () => Studio.buildCountdown(), explainer: () => Studio.buildExplainer(), science: () => Studio.buildScience(),
  money: () => Studio.buildMoney(), endscreen: () => Studio.buildEndscreen(),
  bank_int: (v) => Inter.buildBank(v || "us"), monitor_room: () => Inter.buildMonitorRoom(), living_room: () => Inter.buildLivingRoom(),
  office: () => Inter.buildOffice(), town: (v) => Ext.buildTown(v), taxi_ext: (v) => Ext.buildTaxiExt(v), taxi_int: () => Ext.buildTaxiInt(),
  skyline: (v) => Ext.buildSkyline(v),
};
const stages = {};
function stage(key) {
  if (!stages[key]) {
    const [name, variant] = key.split(":");
    const st = BUILD[name](variant);
    st.scene.environment = envTex; st.scene.environmentIntensity = 0.35;
    stages[key] = st;
  }
  return stages[key];
}

// ---------------------------------------------------------------- feeds (CCTV / TV)
const feedRT = new THREE.WebGLRenderTarget(640, 480, { samples: 2 });
feedRT.texture.colorSpace = THREE.SRGBColorSpace;
const feedCam = new THREE.PerspectiveCamera(60, 640 / 480, 0.05, 200);
const noiseTex = new THREE.DataTexture(new Uint8Array(160 * 120 * 4), 160, 120); noiseTex.needsUpdate = true;
const FEEDS = {
  bank_wheeler: { stage: "bank_int:us", cam: "cctv_wide", cast: { wheeler: "smile_cam:smug@lobby", teller: "stand:neutral" } },
  bank_wheeler_cu: { stage: "bank_int:us", cam: "cctv_close", cast: { wheeler: "smile_cam:smug@lobby", teller: "stand:neutral" } },
  bank_generic: { stage: "bank_int:us", cam: "cctv_wide", cast: { teller: "stand:neutral", teller2: "stand:neutral" } },
  bank_london: { stage: "bank_int:uk", cam: "cctv_wide", cast: { london: "demand:angry@window", cashier: "freeze:shock" } },
};
let feedStamp = "";
const env = {
  blankOsd: new THREE.DataTexture(new Uint8Array(4), 1, 1),
  feed(name, T) {
    if (!FEEDS[name]) { // static
      const d = noiseTex.image.data; let s = (T * 1000) | 0;
      for (let i = 0; i < d.length; i += 4) { s = (s * 1664525 + 1013904223) >>> 0; const v = s >>> 24; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      noiseTex.needsUpdate = true; return noiseTex;
    }
    const stamp = name + "|" + T.toFixed(3);
    if (stamp === feedStamp) return feedRT.texture;
    feedStamp = stamp;
    const f = FEEDS[name], st = stage(f.stage), c = st.cams[f.cam];
    st.update({ cast: f.cast, p: {}, cam: f.cam }, T, T, env);
    feedCam.fov = c.fov; feedCam.position.fromArray(c.pos); feedCam.lookAt(new THREE.Vector3().fromArray(c.look)); feedCam.updateProjectionMatrix();
    const tm = renderer.toneMapping; renderer.setRenderTarget(feedRT); renderer.render(st.scene, feedCam); renderer.setRenderTarget(null);
    return feedRT.texture;
  },
};
env.blankOsd.needsUpdate = true;
// full-screen CCTV / CRT view
const fsScene = new THREE.Scene(); const fsCam = new THREE.OrthographicCamera(-W / H, W / H, 1, -1, 0, 2); fsCam.position.z = 1;
const fsMat = Inter.screenMaterial("cctv"); fsMat.uniforms.linOut.value = 0;
const fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2 * 4 / 3, 2), fsMat); fsScene.add(fsQuad); fsScene.background = new THREE.Color(0x020203);
const fsBezel = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.2), new THREE.MeshBasicMaterial({ color: 0x0b0c0e })); fsBezel.position.z = -0.5; fsScene.add(fsBezel);
const fsOsd = Inter.osdCanvas();

// ---------------------------------------------------------------- timeline helpers
let TL = null, overlay = null;
function shotAt(t) {
  const s = TL.shots; let lo = 0, hi = s.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (s[m].start <= t) lo = m; else hi = m - 1; }
  return s[lo];
}
function noise1(t, s) { return Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.7 + s * 2.1) * 0.3 + Math.sin(t * 5.9 + s * 3.7) * 0.2; }

const V = (a) => new THREE.Vector3().fromArray(a);
function camFor(shot, st, tau, T) {
  const pr = shot.camDef || st.cams[shot.cam] || Object.values(st.cams)[0];
  let pos = V(pr.pos || [0, 1.5, 4]), look = V(pr.look || [0, 1.2, 0]), fov = pr.fov || 35;
  const subj = st.subject && st.subject.root;
  if (pr.rel && subj) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), subj.rotation.y);
    // offsets are authored in the subject's frame with the subject facing -Z
    const flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    pos = pos.applyQuaternion(flip).applyQuaternion(q).add(subj.position); look = look.applyQuaternion(flip).applyQuaternion(q).add(subj.position);
  }
  if (st.camOffset) { const o = V(st.camOffset); pos.add(o); look.add(o); }
  if (pr.follow && subj && (shot.mv === "track")) { const dx = subj.position.x - look.x; look.x += dx; pos.x += dx * 0.85; look.z += (subj.position.z - look.z) * 0.5; }
  if (pr.vehicle && st.vehiclePos) { pos.add(st.vehiclePos); look.add(st.vehiclePos); }
  const dur = Math.max(0.5, shot.end - shot.start);
  const k = ease(tau / dur);
  const dir = look.clone().sub(pos); const dist = dir.length(); dir.normalize();
  const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
  let focus = dist, shake = 0.0035;
  switch (shot.mv) {
    case "push": pos.addScaledVector(dir, dist * 0.16 * k); break;
    case "pull": pos.addScaledVector(dir, dist * 0.16 * (1 - k)); break;
    case "orbit_l": case "orbit_r": { const a = (shot.mv === "orbit_l" ? -1 : 1) * 0.28 * (k - 0.5); const off = pos.clone().sub(look).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); pos = look.clone().add(off); break; }
    case "truck_l": case "truck_r": { const sgn = shot.mv === "truck_l" ? -1 : 1; const o = right.clone().multiplyScalar(dist * 0.14 * (k - 0.5) * sgn); pos.add(o); look.add(o); break; }
    case "crane_up": case "crane_down": { const sgn = shot.mv === "crane_up" ? 1 : -1; pos.y += dist * 0.2 * (k - 0.5) * sgn; look.y += dist * 0.05 * (k - 0.5) * sgn; break; }
    case "snap_zoom": { const z = tau < 0.2 ? 1.32 + (0.9 - 1.32) * (1 - Math.pow(1 - tau / 0.2, 3)) : 0.9 - 0.05 * k; fov *= z; break; }
    case "shake": shake = 0.02 * Math.max(0.15, 1 - tau / 1.2); pos.addScaledVector(dir, dist * 0.05 * k); break;
    case "rack": { const kk = ease((tau - 0.3) / 1.0); focus = dist * (0.35 + 0.65 * kk); pos.addScaledVector(dir, dist * 0.06 * k); break; }
    case "static": pos.addScaledVector(dir, dist * 0.02 * k); shake = 0.0015; break;
    default: pos.addScaledVector(dir, dist * 0.05 * k); // drift / track
  }
  const sd = (shot.start * 7.13) % 100;
  pos.x += noise1(T, sd) * dist * shake; pos.y += noise1(T, sd + 9) * dist * shake * 0.7;
  look.x += noise1(T * 0.8, sd + 3) * dist * shake * 0.5; look.y += noise1(T * 0.8, sd + 5) * dist * shake * 0.4;
  if (shot.mv !== "rack") focus = pos.distanceTo(look);
  return { pos, look, fov, focus, ap: pr.ap ?? 0.15, feed: pr.feed, crt: pr.crt };
}

function flashAt(t) {
  let f = [0, 0, 0], red = 0;
  for (const e of TL.fx) {
    const a = t - e.t;
    if (a < 0 || a > (e.dur || 0.3)) continue;
    const k = 1 - a / (e.dur || 0.3);
    if (e.type === "flash") { f = [f[0] + 0.55 * k, f[1] + 0.55 * k, f[2] + 0.55 * k]; }
    if (e.type === "red") { red = Math.max(red, 0.65 * k); f[0] += 0.25 * k; }
  }
  return { f, red };
}

// ---------------------------------------------------------------- API
window.setup = async (tl) => {
  TL = tl;
  await document.fonts.ready;
  for (const fam of ["Anton", "Oswald", "Inter"]) await document.fonts.load(`700 40px ${fam}`).catch(() => {});
  overlay = new Overlay(document.getElementById("ov"), tl);
  // pre-build every stage used, so frame times are steady and textures exist
  const keys = new Set(tl.shots.map((s) => s.set));
  for (const f of Object.values(FEEDS)) keys.add(f.stage);
  for (const k of keys) stage(k);
  renderer.compile(new THREE.Scene(), camera);
  return [...keys];
};

window.renderFrame = (n, opts = {}) => {
  const t = n / TL.fps;
  const shot = shotAt(t);
  const tau = t - shot.start;
  const st = stage(shot.set);
  st.update(shot, tau, t, env);
  const c = camFor(shot, st, tau, t);
  const fl = flashAt(t);
  if (c.feed) {
    const feedName = shot.p?.feed || "bank_wheeler";
    fsMat.uniforms.map.value = env.feed(feedName, t);
    fsOsd.userData.draw({ tl: "CAM 02", tr: feedName.includes("wheeler") ? "01-06-1995" : "", bl: Inter.timeCode(t), rec: true });
    fsMat.uniforms.osd.value = fsOsd; fsMat.uniforms.time.value = t; fsMat.uniforms.noise.value = 0.07;
    const s = 1 + 0.12 * ease(tau / Math.max(0.5, shot.end - shot.start));
    fsQuad.scale.set(s * (c.crt ? 1 : 1.34), s * (c.crt ? 1 : 1.0), 1);
    renderer.setRenderTarget(null); renderer.render(fsScene, fsCam);
  } else {
    camera.fov = c.fov; camera.position.copy(c.pos); camera.lookAt(c.look); camera.updateProjectionMatrix();
    post.render(st.scene, camera, { grade: shot.grade, focus: c.focus, aperture: c.ap, frame: n, flash: fl.f, redTint: fl.red });
  }
  overlay.update(t, opts.clean);
};
window.stageList = () => Object.keys(stages);
