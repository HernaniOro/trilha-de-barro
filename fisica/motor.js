'use strict';
/* ---------- Motor, embreagem, câmbio automático e diferenciais ---------- */
const _tq2 = [], _cap = [], _wt = [];

// Eixos movidos (rodas agrupadas por posição ao longo do veículo) e rodas espelhadas, para a barra estabilizadora
function buildDriveline() {
  DRIVEN = W.filter(w => !(VS.rwd && w.front)).sort((a, b) => b.m.z - a.m.z);
  AXLES = groupAxles(DRIVEN, w => w.m.z);
  for (const w of W) { w.mate = -1; }
  W.forEach((w, i) => { W.forEach((o, j) => { if (j !== i && Math.abs(o.m.z - w.m.z) < .3 && o.m.x * w.m.x < 0 && w.mate < 0) w.mate = j; }); });
  VS.pt.pairs = VS.bike ? [[0, 1], [2, 3]] : [];
}
function resetPowertrain() {
  const E = car.eng, P = VS.pt;
  E.w = P.wIdle; E.rpm = P.idle; E.gear = 1; E.dir = 1; E.low = false; E.lock = false; E.shiftT = 0; E.since = 1; E.lowAuto = false; E.lockAuto = false; E.lowMan = null; E.lockMan = null; E.diffLock = false;
  for (const w of W) w.omega = 0;
}

// Divide o torque T (>= 0) entre saídas de capacidades c[] e pesos wt[]: aberto entrega o mesmo por peso até a saída mais fraca
// patinar; travado reparte pela capacidade de cada uma; o autoblocante mistura os dois.
function diffSplit(T, c, wt, lock, out, n) {
  const m = .98;
  let teOpen = T, S = 0;
  for (let j = 0; j < n; j++) { teOpen = Math.min(teOpen, m * c[j] / wt[j]); S += c[j]; }
  const tl = Math.min(T, m * S);
  for (let j = 0; j < n; j++) out[j] = (1 - lock) * wt[j] * teOpen + (S > 0 ? lock * c[j] / S * tl : 0);
}

function engineTorque(E, P, thr) {
  const r = E.w / P.wRed;
  let T = P.Tpk * tqShape(r) * tqLow(r, P.low) * thr - P.Tpk * (.06 + .12 * r) * (1 - thr);
  if (E.w < P.wIdle * 1.03) T += P.Tpk * .25 * clamp((P.wIdle * 1.06 - E.w) / (P.wIdle * .2), 0, 1);
  if (r > 1.04) T = Math.min(T, 0);
  return T;
}

// Reduzida e bloqueio entram sozinhos quando o carro está devagar no barro ou patinando e saem ao ganhar velocidade;
// Z e X (lowMan, lockMan) mandam por cima enquanto não forem soltos por resetPowertrain.
function autoTraction(E, P, thr, vF) {
  let mud = 0, spin = 0, c = 0;
  for (const w of DRIVEN) if (w.ground) { mud += w.mud; spin = Math.max(spin, Math.abs(w.spin)); c++; }
  mud = c ? mud / c : 0;
  const v = Math.abs(vF);
  if (P.lowMul > 1) {
    if (!E.lowAuto && thr > .5 && v < 3 && mud > .35) E.lowAuto = true;
    else if (E.lowAuto && (v > 9 || mud < .1)) E.lowAuto = false;
  }
  if (!E.lockAuto && thr > .3 && v < 8 && (mud > .35 || spin > 1)) E.lockAuto = true;
  else if (E.lockAuto && (v > 14 || (mud < .1 && spin < .4))) E.lockAuto = false;
  E.low = E.lowMan ?? E.lowAuto;
  E.diffLock = E.lockMan ?? E.lockAuto;
}

// Calcula o torque de cada roda movida; o resultado vai em w.tDrive.
function powertrainStep(dt, thr, vF) {
  const E = car.eng, P = VS.pt, nG = P.gears.length;
  for (const w of W) { w.tDrive = 0; w.excess = 0; }
  E.since += dt;
  // mesmo limiar de 1 m/s do freio de serviço em physStep: entre -1 e 1 o pedal sempre dá tração, nunca zona morta
  if (E.dir > 0 && keys.brake && !keys.gas && vF <= 1) { E.dir = -1; E.gear = 1; }
  else if (E.dir < 0 && keys.gas && vF >= -1) { E.dir = 1; E.gear = 1; }

  let sw = 0, c = 0;
  for (const w of DRIVEN) if (w.ground) { sw += w.omega; c++; }
  if (!c) for (const w of DRIVEN) { sw += w.omega; c++; }
  const wc = c ? sw / c : 0;
  autoTraction(E, P, thr, vF);
  const lowMul = E.low ? P.lowMul : 1;
  const rat = k => P.gears[k - 1] * lowMul;
  const ratio = E.dir * rat(E.gear) * (E.dir < 0 ? .95 : 1);
  const win = ratio * wc;

  if (E.dir > 0 && E.shiftT <= 0 && E.since > .8) {
    const wr = P.wRed, g = E.gear;
    // sob acelerador forte vai para a marcha que dá mais força na roda, com folga de 12% contra ficar trocando
    // a velocidade do chão decide a marcha: com a roda patinando, a da roda levaria sempre à marcha mais alta
    const wg = Math.max(0, E.dir * vF) / P.rDrive;
    const force = k => { const r = wg * rat(k) / wr; return r > .97 ? 0 : tqShape(r) * tqLow(r, P.low) * rat(k); };
    let to = g;
    if (thr > .5) {
      const f0 = force(g);
      if (g < nG && (f0 === 0 || force(g + 1) > f0 * 1.12)) to = g + 1;
      else if (g > 1 && force(g - 1) > f0 * 1.12 && wg * rat(g - 1) / wr <= .9) to = g - 1;
    } else if (g < nG && E.w > wr * .62) to = g + 1;
    else if (g > 1 && E.w < wr * .26) to = g - 1;
    if (to !== g) { E.gear = to; E.shiftT = P.shiftT; E.since = 0; }
  }

  const Te = engineTorque(E, P, thr);
  // conversor de torque: a capacidade de transmitir cresce com o quadrado do giro do motor, então com o pé fundo o motor sobe
  // até perto do torque de pico antes de tracionar; sem acelerar, a capacidade é zero no marcha lenta e o carro não anda sozinho
  const lo = P.wIdle * 1.1, wS = P.wRed * (.2 + .15 * thr), q = E.w / wS;
  const engage = sstep(lo, lo + P.wRed * .04, E.w) * Math.min(1, q * q), Tcap = P.Tpk * 1.35 * engage;
  let Tt = 0;
  if (E.shiftT > 0) {
    E.shiftT -= dt;
    E.w += (clamp(win, P.wIdle, P.wRed * 1.02) - E.w) * Math.min(1, 10 * dt);
    E.lock = false;
  } else if (E.lock) {
    if (win < P.wIdle * 1.03) { E.lock = false; E.w = P.wIdle; }
    else { E.w = win; Tt = Te; }
  } else {
    const Tc = Tcap * clamp((E.w - win) / (P.wRed * .02), -1, 1);
    E.w = clamp(E.w + dt * (Te - Tc) / P.J, P.wIdle * .8, P.wRed * 1.05);
    Tt = Tc;
    if (Math.abs(E.w - win) < P.wRed * .012 && win >= P.wIdle * 1.05 && E.shiftT <= 0) E.lock = true;
  }
  E.rpm = E.w * 30 / Math.PI;
  car.drive = thr * E.dir;

  const Tw = Tt * ratio * P.eta;                  // torque total nas rodas, com sinal
  if (!Tw || !c) return;
  const sgn = Math.sign(Tw), T = Math.abs(Tw), nA = AXLES.length;
  const lockC = E.diffLock ? 1 : P.centerLock, lockA = E.diffLock ? 1 : P.axleLock;
  for (let a = 0; a < nA; a++) {
    let cs = 0; const A = AXLES[a];
    for (let j = 0; j < A.w.length; j++) { const w = A.w[j]; w.capT = w.ground ? w.mu * w.nl * w.rad : 0; cs += w.capT; }
    _cap[a] = cs; _wt[a] = 1 / nA;
  }
  diffSplit(T, _cap, _wt, lockC, _tq2, nA);
  for (let a = 0; a < nA; a++) {
    const A = AXLES[a], n = A.w.length, cc = [], ww = [], out = [];
    for (let j = 0; j < n; j++) { cc[j] = A.w[j].capT; ww[j] = 1 / n; }
    diffSplit(_tq2[a], cc, ww, lockA, out, n);
    for (let j = 0; j < n; j++) A.w[j].tDrive = sgn * out[j];
  }
  // torque que o motor pede e o pneu não segura: vira w.excess, que alimenta a patinagem (lama, poeira e som) mesmo com o torque limitado ao pico de aderência
  let got = 0, capAll = 0;
  for (const w of DRIVEN) { got += Math.abs(w.tDrive); capAll += w.capT || 0; }
  const ex = capAll > 0 ? Math.max(0, (T - got) / capAll) : 0;
  for (const w of DRIVEN) w.excess = w.ground ? ex : 0;
}

// primeiro ponto da ordem de carga em que o estado do carro e o trem de força existem
applySpec(0);
