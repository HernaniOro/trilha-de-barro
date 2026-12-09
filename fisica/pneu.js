'use strict';
/* ---------- Pneu: força por escorregamento, com elipse de atrito ---------- */
const _tire = { fx: 0, fy: 0 };
// kappa: escorregamento longitudinal; alpha: lateral (velocidade lateral por velocidade longitudinal).
// Devolve, por unidade de carga normal, a força no sentido da roda (fx) e no lateral (fy).
function tireForce(kappa, alpha, S, ey) {
  const sx = kappa / S.kx, sy = alpha / S.ky, sg = Math.hypot(sx, sy);
  if (sg < 1e-9) { _tire.fx = 0; _tire.fy = 0; return _tire; }
  const d = sg < 1 ? 2 * sg / (1 + sg * sg) : S.s + (1 - S.s) / (sg * sg);
  _tire.fx = S.mu * d * sx / sg; _tire.fy = -S.mu * ey * d * sy / sg;
  return _tire;
}
