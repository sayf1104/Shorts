// =====================================================================
//  GAG "pelos": elke leugen kost een pluk haar.
//  Scèneveld "hair": "full" = flashback, Pepe heeft zijn kuif nog (min de plukken die in full-scènes al vielen).
//  "hair": "one" = Pepe heeft nog één lange haar (cold open); een "pluck" in die scène trekt hem eruit,
//  waarna de haar langzaam naar beneden dwarrelt. Zonder "hair" is Pepe kaal (zoals altijd).
//  "wig" = Lola's krullenbos vliegt eraf: een pruik. Daarna blijft Lola kaal in deze video.
// =====================================================================
const FLY = 0.75, DRIFT = 2.4;

function sceneAt(tl, t) {
  let s = tl.scenes[0];
  for (const sc of tl.scenes) if (sc.start <= t + 1e-6) s = sc;
  return s;
}

export function updateHair(t, sc, tl, models) {
  const pepe = models.pepe, lola = models.lola;
  if (pepe && pepe.tufts) {
    const plucks = tl.events.filter((e) => e.type === "pluck").map((e) => ({ t: e.t, hair: sceneAt(tl, e.t).hair }))
      .sort((a, b) => a.t - b.t);
    const fullPl = plucks.filter((p) => p.hair === "full").map((p) => p.t);
    const lonePl = plucks.find((p) => p.hair === "one");
    const full = sc.hair === "full";
    let left = 0;
    pepe.tufts.forEach((tf, k) => {
      const te = fullPl[k] ?? Infinity;
      const d = t - te;
      tf.visible = full && d < FLY;
      tf.position.copy(tf.userData.base);
      tf.rotation.set(0, 0, 0);
      tf.scale.set(1.15, 0.8, 1.1);
      if (full && d >= 0 && d < FLY) {           // pluk schiet omhoog, tolt en krimpt weg
        const u = d / FLY, side = k % 2 ? 1 : -1;
        tf.position.x += side * 0.35 * u; tf.position.y += 0.9 * u - 0.6 * u * u; tf.position.z += 0.2 * u;
        tf.rotation.set(u * 9, u * 5, side * u * 7);
        tf.scale.multiplyScalar(1 - 0.6 * u);
      }
      if (tf.visible && d < 0) left++;
    });
    if (pepe.lone) {
      const L = pepe.lone, d = lonePl ? t - lonePl.t : -1;
      L.position.set(0.02, 0.385, 0.02); L.rotation.set(0, 0, 0);
      L.visible = (sc.hair === "one" && d < 0) || (d >= 0 && d < DRIFT);
      if (d < 0) L.rotation.z = Math.sin(t * 7) * 0.12;            // trillend van trots
      else if (d < DRIFT) {                                           // schiet omhoog, dwarrelt dan als een veertje
        const up = Math.min(d / 0.25, 1);
        const fall = Math.max(d - 0.25, 0);
        L.position.y += 0.55 * up - 0.28 * fall;
        L.position.x += Math.sin(fall * 4.5) * 0.18;
        L.position.z += 0.15 * up;
        L.rotation.z = Math.sin(fall * 4.5 + 1) * 0.9 + up * 2.5;
      }
    }
    if (pepe.band) pepe.band.visible = !full || left <= 2;   // de pleister komt pas als hij (bijna) kaal is
  }
  if (lola && lola.wig) {
    const w = tl.events.find((e) => e.type === "wig");
    const d = w ? t - w.t : -1;
    lola.wig.visible = d < 1.1;
    lola.wig.position.set(0, 0, 0); lola.wig.rotation.set(0, 0, 0);
    if (d >= 0 && d < 1.1) {
      const u = d / 1.1;
      lola.wig.position.set(0.5 * u, 2.6 * u * u + 0.4 * u, 0.3 * u);
      lola.wig.rotation.set(-u * 2, u * 8, u * 1.5);
    }
  }
}
