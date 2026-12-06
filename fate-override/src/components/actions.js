// =====================================================================
//  Actions = procedural animation clips for the rig.
//  A clip is f(τ, ctx) -> pose. τ = seconds since shot start.
//  Pose keys are joint rotations [x,y,z] (or a number = x) + root offsets.
// =====================================================================
import { applyFace, holdProp, clearProps } from "./rig.js";

const S = Math.sin, C = Math.cos, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const v3 = (p) => (Array.isArray(p) ? p : [p || 0, 0, 0]);

const REST = {
  hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  lSh: [0, 0, 0.1], lEl: [0, 0, 0], lWr: [0, 0, 0], rSh: [0, 0, -0.1], rEl: [0, 0, 0], rWr: [0, 0, 0],
  lTh: [0, 0, 0], lKn: [0, 0, 0], lAn: [0, 0, 0], rTh: [0, 0, 0], rKn: [0, 0, 0], rAn: [0, 0, 0],
};

function base(t, seed = 1, amp = 1) {
  // breathing + gentle weight shift so nobody is ever frozen
  const b = S(t * 2.1 + seed) * 0.012 * amp, w = S(t * 0.7 + seed * 2) * 0.03 * amp;
  return {
    hips: [0, w * 0.5, w * 0.4], spine: [b, 0, -w * 0.3], chest: [b, 0, 0], neck: [0, 0, 0],
    head: [S(t * 0.9 + seed) * 0.03 * amp, S(t * 0.53 + seed) * 0.06 * amp, 0],
    lSh: [S(t * 1.1 + seed) * 0.03, 0, 0.12 + b], lEl: [-0.18, 0, 0], lWr: [0, 0, 0],
    rSh: [S(t * 1.2 + seed + 1) * 0.03, 0, -0.12 - b], rEl: [-0.18, 0, 0], rWr: [0, 0, 0],
    lTh: [0, 0, 0.02], lKn: [0.02, 0, 0], lAn: [0, 0, 0], rTh: [0, 0, -0.02], rKn: [0.02, 0, 0], rAn: [0, 0, 0],
  };
}
const merge = (a, b) => Object.assign(a, b);

function walkCycle(t, speed = 1, amp = 1) {
  const f = 1.85 * speed, ph = t * f * PI;
  const sw = S(ph) * 0.42 * amp;
  return {
    lTh: [sw, 0, 0.02], rTh: [-sw, 0, -0.02],
    lKn: [Math.max(0, -S(ph - 0.9)) * 0.75 * amp + 0.05, 0, 0], rKn: [Math.max(0, S(ph - 0.9)) * 0.75 * amp + 0.05, 0, 0],
    lAn: [-Math.max(0, S(ph)) * 0.2, 0, 0], rAn: [-Math.max(0, -S(ph)) * 0.2, 0, 0],
    lSh: [-sw * 0.75, 0, 0.12], rSh: [sw * 0.75, 0, -0.12], lEl: [-0.35 - Math.max(0, sw) * 0.4, 0, 0], rEl: [-0.35 - Math.max(0, -sw) * 0.4, 0, 0],
    hips: [0, S(ph) * 0.08, 0], spine: [0.05 * speed, -S(ph) * 0.06, 0], chest: [0, -S(ph) * 0.05, 0],
    _bob: Math.abs(C(ph)) * 0.035 * amp,
  };
}
const SIT = {
  lTh: [-1.5, 0, 0.06], rTh: [-1.5, 0, -0.06], lKn: [1.45, 0, 0], rKn: [1.45, 0, 0], lAn: [0.05, 0, 0], rAn: [0.05, 0, 0],
  _sit: 0.47,
};

// ---------------------------------------------------------------- clips
// Each returns pose; may set ctx.face overrides, ctx.props, ctx.move (root motion along path)
export const CLIPS = {
  stand: (t, c) => base(t, c.seed),
  idle: (t, c) => base(t, c.seed),
  look: (t, c) => merge(base(t, c.seed), { head: [0, c.lookYaw ?? 0.6, 0], neck: [0, (c.lookYaw ?? 0.6) * 0.4, 0] }),
  walk: (t, c) => { c.move = { speed: 1.25 }; return merge(base(t, c.seed, 0.3), walkCycle(t, 1)); },
  walk_fast: (t, c) => { c.move = { speed: 1.9 }; return merge(base(t, c.seed, 0.3), walkCycle(t, 1.35, 1.2)); },
  walk_bag: (t, c) => { c.move = { speed: 1.25 }; c.props = { r: "bag" }; const p = merge(base(t, c.seed, 0.3), walkCycle(t, 1)); p.rSh = [0.05, 0, -0.18]; p.rEl = [-0.1, 0, 0]; return p; },
  walk_stare: (t, c) => { c.move = { speed: 1.0 }; const p = merge(base(t, c.seed, 0.3), walkCycle(t, 0.85)); p.head = [0, -0.9, 0]; p.neck = [0, -0.4, 0]; c.face = { gazeX: -0.6 }; return p; },
  run: (t, c) => { c.move = { speed: 3.2 }; const p = merge(base(t, c.seed, 0.3), walkCycle(t, 1.9, 1.5)); p.spine[0] = 0.25; return p; },
  confident: (t, c) => {
    const p = base(t, c.seed);
    return merge(p, { chest: [-0.08, 0, 0], head: [-0.12 + S(t) * 0.02, S(t * 0.5) * 0.08, 0],
      lSh: [0.25, 0, 0.75], lEl: [-1.9, 0, 0], lWr: [0, 0, 0.3], rSh: [0.25, 0, -0.75], rEl: [-1.9, 0, 0], rWr: [0, 0, -0.3] });
  },
  smug_wait: (t, c) => merge(base(t, c.seed), {
    lSh: [-0.9, 0.5, 0.25], lEl: [-1.9, 0, 0], rSh: [-0.85, -0.5, -0.25], rEl: [-1.95, 0, 0], head: [-0.06, S(t * 0.6) * 0.15, 0.05] }),
  nervous: (t, c) => {
    const p = base(t, c.seed, 1.4);
    const look = S(t * 2.3) > 0 ? 0.6 : -0.6;
    p.head = [0.05, look * ease((Math.abs(S(t * 2.3)) - 0.2) * 3), 0]; p.neck = [0, p.head[1] * 0.3, 0];
    p.lSh = [-0.35, 0, 0.2]; p.lEl = [-1.3 + S(t * 6) * 0.1, 0, 0]; p.rSh = [-0.35, 0, -0.2]; p.rEl = [-1.3 - S(t * 6) * 0.1, 0, 0];
    p.spine[0] = 0.08; c.face = { dart: 1 };
    return p;
  },
  shock: (t, c) => {
    const k = easeOut(t / 0.22);
    const p = base(t, c.seed, 0.3);
    const tr = S(t * 40) * 0.01 * (t > 0.3 ? 1 : 0);
    p.spine = [-0.18 * k, 0, 0]; p.head = [-0.12 * k + tr, 0, 0];
    p.lSh = [-1.7 * k, 0.2, 0.35 * k]; p.lEl = [-1.6 * k, 0, 0]; p.rSh = [-1.7 * k, -0.2, -0.35 * k]; p.rEl = [-1.6 * k, 0, 0];
    p.lWr = [0.4 * k, 0, 0]; p.rWr = [0.4 * k, 0, 0];
    p._z = -0.12 * k; p._y = S(clamp(t / 0.3) * PI) * 0.05;
    if (c.sitting) { Object.assign(p, SIT); p.spine = [-0.25 * k, 0, 0]; }
    return p;
  },
  freeze: (t, c) => {
    const p = base(0, c.seed, 0);
    const tr = S(t * 37) * 0.004;
    p.lSh = [-0.6, 0, 0.3]; p.lEl = [-1.2, 0, 0]; p.rSh = [-0.6, 0, -0.3]; p.rEl = [-1.2, 0, 0];
    p.head = [tr, tr, 0]; p.spine = [-0.04, 0, 0];
    c.face = { lid: -0.2, gazeX: 0, gazeY: 0, dart: 0 };
    return p;
  },
  phone_pickup: (t, c) => {
    const k = ease((t - 0.25) / 0.6);
    const p = base(t, c.seed);
    c.props = { r: "handset" };
    p.rSh = [-0.5 - 0.4 * k, -0.3, -0.25 - 0.35 * k]; p.rEl = [-0.6 - 1.7 * k, 0, 0]; p.rWr = [0, 0, -0.2]; p.head = [0, 0.1, 0.12 * k];
    c.handsetRot = k;
    return p;
  },
  phone_talk: (t, c) => {
    const p = base(t, c.seed);
    c.props = { r: "handset" }; c.handsetRot = 1;
    p.rSh = [-0.9, -0.3, -0.6]; p.rEl = [-2.3, 0, 0]; p.rWr = [0, 0, -0.2]; p.head = [S(t * 1.7) * 0.05, 0.1, 0.12];
    p.lSh = [-0.2, 0, 0.15]; p.lEl = [-0.6, 0, 0];
    return p;
  },
  hangup: (t, c) => {
    const k = 1 - ease(t / 0.55);
    const p = base(t, c.seed);
    c.props = k > 0.05 ? { r: "handset" } : {}; c.handsetRot = k;
    p.rSh = [-0.4 - 0.5 * k, -0.3, -0.2 - 0.4 * k]; p.rEl = [-0.9 - 1.4 * k, 0, 0];
    p.spine = [0.1 * (1 - k), 0, 0];
    return p;
  },
  read: (t, c) => {
    const p = base(t, c.seed, 0.5);
    c.props = { r: "paper" };
    p.head = [0.35, 0, 0]; p.rSh = [-0.9, -0.2, -0.1]; p.rEl = [-1.2, 0, 0]; p.lSh = [-0.9, 0.2, 0.1]; p.lEl = [-1.2, 0, 0];
    c.face = { gazeY: -0.6 };
    if (c.sitting) Object.assign(p, SIT);
    return p;
  },
  examine: (t, c) => {
    const p = base(t, c.seed, 0.5);
    c.props = { r: "magnifier", l: "paper" };
    p.spine = [0.25, 0, 0]; p.head = [0.3, S(t * 0.8) * 0.08, 0];
    p.rSh = [-1.2, -0.3, -0.1]; p.rEl = [-1.5, 0, 0]; p.lSh = [-0.9, 0.3, 0.1]; p.lEl = [-1.1, 0, 0];
    c.face = { gazeY: -0.5 };
    if (c.sitting) Object.assign(p, SIT);
    return p;
  },
  point: (t, c) => {
    const k = ease(t / 0.4);
    const p = base(t, c.seed);
    p.rSh = [-1.45 * k, -0.25, -0.1]; p.rEl = [-0.1, 0, 0]; p.head = [0, -0.25, 0];
    if (c.sitting) Object.assign(p, SIT);
    return p;
  },
  point_out: (t, c) => { // seated driver pointing to the door
    const k = ease(t / 0.35);
    const p = merge(base(t, c.seed, 0.5), SIT);
    p.chest = [0, 0.6 * k, 0]; p.head = [0, 0.7 * k, 0];
    p.rSh = [-1.3 * k, 0.5, -0.4]; p.rEl = [-0.15, 0, 0]; p.lSh = [-1.1, 0, 0.1]; p.lEl = [-0.4, 0, 0];
    return p;
  },
  think: (t, c) => {
    const p = base(t, c.seed);
    p.rSh = [-0.9, -0.5, -0.1]; p.rEl = [-2.2, 0, 0]; p.rWr = [0.3, 0, 0];
    p.lSh = [-0.6, 0.6, 0.2]; p.lEl = [-1.6, 0, 0]; p.head = [-0.05, 0.1, 0.1];
    c.face = { gazeX: 0.4, gazeY: 0.4 };
    if (c.sitting) Object.assign(p, SIT);
    return p;
  },
  slump: (t, c) => {
    const p = base(t, c.seed, 0.6);
    p.spine = [0.22, 0, 0]; p.chest = [0.12, 0, 0]; p.head = [0.35, 0, 0];
    p.lSh = [0.1, 0, 0.05]; p.rSh = [0.1, 0, -0.05]; p.lEl = [-0.05, 0, 0]; p.rEl = [-0.05, 0, 0];
    return p;
  },
  facepalm: (t, c) => {
    const k = ease((t - 0.1) / 0.35);
    const p = base(t, c.seed);
    p.rSh = [-1.35 * k, -0.55 * k, -0.15]; p.rEl = [-2.25 * k, 0, 0]; p.rWr = [0.4 * k, 0, 0];
    p.head = [0.18 * k, 0, 0];
    return p;
  },
  arrested: (t, c) => {
    const p = base(t, c.seed, 0.5);
    p.lSh = [0.55, 0, 0.25]; p.lEl = [-1.25, 0.4, 0]; p.rSh = [0.55, 0, -0.25]; p.rEl = [-1.25, -0.4, 0];
    p.head = [0.28, 0, 0]; p.spine = [0.08, 0, 0];
    return p;
  },
  sit_pass: (t, c) => {
    const p = merge(base(t, c.seed, 0.6), SIT);
    c.props = { l: "bag" };
    p.lSh = [-0.55, 0.2, 0.15]; p.lEl = [-0.8, 0, 0]; p.rSh = [-0.4, -0.1, -0.15]; p.rEl = [-0.9, 0, 0];
    return p;
  },
  relief: (t, c) => { const p = CLIPS.sit_pass(t, c); p.spine = [-0.15, 0, 0]; p.head = [-0.2, 0, 0]; return p; },
  sit_drive: (t, c) => {
    const p = merge(base(t, c.seed, 0.4), SIT);
    p.lSh = [-1.0, 0.1, 0.15]; p.lEl = [-0.6, 0, 0]; p.rSh = [-1.0, -0.1, -0.15]; p.rEl = [-0.6, 0, 0];
    p.head = [0, S(t * 0.4) * 0.1, 0];
    return p;
  },
  look_back: (t, c) => { const p = CLIPS.sit_drive(t, c); p.chest = [0, 0.5, 0]; p.head = [0, 0.9, 0]; p.rSh = [-0.2, 0, -0.1]; p.rEl = [-0.3, 0, 0]; return p; },
  sit_table: (t, c) => {
    const p = merge(base(t, c.seed, 0.5), SIT);
    p.lSh = [-0.75, 0.2, 0.1]; p.lEl = [-1.0, 0, 0]; p.rSh = [-0.75, -0.2, -0.1]; p.rEl = [-1.0, 0, 0];
    return p;
  },
  watch_tv: (t, c) => { const p = merge(base(t, c.seed, 0.5), SIT); p.spine = [-0.12, 0, 0]; p.lSh = [-0.4, 0, 0.2]; p.lEl = [-0.9, 0, 0]; p.rSh = [-0.4, 0, -0.2]; p.rEl = [-0.9, 0, 0]; return p; },
  point_tv: (t, c) => { const p = CLIPS.watch_tv(t, c); const k = ease(t / 0.3); p.spine = [0.15 * k, 0, 0]; p.rSh = [-1.4 * k, -0.1, -0.1]; p.rEl = [-0.1, 0, 0]; return p; },
  rub_face: (t, c) => {
    const p = base(t, c.seed);
    const r = S(t * 5) * 0.12;
    p.lSh = [-1.35, 0.55, 0.15]; p.lEl = [-2.2 + r, 0, 0]; p.rSh = [-1.35, -0.55, -0.15]; p.rEl = [-2.2 - r, 0, 0];
    p.lWr = [0.5, 0, 0]; p.rWr = [0.5, 0, 0]; p.head = [-0.1, 0, 0];
    c.face = { lid: 0.85 };
    return p;
  },
  smile_cam: (t, c) => {
    const p = base(t, c.seed);
    p.head = [-0.15, 0, 0.06]; p.chest = [-0.05, 0, 0];
    c.face = { smile: 0.95, open: 0.25, gazeY: 0.5, lid: 0.1 };
    const k = ease((t - 0.6) / 0.4) * (1 - ease((t - 2.2) / 0.4));
    p.rSh = [-1.0 * k, 0, -0.5 * k - 0.1]; p.rEl = [-1.3 * k, 0, 0]; p.rWr = [0, 0, S(t * 9) * 0.3 * k];
    return p;
  },
  polaroid: (t, c) => {
    const p = base(t, c.seed, 0.5);
    c.props = { r: "camera" };
    p.rSh = [-1.5, 0.2, -0.05]; p.rEl = [-0.6, 0, 0]; p.rWr = [0, PI, 0]; p.lSh = [-1.3, -0.3, 0.1]; p.lEl = [-0.8, 0, 0];
    p.head = [-0.05, 0, 0];
    c.face = { smile: 0.6, smirk: 0.2 };
    return p;
  },
  demand: (t, c) => {
    const p = base(t, c.seed, 0.6);
    p.spine = [0.18, 0, 0]; p.head = [-0.1, 0, 0];
    p.rSh = [-1.1, 0, -0.15]; p.rEl = [-0.5 + S(t * 3) * 0.08, 0, 0]; p.lSh = [-0.3, 0, 0.15]; p.lEl = [-0.5, 0, 0];
    return p;
  },
  hand_over: (t, c) => {
    const k = ease(t / 0.6);
    const p = base(t, c.seed, 0.5);
    p.spine = [0.12 + 0.1 * k, 0, 0];
    p.rSh = [-0.5 - 1.0 * k, -0.15, -0.15]; p.rEl = [-1.2 + 1.0 * k, 0, 0]; p.rWr = [0, 0, 0];
    if (c.props == null && c.handItem) c.props = { r: c.handItem };
    return p;
  },
  // thumbnail pose: holds an item up beside the face (c.handItem), elbow bent
  hold_up: (t, c) => {
    const p = base(t, c.seed, 0.4);
    p.rSh = [-1.35, 0.1, -0.4]; p.rEl = [-1.25, 0, 0]; p.rWr = [-0.2, 0, 0];
    p.lSh = [0.15, 0, 0.12]; p.lEl = [-0.3, 0, 0];
    c.props = { r: c.handItem || "lemon" }; c.propScale = 2.2;
    return p;
  },
  realize: (t, c) => {
    const k = ease((t - 0.35) / 0.4);
    const p = base(t, c.seed, 0.3);
    p.spine = [0.15 - 0.2 * k, 0, 0]; p.head = [0, 0, 0];
    p.lSh = [-0.4 - 1.6 * k, 0.4 * k, 0.25 + 0.6 * k]; p.lEl = [-0.4 - 1.8 * k, 0, 0];
    p.rSh = [-0.4 - 1.6 * k, -0.4 * k, -0.25 - 0.6 * k]; p.rEl = [-0.4 - 1.8 * k, 0, 0];
    c.face = { lid: -0.2 };
    return p;
  },
  grab: (t, c) => {
    const k = easeOut(t / 0.25);
    const p = base(t, c.seed, 0.3);
    p.spine = [0.4 * k, 0, 0]; p.rSh = [-1.6 * k, -0.1, -0.05]; p.rEl = [-0.05, 0, 0]; p.lSh = [-0.6, 0.2, 0.3]; p.lEl = [-0.8, 0, 0];
    p._z = 0.12 * k;
    return p;
  },
  duck: (t, c) => {
    const k = easeOut(t / 0.3);
    const p = base(t, c.seed, 0.3);
    p.spine = [0.5 * k, 0, 0]; p.head = [0.2 * k, 0, 0];
    p.lTh = [-0.9 * k, 0, 0.1]; p.rTh = [-0.9 * k, 0, -0.1]; p.lKn = [1.6 * k, 0, 0]; p.rKn = [1.6 * k, 0, 0];
    p.lSh = [-2.4 * k, 0.3, 0.3]; p.lEl = [-1.2 * k, 0, 0]; p.rSh = [-2.4 * k, -0.3, -0.3]; p.rEl = [-1.2 * k, 0, 0];
    p._y = -0.32 * k; p._z = -0.15 * k;
    return p;
  },
  bike: (t, c) => {
    c.move = { speed: 4.2 }; c.bike = true;
    const ph = t * 6.5;
    const p = base(t, c.seed, 0.3);
    p.spine = [0.38, 0, 0]; p.head = [-0.3, 0, 0];
    p.lSh = [-1.15, 0.05, 0.12]; p.lEl = [-0.35, 0, 0]; p.rSh = [-1.15, -0.05, -0.12]; p.rEl = [-0.35, 0, 0];
    p.lTh = [-1.05 + S(ph) * 0.45, 0, 0.05]; p.rTh = [-1.05 - S(ph) * 0.45, 0, -0.05];
    p.lKn = [1.2 + C(ph) * 0.45, 0, 0]; p.rKn = [1.2 - C(ph) * 0.45, 0, 0];
    p._y = 0.12;
    return p;
  },
  show: (t, c) => { const p = base(t, c.seed, 0.6); c.props = { r: "paper" }; p.rSh = [-1.3, -0.2, -0.1]; p.rEl = [-0.4, 0, 0]; p.spine = [0.1, 0, 0]; if (c.sitting) Object.assign(p, SIT); return p; },
  stand_red: (t, c) => { const p = base(t, c.seed, 0.8); p.lSh = [-0.2, 0, 0.6]; p.lEl = [-0.4, 0, 0]; p.rSh = [-0.2, 0, -0.6]; p.rEl = [-0.4, 0, 0]; p.head = [0.1, S(t) * 0.2, 0]; return p; },
  shrug: (t, c) => {
    const k = ease((t - 0.15) / 0.35);
    const p = base(t, c.seed);
    p.chest = [0, 0, 0]; p.lSh = [-0.4 * k, 0.6 * k, 0.5 * k]; p.lEl = [-1.5 * k, 0, 0]; p.rSh = [-0.4 * k, -0.6 * k, -0.5 * k]; p.rEl = [-1.5 * k, 0, 0];
    p.lWr = [0, -0.8 * k, 0]; p.rWr = [0, 0.8 * k, 0]; p.head = [0, 0, 0.12 * k]; p._sh = 0.03 * k;
    return p;
  },
  confused: (t, c) => { const p = base(t, c.seed); p.head = [0, 0.1, 0.18]; p.rSh = [-0.8, -0.3, -0.2]; p.rEl = [-1.6, 0, 0]; p.rWr = [0, 0.8, 0]; return p; },
  lineup: (t, c) => base(t, c.seed),
};

// ---------------------------------------------------------------- apply
const JOINTS = Object.keys(REST);
export function applyPose(h, pose, mix = null) {
  for (const j of JOINTS) {
    const r = v3(pose[j] ?? REST[j]);
    const zf = (j === "lSh" || j === "rSh" || j === "lTh" || j === "rTh") ? -1 : 1;
    h.J[j].rotation.set(r[0], r[1], r[2] * zf);
  }
  const sit = pose._sit ? pose._sit - h.hipY : 0;
  h.J.hips.position.y = h.hipY + (pose._bob || 0) + sit + (pose._y || 0);
  h.J.hips.position.z = pose._z || 0;
  h.J.chest.position.y = 0.38 + (pose._sh || 0);
}

// Run a clip on a character, including face and props. Returns ctx (root motion etc.)
export function animate(h, clip, emo, t, extra = {}) {
  const ctx = Object.assign({ seed: h.spec.seed || 1 }, extra);
  const fn = CLIPS[clip] || CLIPS.stand;
  const pose = fn(t, ctx);
  applyPose(h, pose);
  // props
  clearProps(h);
  if (ctx.props) for (const [side, kind] of Object.entries(ctx.props)) {
    const p = holdProp(h, side, kind);
    if (p && kind === "handset") { p.rotation.set(0, 0, 0); p.position.set(0, 0.02, 0.0); }
    if (p && kind === "paper") { p.rotation.set(-1.2, 0, 0); p.position.set(0, -0.02, 0.06); }
    if (p && kind === "bag") { p.rotation.set(0, 0, 0); p.position.set(0, 0, 0); }
    if (p && kind === "magnifier") { p.rotation.set(-0.6, 0, 0); }
    if (p && kind === "lemon") { p.position.set(0, -0.06, 0.07); p.scale.setScalar(ctx.propScale || 1); }
    if (p && kind === "camera") { p.rotation.set(0, 0, 0); p.position.set(0, -0.04, 0.06); }
  }
  applyFace(h, emo, t, ctx.face || {});
  return ctx;
}
