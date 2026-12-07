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

  let drive = 0, brake = 0; const kmh = vF * 3.6;
  if (keys.gas) { if (vF < -1) brake = 9.7 * MASS; else { drive = Math.min(VS.force, VS.power / Math.max(Math.abs(vF), 1)); if (kmh > VS.top) drive = 0; } }
  if (keys.brake) { if (vF > 1) brake = 9.7 * MASS; else if (!keys.gas) { drive = -4.8 * MASS; if (vF < -8) drive = 0; } }
  const coast = !keys.gas && !keys.brake;
  car.drive = drive;

  let ng = 0;
  for (const w of W) {
    w.mw.copy(w.m).applyQuaternion(q).add(car.pos);
    w.ground = false; w.comp = 0; w.water = 0;
    if (_up.y > .25) {
      let t = (w.mw.y - sample(w.mw.x, w.mw.z).h) / _up.y;
      _mp.copy(w.mw).addScaledVector(_up, -clamp(t, 0, 3));
      const gh = sample(_mp.x, _mp.z).h, gm = S.mud, gdd = S.d, gp = S.pud, gb = S.bog;
      groundNormal(_mp.x, _mp.z, _n);
      t = ((w.mw.x - _mp.x) * _n.x + (w.mw.y - gh) * _n.y + (w.mw.z - _mp.z) * _n.z) / Math.max(.3, _up.dot(_n));
      w.t = t;
      const comp = REST + (w.rad || RAD) - t;
      if (comp > 0) {
        w.ground = true; w.comp = Math.min(comp, MAXC + .12); ng++;
        w.hp.copy(w.mw).addScaledVector(_up, -t);
        w.mud = gm; w.d = gdd; w.pud = gp; w.bog = gb;
        const pud = gp;
        w.n.copy(_n);
        if (pud >= 0) { const depth = puddles[pud].y - w.hp.y; if (depth > 0) { w.water = Math.min(depth, .5); w.waterY = puddles[pud].y; } }
      }
    } else w.t = REST + RAD + 1;
  }
  const four = W.length === 4;
  const a0 = four ? (W[0].comp - W[1].comp) * KAR : 0, a1 = four ? (W[2].comp - W[3].comp) * KAR : 0;
  ar[0] = a0; ar[1] = -a0; ar[2] = a1; ar[3] = -a1;
  let dn = ng;
  if (VS.rwd) { dn = 0; for (const w2 of W) if (w2.ground && !w2.front) dn++; }

  for (let i = 0; i < W.length; i++) {
    const w = W[i];
    if (!w.ground) { w.spin *= .97; w.load = 0; continue; }
    _r.subVectors(w.mw, car.pos);
    _vp.crossVectors(car.w, _r).add(car.vel);
    const cv = -_vp.dot(_up), comp = w.comp;
    let fs = K * Math.min(comp, MAXC) + CD * cv + (comp > MAXC ? KBS * MASS / 1450 * (comp - MAXC) + (cv > 0 ? 4 * MASS * cv : 0) : 0) + (four && W[i ^ 1].ground ? ar[i] : 0);
    if (fs < 0) fs = 0; else if (fs > 5 * MASS * G) fs = 5 * MASS * G;
    _f.copy(_up).multiplyScalar(fs); _F.add(_f); _tq.crossVectors(_r, _f); _T.add(_tq);
    const Nl = fs * Math.max(.2, _up.dot(w.n));
    w.load = Nl;

    const st = w.front ? car.steer : 0;
    w.wf.copy(_fw).multiplyScalar(Math.cos(st)).addScaledVector(_rt, Math.sin(st));
    w.wf.addScaledVector(w.n, -w.wf.dot(w.n)).normalize();
    w.ws.crossVectors(w.n, w.wf);
    _r2.copy(_r).addScaledVector(_up, -.3);
    _vp.crossVectors(car.w, _r2).add(car.vel);
    const vl = _vp.dot(w.wf), vs = _vp.dot(w.ws);
    w.vl = vl; w.vs = vs;

    const off = sstep(5, 8, w.d);
    let mu = lerp(.95, .7, off); mu = lerp(mu, .36 * (VS.mudGrip || 1) / (VS.grip || 1), w.mud); if (w.water > 0) mu = Math.min(mu, .33 * (VS.mudGrip || 1) / (VS.grip || 1));
    mu *= (.15 + .85 * sstep(.4, .75, w.n.y)) * (VS.grip || 1);
    let fx = (VS.rwd && w.front) || !dn ? 0 : drive / dn;
    let bf = brake / 4 + (keys.hand && !w.front ? 5.5 * MASS : 0);
    bf += (.018 + .06 * w.mud + .03 * off + w.water * .6) * Nl + (coast ? .02 * Nl : 0);
    if (coast && Math.abs(vF) < .6) bf += .6 * Nl;
    fx -= bf * clamp(vl / .3, -1, 1);
    const fmax = mu * Nl;
    const bogF = (MAP.bogK || 0) * Math.pow(w.bog, 1.5) / (VS.mudGrip || 1) * Nl * (1 + Math.abs(vl) * .08);
    if (VS.tc && drive !== 0 && Math.abs(fx) > fmax * .92) fx = Math.sign(fx) * fmax * .92;
    let spin = 0;
    if (Math.abs(fx) > fmax) { spin = (Math.abs(fx) - fmax) / Math.max(fmax, 1); fx = Math.sign(fx) * fmax; }
    const slip = vs / Math.max(Math.abs(vl), 2.5);
    let fy = -fmax * Math.tanh(slip * 6);
    if (keys.hand && !w.front) fy *= .45;
    if (spin > 0 && drive !== 0) fy /= 1 + spin * .6;
    const tot = Math.hypot(fx, fy); if (tot > fmax) { const k = fmax / tot; fx *= k; fy *= k; }
    _f.copy(w.wf).multiplyScalar(fx).addScaledVector(w.ws, fy);
    if (bogF > 0) _f.addScaledVector(w.wf, -bogF * clamp(vl / .4, -1, 1)).addScaledVector(w.ws, -bogF * .5 * clamp(vs / .4, -1, 1));
    if (w.water > 0) _f.addScaledVector(_vp, -w.water * .76 * MASS * (VS.waterM || 1));
    _F.add(_f); _tq.crossVectors(_r2, _f); _T.add(_tq);
    const spinDir = drive !== 0 ? Math.sign(drive) : 0;
    w.spin = lerp(w.spin, spinDir ? Math.min(spin, 3) * spinDir : 0, .08);
  }

  if (VS.yawAssist && ng >= 2) {
    const av = Math.abs(vF), wy = car.w.dot(_up);
    const target = car.steerIn * (vF < -.5 ? -1 : 1) * Math.min(2.2, VS.yawAssist * G / Math.max(av, 2)) * Math.min(1, av / 1.5);
    _T.addScaledVector(_up, I.y * 7 * (target - wy));
  }
  if (VS.stab) { const sf = ng ? 1 : .5; _T.addScaledVector(_fw, sf * (-VS.stab * _rt.y - VS.stab * .14 * car.w.dot(_fw))); }
  const sp = car.vel.length();
  _F.addScaledVector(car.vel, -VS.aero * sp);
  for (const ax of ['x', 'z']) { const p = car.pos[ax]; if (Math.abs(p) > HALF - 25) _F[ax] -= Math.sign(p) * (Math.abs(p) - HALF + 25) * 20 * MASS + car.vel[ax] * 3 * MASS; }

  car.scrape = 0;
  for (const c of CORNERS) {
    _mp.copy(c).applyQuaternion(q).add(car.pos);
    const h = sample(_mp.x, _mp.z).h;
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
  car.q.setFromAxisAngle(new V3(0, 1, 0), Math.atan2(TX[k], TZ[k]));
  lap.lastS = null;
  if (atStart) lap.prog = -20;
  camFlat.set(TX[k], 0, TZ[k]);
  camPos.set(x - TX[k] * 7, car.pos.y + 3, z - TZ[k] * 7);
}
