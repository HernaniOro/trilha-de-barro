'use strict';
/* ---------- Loop ---------- */
let running = false, last = performance.now(), acc = 0, hudT = 0, upsideT = 0, nowS = 0;
const H = 1 / 120;
const surfNames = { road: ['Terra batida', '#b07a52'], mud: ['Barro', '#4a2c1c'], bog: ['Atoleiro', '#2e1c12'], water: ["Poça d'água", '#6b8fa3'], grass: ['Mato', '#5d7a3a'], air: ['No ar', '#efe3cc'] };
let lastSurf = '';

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, .1); last = now; nowS += dt;
  if (!mapBg) return;
  if (running) {
    acc += dt; let n = 0;
    while (acc >= H && n < 12) { physStep(H); acc -= H; n++; }
    if (n >= 12) acc = 0;
  }
  veh.group.position.copy(car.pos); veh.group.quaternion.copy(car.q);
  if (veh.group.scale.x !== 1) veh.group.scale.setScalar(Math.min(1, lerp(veh.group.scale.x, 1.001, 1 - Math.exp(-dt * 9))));
  if (VS.steerKind === 'bar') veh.wheelSpin.rotation.y = car.steer * .9;
  else { veh.wheelSpin.rotation.z = -car.steer * 9; veh.hands.rotation.z = veh.wheelSpin.rotation.z; }
  if (VS.lean) {
    const wy = car.w.dot(_lu.set(0, 1, 0).applyQuaternion(car.q)), vf = car.vel.dot(_lf.set(0, 0, 1).applyQuaternion(car.q));
    veh.body.rotation.z = lerp(veh.body.rotation.z, clamp(-Math.atan(vf * wy / G) * 1.1, -.75, .75), 1 - Math.exp(-dt * 7));
  }
  const speed = car.vel.length();
  let gN = 0, mudSum = 0, bogSum = 0, wet = false, spinMax = 0, offN = 0;
  for (const w of W) {
    const wr = w.rad || RAD;
    const target = w.ground ? clamp(w.t - wr, .06, REST) : REST;
    w.ext = lerp(w.ext, target, w.ground ? 1 : 1 - Math.exp(-dt * 8));
    w.pivot.position.y = w.m.y - w.ext;
    w.pivot.rotation.y = w.front ? car.steer : 0;
    w.rot += w.omega * dt; w.spinner.rotation.x = w.rot;
    if (!w.ground) { w.lastMark.set(1e9, 0, 0); w.wasWet = false; continue; }
    gN++; mudSum += w.mud; bogSum += w.bog || 0; if (w.d > 5.5) offN++;
    const spinning = Math.abs(w.spin) > .15;
    if (spinning) spinMax = Math.max(spinMax, Math.abs(w.spin));
    if (running) {
      // onde a roda afunda, a trilha é o próprio relevo: a marca plana fica só para o chão firme
      if (w.zr < .015) addMark(w); else w.lastMark.set(1e9, 0, 0);
      const avl = Math.abs(w.vl), sgn = Math.sign(w.vl) || 1;
      if (w.water > 0) {
        if (!w.wasWet && avl > 3) { splashSound(avl); for (let k = 0; k < avl * 3; k++) emit(w.hp.x, w.waterY, w.hp.z, (Math.random() - .5) * avl * .6 + w.ws.x * (Math.random() - .5) * 6, 1.5 + Math.random() * avl * .35, (Math.random() - .5) * avl * .6 + w.ws.z * (Math.random() - .5) * 6, 2, w.waterY - .05); }
        const rate = avl * 7 * dt;
        for (let k = 0; k < rate + Math.random() - .5; k++) {
          const s = Math.random() < .5 ? -1 : 1;
          emit(w.hp.x + w.ws.x * s * .2, w.waterY + .05, w.hp.z + w.ws.z * s * .2,
            w.ws.x * s * (1.5 + Math.random() * 2.5) - w.wf.x * sgn * avl * .15, 1.2 + Math.random() * 2.2 + avl * .08, w.ws.z * s * (1.5 + Math.random() * 2.5) - w.wf.z * sgn * avl * .15, 2, w.waterY - .05);
        }
        wet = true;
      } else if (w.rutW > .03 && avl > 2) {
        // água da trilha espirra para os lados
        for (let k = 0; k < avl * 4 * dt + Math.random() - .5; k++) {
          const s = Math.random() < .5 ? -1 : 1;
          emit(w.hp.x + w.ws.x * s * .2, w.rutY + .03, w.hp.z + w.ws.z * s * .2, w.ws.x * s * (1 + Math.random() * 2), 1 + Math.random() * 1.6 + avl * .06, w.ws.z * s * (1 + Math.random() * 2), 2, w.rutY - .05);
        }
      } else if (w.mud > .35 && (avl > 2 || spinning)) {
        const rate = (avl * 1.4 + Math.abs(w.spin) * 30) * w.mud * dt * 2;
        for (let k = 0; k < rate + Math.random() - .5; k++) {
          const th = Math.abs(w.spin) * 5 + avl * .35;
          const dir = w.spin !== 0 ? Math.sign(w.spin) : sgn;
          emit(w.hp.x - w.wf.x * dir * .4, w.hp.y + .15, w.hp.z - w.wf.z * dir * .4,
            -w.wf.x * dir * th + (Math.random() - .5) * 2 + car.vel.x * .5, 1.5 + Math.random() * 3 + th * .3, -w.wf.z * dir * th + (Math.random() - .5) * 2 + car.vel.z * .5, 1, w.hp.y - .05);
          if (Math.random() < .35) emitClump(w.hp.x - w.wf.x * dir * .4, w.hp.y + .2, w.hp.z - w.wf.z * dir * .4,
            -w.wf.x * dir * th * 1.1 + (Math.random() - .5) * 3 + car.vel.x * .6, 2 + Math.random() * 3.5 + th * .35, -w.wf.z * dir * th * 1.1 + (Math.random() - .5) * 3 + car.vel.z * .6);
        }
        car.dirt = Math.min(1, car.dirt + (avl + Math.abs(w.spin) * 8) * w.mud * .0012 * dt * 60 / 60);
      } else if (avl > 4 && (!w.front || w.d > 5.5)) {
        const rate = (avl - 3.5) * (w.d > 5.5 ? .35 : 1.1) * dt * (1 - w.mud);
        for (let k = 0; k < rate + Math.random() - .5; k++)
          emit(w.hp.x - w.wf.x * .6, w.hp.y + .3, w.hp.z - w.wf.z * .6, car.vel.x * .25 + (Math.random() - .5) * 1.5, .4 + Math.random() * .8, car.vel.z * .25 + (Math.random() - .5) * 1.5, 0, 0);
      }
    }
    w.wasWet = w.water > 0;
  }
  car.dirt = Math.max(0, car.dirt - dt * (wet ? .03 : .0015));
  // molhado: o barro fica brilhante enquanto o carro anda em barro ou água e seca em ~1 min
  car.wet = clamp(car.wet + (wet || mudSum > 0 ? dt * .8 : -dt * .018), 0, 1);
  setVehicleMud(veh, car.dirt, car.wet, car.pos.y - .6);
  for (const m of mistParts) { m.rotation.y += dt * .015; m.position.y += Math.sin(nowS * .3 + m.position.x) * dt * .06; }
  updateParticles(dt); updateClumps(dt);
  updateCamera(dt);
  updateWinch(dt);
  mpUpdate(dt);
  mudRelax(dt);
  { const c = menu === 'build' ? BUILD.origin : car.pos; rutUpdate(c.x, c.z); }

  const vF = car.vel.dot(_fw), kmh = Math.abs(vF) * 3.6;
  veh.needle.rotation.z = -2.356 + clamp(kmh / 160, 0, 1) * 4.712;
  const E = car.eng, PT = VS.pt;
  const tr = running ? 800 + (E.rpm - PT.idle) / (PT.rpmMax - PT.idle) * 4800 : 850;
  rpm = lerp(rpm, clamp(tr, 800, 5600), 1 - Math.exp(-dt * 6));
  updateAudio(speed, gN, gN ? mudSum / gN : 0, wet, spinMax);

  if (running) {
    if (_up.y < .35 && speed < 2.5) upsideT += dt; else upsideT = 0;
    if (nowS > mpMapMsg) { $('toast').textContent = 'Capotou. Aperte R para voltar à estrada.'; $('toast').classList.toggle('on', upsideT > 1.2); }
    sample(car.pos.x, car.pos.z);
    if (S.d < 14) {
      const s = S.s;
      if (lap.lastS !== null) { let ds = s - lap.lastS; if (ds > L / 2) ds -= L; if (ds < -L / 2) ds += L; if (Math.abs(ds) < 90) lap.prog += ds; }
      lap.lastS = s;
    }
    if (checkpoints.length) {
      if (car.pos.z < MAP.stair.z0 - 4) cpNow = 0;
      else if (Math.abs(car.pos.x - MAP.stair.cx) < 13) {
        let n = 0;
        for (const cp of checkpoints) if (car.pos.z >= cp.z) n = cp.n;
        if (n > cpNow) {
          cpNow = n; clickSound(.6);
          if (n > cpBest) { cpBest = n; try { localStorage.setItem('trilha-barro-v2-cp-' + MAP.id + '-' + VS.id, String(n)); } catch (e) { } }
        }
      }
    }
    if (lap.start === null && speed > 1) lap.start = nowS;
    if (lap.prog >= L - 1) {
      const t = nowS - lap.start; lap.last = t;
      if (best === null || t < best) { best = t; try { localStorage.setItem('trilha-barro-v2-best-' + MAP.id + '-' + VS.id, String(t)); } catch (e) { } }
      lap.n++; lap.start = nowS; lap.prog -= L;
    }
  }
  $('flash').classList.toggle('on', wet && speed > 4);

  hudT += dt;
  if (hudT > .08) {
    hudT = 0;
    $('spd').textContent = Math.round(kmh);
    $('gear').textContent = (E.dir < 0 ? 'R' : (kmh < 1 && car.drive === 0 ? 'N' : E.gear)) + (E.low ? '↓' : '') + (E.diffLock ? '=' : '');
    $('rpmI').style.width = (rpm / 5600 * 100).toFixed(1) + '%';
    $('gauge').style.setProperty('--rpm', (rpm / 5600).toFixed(3));
    let sKey = 'air';
    if (gN) sKey = wet ? 'water' : bogSum / gN > .45 ? 'bog' : mudSum / gN > .4 ? 'mud' : offN > gN / 2 ? 'grass' : 'road';
    if (sKey !== lastSurf) { lastSurf = sKey; $('surfT').textContent = surfNames[sKey][0]; $('surfDot').style.background = surfNames[sKey][1]; }
    const lt = lap.start === null ? 0 : nowS - lap.start;
    $('lapT').textContent = fmt(lt);
    $('lapS').innerHTML = `Volta ${lap.n}` + (lap.last !== null ? `, anterior ${fmt(lap.last)}` : '') + `<br>Melhor: ${best !== null ? fmt(best) : '—'}`;
    $('progI').style.width = clamp(lap.prog / L * 100, 0, 100).toFixed(1) + '%';
    const cpEl = $('cpT');
    if (checkpoints.length) {
      cpEl.style.display = 'block';
      const alt = cpNow ? checkpoints[cpNow - 1].h + ' m' : 'na base';
      cpEl.innerHTML = 'Checkpoint <b>' + cpNow + ' de ' + checkpoints.length + '</b>, ' + alt + '<br>Recorde: ' + cpBest + ' de ' + checkpoints.length;
    } else cpEl.style.display = 'none';
    drawMap();
  }
  gfxUpdate(dt);
  renderFrame(dt);
}
