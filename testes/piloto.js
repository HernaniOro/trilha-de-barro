// Injetado na página: piloto automático e medições, sem renderizar (só physStep).
window.PILOTO = (() => {
  const hz = 1 / 120;
  function posicionar(i, mapa, x, z, yaw) {
    if (MAP.id !== mapa) buildAll(mapa);
    running = true;
    switchVehicle(i, false);
    car.pos.set(x, sample(x, z).h + 1.2, z); car.vel.set(0, 0, 0); car.w.set(0, 0, 0);
    car.q.setFromAxisAngle(new V3(0, 1, 0), yaw); car.steer = car.steerIn = 0;
    for (const w of W) { w.spin = 0; if ('omega' in w) w.omega = 0; }
    if (typeof resetPowertrain === 'function') resetPowertrain();
    for (let k = 0; k < 120; k++) physStep(hz);
    car.vel.set(0, 0, 0); car.w.set(0, 0, 0);
  }
  function limpar() { for (const k in keys) keys[k] = false; }
  let dif = 0;
  function dirige(alvoX, alvoZ) {
    const fw = new V3(0, 0, 1).applyQuaternion(car.q), rt = new V3(1, 0, 0).applyQuaternion(car.q);
    let dx = alvoX - car.pos.x, dz = alvoZ - car.pos.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const e = Math.atan2(dx * rt.x + dz * rt.z, dx * fw.x + dz * fw.z);
    const cmd = Math.max(-1, Math.min(1, e * 2.2));
    dif += cmd; keys.left = dif > .5 ? (dif -= 1, true) : false; keys.right = false;
    if (!keys.left && dif < -.5) { dif += 1; keys.right = true; }
  }
  let sampleOriginal = null, arvoresOriginal = null;
  function planoLigar(on) {
    if (on && !sampleOriginal) {
      sampleOriginal = window.sample; arvoresOriginal = trees; trees = [];
      window.sample = function (x, z) { S.h = 0; S.mud = 0; S.d = 0; S.pud = -1; S.bog = 0; S.s = z; return S; };
    } else if (!on && sampleOriginal) { window.sample = sampleOriginal; sampleOriginal = null; trees = arvoresOriginal; }
  }
  function topoPlano(i, seg) {
    if (MAP.id !== 'vale') buildAll('vale');
    planoLigar(true);
    posicionar(i, 'vale', 0, -1250, 0);
    let vmax = 0, vfim = 0;
    for (let n = 0; n < seg * 120; n++) {
      dirige(0, car.pos.z + 40); keys.gas = true;
      physStep(hz); const v = vel(); vmax = Math.max(vmax, v); vfim = v;
    }
    const r = { vmax: vmax * 3.6, vfim: vfim * 3.6, gear: car.eng?.gear, rpm: Math.round(car.eng?.rpm), z: car.pos.z };
    limpar(); planoLigar(false);
    return r;
  }
  function vel() { return car.vel.length(); }
  function seguirEstrada(i, mapa, seg, vAlvo, k0) {
    k0 = k0 ?? 40;
    // a estrada (PX, PZ) é do mapa carregado: troca de mapa antes de ler o ponto de partida
    if (MAP.id !== mapa) buildAll(mapa);
    posicionar(i, mapa, PX[k0], PZ[k0], Math.atan2(TX[k0], TZ[k0]));
    let k = k0, vmax = 0, tempo = 0, capot = 0, ds = 0, ultimoK = k0, resets = 0;
    const resetOriginal = resetCar; resetCar = function () { resets++; return resetOriginal.apply(this, arguments); };
    for (let n = 0; n < seg * 120; n++) {
      let bd = 1e9, bk = k; for (let j = -6; j <= 30; j++) { const q = (k + j + NS) % NS, d = (PX[q] - car.pos.x) ** 2 + (PZ[q] - car.pos.z) ** 2; if (d < bd) { bd = d; bk = q; } }
      k = bk; const la = Math.round(6 + vel() * .9), q = (k + la) % NS;
      dirige(PX[q], PZ[q]);
      keys.gas = vel() < vAlvo; keys.brake = !keys.gas && vel() > vAlvo * 1.1;
      physStep(hz); tempo += hz; vmax = Math.max(vmax, vel());
      const up = new V3(0, 1, 0).applyQuaternion(car.q); if (up.y < .3) { capot++; }
      let d = k - ultimoK; if (d < -NS / 2) d += NS; if (d > 0) ds += d; ultimoK = k;
    }
    limpar(); resetCar = resetOriginal;
    return { resets, vmax: vmax * 3.6, capot, voltas: ds / NS, off: Math.hypot(car.pos.x - PX[k], car.pos.z - PZ[k]) };
  }
  function topo(i, mapa, seg) {
    // velocidade final no plano: estrada do Vale com gás cheio
    const r = seguirEstrada(i, mapa, seg, 1e9);
    return r;
  }
  function subida(i, rampa, seg, baixa, recuo) {
    if (MAP.id !== 'morro') buildAll('morro');
    const x = MAP.ramps[rampa][0], z0 = MAP.rz0 - (recuo || 70);
    posicionar(i, 'morro', x, z0, 0);
    if (baixa && car.eng && VS.pt.lowMul > 1) car.eng.lowMan = true;
    let ymax = -1e9, zmax = -1e9;
    for (let n = 0; n < seg * 120; n++) {
      dirige(x, car.pos.z + 20); keys.gas = true;
      physStep(hz); ymax = Math.max(ymax, car.pos.y); zmax = Math.max(zmax, car.pos.z);
    }
    limpar();
    return { ymax: +ymax.toFixed(1), zmax: +zmax.toFixed(1) };
  }
  return { topoPlano, planoLigar, posicionar, limpar, dirige, seguirEstrada, topo, subida, vel };
})();
