'use strict';
function physStep(dt) {
  const q = car.q;
  _up.set(0, 1, 0).applyQuaternion(q); _fw.set(0, 0, 1).applyQuaternion(q); _rt.set(1, 0, 0).applyQuaternion(q);
  _F.set(0, -G * MASS, 0); _T.set(0, 0, 0);
  const vF = car.vel.dot(_fw);

  const maxSt = lerp(VS.steer, .16, clamp(Math.abs(vF) / 28, 0, 1));
  const target = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
  const rate = (target === 0 ? 4 : 2.4) * (VS.steerRate ? VS.steerRate / 2.4 : 1);
  car.steerIn += clamp(target - car.steerIn, -dt * rate, dt * rate);
  car.steer = car.steerIn * maxSt;

  // Pedais: o motor (powertrainStep) cuida da marcha; aqui só saem o acelerador e o freio de serviço
  let thr = 0, brake = 0;
  if (keys.gas) { if (vF < -1) brake = 9.7 * MASS; else thr = 1; }
  if (keys.brake) { if (vF > 1) brake = 9.7 * MASS; else if (!keys.gas) thr = 1; }
  const coast = !keys.gas && !keys.brake;
  if (keys.brake && !keys.gas && vF < -8) thr = 0;
  let ng = 0;

  for (const w of W) {
    w.mw.copy(w.m).applyQuaternion(q).add(car.pos);
    w.ground = false; w.comp = 0; w.water = 0; w.zr = 0; w.pan = 0; w.rutW = 0;
    if (_up.y > .25) {
      let t = (w.mw.y - sample(w.mw.x, w.mw.z).h) / _up.y;
      _mp.copy(w.mw).addScaledVector(_up, -clamp(t, 0, 3));
      // o chão é o do mapa menos o que a grade de barro já afundou ali (barro/grade.js)
      const zr = rutAt(_mp.x, _mp.z), gh = sample(_mp.x, _mp.z).h - zr, gm = S.mud, gdd = S.d, gp = S.pud, gb = S.bog;
      groundNormal(_mp.x, _mp.z, _n);
      t = ((w.mw.x - _mp.x) * _n.x + (w.mw.y - gh) * _n.y + (w.mw.z - _mp.z) * _n.z) / Math.max(.3, _up.dot(_n));
      w.t = t;
      const comp = REST + (w.rad || RAD) - t;
      if (comp > 0) {
        w.ground = true; w.comp = Math.min(comp, MAXC + .12); ng++;
        w.hp.copy(w.mw).addScaledVector(_up, -t);
        w.mud = gm; w.d = gdd; w.pud = gp; w.bog = gb; w.zr = zr; w.pan = mudPan(gm, gb);
        // água parada no fundo da trilha
        const rw = zr - mudWater(gm, gb); if (rw > .02 && w.pan > .05) { w.rutW = Math.min(rw, .3); w.rutY = w.hp.y + rw; }
        w.n.copy(_n);
        if (gp >= 0) { const depth = puddles[gp].y - w.hp.y; if (depth > 0) { w.water = Math.min(depth, .5); w.waterY = puddles[gp].y; } }
      }
    } else w.t = REST + RAD + 1;
  }
  // barra estabilizadora entre cada roda e a espelhada
  for (let i = 0; i < W.length; i++) { const w = W[i]; ar[i] = w.mate >= 0 && w.ground && W[w.mate].ground ? (w.comp - W[w.mate].comp) * KAR : 0; }

  // Passe 1: carga vertical e superfície de cada contato
  const gk = VS.grip || 1, mg = VS.mudGrip || 1;
  for (let i = 0; i < W.length; i++) {
    const w = W[i];
    w.load = 0; w.nl = 0; w.mu = 0;
    if (!w.ground) continue;
    _r.subVectors(w.mw, car.pos);
    _vp.crossVectors(car.w, _r).add(car.vel);
    const cv = -_vp.dot(_up), comp = w.comp;
    let fs = K * Math.min(comp, MAXC) + CD * cv + (comp > MAXC ? KBS * MASS / 1450 * (comp - MAXC) + (cv > 0 ? 4 * MASS * cv : 0) : 0) + ar[i];
    if (fs < 0) fs = 0; else if (fs > 5 * MASS * G) fs = 5 * MASS * G;
    w.load = fs;
    // o atrito usa a carga vertical, como no jogo original: nas rampas íngremes a carga pela normal tiraria a tração dos desafios
    w.nl = fs / Math.max(.55, w.n.y);
    // a mola empurra pela normal do terreno no contato, como a reação do chão
    _f.copy(w.n).multiplyScalar(fs); _F.add(_f); _tq.crossVectors(_r, _f); _T.add(_tq);

    const off = sstep(5, 8, w.d), SF = w.S || (w.S = { mu: 0, kx: 0, ky: 0, s: 0 });
    const wm = w.mud, wr = (1 - off) * (1 - wm), wg = off * (1 - wm);
    SF.kx = SURF.road.kx * wr + SURF.grass.kx * wg + SURF.mud.kx * wm;
    SF.ky = SURF.road.ky * wr + SURF.grass.ky * wg + SURF.mud.ky * wm;
    SF.s = SURF.road.s * wr + SURF.grass.s * wg + SURF.mud.s * wm;
    // barro alisado por roda patinando segura até 30% menos
    let mu = lerp(SURF.road.mu, SURF.grass.mu, off); mu = lerp(mu, SURF.mud.mu * mg / gk * (w.pan > 0 ? 1 - .3 * slickAt(w.hp.x, w.hp.z) : 1), wm);
    const wat = Math.max(w.water, w.rutW * .5);
    if (wat > 0) {
      const k = clamp(wat * 4, 0, 1), W2 = SURF.water;
      mu = lerp(mu, Math.min(mu, W2.mu * mg / gk), k); SF.kx = lerp(SF.kx, W2.kx, k); SF.ky = lerp(SF.ky, W2.ky, k); SF.s = lerp(SF.s, W2.s, k);
    }
    mu *= (.15 + .85 * sstep(.4, .75, w.n.y)) * gk;
    SF.mu = w.mu = mu;
  }

  powertrainStep(dt, thr, vF);

  // Passe 2: dinâmica da roda (giro próprio) e forças do pneu
  const PT = VS.pt, ey = VS.bike ? 1 : .94;
  for (let i = 0; i < W.length; i++) {
    const w = W[i], I = PT.wheelI[i], rr = w.rad || RAD;
    let tb = 0;
    if (brake) tb += brake / W.length * rr;
    if (keys.hand && !w.front) tb += 8 * MASS / Math.max(2, W.length / 2) * rr;
    if (coast && Math.abs(vF) < .6) tb += .6 * w.load * rr;
    if (!w.ground) {
      w.omega *= 1 - .25 * dt;
      if (tb) w.omega -= Math.sign(w.omega) * Math.min(Math.abs(w.omega), dt * tb / I);
      w.spin *= .97; continue;
    }
    _r.subVectors(w.mw, car.pos);
    const Nl = w.nl;
    const st = w.front ? car.steer : 0;
    w.wf.copy(_fw).multiplyScalar(Math.cos(st)).addScaledVector(_rt, Math.sin(st));
    w.wf.addScaledVector(w.n, -w.wf.dot(w.n)).normalize();
    w.ws.crossVectors(w.n, w.wf);
    _r2.copy(_r).addScaledVector(_up, -.3);
    _vp.crossVectors(car.w, _r2).add(car.vel);
    const vl = _vp.dot(w.wf), vs = _vp.dot(w.ws);
    w.vl = vl; w.vs = vs;

    const SF = w.S, wr = w.omega * rr;
    const den = Math.max(Math.abs(vl), Math.abs(wr), 1.5);
    const kap = (wr - vl) / den, alp = vs / Math.max(Math.abs(vl), 2.2);
    // o eixo da frente é um pouco mais macio na lateral: sem isso, com a carga repartida igual à rigidez, o carro fica neutro e o traseiro solta em alta
    SF.ky *= w.front ? 1.12 : .9;
    let t0 = tireForce(kap, alp, SF, ey);
    const fx0 = t0.fx, fy = t0.fy;
    const dk = .01, fxk = tireForce(kap + dk, alp, SF, ey).fx;
    // inclinação da curva ou, se maior, a da reta até a origem: além do pico a tangente some, o passo explícito da roda
    // dispara e o freio alterna entre travar e soltar a cada quadro, deixando o carro parado em falso a cerca de 1 m/s
    const dFdw = Math.max(0, (fxk - fx0) / dk, Math.abs(fx0) / Math.max(Math.abs(kap), .03)) * Nl * rr / den;
    let tbk = tb;
    if (brake && !keys.hand) tbk *= clamp(1 + (kap + SF.kx) / (SF.kx * .5), .05, 1);
    const w0 = w.omega;
    let w1 = w0 + dt * (w.tDrive - rr * fx0 * Nl) / (I + dt * rr * dFdw);
    if (tbk) w1 -= Math.sign(w1) * Math.min(Math.abs(w1), dt * tbk / I);
    w.omega = w1;
    const fmaxX = SF.mu * Nl;
    let fx = clamp(fx0 * Nl + dFdw * (w1 - w0), -fmaxX, fmaxX);
    const crr = (.018 + .06 * w.mud + .03 * sstep(5, 8, w.d) + w.water * .6 + w.rutW * .3) + (coast ? .02 : 0);
    fx -= crr * Nl * clamp(vl / .3, -1, 1);
    _f.copy(w.wf).multiplyScalar(fx).addScaledVector(w.ws, fy * Nl);
    if (w.pan > 0) {
      // A roda afundada tem que subir o barro à frente: a inclinação da trilha ao longo da roda (sl) e de lado (ss)
      // vira força, como numa rampa. Contra o movimento o barro ainda precisa ser empurrado (MUD_PUSH); a favor, só
      // ajuda a rolar para o fundo. De lado, a trilha guia a roda. No barro raso (deep perto de 0) quase não segura.
      // A distância e das leituras acompanha o raio: roda grande sobe a mesma parede com menos inclinação.
      const e = .72 * rr, x = w.hp.x, z = w.hp.z, dv = clamp(vl / .3, -1, 1), deep = sstep(.1, .45, w.pan);
      const sl = clamp((rutAt(x + w.wf.x * e, z + w.wf.z * e) - rutAt(x - w.wf.x * e, z - w.wf.z * e)) / (2 * e), -.7, .7);
      const ss = clamp((rutAt(x + w.ws.x * e, z + w.ws.z * e) - rutAt(x - w.ws.x * e, z - w.ws.z * e)) / (2 * e), -.6, .6);
      w.rutF = lerp(w.rutF || 0, sl * deep * (sl * dv < 0 ? MUD_PUSH / Math.sqrt(mg) : .6), .3); w.rutS = lerp(w.rutS || 0, ss * .6 * Math.max(.3, deep), .3);
      // a roda afundada também é freada pela velocidade, tanto mais quanto mais fundo está: tira o embalo de quem entra rápido
      _f.addScaledVector(w.wf, w.load * (w.rutF - MUD_VISC * deep * Math.max(0, w.zr) / rr * clamp(vl, -12, 12))).addScaledVector(w.ws, w.load * w.rutS);
    } else w.rutF = w.rutS = 0;
    if (w.water > 0) _f.addScaledVector(_vp, -w.water * .76 * MASS * (VS.waterM || 1));
    _F.add(_f); _tq.crossVectors(_r2, _f); _T.add(_tq);
    // patinagem para som, poeira e lama: quanto o giro passa do escorregamento de pico ou o torque que o diferencial segura (w.excess);
    // o sinal é o do torque motor quando o excesso manda, para a ré jogar a lama para a frente
    const driven = w.tDrive !== 0 || (keys.hand && !w.front);
    const sp = driven ? Math.min(3, Math.max(0, Math.abs(kap) / SF.kx - 1, w.excess)) * (w.excess ? (w.tDrive < 0 ? -1 : 1) : kap < 0 ? -1 : 1) : 0;
    w.spin = lerp(w.spin, sp, .08);
    // a carga que aperta o barro é limitada a 1,6 vez a parada: a batida de um salto não cava um buraco;
    // roda sem peso (carro apoiado na barriga) patina sem cavar
    if (running && w.pan > 0) { const ls = MASS * G / W.length; mudPress(w.hp.x, w.hp.z, w.zr, w.pan, Math.min(w.load, 1.6 * ls) * (VS.bike ? 2 : 1), rr, w.bw, Math.abs(w.omega * rr - vl) * Math.min(1, w.load / ls), w.wf.x, w.wf.z, vl, dt); }
  }
  for (const [a, b] of PT.pairs) { const m = (W[a].omega + W[b].omega) / 2; W[a].omega = W[b].omega = m; }

  if (VS.yawAssist && ng >= 2) {
    const av = Math.abs(vF), wy = car.w.dot(_up);
    const target = car.steerIn * (vF < -.5 ? -1 : 1) * Math.min(2.2, VS.yawAssist * G / Math.max(av, 2)) * Math.min(1, av / 1.5);
    _T.addScaledVector(_up, I.y * 7 * (target - wy));
  }
  if (VS.stab) { const sf = ng ? 1 : .5; _T.addScaledVector(_fw, sf * (-VS.stab * _rt.y - VS.stab * .14 * car.w.dot(_fw))); }
  const sp = car.vel.length();
  _F.addScaledVector(car.vel, -VS.aero * sp);
  for (const ax of ['x', 'z']) { const p = car.pos[ax]; if (Math.abs(p) > HALF - 25) _F[ax] -= Math.sign(p) * (Math.abs(p) - HALF + 25) * 20 * MASS + car.vel[ax] * 3 * MASS; }

  car.scrape = 0; car.belly = 0;
  for (const c of CORNERS) {
    _mp.copy(c).applyQuaternion(q).add(car.pos);
    const h = sample(_mp.x, _mp.z).h - rutAt(_mp.x, _mp.z), pan = mudPan(S.mud, S.bog);
    if (_mp.y < h) {
      groundNormal(_mp.x, _mp.z, _n);
      const pen = (h - _mp.y) * _n.y;
      _r.subVectors(_mp, car.pos);
      _vp.crossVectors(car.w, _r).add(car.vel);
      const vn = _vp.dot(_n);
      let fn = 62 * MASS * pen - (_n.y < .75 ? 14 : 5) * MASS * vn; if (fn < 0) fn = 0; else if (fn > 6 * MASS * G) fn = 6 * MASS * G;
      _f.copy(_n).multiplyScalar(fn);
      _vt.copy(_vp).addScaledVector(_n, -vn);
      const vtl = _vt.length();
      if (vtl > 1e-3) _f.addScaledVector(_vt, -.6 * fn * Math.min(1, vtl * 3) / vtl);
      // a barriga arrasta: no barro mole o que encosta é freado pela velocidade, além do atrito
      if (pan > .01) { _f.addScaledVector(_vt, -MUD_BELLY * MASS * Math.min(1, pen / .05) * Math.min(1, pan / .3)); car.belly++; }
      _F.add(_f); _tq.crossVectors(_r, _f); _T.add(_tq);
      car.scrape = Math.max(car.scrape, vtl);
    }
  }

  winchPhys(dt);
  winchRemoteForce();
  treeCollide();
  playerCollide();
  car.vel.addScaledVector(_F, dt / MASS);
  car.pos.addScaledVector(car.vel, dt);
  _qi.copy(q).invert();
  _tl.copy(_T).applyQuaternion(_qi);
  _tl.x /= I.x; _tl.y /= I.y; _tl.z /= I.z;
  _tl.applyQuaternion(q);
  car.w.addScaledVector(_tl, dt);
  car.w.multiplyScalar(1 - (ng ? .3 : .1) * dt);
  const wlen = car.w.length(); if (wlen > 7) car.w.multiplyScalar(7 / wlen);
  const vlen = car.vel.length(); if (vlen > 55) car.vel.multiplyScalar(55 / vlen);
  const wx = car.w.x * dt * .5, wy = car.w.y * dt * .5, wz = car.w.z * dt * .5;
  const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
  q.x += wx * qw + wy * qz - wz * qy;
  q.y += wy * qw + wz * qx - wx * qz;
  q.z += wz * qw + wx * qy - wy * qx;
  q.w += -wx * qx - wy * qy - wz * qz;
  q.normalize();

  if (!isFinite(car.pos.x) || !isFinite(car.q.w) || car.pos.y < sample(car.pos.x, car.pos.z).h - 4) resetCar(false);
}

function nearestSample(x, z) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < NS; i++) { const d = (PX[i] - x) ** 2 + (PZ[i] - z) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
function resetCar(atStart) {
  releaseWinch();
  const k = atStart ? NS - 20 : nearestSample(car.pos.x, car.pos.z);
  let x = PX[k], z = PZ[k];
  if (atStart && MP.id) {
    const o = [-2.4, -.8, .8, 2.4][(parseInt(MP.id, 10) || 0) % 4];
    x += -TZ[k] * o; z += TX[k] * o;
  }
  car.pos.set(x, sample(x, z).h + 1.35, z);
  car.vel.set(0, 0, 0); car.w.set(0, 0, 0); car.steer = car.steerIn = 0;
  resetPowertrain();
  car.q.setFromAxisAngle(new V3(0, 1, 0), Math.atan2(TX[k], TZ[k]));
  lap.lastS = null;
  if (atStart) lap.prog = -20;
  camFlat.set(TX[k], 0, TZ[k]);
  camPos.set(x - TX[k] * 7, car.pos.y + 3, z - TZ[k] * 7);
}
