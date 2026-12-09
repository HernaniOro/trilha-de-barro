'use strict';
/* ---------- Mistura do chão ---------- */
// Pesos (barro molhado, terra seca, capim, cascalho; somam 1) de um ponto do mundo. Seguem as mesmas regiões de
// surfColor (mapas/mundo.js): barro nas partes baixas e nas poças, terra na estrada e nas encostas, capim fora dela.
const _gw = [0, 0, 1, 0];
function groundMix(x, z, out, o) {
  sample(x, z);
  const d = S.d, lat = S.lat, mudv = S.mud, bogv = S.bog;
  const n = fbm(x * .03, z * .03, 3) * .5 + .5, n2 = vnoise(x * .7, z * .7) * .5 + .5;
  const dry = sstep(.1, .6, vnoise(x * .011 + 5, z * .011));
  const se = sstep(.45, .85, slopeAt(x, z));
  const w = _gw;
  const mixTo = (k, m, e, g, r) => { w[0] = lerp(w[0], m, k); w[1] = lerp(w[1], e, k); w[2] = lerp(w[2], g, k); w[3] = lerp(w[3], r, k); };
  w[0] = 0; w[1] = dry * .4; w[2] = 1 - dry * .4; w[3] = 0;
  mixTo(se, 0, .8, 0, .2);
  const trail = (tm, a3) => {
    const rutC = Math.exp(-((a3 - 1.05) * (a3 - 1.05)) / .6);
    mixTo(tm, rutC * .3, .7 - rutC * .3 - (n2 > .8 ? .12 : 0), 0, n2 > .8 ? .12 : 0);
  };
  if (MAP.stair) {
    const St = MAP.stair, dz2 = z - St.z0, a3 = Math.abs(x - St.cx);
    if (dz2 > -8 && a3 < 8) trail(sstep(-6, 4, dz2) * (1 - sstep(3.4, 6.4, a3)), a3);
  }
  if (MAP.ramps) {
    const dz2 = z - MAP.rz0;
    if (dz2 > -8) for (const R2 of MAP.ramps) {
      const a3 = Math.abs(x - R2[0]);
      if (a3 > 8) continue;
      trail(sstep(-6, 4, dz2) * (1 - sstep(R2[2] / R2[1] + 2, R2[2] / R2[1] + 12, dz2)) * (1 - sstep(3.4, 6.4, a3)), a3);
    }
  }
  if (MAP.mud) {
    mixTo(clamp(mudv * (.9 + .4 * n), 0, 1) * .96, 1, 0, 0, 0);
    mixTo(bogv * .9, 1, 0, 0, 0);
  }
  if (d < 10) {
    const a = Math.abs(lat);
    const roadMask = 1 - sstep(RW * .76, RW * 1.15 + n * 1.3, a);
    mixTo((1 - sstep(5, 9.5, a)) * .45, 0, 1, 0, 0);
    const rut = Math.exp(-((a - RW * .19) ** 2) / (.05 * RW / 4.6));
    const stone = sstep(.55, .8, vnoise(x * 2.1, z * 2.1)) * (1 - rut) * .5;
    const road = [mudv, (1 - stone) * (1 - mudv), 0, stone * (1 - mudv)];
    mixTo(roadMask, road[0], road[1], road[2], road[3]);
  }
  const s = w[0] + w[1] + w[2] + w[3] || 1;
  out[o] = w[0] / s; out[o + 1] = w[1] / s; out[o + 2] = w[2] / s; out[o + 3] = w[3] / s;
}
