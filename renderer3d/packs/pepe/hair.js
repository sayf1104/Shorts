// =====================================================================
//  GAG "pelos": elke leugen kost een pluk haar.
//  Scèneveld "hair": "full" = flashback, Pepe heeft zijn kuif nog (min de plukken die al gevallen zijn).
//  Zonder "hair" is Pepe kaal (zoals altijd). Events: "pluck" (één pluk vliegt eraf, op volgorde),
//  "wig" (Lola's krullenbos vliegt eraf: een pruik). Na "wig" blijft Lola kaal in deze video.
// =====================================================================
const FLY = 0.75;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function updateHair(t, sc, tl, models) {
  const pepe = models.pepe, lola = models.lola;
  if (pepe && pepe.tufts) {
    const plucks = tl.events.filter((e) => e.type === "pluck").map((e) => e.t).sort((a, b) => a - b);
    const full = sc.hair === "full";
    let left = 0;
    pepe.tufts.forEach((tf, k) => {
      const te = plucks[k] ?? Infinity;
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
