// =====================================================================
//  PEPE PARCHE — verhaal-acties voor stille video's (sinds video 5, "Todo por ella").
//  Alles is per scène te sturen vanuit script.json (tijden in seconden vanaf het begin van de scène):
//    "pos":   {"pepe": [x, z, rotY]}                     vaste plek (rotY 0 = naar de camera)
//    "walk":  {"pepe": {"from": [x,z], "to": [x,z], "t": [a,b], "tired": true, "face": rotY}}
//    "acts":  [{"who": "pepe", "do": "pick|fall|wind|freeze|slump", "t": [a,b]}]
//    "bouquet": {"pepe": {"n": [van, tot], "state": "full|scatter|wind|wilt", "at": t, "big": true}}
//    "dirty": true (modder op Pepe), "thought": true (denkwolkje), "raincloud": true, "wind": t (windvlaag vanaf t),
//    "dust": t (stofwolk bij de val), "cams": [[t, "close|med|wide|ots|side|track|low|high|pull|two", {"at": "rosa"}]]
//  Pepe's bos bloemen hangt aan zijn 'slot' (voor de buik). Rafa's grote bos in zijn rechterhand.
// =====================================================================
import * as THREE from "three";
import { mat, mesh } from "../../characters3d.js";
import { flowerMesh, FLOWER_COLORS } from "./campo.js";
import { focusProp } from "./props.js";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (u) => u * u * (3 - 2 * u);
const S = { bouquets: {}, flying: [], mud: null };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function buildBouquet(n, colors, s) {
  const g = new THREE.Group(), flowers = [];
  const wrap = mesh(new THREE.ConeGeometry(0.15 * s, 0.34 * s, 18, 1, true), mat(0xffb3d1, { side: THREE.DoubleSide, roughness: 0.7 }), [0, 0.06 * s, 0], [1, 1, 1], [Math.PI, 0, 0]);
  g.add(wrap);
  g.add(mesh(new THREE.TorusGeometry(0.06 * s, 0.015 * s, 8, 20), mat(0xff3b6b), [0, 0.02 * s, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));   // strikje
  for (let k = 0; k < n; k++) {
    const ring = k === 0 ? 0 : k < 7 ? 1 : 2, a = k * 2.4;
    const f = flowerMesh(colors[k % colors.length], s * (0.95 + (k % 3) * 0.08));
    const r = ring * 0.055 * s;
    f.position.set(Math.cos(a) * r, 0.0, Math.sin(a) * r);
    f.rotation.set(Math.sin(a) * ring * 0.22, 0, -Math.cos(a) * ring * 0.22);
    f.userData.baseRot = f.rotation.clone();
    g.add(f); flowers.push(f);
  }
  g.userData = { flowers, wrap };
  return g;
}

function buildMud(pepe) {
  const brown = mat(0x5a3a1e, { roughness: 0.35 }), group = [];
  const add = (parent, center, p, r) => {
    const m = mesh(new THREE.SphereGeometry(r, 16, 10), brown, p, [1, 0.75, 0.28]);
    const nrm = V(...p).sub(center).normalize();
    m.quaternion.setFromUnitVectors(V(0, 0, 1), nrm);
    parent.add(m); group.push(m);
  };
  const { root, head } = pepe.parts, belly = V(0, 0.86, 0);
  [[0.16, 0.98, 0.33, 0.09], [-0.22, 0.78, 0.32, 0.11], [0.25, 0.66, 0.28, 0.07], [-0.05, 1.1, 0.27, 0.06], [0.05, 0.55, 0.33, 0.1]]
    .forEach(([x, y, z, r]) => add(root, belly, [x, y, z], r));
  [[-0.2, 0.04, 0.3, 0.07], [0.17, 0.2, 0.3, 0.06], [0.08, -0.12, 0.34, 0.045]].forEach(([x, y, z, r]) => add(head, V(0, 0, 0), [x, y, z], r));
  // splatjes op de benen
  pepe.parts.legs.forEach(({ knee }, k) => add(knee, V(0, -0.15, 0), [k ? 0.05 : -0.04, -0.12, 0.07], 0.05));
  return group;
}

export function buildStory(scene) {
  S.bouquets.pepe = buildBouquet(9, FLOWER_COLORS, 0.9);
  S.bouquets.rafa = buildBouquet(19, [0xd62839, 0xff4f7b, 0xd62839, 0xffffff], 1.35);   // overdreven grote bos rozen
  for (const b of Object.values(S.bouquets)) { b.visible = false; scene.add(b); }
  for (let k = 0; k < 9; k++) {
    const f = flowerMesh(FLOWER_COLORS[k % FLOWER_COLORS.length], 0.9);
    f.visible = false; scene.add(f); S.flying.push(f);
  }
  const r = (k, n) => Math.abs((Math.sin(k * 12.9898 + n * 78.233) * 43758.5453) % 1);
  S.flying.forEach((f, k) => (f.userData.r = [r(k, 1), r(k, 2), r(k, 3), r(k, 4)]));
}

// ---------------------------------------------------------------------
//  waar staat iemand op tijd tr in de scène (deterministisch: elk frame los te renderen)
function placeOf(sc, id, tr) {
  const p = sc.pos && sc.pos[id], w = sc.walk && sc.walk[id];
  if (!p && !w) return null;
  let x = p ? p[0] : 0, z = p ? p[1] : 0, rotY = p && p.length > 2 ? p[2] : 0, moving = false, tired = false, run = false, u = 0;
  if (w) {
    const from = w.from || [x, z], to = w.to, [a, b] = w.t || [0, sc.end - sc.start];
    u = clamp((tr - a) / (b - a), 0, 1);
    x = from[0] + (to[0] - from[0]) * u; z = from[1] + (to[1] - from[1]) * u;
    const dir = Math.atan2(to[0] - from[0], to[1] - from[1]);
    moving = tr > a && tr < b; tired = !!w.tired; run = !!w.run;
    rotY = u >= 1 && w.face !== undefined ? w.face : dir;
  }
  return { x, z, rotY, moving, tired, run };
}

function actOf(sc, id, tr) {
  for (const a of sc.acts || []) {
    if (a.who !== id) continue;
    const [t0, t1] = a.t;
    if (a.do === "fall" ? tr >= t0 : tr >= t0 && tr <= t1) return { ...a, d: tr - t0, len: t1 - t0 };
  }
  return null;
}

function slotWorld(pl, y = 0.95) { return V(pl.x + Math.sin(pl.rotY) * 0.6, y, pl.z + Math.cos(pl.rotY) * 0.6); }

// ---------------------------------------------------------------------
export function updateStory(t, sc, tl, models) {
  for (const b of Object.values(S.bouquets)) b.visible = false;
  S.flying.forEach((f) => (f.visible = false));
  const tr = t - sc.start;
  const pepe = models.pepe;
  if (pepe) {
    pepe.slot.position.set(0, 0.9, 0.52);
    pepe.parts.head.rotation.x = 0;
    if (S.mud) S.mud.forEach((m) => (m.visible = !!sc.dirty));
    else if (sc.dirty) S.mud = buildMud(pepe);
  }
  for (const id of ["pepe", "rosa", "rafa", "lola"]) {
    const m = models[id];
    if (!m || !m.group.visible) continue;
    const pl = placeOf(sc, id, tr);
    m.group.rotation.order = "YXZ";
    if (pl) { m.group.position.set(pl.x, 0, pl.z); m.group.rotation.set(0, pl.rotY, 0); }
    if (pl && pl.moving) walkCycle(m, tr, pl.tired, sc.hold && sc.hold[id], pl.run);
    if (pl && pl.tired) { m.group.rotation.x = 0.18; m.parts.head.rotation.x = 0.25; }
    const act = actOf(sc, id, tr);
    if (act) doAct(m, act, sc, tr);
    const bq = sc.bouquet && sc.bouquet[id];
    if (bq) showBouquet(id, m, bq, sc, tr, pl || { x: m.group.position.x, z: m.group.position.z, rotY: m.group.rotation.y });
  }
}

function walkCycle(m, tr, tired, holding, run) {
  const ph = tr * Math.PI * 2 * (tired ? 1.0 : run ? 2.8 : 1.7), amp = tired ? 0.35 : run ? 0.95 : 0.6;
  if (run) m.group.rotation.x = 0.16;   // rennen: voorover leunen
  const legs = m.parts.legs;
  if (legs) legs.forEach(({ hip, knee }, k) => {
    const s = Math.sin(ph + (k ? Math.PI : 0));
    hip.rotation.x = -s * amp;
    knee.rotation.x = 0.1 + 0.55 * Math.max(0, Math.cos(ph + (k ? Math.PI : 0)));
  });
  m.parts.root.position.y += Math.abs(Math.sin(ph)) * (tired ? 0.02 : run ? 0.1 : 0.05);
  if (!holding) { m.parts.armL.rotation.x = Math.sin(ph) * 0.6; m.parts.armR.rotation.x = -Math.sin(ph) * 0.6; }
}

function doAct(m, a, sc, tr) {
  const { armL, armR, head } = m.parts, g = m.group;
  switch (a.do) {
    case "pick": {   // bukken, bloem plukken, overeind, bij de bos stoppen
      const P = a.tired ? 1.1 : 0.7, u = (a.d % P) / P;
      const bend = Math.sin(Math.min(1, u / 0.8) * Math.PI);
      g.rotation.x = (a.tired ? 0.62 : 0.5) * bend;
      head.rotation.x = 0.2 * bend;
      armR.rotation.set(-0.5 - 0.9 * bend, 0, -0.1);
      armL.rotation.set(-1.15, 0, 0.62);
      if (a.tired) g.rotation.x += 0.12;
      break;
    }
    case "show": {   // trots de bos omhoog houden
      const u = ease(clamp(a.d / 0.25, 0, 1));
      armL.rotation.set(-1.15 - 0.6 * u, 0, 0.62 - 0.1 * u); armR.rotation.set(-1.15 - 0.6 * u, 0, -0.62 + 0.1 * u);
      m.slot.position.set(0, 0.9 + 0.28 * u, 0.52 + 0.06 * u);
      m.parts.root.position.y += Math.abs(Math.sin(a.d * 7)) * 0.04;
      break;
    }
    case "wave": {   // wild gebaren (uitbeelden, iets duidelijk willen maken zonder te praten)
      const f = a.slow ? 6 : 10;
      armL.rotation.set(-1.4 + Math.sin(a.d * f) * 1.1, 0, 0.5 + Math.sin(a.d * f * 0.7) * 0.4);
      armR.rotation.set(-1.4 + Math.sin(a.d * f + 2) * 1.1, 0, -0.5 - Math.sin(a.d * f * 0.8 + 1) * 0.4);
      m.parts.root.position.y += Math.max(0, Math.sin(a.d * f * 0.5)) * 0.08;
      head.rotation.z = Math.sin(a.d * f * 0.5) * 0.12;
      break;
    }
    case "shrug": {   // schouders ophalen
      const u = ease(clamp(a.d / 0.25, 0, 1));
      armL.rotation.set(-0.3 * u, 0, 0.9 * u); armR.rotation.set(-0.3 * u, 0, -0.9 * u);
      m.parts.root.position.y += 0.04 * u; head.rotation.z = 0.15 * u;
      break;
    }
    case "hug": {   // armen wijd, klaar om te knuffelen
      const u = ease(clamp(a.d / 0.3, 0, 1));
      armL.rotation.set(-1.4 * u, 0, 0.3 + 0.6 * u); armR.rotation.set(-1.4 * u, 0, -0.3 - 0.6 * u);
      break;
    }
    case "fall": {   // struikelen en plat op de buik in de modder
      const u = clamp(a.d / 0.45, 0, 1), th = 1.48 * u * u;
      const bounce = a.d > 0.45 ? Math.sin(Math.min(1, (a.d - 0.45) / 0.25) * Math.PI) * 0.06 : 0;
      g.rotation.x = th - bounce;
      g.position.y += 0.28 * u * u;
      m.parts.legs.forEach(({ hip, knee }, k) => {
        const twitch = a.d > 1.0 ? Math.max(0, Math.sin((a.d - 1.0) * 9 + k * 2)) * 0.25 : 0;
        hip.rotation.x = 0.35 * u + twitch; knee.rotation.x = 0.9 * u;
      });
      armL.rotation.set(-2.6 * u, 0, -0.5 * u); armR.rotation.set(-2.6 * u, 0, 0.5 * u);   // armen naar voren gestrekt
      g.userData.noFx = u > 0.2;
      break;
    }
    case "wind": {   // tegen de wind in leunen en graaien naar de wegvliegende bloemen
      const reach = clamp((a.d - 0.35) / 0.25, 0, 1);
      g.rotation.x = -0.12 + Math.sin(tr * 13) * 0.02;
      armR.rotation.set(-2.6 * reach, 0, -0.2 + Math.sin(tr * 9) * 0.15 * reach);
      armL.rotation.set(-1.15 - 0.9 * reach, 0, 0.62 - 0.4 * reach);
      if (reach > 0) m.parts.root.position.y += Math.max(0, Math.sin((a.d - 0.35) * 8)) * 0.12;   // springt ernaar
      break;
    }
    case "freeze": {   // verstijfd; na "drop" zakken de armen en de bos langzaam
      const dr = clamp((a.d - (a.drop || 99)) / 0.9, 0, 1);
      m.parts.root.position.x = 0; m.parts.root.rotation.z = 0;
      armL.rotation.set(-1.15 + 0.75 * ease(dr), 0, 0.62 - 0.3 * dr); armR.rotation.set(-1.15 + 0.75 * ease(dr), 0, -0.62 + 0.3 * dr);
      m.slot.position.set(0, 0.9 - 0.3 * ease(dr), 0.52 - 0.08 * dr);
      head.rotation.x = 0.3 * ease(dr);
      break;
    }
    case "slump": {   // eenzaam op het bankje: hoofd omlaag, armen slap, bos in de schoot
      head.rotation.x = 0.38 + Math.sin(tr * 0.8) * 0.03;
      armL.rotation.set(-0.55, 0, 0.35); armR.rotation.set(-0.55, 0, -0.35);
      m.slot.position.set(0, 0.68, 0.48);
      m.parts.root.scale.y *= 0.97;
      break;
    }
  }
}

function showBouquet(id, m, bq, sc, tr, pl) {
  const b = S.bouquets[id];
  const fl = b.userData.flowers;
  let n = fl.length;
  if (bq.n) {   // groeit tijdens het plukken
    const pick = (sc.acts || []).find((a) => a.who === id && a.do === "pick");
    const P = pick && pick.tired ? 1.1 : 0.7;
    const got = pick ? Math.floor(Math.max(0, tr - pick.t[0] + 0.3 * P) / P) : fl.length;
    n = clamp(bq.n[0] + got * (bq.per || 1), bq.n[0], bq.n[1]);
  }
  const at = bq.at ?? 99, d = tr - at;
  const state = bq.state || "full";
  const gone = (state === "scatter" || state === "wind") && d >= 0;
  b.visible = (!gone && n > 0) || state === "wind";   // bij wind blijft het lege papiertje over
  if (b.parent !== m.slot) m.slot.add(b);
  b.position.set(0, 0, 0); b.rotation.set(-0.25, 0, 0); b.scale.setScalar(1);
  fl.forEach((f, k) => {
    f.visible = k < n && !gone;
    f.rotation.copy(f.userData.baseRot);
    f.userData.head.rotation.set(0, 0, 0); f.userData.head.scale.setScalar(1);
    if (state === "wilt" && d > 0) {   // verwelken: kopjes hangen, steeltjes knakken
      const u = ease(clamp(d / 1.2, 0, 1));
      f.rotation.x += Math.sin(k * 2.4) * 0.9 * u; f.rotation.z += Math.cos(k * 2.4) * 0.9 * u + 0.2 * u;
      f.userData.head.rotation.x = 1.6 * u; f.userData.head.scale.setScalar(1 - 0.25 * u);
    }
  });
  if (state === "wilt" && d > 0) b.rotation.x = -0.25 + 0.6 * ease(clamp(d / 1.2, 0, 1));
  // wegvliegende bloemen (los in de wereld, startend bij de handen op het moment zelf)
  if ((state === "scatter" || state === "wind") && d >= 0) {
    const start = slotWorld(placeOf(sc, id, at) || pl), fwd = V(Math.sin(pl.rotY), 0, Math.cos(pl.rotY));
    S.flying.forEach((f, k) => {
      if (k >= n) return;
      const [r1, r2, r3, r4] = f.userData.r;
      f.visible = true;
      let p;
      if (state === "scatter") {
        const tt = Math.min(d, 1.4);
        const v = fwd.clone().multiplyScalar(0.8 + r1 * 1.4).add(V((r2 - 0.5) * 1.6, 2.4 + r3 * 1.8, (r4 - 0.5) * 1.2));
        p = start.clone().addScaledVector(v, tt); p.y -= 4.9 * tt * tt;
        if (p.y <= 0.02) {   // ligt op de grond
          const tl = (v.y + Math.sqrt(v.y * v.y + 4 * 4.9 * (start.y - 0.02))) / (2 * 4.9);
          p = start.clone().addScaledVector(v, tl); p.y = 0.03;
          f.rotation.set(Math.PI / 2, r1 * 6, 0);
        } else f.rotation.set(tt * (6 + r2 * 6), tt * 4, tt * (5 + r3 * 5));
      } else {
        const dd = Math.max(0, d - r1 * 0.25);
        p = start.clone().add(V(dd * (3 + r2 * 2.5), dd * (1.2 + r3 * 1.6) + Math.sin(dd * 7 + k) * 0.15, -dd * (0.4 + r4)));
        f.rotation.set(dd * (5 + r4 * 6), dd * 3, dd * (7 + r1 * 5));
      }
      f.position.copy(p);
    });
  }
  if (bq.big) b.rotation.set(1.55, 0, 0);   // Rafa: slot zit in zijn (naar voren gestoken) hand, bos rechtop naar Rosa
}

// ---------------------------------------------------------------------
//  camera's voor verhaal-scènes ("cams"), rustig (geen beat-punch)
export function storyCamera(sc, t, tl, models) {
  if (!sc.cams) return null;
  const tr = t - sc.start;
  let cur = sc.cams[0], ti = 0;
  sc.cams.forEach((c, k) => { if (tr >= c[0]) { cur = c; ti = k; } });
  const [c0, name, o = {}] = cur;
  const next = sc.cams[ti + 1], seg = (next ? next[0] : sc.end - sc.start) - c0, u = clamp((tr - c0) / Math.max(0.1, seg), 0, 1);
  const who = models[o.on || "pepe"] || models.pepe;
  const P = who.group.position.clone();
  const hy = (who.headY || 1.5);
  const drift = V(Math.sin(t * 0.9) * 0.03, Math.cos(t * 0.7) * 0.02, 0);
  let pos, look, fov = 36;
  const push = 1 - 0.06 * ease(u);   // langzaam naar voren
  // close/med/wide/low/pull staan vóór het personage (meedraaiend met waar hij naartoe kijkt), de rest staat vast in de wereld
  const ry = (o.world ? 0 : who.group.rotation.y) + (o.ang || 0);   // "ang": camera om het personage heen draaien
  const front = (x, y, z) => P.clone().add(V(x * Math.cos(ry) + z * Math.sin(ry), y, -x * Math.sin(ry) + z * Math.cos(ry)));
  switch (name) {
    case "close": pos = front(0.2, hy + 0.1, 4.5 * push); look = P.clone().add(V(0, hy - 0.38, 0)); break;
    case "med": pos = front(0.3, hy + 0.1, 6.3 * push); look = P.clone().add(V(0, hy - 0.7, 0)); break;
    case "wide": pos = front(0, 2.0, 9.0 * push); look = P.clone().add(V(0, 1.0, 0)); break;
    case "low": pos = front(0.6, 0.55, 4.6); look = P.clone().add(V(0, hy - 0.35, 0)); fov = 38; break;
    case "high": pos = P.clone().add(V(0, 5.5, 3.6)); look = P.clone().add(V(0, 0.4, 0)); break;
    case "side": pos = P.clone().add(V(o.dx ?? 0, 1.2, 5.6)); look = P.clone().add(V(o.lx ?? 0.4, 0.75, 0)); break;
    case "track": pos = V(P.x + 1.8, 1.5, P.z + 6.4); look = V(P.x + 0.4, 1.0, P.z); break;   // iets vóór hem uit: gezicht zichtbaar
    case "ots": {   // over de schouder van Pepe naar iemand anders
      const T = models[o.at].group.position.clone();
      const dir = T.clone().sub(P).setY(0).normalize(), side = V(dir.z, 0, -dir.x);
      pos = P.clone().addScaledVector(dir, -2.7).addScaledVector(side, -1.0).add(V(0, 2.3, 0));
      look = T.clone().add(V(0, 1.35, 0)).lerp(P.clone().add(V(0, 1.2, 0)), 0.12);
      fov = 38; break;
    }
    case "two": {   // twee anderen samen in beeld (Rosa en Rafa)
      const A = models[o.a].group.position, B = models[o.b].group.position;
      const mid = A.clone().add(B).multiplyScalar(0.5), d = Math.max(o.d ?? 5.6, Math.abs(A.x - B.x) / 0.3 + 2);   // 9:16 is smal: ver genoeg voor allebei
      pos = mid.clone().add(V(o.dx ?? -0.4, 1.8, d * push)); look = mid.clone().add(V(0, 1.45, 0)); break;
    }
    case "prop": {   // op een voorwerp uit props.js (bv. Tamalini met zijn kaartje erboven)
      const f = focusProp(o.focus || "tamalini");
      if (!f) return null;
      const d = (o.d ?? 2.4) * push;
      pos = f.clone().add(V(o.dx ?? 0, o.y ?? 0.15, d)); look = f.clone().add(V(0, o.ly ?? 0.25, 0)); break;
    }
    case "pull": {   // langzaam wegzoomen: eenzaam in een groot leeg plein
      const e = ease(u);
      pos = front(0.2 + 0.6 * e, hy + 0.1 + 3.2 * e, 4.5 + 9 * e); look = P.clone().add(V(0, hy - 0.38 - 0.5 * e, 0)); break;
    }
    default: return null;
  }
  return { pos: pos.add(drift), look, fov, name, calm: true };
}

// ---------------------------------------------------------------------
export function storyOverlay({ t, sc, models, project }) {
  const tr = t - sc.start, pepe = models.pepe;
  let s = "";
  if (pepe && pepe.group.visible) {
    const gp = pepe.group.position, hw = V(gp.x, gp.y + pepe.headY, gp.z);
    const [hx, hy, hz] = project(hw), [, ty] = project(hw.clone().add(V(0, 0.4, 0)));
    const sc2 = clamp((hy - ty) / 150, 0.3, 1.25);
    if (hz < 1) {
      if (sc.thought && tr >= (sc.thought_t || 0)) s += thoughtBubble(Math.min(hx + 30, 640), Math.max(hy - 120 * sc2, 470 + 520 * sc2), tr - (sc.thought_t || 0), sc2, sc.thought_text);
      if (sc.raincloud && tr >= (sc.raincloud_t || 0)) { const rs = Math.max(0.6, sc2); s += rainCloud(hx, hy - 40 * rs, t, tr - (sc.raincloud_t || 0), rs); }
    }
    if (sc.dust !== undefined) {
      const pl = placeOf(sc, "pepe", sc.dust) || { x: gp.x, z: gp.z, rotY: 0 };
      const [dx, dy] = project(V(pl.x + Math.sin(pl.rotY) * 1.3, 0.1, pl.z + Math.cos(pl.rotY) * 1.3));
      s += dustPuff(dx, dy, (tr - sc.dust) / 0.8, sc2 * 1.4);
    }
  }
  if (sc.wind !== undefined) s += windFx(clamp((tr - sc.wind) / 0.3, 0, 1), t);
  return s;
}
