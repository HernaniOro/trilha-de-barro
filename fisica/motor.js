'use strict';
/* ---------- Motor, embreagem, câmbio automático e diferenciais ---------- */
const _tq2 = [], _cap = [], _wt = [];

// Eixos movidos (rodas agrupadas por posição ao longo do veículo) e rodas espelhadas, para a barra estabilizadora
function buildDriveline() {
  DRIVEN = W.filter(w => !(VS.rwd && w.front)).sort((a, b) => b.m.z - a.m.z);
  AXLES = [];
  for (const w of DRIVEN) {
    const a = AXLES.find(e => Math.abs(e.z - w.m.z) < .7);
    if (a) { a.w.push(w); a.z = (a.z * (a.w.length - 1) + w.m.z) / a.w.length; } else AXLES.push({ z: w.m.z, w: [w] });
  }
  for (const w of W) { w.mate = -1; }
  W.forEach((w, i) => { W.forEach((o, j) => { if (j !== i && Math.abs(o.m.z - w.m.z) < .3 && o.m.x * w.m.x < 0 && w.mate < 0) w.mate = j; }); });
  VS.pt.pairs = VS.bike ? [[0, 1], [2, 3]] : [];
  VS.pt.nG = VS.pt.gears.length;
}
function resetPowertrain() {
  const E = car.eng, P = VS.pt;
  E.w = P.wIdle; E.rpm = P.idle; E.gear = 1; E.dir = 1; E.low = false; E.lock = false; E.shiftT = 0; E.since = 1; E.thr = 0;
  for (const w of W) w.omega = 0;
}

// Divide o torque T (>= 0) entre saídas de capacidades c[] e pesos wt[]: aberto entrega o mesmo por peso até a saída mais fraca
// patinar; travado reparte pela capacidade de cada uma; o autoblocante mistura os dois.
function diffSplit(T, c, wt, lock, out, n, tc) {
  const m = tc ? .95 : 1.15;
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

// Calcula o torque de cada roda movida; o resultado vai em w.tDrive.
function powertrainStep(dt, thr, vF) {
  const E = car.eng, P = VS.pt, nG = P.gears.length;
  for (const w of W) w.tDrive = 0;
  E.since += dt; E.thr = thr;
  const kmhAbs = Math.abs(vF);
  if (E.dir > 0 && keys.brake && !keys.gas && vF < .8) { E.dir = -1; E.gear = 1; }
  else if (E.dir < 0 && keys.gas && vF > -.8) { E.dir = 1; E.gear = 1; }

  let sw = 0, c = 0;
  for (const w of DRIVEN) if (w.ground) { sw += w.omega; c++; }
  if (!c) for (const w of DRIVEN) { sw += w.omega; c++; }
  const wc = c ? sw / c : 0;
  const lowMul = E.low ? P.lowMul : 1;
  const rat = k => P.gears[k - 1] * lowMul;
  const ratio = E.dir * rat(E.gear) * (E.dir < 0 ? .95 : 1);
  const win = ratio * wc;

  if (E.dir > 0 && E.shiftT <= 0 && E.since > .8) {
    const wr = P.wRed, g = E.gear;
    // sob acelerador forte vai para a marcha que dá mais força na roda, com folga de 12% contra ficar trocando
    const force = k => { const r = wc * rat(k) / wr; return r > .97 ? 0 : tqShape(r) * tqLow(r, P.low) * rat(k); };
    let to = g;
    if (thr > .5) {
      const f0 = force(g);
      if (g < nG && (E.w > wr * .9 || force(g + 1) > f0 * 1.12)) to = g + 1;
      else if (g > 1 && force(g - 1) > f0 * 1.12) to = g - 1;
    } else if (g < nG && E.w > wr * .62) to = g + 1;
    else if (g > 1 && E.w < wr * .26) to = g - 1;
    if (to !== g) { E.gear = to; E.shiftT = P.shiftT; E.since = 0; }
  }

  const Te = engineTorque(E, P, thr);
  // o embreio se fecha mais tarde com o pé fundo, como o conversor de torque: o motor sobe de giro antes de tracionar
  const engage = sstep(P.wIdle * 1.1, P.wRed * (.12 + .2 * thr), E.w), Tcap = P.Tpk * 1.35 * engage;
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
  const lockC = E.diffLock ? 1 : P.centerLock, lockA = E.diffLock ? 1 : P.axleLock, tc = !!VS.tc;
  for (let a = 0; a < nA; a++) {
    let cs = 0; const A = AXLES[a];
    for (let j = 0; j < A.w.length; j++) { const w = A.w[j]; w.capT = w.ground ? w.mu * w.load * w.rad : 0; cs += w.capT; }
    _cap[a] = cs; _wt[a] = 1 / nA;
  }
  diffSplit(T, _cap, _wt, lockC, _tq2, nA, tc);
  for (let a = 0; a < nA; a++) {
    const A = AXLES[a], n = A.w.length, cc = [], ww = [], out = [];
    for (let j = 0; j < n; j++) { cc[j] = A.w[j].capT; ww[j] = 1 / n; }
    diffSplit(_tq2[a], cc, ww, lockA, out, n, tc);
    for (let j = 0; j < n; j++) A.w[j].tDrive = sgn * out[j];
  }
}

// primeiro ponto da ordem de carga em que o estado do carro e o trem de força existem
applySpec(0);
