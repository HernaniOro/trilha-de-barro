'use strict';
/* ---------- Multijogador na rede local ---------- */
const MP = { ok: false, ws: null, id: null, name: '', players: new Map(), acc: 0, tries: 0, pullF: null, pulledBy: null, clock: 0, delay: 150 };
const mpAvailable = () => /^https?:$/.test(location.protocol) && !/claude\.ai|anthropic|usercontent|github\.io|pages\.dev|netlify\.app|vercel\.app|localhost:0/.test(location.host);
function mpStatus(txt, cls) {
  const el = $('mpInfo'); if (!el) return;
  el.textContent = txt; el.className = 'note ' + (cls || '');
}
function mpSend(m) { if (MP.ws && MP.ws.readyState === 1) MP.ws.send(JSON.stringify(m)); }
function mpMods(i) { const m = getMods(SPECS[i].id), o = {}; for (const k in m) o[k] = m[k]; return o; }
function mpConnect() {
  if (!mpAvailable() || MP.ws) return;
  mpStatus('Conectando ao servidor…');
  let ws;
  try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host); } catch (e) { return; }
  MP.ws = ws;
  ws.onopen = () => {
    MP.ok = true; MP.tries = 0;
    mpSend({ t: 'join', name: MP.name || 'Piloto', veh: vIdx, mods: mpMods(vIdx), map: MAP.id });
  };
  ws.onclose = () => {
    MP.ok = false; MP.ws = null;
    for (const id of [...MP.players.keys()]) mpRemove(id);
    MP.pulledBy = null; MP.pullF = null;
    mpStatus('Servidor fora do ar, tentando de novo…', 'warn');
    if (MP.tries++ < 100) setTimeout(mpConnect, 3000);
  };
  ws.onerror = () => { };
  ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } mpHandle(m); };
}
function mpLabel(name) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(26,17,11,.72)'; x.beginPath();
  if (x.roundRect) x.roundRect(6, 6, 244, 52, 14); else x.rect(6, 6, 244, 52);
  x.fill();
  x.fillStyle = '#efe3cc'; x.font = '600 32px Saira,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText((name || 'Piloto').slice(0, 14), 128, 33);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: true }));
  sp.scale.set(2.6, .65, 1); scene.add(sp); return sp;
}
function mpAdd(p) {
  if (!p || p.id === MP.id || MP.players.has(p.id)) return;
  const veh = clamp(p.veh | 0, 0, SPECS.length - 1);
  const v = makeVehicle(effSpec(veh, p.mods || {}));
  v.group.visible = true;
  MP.players.set(p.id, { id: p.id, name: p.name, veh, mods: p.mods, v, label: mpLabel(p.name), buf: [], vis: null, visQ: null, b: null, rot: 0, lap: 1, prog: 0, sp: 0, st: 0, vx: 0, vz: 0 });
}
function mpRemove(id) {
  const p = MP.players.get(id); if (!p) return;
  if (winch.on && winch.kind === 'player' && winch.pid === id) releaseWinch();
  if (MP.pulledBy === id) { MP.pulledBy = null; MP.pullF = null; }
  scene.remove(p.v.group); scene.remove(p.label);
  MP.players.delete(id);
}
function mpSetVeh(p, veh, mods) {
  scene.remove(p.v.group);
  p.veh = veh; p.mods = mods;
  p.v = makeVehicle(effSpec(veh, mods || {}));
  p.v.group.visible = true;
}
function mpHandle(m) {
  if (m.t === 'welcome') {
    MP.id = m.id;
    for (const p of m.players || []) mpAdd(p);
    if (m.map && m.map !== MAP.id && MAPDEFS[m.map]) mpApplyMap(m.map, 'a sala');
    mpStatus('Conectado. ' + ((m.players || []).length + 1) + ' na sala', 'ok');
  } else if (m.t === 'join') {
    mpAdd(m.p);
    mpStatus('Conectado. ' + (MP.players.size + 1) + ' na sala', 'ok');
  } else if (m.t === 'leave') {
    mpRemove(m.id);
    mpStatus('Conectado. ' + (MP.players.size + 1) + ' na sala', 'ok');
  } else if (m.t === 'veh') {
    const p = MP.players.get(m.id); if (p) mpSetVeh(p, clamp(m.veh | 0, 0, SPECS.length - 1), m.mods);
  } else if (m.t === 'wf') {
    MP.pullF = { x: m.f[0], y: m.f[1], z: m.f[2], t: performance.now() };
  } else if (m.t === 'wa') {
    MP.pulledBy = m.on ? m.id : null;
    if (!m.on) MP.pullF = null;
  } else if (m.t === 'name') {
    const p = MP.players.get(m.id);
    if (p) { p.name = m.name; scene.remove(p.label); p.label = mpLabel(m.name); }
  } else if (m.t === 'map') {
    if (m.map !== MAP.id && MAPDEFS[m.map]) mpApplyMap(m.map, m.by || 'outro piloto');
  } else if (m.t === 's') {
    const now = performance.now();
    for (const a of m.l) {
      const p = MP.players.get(a[0]); if (!p) continue;
      const st = { t: now, x: a[1], y: a[2], z: a[3], q: new THREE.Quaternion(a[4], a[5], a[6], a[7]), sp: a[8], st: a[9] };
      const last = p.buf[p.buf.length - 1];
      if (last && st.t <= last.t) st.t = last.t + 1;     // mantém a ordem
      p.buf.push(st);
      while (p.buf.length > 30) p.buf.shift();
      p.b = st; p.lap = a[10]; p.prog = a[11];
      if (p.v.bodyMat) p.v.bodyMat.color.copy(p.v.clean).lerp(p.v.mud, clamp(a[12] || 0, 0, 1) * .75);
      const target = now - MP.delay;
      if (!MP.clock || Math.abs(MP.clock - target) > 600) MP.clock = target;   // primeira vez ou travou
    }
  }
}
let mpMapMsg = 0;
function mpApplyMap(id, who) {
  pendingMap = id;
  document.querySelectorAll('.mpick').forEach(o => o.setAttribute('aria-checked', o.dataset.m === id ? 'true' : 'false'));
  buildAll(id); switchVehicle(vIdx, true);
  mpMapMsg = nowS + 5;
  $('toast').textContent = 'Mapa trocado para ' + MAPDEFS[id].name + ' por ' + who;
  $('toast').classList.add('on');
}
const _mpv = new V3(), _mpq = new THREE.Quaternion();
function mpUpdate(dt) {
  if (!MP.ok) { $('mpList').style.display = 'none'; return; }
  // relógio de reprodução: anda sozinho e é puxado devagar para o alvo,
  // assim a rede oscilando não faz o carro dos outros pular
  MP.clock += dt * 1000;
  let newest = 0;
  for (const p of MP.players.values()) if (p.buf.length) newest = Math.max(newest, p.buf[p.buf.length - 1].t);
  if (newest) {
    const target = newest - MP.delay;
    MP.clock += clamp((target - MP.clock) * .1, -dt * 400, dt * 400);
  }
  for (const p of MP.players.values()) {
    const buf = p.buf;
    if (!buf.length) { p.v.group.visible = false; p.label.visible = false; continue; }
    p.v.group.visible = true;
    while (buf.length > 2 && buf[1].t < MP.clock - 800) buf.shift();
    let i = -1;
    for (let k = buf.length - 1; k > 0; k--) if (buf[k - 1].t <= MP.clock && MP.clock <= buf[k].t) { i = k - 1; break; }
    const last = buf[buf.length - 1], prev = buf[buf.length - 2];
    let vx = 0, vy = 0, vz = 0;
    if (prev) { const dd = (last.t - prev.t) / 1000; if (dd > .004) { vx = (last.x - prev.x) / dd; vy = (last.y - prev.y) / dd; vz = (last.z - prev.z) / dd; } }
    if (i >= 0) {
      const a = buf[i], b = buf[i + 1], u = clamp((MP.clock - a.t) / Math.max(1, b.t - a.t), 0, 1);
      _mpv.set(lerp(a.x, b.x, u), lerp(a.y, b.y, u), lerp(a.z, b.z, u));
      THREE.Quaternion.slerp(a.q, b.q, _mpq, u);
      p.sp = lerp(a.sp, b.sp, u); p.st = lerp(a.st, b.st, u);
      const dd = (b.t - a.t) / 1000;
      if (dd > .004) { vx = (b.x - a.x) / dd; vy = (b.y - a.y) / dd; vz = (b.z - a.z) / dd; }
    } else if (MP.clock > last.t) {
      const e = Math.min((MP.clock - last.t) / 1000, .4);   // extrapola no máximo 0,4 s
      _mpv.set(last.x + vx * e, last.y + vy * e, last.z + vz * e);
      _mpq.copy(last.q); p.sp = last.sp; p.st = last.st;
    } else {
      _mpv.set(buf[0].x, buf[0].y, buf[0].z); _mpq.copy(buf[0].q); p.sp = buf[0].sp; p.st = buf[0].st;
    }
    p.vx = vx; p.vz = vz;
    if (!p.vis) { p.vis = _mpv.clone(); p.visQ = _mpq.clone(); }
    if (p.vis.distanceTo(_mpv) > 8) { p.vis.copy(_mpv); p.visQ.copy(_mpq); }     // muito longe: corta direto
    else {
      p.vis.lerp(_mpv, 1 - Math.exp(-dt * 16));
      THREE.Quaternion.slerp(p.visQ.clone(), _mpq, p.visQ, 1 - Math.exp(-dt * 16));
    }
    p.v.group.position.copy(p.vis);
    p.v.group.quaternion.copy(p.visQ);
    p.rot += p.sp / p.v.spec.rad * dt;
    for (const w of p.v.W) {
      w.pivot.rotation.y = w.front ? p.st : 0;
      w.spinner.rotation.x = p.rot;
      w.pivot.position.y = w.m.y - p.v.spec.rest * .72;
      if (w.pivot2) { w.pivot2.position.y = w.pivot.position.y; w.spinner2.rotation.x = p.rot; }
    }
    if (p.v.wheelSpin) {
      if (p.v.spec.steerKind === 'bar') p.v.wheelSpin.rotation.y = p.st * .9;
      else { p.v.wheelSpin.rotation.z = -p.st * 9; if (p.v.hands) p.v.hands.rotation.z = p.v.wheelSpin.rotation.z; }
    }
    const d = camera.position.distanceTo(p.v.group.position);
    p.label.visible = d < 160;
    p.label.position.copy(p.v.group.position); p.label.position.y += 2.2;
    p.label.scale.set(2.6 * clamp(d / 22, .8, 3), .65 * clamp(d / 22, .8, 3), 1);
  }
  if (winch.on && winch.kind === 'player' && winch.tension > 0)
    mpSend({ t: 'wf', to: winch.pid, f: [Math.round(winch.fx), Math.round(winch.fy), Math.round(winch.fz)] });
  if (running && (MP.acc -= dt) <= 0) {
    MP.acc = .04;
    const q = car.q, r2 = n => Math.round(n * 100) / 100, r3 = n => Math.round(n * 1000) / 1000;
    mpSend({ t: 's', d: [r2(car.pos.x), r2(car.pos.y), r2(car.pos.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w),
      r2(car.vel.length()), r2(car.steer), lap.n, Math.round(lap.prog), r2(car.dirt)] });
  }
  // placar
  const list = [{ me: 1, name: MP.name || 'Você', lap: lap.n, prog: lap.prog }];
  for (const p of MP.players.values()) list.push({ name: p.name, lap: p.lap, prog: p.prog });
  list.sort((a, b) => (b.lap * 1e6 + b.prog) - (a.lap * 1e6 + a.prog));
  const el = $('mpList');
  el.style.display = list.length > 1 ? 'block' : 'none';
  if (list.length > 1) {
    const html = list.slice(0, 8).map((p, i) => '<div class="mprow' + (p.me ? ' me' : '') + '"><b>' + (i + 1) + '</b>' +
      '<span>' + p.name.replace(/[<>&]/g, '') + '</span><em>V' + p.lap + ' · ' + Math.round(clamp(p.prog / L, 0, 1) * 100) + '%</em></div>').join('');
    if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
  }
}
if (mpAvailable()) {
  document.body.classList.add('mp');
  try { MP.name = localStorage.getItem('trilha-barro-nome') || ''; } catch (e) { }
  $('mpName').value = MP.name;
  $('mpName').addEventListener('change', () => {
    MP.name = $('mpName').value.slice(0, 14).trim() || 'Piloto';
    try { localStorage.setItem('trilha-barro-nome', MP.name); } catch (e) { }
    mpSend({ t: 'name', name: MP.name });
  });
}
