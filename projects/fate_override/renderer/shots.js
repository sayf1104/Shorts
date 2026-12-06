// =====================================================================
//  SHOT LIST — "5 Dumbest Robbers Ever". Every shot is anchored to narration word timestamps,
//  so re-timing the voice re-times the edit. Coordinates in metres (see sets.js).
//  Shot: { name, start, set, actors[], props[], cam, ov (overlay), sfx [[localT, type, gain]], music, filter, capY }
// =====================================================================
const PI = Math.PI;

export function buildShots(tl) {
  const seg = (id) => tl.segments.find((s) => s.id === id);
  const w = (id, i) => seg(id).words[i].start;
  const we = (id, i) => seg(id).words[i].end;
  const beat = (id) => tl.beats.find((b) => b.id === id);
  const S = [];
  const shot = (name, start, def) => S.push({ name, start, ...def });

  // shared stagings ---------------------------------------------------
  const ECU = { p: [0.03, 1.68, 1.3], l: [0, 1.66, 0], fov: 30 };               // hook frame 1 == loop end
  const shocked3 = (time) => ({ c: "robber3", p: [0, 0, 0], r: 0, emo: "shocked", pose: "panic", time, seed: 4 });

  // taxi helpers (car faces +x; car-local (lx, ly, lz) -> world (cx + lz, ly, cz - lx))
  const TX = (cx, cz) => (lx, ly, lz) => [cx + lz, ly, cz - lx];

  // =================================================================== HOOK
  const H = beat("hook");
  shot("hook_ecu", 0, {
    set: "dark", actors: [shocked3()], cam: { ...ECU, p2: [0.03, 1.68, 1.18], hand: 0 },
    ov: { headline: true }, sfx: [[0, "impact", 1.1], [0, "riser", 0.7]], music: [[0, "start"]],
  });
  shot("hook_dye", w("hook1", 2) - 0.05, {          // "so bad" -> red dye burst (no context revealed)
    set: "studio", props: [{ k: "cashBig", p: [0, 0.0, 0], r: [0, 0.4, 0] }, { k: "dye", p: [0, 0.12, 0], time: 0.12, extra: 0.6 }],
    cam: { p: [1.3, 0.7, 2.0], l: [0, 0.35, 0], p2: [1.5, 0.8, 2.4], fov: 34 },
    ov: { headline: true }, sfx: [[0.12, "splash", 1]],
  });
  shot("hook_teller", w("hook1", 5) - 0.02, {     // "robbing a bank" -> confused bank employee
    set: "bankUS", actors: [{ c: "teller", p: [-1, 0, -2.0], r: 0, pose: "phoneDesk", hold: { L: "handset" }, emo: [[0, "neutral"], [0.15, "confused"]], look: [[0, [0, 0]], [0.2, [0.25, 0.08]]], eye: [0.6, 0.2] }],
    props: [{ k: "deskPhone", p: [-0.65, 1.11, -1.5], r: [0, -0.3, 0] }],
    cam: { p: [-0.75, 1.58, -0.25], l: [-1, 1.52, -2], p2: [-0.82, 1.56, -0.45], fov: 30 },
    ov: { headline: true }, sfx: [[0, "whoosh", 0.6]],
  });
  shot("hook_lemon", w("hook2", 0) - 0.02, {      // mysterious lemon
    set: "studio", props: [{ k: "lemon", p: [0, 0.038, 0], r: (lt) => [0, 0.6 + lt * 0.5, 0], s: 1 }],
    cam: { p: [0.3, 0.1, 0.44], l: [0, 0.04, 0], p2: [0.2, 0.08, 0.32], fov: 30, ease: "linear" },
    ov: { headline: true }, sfx: [[0, "hit", 0.9]], exposure: 1.1,
  });
  shot("hook_cuffs", w("hook2", 4) - 0.03, {      // "the police catch you"
    set: "night", actors: [{ c: "cop", p: [-2.2, 0.16, -4.6], r: 0.25, pose: "offer", hold: { R: "cuffs" }, emo: "focused", seed: 2 }],
    props: [{ k: "policeCar", p: [0.2, 0, -2.2], r: [0, -0.5, 0] }],
    cam: { p: [-2.6, 1.0, -3.2], l: [-2.2, 1.35, -4.4], p2: [-2.5, 1.05, -3.45], fov: 32 },
    ov: { headline: true }, sfx: [[0.0, "siren", 0.7], [0.1, "cuff", 0.8]],
  });
  // lineup: five suspects with placards (editorial ranking 5..1)
  const LX = [-1.24, -0.62, 0, 0.62, 1.24];
  const lineupCast = ["robberA", "robber4", "robber3", "robber2", "lemonMan"];
  const lineupActors = (emos, poses, extra = {}) => lineupCast.map((c, k) => ({
    c, p: [LX[k], 0, -0.62], r: 0, pose: poses ? poses[k] : "holdPlacard",
    emo: emos[k], seed: k + 3, look: extra.look ? extra.look[k] : [0, 0], ...(extra.all || {}),
  }));
  const placards = LX.map((x, k) => ({ k: "placard" + (5 - k), p: [x, 1.12, -0.36], r: [-0.1, 0, 0] }));
  shot("hook_lineup", w("hook3", 0) - 0.05, {
    set: "lineup", props: placards,
    actors: lineupActors([[[0, "neutral"], [1.2, "confused"]], [[0, "smug"]], [[0, "neutral"], [1.6, "disbelief"]], [[0, "scared"]], [[0, "neutral"], [2.0, "smug"]]]),
    cam: { p: [-1.5, 1.55, 1.9], l: [-1.24, 1.45, -0.6], p2: [0.0, 1.35, 7.2], l2: [0, 1.15, -0.6], fov: 36, fov2: 34, ease: "inOut" },
    ov: { headline: true }, sfx: [[0, "whoosh", 0.7], [w("hook3", 2) - w("hook3", 0) + 0.05, "flash", 0.9], [w("hook3", 8) - w("hook3", 0) + 0.05, "flash", 1]],
  });

  // =================================================================== #5 THE PHONE CALL (Fairfield, CT, 2010)
  const B5 = beat("s5");
  shot("s5_plan", B5.start, {
    set: "hideout",
    actors: [
      { c: "robberA", p: [-0.4, 0, -0.78], r: 0.15, pose: [[0, "lean"], [1.3, "point"]], emo: [[0, "focused"], [1.2, "grin"]], look: [[0, [0, -0.45]], [1.3, [0.5, -0.1]]], seed: 1 },
      { c: "robberB", p: [0.48, 0, -0.72], r: -0.35, pose: "lean", emo: [[0, "neutral"], [1.4, "happy"]], look: [[0, [0, -0.5]], [1.4, [-0.5, -0.05]]], seed: 2 },
    ],
    cam: { p: [0.3, 2.7, 2.2], l: [0, 0.9, -0.3], p2: [0.15, 1.85, 2.15], l2: [0, 1.38, -0.6], fov: 36 },
    sfx: [[0, "whoosh", 0.8], [0.12, "boom", 1]],
  });
  shot("s5_call", w("s5a", 4) - 0.12, {              // "called the bank ahead of time"
    set: "hideout",
    actors: [
      { c: "robberA", p: [-0.4, 0, -0.78], r: 0.15, pose: "phone", hold: { R: "cellphone" }, emo: "grin", talk: true, look: [0.1, 0], seed: 1 },
      { c: "robberB", p: [0.35, 0, -1.45], r: -0.2, pose: "hips", emo: "smug", look: [-0.4, 0], seed: 2 },
    ],
    cam: { p: [0.05, 1.62, 0.72], l: [-0.4, 1.52, -0.8], p2: [-0.05, 1.62, 0.5], fov: 34 },
    sfx: [[0.05, "dial", 0.8]],
  });
  shot("s5_teller", w("s5b", 0) - 0.1, {             // "and told them to have the cash ready"
    set: "bankUS",
    actors: [{ c: "teller", p: [-1, 0, -2.0], r: 0, pose: "phoneDesk", hold: { L: "handset" }, emo: [[0, "neutral"], [0.5, "confused"], [w("s5b", 6) - w("s5b", 0) + 0.1, "disbelief"]], look: [[0, [0, 0]], [0.6, [0.2, 0.05]]], eye: [0.4, 0.1], seed: 5 }],
    props: [{ k: "deskPhone", p: [-0.65, 1.11, -1.5], r: [0, -0.3, 0] }],
    cam: { p: [-0.35, 1.62, -0.1], l: [-1, 1.5, -2], p2: [-0.7, 1.58, -0.5], fov: 32 },
    sfx: [[0, "ring", 0.6]],
  });
  shot("s5_walk", w("s5c", 0) - 0.08, {              // "When they showed up,"
    set: "day",
    actors: [
      { c: "robberA", walk: { from: [-4.2, 0.16, -5.0], to: [-1.9, 0.16, -5.0], t0: 0, t1: 0.9 }, r: PI / 2, pose: "idle", emo: "smug", look: [-0.5, 0], seed: 1 },
      { c: "robberB", walk: { from: [-4.9, 0.16, -4.6], to: [-2.6, 0.16, -4.6], t0: 0, t1: 0.9 }, r: PI / 2, pose: "idle", emo: "grin", look: [-0.4, 0], seed: 2 },
    ],
    cam: { p: [-4.6, 1.3, -1.4], l: [-3.6, 1.2, -5], p2: [-2.8, 1.35, -1.6], l2: [-2.1, 1.3, -5], fov: 36, ease: "linear" },
    sfx: [[0, "whoosh", 0.6]],
  });
  shot("s5_police", w("s5c", 4) - 0.1, {             // "police were waiting."
    set: "day",
    actors: [
      { c: "robberA", p: [-1.9, 0.16, -5.0], r: PI / 2 + 0.3, pose: [[0, "freeze"], [0.35, "handsUp"]], emo: "shocked", seed: 1 },
      { c: "robberB", p: [-2.6, 0.16, -4.6], r: PI / 2 + 0.2, pose: [[0, "freeze"], [0.45, "handsUp"]], emo: "scared", seed: 2 },
      { c: "cop", p: [0.2, 0.16, -4.7], r: -PI / 2, pose: [[0, "idle"], [0.15, "point"]], emo: "focused", seed: 3 },
      { c: "cop2", p: [0.6, 0, -3.0], r: -PI / 2 - 0.3, pose: "hips", emo: "smug", seed: 6 },
    ],
    props: [{ k: "policeCar", p: [1.6, 0, -2.1], r: [0, PI / 2 + 0.25, 0] }],
    cam: { p: [-1.5, 1.5, 1.9], l: [-1.0, 1.15, -4.5], p2: [-1.55, 1.45, 1.55], fov: 46 },
    sfx: [[0, "siren", 0.9], [0.05, "impact", 0.9]],
  });

  // =================================================================== #4 THE PAY STUB (Chicago, 2008)
  const B4 = beat("s4");
  shot("s4_bank", B4.start, {
    set: "bankUS",
    actors: [
      { c: "robber4", walk: { from: [3.0, 0, 0.6], to: [1.05, 0, -0.45], t0: 0.1, t1: 1.3, ease: "out" }, r: -2.4, pose: "idle", emo: "smug", seed: 7 },
      { c: "teller2", p: [1, 0, -2.0], r: 0, pose: "idle", emo: "neutral", seed: 8 },
    ],
    cam: { p: [-1.6, 1.7, 2.6], l: [0.8, 1.2, -1.0], p2: [-0.9, 1.6, 2.0], fov: 38 },
    sfx: [[0, "whoosh", 0.8], [0.12, "boom", 1]],
  });
  shot("s4_note", w("s4a", 4) - 0.1, {               // "demand note on his own"
    set: "bankUS",
    actors: [
      { c: "robber4", p: [1.05, 0, -0.45], r: PI - 0.25, pose: "offer", hold: { R: "payStub" }, emo: "smug", look: [0.3, -0.15], seed: 7 },
      { c: "teller2", p: [1, 0, -2.0], r: 0, pose: "idle", emo: [[0, "neutral"], [0.4, "confused"]], seed: 8 },
    ],
    cam: { p: [2.3, 1.55, 0.25], l: [1.0, 1.35, -0.9], p2: [2.0, 1.5, 0.05], fov: 34 },
    sfx: [[0.1, "paper", 0.8]],
  });
  const stubFlip = w("s4a", 9) - 0.1;               // "pay stub" -> macro, the note flips over
  const STUB = [1.0, 1.115, -1.05];
  shot("s4_macro", stubFlip, {
    set: "bankUS",
    props: [{ k: "payStub", p: STUB, r: (lt) => [-PI / 2, 0, 0], fn: (lt, o, g) => {
      const u = Math.min(1, Math.max(0, (lt - 0.25) / 0.35));
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      g.rotation.set(-PI / 2, e * PI, 0); g.position.y = STUB[1] + Math.sin(e * PI) * 0.08 + 0.002;
      o.hlName.material.opacity = 0; o.hlAddr.material.opacity = 0;
    } }],
    cam: { p: [1.0, 1.62, -0.5], l: [1.0, 1.115, -1.05], p2: [1.02, 1.5, -0.62], fov: 30, noPunch: true },
    sfx: [[0.25, "paper", 1]],
  });
  shot("s4_fields", w("s4a", 11) - 0.1, {            // "and it had his NAME and home ADDRESS on it"
    set: "bankUS",
    props: [{ k: "payStub", p: [STUB[0], STUB[1] + 0.002, STUB[2]], r: [-PI / 2, PI, 0], fn: (lt, o) => {
      const tn = w("s4a", 15) - w("s4a", 11) + 0.1, ta = w("s4a", 18) - w("s4a", 11) + 0.1;
      const hn = Math.min(1, Math.max(0, (lt - tn) / 0.25)), ha = Math.min(1, Math.max(0, (lt - ta) / 0.3));
      o.hlName.material.opacity = 0.55 * hn; o.hlName.scale.x = 1.08 * Math.max(0.01, hn);
      o.hlAddr.material.opacity = 0.55 * ha; o.hlAddr.scale.x = 1.08 * Math.max(0.01, ha);
    } }],
    cam: { p: [0.98, 1.46, -0.78], l: [0.98, 1.115, -1.05], p2: [0.95, 1.4, -0.82], l2: [0.96, 1.115, -1.06], fov: 30, noPunch: true },
    sfx: [[w("s4a", 15) - w("s4a", 11) + 0.1, "marker", 0.9], [w("s4a", 18) - w("s4a", 11) + 0.1, "marker", 0.9]],
  });
  shot("s4_detective", w("s4c", 0) - 0.08, {         // "He basically identified himself."
    set: "office",
    actors: [{ c: "detective", p: [0, 0, -0.7], r: 0, pose: "magnify", hold: { R: "magnifier", L: "payStub" },
      emo: [[0, "focused"], [w("s4c", 2) - w("s4c", 0), "disbelief"]], look: [0, -0.15], seed: 9 }],
    cam: { p: [0.35, 1.6, 0.9], l: [0, 1.45, -0.6], p2: [0.22, 1.58, 0.55], fov: 32 },
    sfx: [[w("s4c", 2) - w("s4c", 0) + 0.02, "error", 1]],
  });
  shot("s4_arrest", w("s4c", 3) - 0.05, {            // "himself." -> arrested at home
    set: "night",
    actors: [
      { c: "robber4", p: [-2.4, 0.16, -4.8], r: 0.2, pose: [[0, "cuffed"], [0.35, "facepalm"]], emo: "sad", seed: 7 },
      { c: "cop2", p: [-1.65, 0.16, -5.35], r: -0.4, pose: "hips", emo: "smug", seed: 6 },
    ],
    props: [{ k: "policeCar", p: [-0.2, 0, -2.4], r: [0, -0.4, 0] }],
    cam: { p: [-2.0, 1.45, -2.2], l: [-2.15, 1.35, -5.0], p2: [-2.05, 1.45, -2.5], fov: 40 },
    sfx: [[0.05, "bass", 1], [0.1, "siren", 0.5]],
  });

  // =================================================================== #3 THE RED ROBBER (Norwalk, CT, 2010)
  const B3 = beat("s3");
  const tx0 = (lt) => -9 + lt * 5.5;             // taxi drives along +x
  shot("s3_taxi", B3.start, {
    set: "day",
    props: [{ k: "taxi", p: (lt) => [tx0(lt), 0, -1.6], r: [0, PI / 2, 0] }],
    actors: [
      { c: "driver", p: [0, 0, 0], r: PI / 2, pose: "sit", emo: "neutral", seed: 10, offset: (lt) => TX(tx0(lt), -1.6)(0.4, -0.06, 0.25) },
      { c: "robber3", p: [0, 0, 0], r: PI / 2, pose: "sitCount", hold: { R: "cash" }, emo: "grin", seed: 4, offset: (lt) => TX(tx0(lt), -1.6)(-0.4, -0.06, -0.75) },
    ],
    cam: { p: [-7.5, 1.4, 3.2], l: [-7.5, 1.0, -1.6], p2: [-3.6, 1.5, 3.6], l2: [-4.0, 1.0, -1.6], fov: 40, ease: "linear" },
    sfx: [[0, "whoosh", 0.8], [0.12, "boom", 1], [0.2, "engine", 0.6]],
  });
  // interior: taxi parked at x=0 for the cabin shots (camera inside the car)
  const T = TX(0, -1.6);
  const inCar = (extra) => ({
    set: "day",
    props: [{ k: "taxi", p: [0, 0, -1.6], r: [0, PI / 2, 0] }, ...(extra.props || [])],
    actors: extra.actors,
  });
  shot("s3_count", w("s3a", 1) - 0.05, {             // "robber's stolen cash" -> grinning in the back seat
    ...inCar({ actors: [
      { c: "robber3", p: T(-0.4, -0.06, -0.75), r: PI / 2, pose: "sitCount", hold: { R: "cash" }, emo: "grin", look: [0, -0.3], seed: 4 },
      { c: "driver", p: T(0.4, -0.06, 0.25), r: PI / 2, pose: "sit", emo: "neutral", seed: 10 },
    ] }),
    cam: { p: T(-0.3, 1.55, 0.55), l: T(-0.4, 1.25, -0.75), p2: T(-0.33, 1.5, 0.35), fov: 40, hand: 0.01 },
    sfx: [[0, "whoosh", 0.5], [0.5, "paper", 0.6]],
  });
  const tBoom = w("s3a", 4) - w("s3a", 1) + 0.05;   // "exploded"
  shot("s3_boom", w("s3a", 4) - 0.25, {
    ...inCar({ actors: [
      { c: "robber3", p: T(-0.4, -0.06, -0.75), r: PI / 2, pose: [[0, "sitCount"], [0.28, "sitShock"]], hold: { R: "cash" }, emo: [[0, "grin"], [0.25, "shocked"]], seed: 4 },
      { c: "driver", p: T(0.4, -0.06, 0.25), r: PI / 2, pose: "sit", emo: [[0, "neutral"], [0.35, "shocked"]], seed: 10 },
    ], props: [{ k: "dye", p: T(-0.35, 1.2, -0.55), time: 0.25, extra: 0.75 }] }),
    cam: { p: T(-0.25, 1.35, 0.45), l: T(-0.4, 1.3, -0.75), fov: 40, hand: 0.012 },
    ov: { speed: 0 }, sfx: [[0.25, "splash", 1.1], [0.25, "boom", 0.8]],
  });
  shot("s3_red_face", w("s3a", 6) - 0.05, {          // "red dye" -> covered face
    ...inCar({ actors: [
      { c: "robber3Dyed", p: T(-0.4, -0.06, -0.75), r: PI / 2, pose: "sitShock", emo: "shocked", seed: 4 },
    ], props: [{ k: "dye", p: T(-0.55, 1.3, -1.1), time: -0.55, extra: 0.6 }] }),
    cam: { p: T(-0.35, 1.58, -0.05), l: T(-0.4, 1.55, -0.75), p2: T(-0.37, 1.57, -0.2), fov: 34, hand: 0.01 },
  });
  shot("s3_smoke", w("s3a", 8) - 0.05, {             // "inside a taxi."
    set: "day",
    props: [{ k: "taxi", p: [0, 0, -1.6], r: [0, PI / 2, 0] }, { k: "dyeBig", p: [0, 1.3, -1.6], time: -0.2, extra: 1.0 }],
    cam: { p: [3.4, 1.0, 4.6], l: [0, 1.0, -1.6], p2: [2.8, 1.1, 4.0], fov: 40 },
    sfx: [[0, "whoosh", 0.6], [0.05, "brake", 0.8]],
  });
  shot("s3_driver", w("s3c", 0) - 0.08, {            // "The driver kicked him out."
    ...inCar({ actors: [
      { c: "driver", p: T(0.4, -0.06, 0.25), r: PI / 2, pose: [[0, "sit"], [0.15, "sitTurn"]], emo: [[0, "shocked"], [0.25, "angry"]], seed: 10, look: [[0, [0, 0]], [0.2, [0.9, 0]]] },
      { c: "robber3Dyed", p: T(-0.4, -0.06, -0.75), r: PI / 2, pose: "sitShock", emo: "scared", seed: 4 },
    ], props: [{ k: "dye", p: T(-0.35, 1.2, -0.55), time: -1.4, extra: 1.0 }] }),
    cam: { p: T(-0.35, 1.5, 0.85), l: T(0.3, 1.45, 0.1), p2: T(-0.3, 1.5, 0.7), fov: 42, hand: 0.01 },
    sfx: [[0.12, "hit", 0.6]],
  });
  shot("s3_out", w("s3c", 2) - 0.05, {               // "kicked him out" -> door opens, he stumbles out
    set: "day",
    props: [{ k: "taxi", p: [0, 0, -1.6], r: [0, PI / 2, 0], fn: (lt, o) => { o.door.rotation.y = -Math.min(1, lt / 0.25) * 1.1; } },
      { k: "dyeBig", p: [-0.6, 1.3, -1.2], time: -1.6, extra: 0.8 }],
    actors: [{ c: "robber3Dyed", walk: { from: [-0.75, 0, -0.7], to: [-0.95, 0, 0.9], t0: 0.12, t1: 0.75, ease: "out", cadence: 14 }, r: 0.1, pose: "stumble", emo: "shocked", seed: 4 }],
    cam: { p: [0.6, 1.25, 3.6], l: [-0.7, 1.0, -0.4], fov: 40 },
    sfx: [[0.05, "door", 1], [we("s3c", 4) - w("s3c", 2) + 0.05, "thud", 1]],
  });
  shot("s3_found", w("s3d", 0) - 0.08, {             // "Police found him still covered in red."
    set: "day",
    actors: [
      { c: "robber3Dyed", p: [-2.2, 0.16, -4.4], r: 0.35, pose: [[0, "idle"], [0.9, "handsUp"]], emo: [[0, "sad"], [0.9, "scared"]], seed: 4, look: [[0, [0, 0]], [0.6, [0.5, 0]]] },
      { c: "cop", walk: { from: [1.2, 0.16, -4.0], to: [-0.9, 0.16, -4.3], t0: 0.2, t1: 1.2, ease: "out" }, r: -PI / 2 + 0.2, pose: [[0, "idle"], [1.2, "point"]], emo: "disbelief", seed: 3 },
    ],
    props: [{ k: "policeCar", p: [1.6, 0, -2.0], r: [0, -0.5, 0] }],
    cam: { orbit: { c: [-1.6, 1.2, -4.3], r: 3.6, a0: -0.3, a1: 0.05, h0: 1.35, h1: 1.25 }, fov: 40 },
    sfx: [[0.1, "siren", 0.8]],
  });

  // =================================================================== #2 WRONG DELIVERY (City of London)
  const B2 = beat("s2");
  shot("s2_london", B2.start, {
    set: "bankUK",
    actors: [
      { c: "robber2", walk: { from: [-2.8, 0, 2.2], to: [-1.05, 0, -0.45], t0: 0.3, t1: 1.9, ease: "out" }, r: 2.5, pose: "idle", emo: "focused", seed: 11 },
      { c: "cashierUK", p: [-1, 0, -2.0], r: 0, pose: "idle", emo: "neutral", seed: 12 },
    ],
    cam: { p: [1.8, 2.3, 4.2], l: [-2.6, 1.8, -3.0], p2: [1.4, 1.9, 3.2], l2: [-1.6, 1.5, -2.0], fov: 40 },
    sfx: [[0, "whoosh", 0.8], [0.12, "boom", 1]],
  });
  shot("s2_demand", w("s2a", 3) - 0.1, {             // "demanded"
    set: "bankUK",
    actors: [
      { c: "robber2", p: [-1.05, 0, -0.45], r: PI + 0.1, pose: "lean", emo: "focused", seed: 11, look: [0, -0.1] },
      { c: "cashierUK", p: [-1, 0, -2.0], r: 0, pose: "idle", emo: [[0, "neutral"], [0.9, "shocked"]], seed: 12 },
    ],
    cam: { p: [-0.45, 1.8, 0.55], l: [-1.0, 1.5, -2.0], p2: [-0.55, 1.78, 0.3], fov: 34 },
    ov: { big: { kind: "money", t0: w("s2a", 4) - w("s2a", 3) + 0.1, count: 1.25, y: 620 } },
    sfx: [[w("s2a", 7) - w("s2a", 3) + 0.15, "kaching", 1]],
  });
  shot("s2_hand", w("s2b", 2) - 0.1, {               // "accidentally handed the cashier"
    set: "bankUK",
    actors: [
      { c: "robber2", p: [-1.05, 0, -0.45], r: PI + 0.1, pose: "offer", hold: { R: "item" }, emo: "focused", seed: 11 },
    ],
    cam: { p: [-0.4, 1.55, -2.1], l: [-1.0, 1.25, -0.75], p2: [-0.5, 1.5, -1.95], fov: 38 },
    ov: { censor: { prop: "item", t0: 0 } },
  });
  shot("s2_cashier", w("s2b", 5) - 0.1, {            // "his own weapon..." -> cashier holding the censored item
    set: "bankUK",
    actors: [{ c: "cashierUK", p: [-1, 0, -2.0], r: 0, pose: "holdBoth", hold: { R: "item" }, emo: [[0, "neutral"], [0.4, "shocked"]], seed: 12, look: [[0, [0, -0.3]], [0.4, [0, 0.05]]] }],
    cam: { p: [-0.85, 1.35, -0.3], l: [-1, 1.45, -2], p2: [-0.9, 1.35, -0.5], fov: 34 },
    ov: { censor: { prop: "item", t0: 0, label: "WRONG ITEM", labelAt: w("s2b", 8) - w("s2b", 5) + 0.1 } },
    sfx: [[w("s2b", 8) - w("s2b", 5) + 0.1, "scratch", 1]],
    music: [[w("s2b", 8) - w("s2b", 5) + 0.1, "stop", 0.9]],
  });
  const tFreeze = w("s2c", 3) - w("s2c", 0) + 0.18;
  shot("s2_bag", w("s2c", 0) - 0.08, {               // "instead of his bag." -> freeze frame
    set: "bankUK",
    actors: [{ c: "robber2", p: [-1.05, 0, -0.45], r: PI + 0.1, pose: "holdBoth", hold: { L: "bag" }, emo: [[0, "focused"], [0.3, "confused"]], look: [[0, [0, 0]], [0.25, [0, -0.4]]], seed: 11 }],
    cam: { p: [-1.25, 1.6, -2.45], l: [-1.05, 1.35, -0.45], p2: [-1.22, 1.58, -2.25], fov: 36 },
    freezeAt: tFreeze, filter: (lt) => (lt > tFreeze ? "saturate(0.35) contrast(1.15)" : "none"),
    ov: { oops: { t0: tFreeze + 0.02, y: 700 } },
    sfx: [[tFreeze, "boing", 1], [tFreeze, "flash", 0.6]],
    music: [[tFreeze, "stop", 0.7]],
  });

  // =================================================================== #1 THE INVISIBLE MAN (Pittsburgh, 1995)
  const B1 = beat("s1");
  shot("s1_lemon", B1.start, {
    set: "studio", props: [{ k: "lemon", p: [0, 0.038, 0], r: (lt) => [0, -0.4 + lt * 0.35, 0] }],
    cam: { p: [0.1, 0.07, 0.3], l: [0, 0.04, 0], p2: [0.06, 0.06, 0.22], fov: 30, ease: "linear", noPunch: true },
    sfx: [[0, "whoosh", 0.8], [0.12, "boom", 1]], music: [[0.1, "swell", 0]],
  });
  shot("s1_squeeze", w("s1a", 2) - 0.08, {           // "covered his face"
    set: "hideout",
    actors: [{ c: "lemonMan", p: [0, 0, 0.9], r: 0, pose: "squeeze", hold: { R: "lemonHalf" }, emo: "smug", look: [0, 0.1], seed: 13 }],
    props: [{ k: "drops", p: [-0.18, 1.62, 1.28], time: 0.15 }],
    cam: { p: [0.35, 1.62, 2.15], l: [0, 1.55, 0.9], p2: [0.25, 1.62, 1.95], fov: 34 },
    sfx: [[0.15, "squish", 1]],
  });
  shot("s1_wipe", w("s1a", 6) - 0.1, {               // "in lemon juice"
    set: "hideout",
    actors: [{ c: "lemonManGlossy", p: [0, 0, 0.9], r: 0, pose: "wipe", emo: "happy", seed: 13, offset: (lt) => [Math.sin(lt * 18) * 0.004, 0, 0] }],
    cam: { p: [0.1, 1.62, 2.25], l: [0, 1.55, 0.9], p2: [0.08, 1.62, 2.1], fov: 32 },
    sfx: [[0.05, "squish", 0.6]],
  });
  shot("s1_belief", w("s1b", 0) - 0.08, {            // "because he believed cameras couldn't see him."
    set: "dark",
    actors: [{ c: "lemonManGhost", p: [0, 0, 0], r: 0, pose: [[0, "proud"], [1.0, "showHands"]], emo: [[0, "smug"], [1.0, "grin"]], seed: 13,
      opacity: (lt) => Math.max(0.18, 1 - lt * 0.55) }],
    cam: { orbit: { c: [0, 1.3, 0], look: [0, 1.25, 0], r: 3.0, a0: -0.35, a1: 0.25, h0: 1.5, h1: 1.4 }, fov: 36 },
    ov: { dream: { cy: 860, labelY: 1490 }, vig: 0.4 }, sfx: [[0, "sparkle", 1]],
  });
  const CCTV = { p: [4.9, 3.75, -0.85], l: [1.0, 1.35, -0.55] };
  const cctvStaging = [
    { c: "lemonManGlossy", p: [1.05, 0, -0.45], r: PI / 2 + 0.55, pose: "proud", emo: "smug", look: [0.15, 0.35], seed: 13 },
    { c: "teller2", p: [1, 0, -2.0], r: 0, pose: "handsUp", emo: "scared", seed: 8 },
  ];
  shot("s1_cctv", w("s1c", 0) - 0.08, {              // "The cameras saw everything."
    set: "bankUS", actors: cctvStaging,
    cam: { ...CCTV, fov: 46, fov2: 13, dur: w("s1c", 3) - w("s1c", 0) + 0.45, ease: "inOut", hand: 0.0, noPunch: true,
      l2: [1.05, 1.62, -0.45] },
    filter: "grayscale(0.85) sepia(0.25) contrast(1.25) brightness(1.08)",
    ov: { cctv: true, cctvDate: "JAN 06 1995", target: { actor: "lemonManGlossy", t0: w("s1c", 3) - w("s1c", 0) }, vig: 0.8,
      big: { text: "THE CAMERA|SAW EVERYTHING", t0: w("s1c", 3) - w("s1c", 0) + 0.05, size: 120, y: 1000, rot: -4 } },
    capY: 1360,
    sfx: [[0.02, "beep", 1], [0.3, "zoom", 0.8], [w("s1c", 3) - w("s1c", 0), "reveal", 1.1]],
  });
  shot("s1_news", w("s1d", 0) - 0.08, {              // "His face made the evening news,"
    set: "living",
    tv: { set: "bankUS", actors: cctvStaging, cam: { ...CCTV, fov: 22, l: [1.05, 1.45, -0.45], hand: 0, noPunch: true } },
    cam: { p: [0.6, 1.2, 1.9], l: [0, 0.82, -1.38], p2: [0.05, 0.86, 0.15], fov: 34 },
    sfx: [[0, "tv", 0.9]],
  });
  shot("s1_arrest", w("s1e", 0) - 0.08, {            // "and that same night, he was arrested."
    set: "night",
    actors: [
      { c: "lemonManGlossy", p: [-2.2, 0.16, -4.7], r: 0.3, pose: "cuffed", emo: [[0, "confused"], [w("s1e", 6) - w("s1e", 0), "shocked"]], seed: 13 },
      { c: "cop", p: [-2.65, 0.16, -5.15], r: 0.5, pose: "offer", emo: "focused", seed: 3 },
    ],
    props: [{ k: "policeCar", p: [0.0, 0, -2.3], r: [0, -0.45, 0] }],
    cam: { p: [-1.3, 0.95, -2.2], l: [-2.2, 1.35, -4.8], p2: [-1.6, 1.05, -2.6], fov: 40 },
    sfx: [[0, "siren", 0.7], [w("s1e", 6) - w("s1e", 0), "cuff", 1], [w("s1e", 6) - w("s1e", 0), "impact", 0.9]],
  });
  shot("s1_sad", w("s1e", 6) + 0.25, {               // disappointed close-up
    set: "night",
    actors: [{ c: "lemonManGlossy", p: [-2.2, 0.16, -4.7], r: 0.3, pose: "cuffed", emo: "sad", seed: 13, look: [0, -0.15] }],
    props: [{ k: "policeCar", p: [0.0, 0, -2.3], r: [0, -0.45, 0] }],
    cam: { p: [-1.7, 1.78, -3.4], l: [-2.15, 1.72, -4.7], p2: [-1.75, 1.78, -3.55], fov: 30 },
    sfx: [[0.05, "sad", 0.9]],
  });

  // =================================================================== ENDING + LOOP
  const E = beat("end");
  const endTimes = [0, 1, 2, 3, 4].map((k) => w("end1", 0) - E.start + k * 0.34);
  shot("end_lineup", E.start, {
    set: "lineup",
    actors: lineupActors(["sad", "sad", "sad", "sad", "sad"], ["cuffed", "cuffed", "cuffed", "cuffed", "cuffed"],
      { look: [[0.2, 0], [0.1, 0], [0, 0], [-0.1, 0], [-0.2, 0]] }),
    cam: { p: [0, 1.35, 9.6], l: [0, 1.25, -0.6], p2: [0, 1.4, 9.0], fov: 36 },
    ov: { numbers: lineupCast.map((c, k) => ({ actor: c, n: 5 - k, t: endTimes[k] })) },
    sfx: [[0, "whoosh", 0.8], ...endTimes.map((t) => [t, "pop", 1])],
  });
  shot("end_question", w("end2", 0) - 0.08, {         // "Which one was the dumbest?"
    set: "lineup",
    actors: lineupActors(["confused", "smug", "confused", "scared", "smug"], ["shrug", "hips", "shrug", "freeze", "proud"],
      { look: [[-0.4, 0], [0.3, 0], [0.5, 0], [-0.5, 0], [-0.4, 0]] }),
    cam: { p: [0, 1.4, 8.8], l: [0, 1.3, -0.6], p2: [0, 1.5, 6.4], fov: 36 },
    ov: { numbers: lineupCast.map((c, k) => ({ actor: c, n: 5 - k, t: -1 })) },
    sfx: [[0, "hit", 0.6]],
  });
  // loop: return to the exact opening composition (same set, actor, light phase, camera)
  const loopStart = tl.duration - 0.95;
  shot("loop_ecu", loopStart, {
    set: "dark", setTime: "loop", actors: [{ ...shocked3("loop") }],
    cam: { p: [0.03, 1.74, 2.3], l: ECU.l, p2: [0.03, 1.68, 1.3], fov: 30, ease: "out", noPunch: true, hand: 0 },
    ov: { headline: true }, sfx: [[0, "whoosh", 0.7], [0.05, "riser", 0.8]],
  });

  S.sort((a, b) => a.start - b.start);
  S.forEach((s, i) => (s.end = i + 1 < S.length ? S[i + 1].start : tl.duration));
  return S;
}
