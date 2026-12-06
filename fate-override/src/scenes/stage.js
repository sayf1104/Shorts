// Stage = one reusable set: scene graph, named camera presets, named spots, lazily created actors.
import * as THREE from "three";
import { createHuman, setRed } from "../components/rig.js";
import { animate } from "../components/actions.js";
import { CHARACTERS } from "../components/characters.js";

// "clip:emotion@spotA>spotB"
export function parseCue(s) {
  const m = /^([a-z_]+)(?::([a-z_]+))?(?:@([a-z_0-9]+))?(?:>([a-z_0-9]+))?$/.exec(s || "stand");
  return { clip: m ? m[1] : "stand", emo: (m && m[2]) || "neutral", from: m && m[3], to: m && m[4] };
}

export class Stage {
  constructor(name, variant) {
    this.name = name; this.variant = variant;
    this.scene = new THREE.Scene();
    this.cams = {};      // name -> {pos, look, fov, focus?, ap?, rel?}
    this.spots = {};     // name -> {x, z, h, y}
    this.actors = {};    // name -> rig
    this.defaultSpot = { x: 0, z: 0, h: 0, y: 0 };
    this.sitting = new Set();
    this.vehicleRoot = null;
  }
  actor(name) {
    if (!this.actors[name]) {
      const spec = CHARACTERS[name];
      if (!spec) throw new Error("unknown character " + name);
      const h = createHuman(spec);
      this.scene.add(h.root);
      this.actors[name] = h;
    }
    return this.actors[name];
  }
  spot(n) { return (n && this.spots[n]) || this.spotFor?.(n) || this.defaultSpot; }
  // default spot per actor when the cue names none
  homeOf(name) { return this.home?.[name]; }

  placeCast(shot, tau) {
    const cast = shot.cast || {};
    const seen = new Set();
    this.subject = null;
    for (const [name, cueStr] of Object.entries(cast)) {
      if (!CHARACTERS[name]) continue;
      const cue = parseCue(cueStr);
      const h = this.actor(name);
      h.root.visible = true; seen.add(name);
      const a = this.spot(cue.from || this.homeOf(name));
      let x = a.x, z = a.z, y = a.y || 0, head = a.h || 0, clip = cue.clip;
      const ctx = animate(h, clip, cue.emo, tau, { sitting: this.sitting.has(name) || a.sit, handItem: shot.p?.handItem });
      if (ctx.move && cue.to) {
        const b = this.spot(cue.to);
        const dx = b.x - a.x, dz = b.z - a.z, dist = Math.hypot(dx, dz);
        const d = Math.min(dist, ctx.move.speed * tau);
        x = a.x + (dx / (dist || 1)) * d; z = a.z + (dz / (dist || 1)) * d;
        head = Math.atan2(dx, dz);
        if (d >= dist - 1e-3) { // arrived: stand (keep emotion)
          animate(h, "stand", cue.emo, tau); head = b.h ?? head;
        }
      }
      h.root.position.set(x, y, z);
      h.root.rotation.y = head;
      setRed(h, shot.p?.red && name === (this.redWho || "tolliver") ? shot.p.red : 0);
      if (!this.subject && this.isSubject(name)) this.subject = h;
      this.onActor?.(name, h, cue, ctx, tau, shot);
    }
    for (const [n, h] of Object.entries(this.actors)) if (!seen.has(n)) h.root.visible = false;
  }
  isSubject(name) { return !["teller", "teller2", "cashier", "driver", "officer"].includes(name); }
  update(shot, tau, T) { this.placeCast(shot, tau); }
}
