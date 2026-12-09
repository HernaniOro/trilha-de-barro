'use strict';
/* ---------- Guincho ---------- */
const _hook = new V3(), _wd = new V3();
const markMat = new THREE.MeshBasicMaterial({ color: 0xf2b928, transparent: true, opacity: .95, depthTest: false });
const markRing = new THREE.Mesh(new THREE.TorusGeometry(.6, .05, 8, 32), markMat);
markRing.rotation.x = Math.PI / 2; markRing.renderOrder = 5; markRing.visible = false; scene.add(markRing);
const markArrow = new THREE.Mesh(new THREE.ConeGeometry(.3, .7, 12), markMat);
markArrow.rotation.x = Math.PI; markArrow.renderOrder = 5; markArrow.visible = false; scene.add(markArrow);
const strap = new THREE.Mesh(new THREE.TorusGeometry(.45, .07, 6, 20), new THREE.MeshStandardMaterial({ color: 0xe0552b, roughness: .8 }));
strap.rotation.x = Math.PI / 2; strap.visible = false; scene.add(strap);
const previewGeo = new THREE.BufferGeometry();
previewGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3));
const preview = new THREE.Line(previewGeo, new THREE.LineDashedMaterial({ color: 0xf2b928, dashSize: .6, gapSize: .4 }));
preview.frustumCulled = false; preview.visible = false; scene.add(preview);
const cableMat = new THREE.MeshStandardMaterial({ color: 0xb8b8b0, roughness: .35, metalness: .6, emissive: 0x2a2a28 });
const CSEG = 20, cablePts = Array.from({ length: CSEG + 1 }, () => new V3());
let cableMesh = null, winchScan = 0, winchCand = null, candDot = 1;

// grade espacial das árvores
let treeGrid = new Map();
const TG = 8, _tn = [];
function buildTreeGrid() {
  treeGrid = new Map();
  for (const t of trees) {
    const k = Math.floor(t.x / TG) * 4096 + Math.floor(t.z / TG);
    let a = treeGrid.get(k); if (!a) treeGrid.set(k, a = []); a.push(t);
  }
}
function treesNear(x, z, r) {
  _tn.length = 0;
  const x0 = Math.floor((x - r) / TG), x1 = Math.floor((x + r) / TG), z0 = Math.floor((z - r) / TG), z1 = Math.floor((z + r) / TG);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const a = treeGrid.get(i * 4096 + j); if (a) for (const t of a) _tn.push(t); }
  return _tn;
}

function hideCable() { if (cableMesh) { scene.remove(cableMesh); cableMesh.geometry.dispose(); cableMesh = null; } }
function releaseWinch() { winch.on = false; winch.tension = 0; winch.tree = null; winch.pid = null; winch.kind = 'tree'; strap.visible = false; hideCable(); }
function findTarget() {
  const fl = Math.hypot(_fw.x, _fw.z) || 1, range = VS.winch.range;
  let best = null, bs = 1e9;
  const test = (x, y, z, kind, ref, name) => {
    const dx = x - car.pos.x, dz = z - car.pos.z, d = Math.hypot(dx, dz);
    if (d > range || d < (kind === 'player' ? 4.2 : 5.5)) return;
    const dot = (dx * _fw.x + dz * _fw.z) / (d * fl);
    const sc = d + (1 - dot) * 5 - (kind === 'player' ? 5 : 0);
    if (sc < bs) { bs = sc; best = { kind, ref, name, x, y, z, d, dot }; }
  };
  for (const t of treesNear(car.pos.x, car.pos.z, range + 3)) test(t.x, t.y + 1.0, t.z, 'tree', t);
  for (const p of MP.players.values()) if (p.b && p.v.group.visible) {
    const o = p.v.group.position; test(o.x, o.y + .55, o.z, 'player', p.id, p.name);
  }
  return best;
}
const hookOf = rear => rear ? VS.hookRear : VS.hook;
function winchAnchorNow() {
  if (winch.kind !== 'player') return true;
  const p = MP.players.get(winch.pid);
  if (!p || !p.b || !p.v.group.visible) return false;
  winch.anchor.copy(p.v.group.position); winch.anchor.y += .55;
  return true;
}
function toggleWinch() {
  if (!running || !VS.winch) return;
  if (winch.on) {
    if (winch.kind === 'player') mpSend({ t: 'wa', to: winch.pid, on: 0 });
    releaseWinch(); clickSound(.4); return;
  }
  const c = winchCand; if (!c) return;
  winch.on = true; winch.kind = c.kind; winch.pid = c.kind === 'player' ? c.ref : null;
  winch.tree = c.kind === 'tree' ? c.ref : null; winch.rear = c.dot < -.1;
  winch.anchor.set(c.x, c.y, c.z);
  _hook.copy(hookOf(winch.rear)).applyQuaternion(car.q).add(car.pos);
  winch.len = winch.dist = _hook.distanceTo(winch.anchor);
  if (winch.kind === 'player') mpSend({ t: 'wa', to: winch.pid, on: 1 });
  clickSound(.7);
}
function winchPhys(dt) {
  if (!winch.on) return;
  if (!winchAnchorNow()) { winch.done = true; return; }
  _hook.copy(hookOf(winch.rear)).applyQuaternion(car.q).add(car.pos);
  _r.subVectors(_hook, car.pos);
  _wd.subVectors(winch.anchor, _hook);
  const dist = _wd.length(); _wd.divideScalar(dist);
  const P = VS.winch;
  winch.pull = keys.winch;                 // só puxa com o botão apertado
  if (winch.pull) winch.len = Math.max(dist - .25, Math.min(winch.len, dist + .02) - P.speed * dt);
  else if (dist > winch.len) winch.len = dist;
  winch.tension = 0; winch.fx = 0; winch.fy = 0; winch.fz = 0;
  if (dist > winch.len) {
    _vp.crossVectors(car.w, _r).add(car.vel);
    const vr = -_vp.dot(_wd);
    const T = clamp(P.k * (dist - winch.len) + P.c * vr, 0, P.force);
    _f.copy(_wd).multiplyScalar(T); _F.add(_f); _tq.crossVectors(_r, _f); _T.add(_tq);
    winch.tension = T / P.force;
    winch.fx = -_f.x; winch.fy = -_f.y; winch.fz = -_f.z;   // reação, enviada ao outro jogador
  }
  winch.dist = dist;
  if (dist < (winch.kind === 'player' ? 4.0 : 4.5)) winch.done = true;
}
// força que outro jogador está aplicando em mim pelo cabo dele
function winchRemoteForce() {
  const f = MP.pullF;
  if (!f || performance.now() - f.t > 350) return;
  const m = Math.hypot(f.x, f.y, f.z), cap = MASS * G * 3;
  const k = m > cap ? cap / m : 1;
  _F.x += f.x * k; _F.y += f.y * k; _F.z += f.z * k;
}
function treeCollide() {
  if (!trees.length) return;
  const R0 = VS.bodyR;
  for (const zc of VS.colZ) {
    _mp.set(0, 0, zc).applyQuaternion(car.q).add(car.pos);
    for (const t of treesNear(_mp.x, _mp.z, R0 + 2)) {
      const rr = R0 + t.r + .05, dx = _mp.x - t.x, dz = _mp.z - t.z, d = Math.hypot(dx, dz);
      if (d >= rr || d < 1e-3) continue;
      const nx = dx / d, nz = dz / d;
      _r.subVectors(_mp, car.pos);
      _vp.crossVectors(car.w, _r).add(car.vel);
      const vn = _vp.x * nx + _vp.z * nz;
      const fn = clamp(MASS * 80 * (rr - d) - MASS * 10 * vn, 0, MASS * G * 8);
      _f.set(nx * fn, 0, nz * fn); _F.add(_f); _tq.crossVectors(_r, _f); _T.add(_tq);
      car.scrape = Math.max(car.scrape, Math.abs(vn));
    }
  }
}
// batida entre carros no multijogador (cada máquina empurra o próprio carro)
function playerCollide() {
  if (!MP.ok || !MP.players.size) return;
  const R0 = VS.bodyR;
  for (const p of MP.players.values()) {
    if (!p.b || !p.v.group.visible) continue;
    const o = p.v.group.position;
    if (Math.abs(o.x - car.pos.x) > 14 || Math.abs(o.z - car.pos.z) > 14 || Math.abs(o.y - car.pos.y) > 4) continue;
    const or = p.v.spec.bodyR || 1;
    for (const zc of VS.colZ) {
      _mp.set(0, 0, zc).applyQuaternion(car.q).add(car.pos);
      for (const zo of p.v.spec.colZ) {
        _wd.set(0, 0, zo).applyQuaternion(p.v.group.quaternion).add(o);
        const dx = _mp.x - _wd.x, dz = _mp.z - _wd.z, rr = R0 + or, d = Math.hypot(dx, dz);
        if (d >= rr || d < 1e-3) continue;
        const nx = dx / d, nz = dz / d;
        _r.subVectors(_mp, car.pos);
        _vp.crossVectors(car.w, _r).add(car.vel);
        const vn = (_vp.x - (p.vx || 0)) * nx + (_vp.z - (p.vz || 0)) * nz;
        const fn = clamp(MASS * 62 * (rr - d) - MASS * 9 * vn, 0, MASS * G * 6);
        _f.set(nx * fn, 0, nz * fn); _F.add(_f); _tq.crossVectors(_r, _f); _T.add(_tq);
        car.scrape = Math.max(car.scrape, Math.abs(vn) * .6);
      }
    }
  }
}
function drawCableBetween(a, b, sag) {
  for (let i = 0; i <= CSEG; i++) {
    const u = i / CSEG, p = cablePts[i];
    p.lerpVectors(a, b, u); p.y -= sag * 4 * u * (1 - u);
    if (i > 0 && i < CSEG) { const gh = sample(p.x, p.z).h + .04; if (p.y < gh) p.y = gh; }
  }
  hideCable();
  cableMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), CSEG * 2, VS.id === 'caminhao' ? .05 : .03, 6, false), cableMat);
  cableMesh.castShadow = true; scene.add(cableMesh);
}
function updateWinch(dt) {
  const has = running && VS.winch;
  document.body.classList.toggle('has-winch', !!(VS && VS.winch));
  if (winch.done) { winch.done = false; if (winch.kind === 'player') mpSend({ t: 'wa', to: winch.pid, on: 0 }); releaseWinch(); clickSound(.4); }
  if (!has && !MP.pulledBy) { markRing.visible = markArrow.visible = preview.visible = strap.visible = false; hideCable(); $('winchT').style.display = 'none'; return; }
  let html;
  if (!winch.on) {
    strap.visible = false;
    // cabo de quem está me puxando
    const puller = MP.pulledBy && MP.players.get(MP.pulledBy);
    if (puller && puller.b) {
      _hook.copy(hookOf(false)).applyQuaternion(car.q).add(car.pos);
      _wd.copy(puller.v.group.position); _wd.y += .55;
      drawCableBetween(_hook, _wd, .25);
      html = '<b>' + puller.name + ' prendeu o guincho em você</b>solte o freio e ajude no acelerador';
    } else hideCable();
    if (has) {
      winchScan -= dt;
      if (winchScan <= 0) { winchScan = .12; winchCand = findTarget(); }
      let c = winchCand;
      if (c && c.kind === 'player') {
        const p = MP.players.get(c.ref);
        if (!p || !p.b) { winchCand = c = null; }
        else { c.x = p.v.group.position.x; c.y = p.v.group.position.y + .55; c.z = p.v.group.position.z; }
      }
      if (c) {
        const rear = c.dot < -.1;
        _hook.copy(hookOf(rear)).applyQuaternion(car.q).add(car.pos);
        markRing.visible = markArrow.visible = preview.visible = true;
        markRing.position.set(c.x, c.y, c.z);
        markArrow.position.set(c.x, c.y + 2.4 + Math.sin(nowS * 4) * .15, c.z);
        const pa = previewGeo.attributes.position;
        pa.setXYZ(0, _hook.x, _hook.y, _hook.z); pa.setXYZ(1, c.x, c.y, c.z); pa.needsUpdate = true;
        preview.computeLineDistances();
        if (!html) html = '<b>' + (c.kind === 'player' ? c.name : 'Árvore') + ' a ' + Math.round(_hook.distanceTo(markRing.position)) +
          ' m' + (rear ? ', atrás' : '') + '</b><kbd>G</kbd> prende o cabo';
      } else {
        markRing.visible = markArrow.visible = preview.visible = false;
        if (!html) html = 'Nada ao alcance do guincho';
      }
    } else { markRing.visible = markArrow.visible = preview.visible = false; }
  } else {
    markRing.visible = markArrow.visible = preview.visible = false;
    strap.visible = winch.kind === 'tree'; strap.position.copy(winch.anchor);
    _hook.copy(hookOf(winch.rear)).applyQuaternion(car.q).add(car.pos);
    const dist = _hook.distanceTo(winch.anchor);
    drawCableBetween(_hook, winch.anchor, winch.tension > .03 ? dist * .004 : Math.min(2.5, .15 + Math.max(0, winch.len - dist) * .8 + dist * .02));
    const st = winch.pull ? (winch.tension > .97 ? 'Guincho no limite' : 'Puxando') : 'Cabo preso';
    html = '<b>' + st + (winch.kind === 'player' ? ' em ' + ((MP.players.get(winch.pid) || {}).name || 'outro piloto') : '') + '</b>' +
      '<span class="tbar"><i style="width:' + Math.round(winch.tension * 100) + '%"></i></span>' +
      Math.max(0, Math.round(winch.dist - 4.5)) + ' m<kbd>F</kbd> puxa <kbd>G</kbd> solta';
  }
  const el = $('winchT'); el.style.display = 'flex';
  if (el.dataset.t !== html) { el.dataset.t = html; el.innerHTML = html; }
}
