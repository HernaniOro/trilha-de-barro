'use strict';
/* ---------- Parâmetros de trem de força e pneus ---------- */
// Curvas de aderência por superfície: mu é o pico de atrito, kx e ky são o escorregamento
// longitudinal e lateral do pico e s é a fração do pico que sobra com o pneu deslizando.
const SURF = {
  road: { mu: .95, kx: .11, ky: .16, s: .88 },
  grass: { mu: .75, kx: .15, ky: .20, s: .85 },
  mud: { mu: .36, kx: .24, ky: .32, s: .80 },
  water: { mu: .33, kx: .28, ky: .35, s: .65 }
};

// Torque do motor em fração do pico, por rotação em fração da rotação máxima.
const TQ_R = [0, .1, .2, .35, .5, .65, .8, .9, 1, 1.05, 1.1];
const TQ_S = [.5, .55, .72, .9, 1, .99, .92, .82, .7, .3, 0];
function tqShape(r) {
  if (r <= 0) return TQ_S[0];
  for (let i = 1; i < TQ_R.length; i++) if (r <= TQ_R[i]) return lerp(TQ_S[i - 1], TQ_S[i], (r - TQ_R[i - 1]) / (TQ_R[i] - TQ_R[i - 1]));
  return 0;
}
// pico de r * tqShape(r): a potência máxima é o torque de pico vezes a rotação máxima vezes isto
const TQ_PEAKP = (() => { let m = 0; for (let r = 0; r <= 1.1; r += .005) m = Math.max(m, r * tqShape(r)); return m; })();
// turbo grande demora a soprar (low < 1) e turbo pequeno sopra cedo (low > 1): mexe só abaixo de meia rotação
const tqLow = (r, low) => r < .5 ? 1 + (low - 1) * (1 - r / .5) : 1;

// Agrupa rodas em eixos: as que estão a menos de 0,7 m ao longo do veículo (zOf) caem no mesmo eixo, da frente para trás.
function groupAxles(wheels, zOf) {
  const ax = [];
  for (const w of wheels.slice().sort((a, b) => zOf(b) - zOf(a))) {
    const a = ax.find(e => Math.abs(e.z - zOf(w)) < .7);
    if (a) { a.w.push(w); a.z = (a.z * (a.w.length - 1) + zOf(w)) / a.w.length; } else ax.push({ z: zOf(w), w: [w] });
  }
  return ax;
}
const wheelRadOf = (e, i) => e.wheelInfo ? e.wheelInfo[i].rad : (e.radRear && i >= 2) ? e.radRear : e.rad;
const wheelFrontOf = (e, i) => e.wheelInfo ? e.wheelInfo[i].front : i < 2;
const RIM_MASS = { iron: 1, alloy: .85, sport: .8, chrome: 1.1, beadlock: 1.05, tractor: 1.2 };

// Tudo que o passo de física precisa do veículo, tirado dos números que a oficina e a bancada já geram.
function ptOf(e) {
  const n = e.mounts.length, bike = !!e.bike, heavy = e.mass > 1900;
  const rad = Array.from({ length: n }, (_, i) => wheelRadOf(e, i));
  const driven = rad.filter((_, i) => !(e.rwd && wheelFrontOf(e, i)));
  const rDrive = driven.reduce((a, r) => a + r, 0) / driven.length;
  const rpmMax = e.rpmMax || (bike ? 9500 : heavy ? 4200 : e.power / e.mass > 100 ? 7500 : 6200);
  const idle = bike ? 1400 : heavy ? 700 : 850;
  const wRed = rpmMax * Math.PI / 30, eta = .94;
  const Tpk = e.power / (wRed * TQ_PEAKP);
  const b = e.base || e;
  const low = clamp((e.force / b.force) / (e.power / b.power), .6, 1.45);
  const aeroTop = Math.cbrt(e.power / e.aero) * 3.6;
  const vTop = Math.min(e.top, aeroTop * 1.1) / 3.6;
  const gTop = wRed * rDrive / vTop;
  const Tlow = Tpk * tqShape(.35) * tqLow(.35, low);
  const g1 = clamp(.95 * e.force * rDrive / (Tlow * eta), gTop * 2.2, gTop * 7);
  const nG = bike ? 5 : heavy ? 6 : 5;
  const gears = Array.from({ length: nG }, (_, k) => g1 * Math.pow(gTop / g1, k / (nG - 1)));
  const rimM = RIM_MASS[e.rim || 'iron'] || 1;
  const wheelI = rad.map((r, i) => {
    const m = (e.wheelInfo && e.wheelInfo[i].m ? e.wheelInfo[i].m : 95 * r * r * (.6 + .4 * (e.tireW || 1))) * rimM;
    return .85 * m * r * r * (bike ? .5 : 1);
  });
  return {
    rpmMax, idle, wRed, wIdle: idle * Math.PI / 30, Tpk, low, eta, gears, wheelI, rDrive,
    lowMul: bike ? 1 : 2.4, shiftT: bike ? .12 : .2,
    J: .06 + .0022 * Tpk,
    // diferencial central e de cada eixo: lock 0 é aberto, 1 é travado, no meio é autoblocante
    centerLock: e.diffCenter ?? .75, axleLock: bike ? 1 : .6
  };
}
