'use strict';
const BUILD = { parts: [], sel: null, group: null, origin: new V3(), arm: null, drag: null, ok: false, msg: [], gen: null, yaw: 0, pitch: .78, dist: 12, hist: [], mirror: true, cat: 'Estrutura', name: 'Meu projeto', color: 0xb54a24, orbit: null };
const _bp = new THREE.Plane(new V3(0, 1, 0), 0), _bray = new THREE.Raycaster(), _bv = new THREE.Vector2(), _bhit = new V3();

function buildBay() {
  if (!BUILD.group) {
    BUILD.group = new THREE.Group(); scene.add(BUILD.group);
    const g = new THREE.PlaneGeometry(9, 9); g.rotateX(-Math.PI / 2);
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const cc = cv.getContext('2d');
    cc.fillStyle = '#2a2622'; cc.fillRect(0, 0, 256, 256);
    cc.strokeStyle = '#4e463c'; cc.lineWidth = 2;
    for (let i = 0; i <= 8; i++) { const q = i * 32; cc.beginPath(); cc.moveTo(q, 0); cc.lineTo(q, 256); cc.moveTo(0, q); cc.lineTo(256, q); cc.stroke(); }
    const tx = canvasTex(cv);
    BUILD.floor = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 1,  map: tx }));
    BUILD.group.add(BUILD.floor);
    BUILD.holder = new THREE.Group(); BUILD.group.add(BUILD.holder);
  }
  const k = (NS - 40) % NS, sx = -TZ[k], sz = TX[k];
  BUILD.origin.set(PX[k] + sx * 11, 0, PZ[k] + sz * 11);
  BUILD.origin.y = sample(BUILD.origin.x, BUILD.origin.z).h + .06;
  BUILD.group.position.copy(BUILD.origin);
  buildMeshes();
}
function partY(p) {
  const P = PARTS[p.t], dy = p.dy || 0;
  if (P.w) return dy;
  if (P.base) return P.s[1] / 2 + dy;
  const base = BUILD.parts.find(q => PARTS[q.t].base);
  return (base ? PARTS[base.t].s[1] : .18) + P.s[1] / 2 + dy;
}
// roda erguida mais de 30 cm vira enfeite (não encosta no chão)
const isDriveWheel = p => PARTS[p.t].w && (p.dy || 0) <= .3;
const mirrorX = () => { const b = BUILD.parts.find(q => PARTS[q.t].base); return b ? b.x : 0; };
const rotMir = r => (4 - (r || 0)) % 4;
const TILT = Math.PI / 12;   // 15 graus por passo
function orientPart(o, p) {
  o.rotation.order = 'YXZ';
  o.rotation.set((p.px || 0) * TILT, (p.r || 0) * Math.PI / 2, (p.pz || 0) * TILT);
  o.scale.x = p.m ? -1 : 1;
}
function syncTwin(p) {
  const tw = twinOf(p); if (!tw) return;
  const mx = mirrorX();
  tw.x = Math.round((2 * mx - p.x) * 4) / 4; tw.z = p.z; tw.dy = p.dy || 0; tw.r = rotMir(p.r);
  tw.px = p.px || 0; tw.pz = -(p.pz || 0);
}
function buildCheck() {
  const P = BUILD.parts, msg = [], base = P.find(p => PARTS[p.t].base);
  const wheels = P.filter(isDriveWheel), engines = P.filter(p => PARTS[p.t].e);
  const deco = P.filter(p => PARTS[p.t].w && !isDriveWheel(p)).length;
  if (deco) msg.push([true, deco + ' roda(s) de enfeite no alto']);
  const turbos = P.filter(p => PARTS[p.t].t), seats = P.filter(p => PARTS[p.t].seat);
  const ok = (c, t) => { msg.push([c, t]); return c; };
  let good = ok(!!base, base ? 'Chassi no lugar' : 'Falta um chassi');
  if (base) {
    const bs = PARTS[base.t].s, hw = bs[0] / 2, hl = bs[2] / 2;
    const fora = P.filter(p => !PARTS[p.t].w && !PARTS[p.t].base && (Math.abs(p.x - base.x) > hw + .5 || Math.abs(p.z - base.z) > hl + .5));
    good = ok(fora.length === 0, fora.length ? fora.length + ' peça(s) fora do chassi' : 'Tudo apoiado no chassi') && good;
    const nw = wheels.length;
    const nOk = nw >= 2 && nw <= 10;
    good = ok(nOk, nw > 10 ? 'Máximo de 10 rodas (' + nw + ' colocadas)' : nw < 2 ? 'Coloque pelo menos 2 rodas' : nw + ' rodas' + (nw === 2 ? ' (moto)' : '')) && good;
    if (nOk && nw === 2) {
      const alinh = Math.abs(wheels[0].x - wheels[1].x) < .4 && Math.abs(wheels[0].z - wheels[1].z) > .8;
      good = ok(alinh, alinh ? 'Rodas da moto em linha' : 'Com 2 rodas, uma atrás da outra') && good;
    }
    if (nOk && nw > 2) {
      const xs = wheels.map(w => w.x - base.x), zs = wheels.map(w => w.z);
      const lados = xs.some(x => x > .2) && xs.some(x => x < -.2);
      const fb = Math.max(...zs) - Math.min(...zs) > .8;
      good = ok(lados, lados ? 'Rodas dos dois lados' : 'Precisa de roda nos dois lados para não tombar') && good;
      good = ok(fb, fb ? 'Rodas na frente e atrás' : 'Espalhe as rodas entre frente e traseira') && good;
    }
    const gw = P.find(p => PARTS[p.t].winch);
    if (gw) good = ok(gw.z > base.z + hl - 1.0, gw.z > base.z + hl - 1.0 ? 'Guincho na ponta da frente' : 'Guincho longe da frente') && good;
  }
  good = ok(engines.length >= 1, engines.length ? engines.length + ' motor(es) instalado(s)' : 'Falta um motor') && good;
  good = ok(seats.length >= 1, seats.length ? 'Banco do piloto no lugar' : 'Falta o banco do piloto') && good;
  let soltos = 0, usados = new Map();
  for (const t of turbos) {
    let e = null, bd = 1.3;
    for (const en of engines) { const d = Math.hypot(t.x - en.x, t.z - en.z); if (d < bd && (usados.get(en) || 0) < 2) { bd = d; e = en; } }
    if (e) usados.set(e, (usados.get(e) || 0) + 1); else soltos++;
  }
  if (turbos.length) ok(soltos === 0, soltos ? soltos + ' turbo(s) sem motor por perto' : turbos.length + ' turbo(s) ligado(s) aos motores');
  BUILD.msg = msg; BUILD.ok = good;
  BUILD.gen = good ? buildSpec(usados) : null;
  return good;
}
function wheelAxles(wheels) {
  const ws = wheels.slice().sort((a, b) => b.z - a.z), ax = [];
  for (const w of ws) {
    const a = ax.find(e => Math.abs(e.z - w.z) < .7);
    if (a) { a.w.push(w); a.z = (a.z * (a.w.length - 1) + w.z) / a.w.length; }
    else ax.push({ z: w.z, w: [w] });
  }
  for (const a of ax) a.w.sort((p1, p2) => p2.x - p1.x);
  return ax;
}
function buildSpec(usados) {
  const P = BUILD.parts, base = P.find(p => PARTS[p.t].base);
  let m = 0, cx = 0, cy = 0, cz = 0;
  for (const p of P) { const Q = PARTS[p.t], y = partY(p); m += Q.m; cx += Q.m * p.x; cy += Q.m * y; cz += Q.m * p.z; }
  cx /= m; cy /= m; cz /= m;
  const wheels = P.filter(isDriveWheel).slice().sort((a, b) => b.z - a.z);
  const bike = wheels.length === 2;
  const susps = P.filter(p2 => PARTS[p2.t].sp);
  let sp = [.45, .8, 1, 1], suspName = 'Padrão';
  if (susps.length) {
    sp = [0, 0, 0, 0];
    for (const q of susps) for (let i2 = 0; i2 < 4; i2++) sp[i2] += PARTS[q.t].sp[i2] / susps.length;
    const kinds = [...new Set(susps.map(q => PARTS[q.t].n))];
    suspName = kinds.length === 1 ? kinds[0] : 'Mista';
  }
  const rest = bike ? Math.min(.42, sp[0]) : sp[0], comp = (bike ? .08 : .13) * sp[2] ** -.5;
  const my = -cy + (rest - comp);
  const zFront = wheels[0].z;
  let mounts, wheelInfo;
  if (bike) {
    const [fw2, rw2] = wheels;
    mounts = [[fw2.x - cx + .11, my, fw2.z - cz], [fw2.x - cx - .11, my, fw2.z - cz], [rw2.x - cx + .11, my, rw2.z - cz], [rw2.x - cx - .11, my, rw2.z - cz]];
    wheelInfo = [fw2, fw2, rw2, rw2].map((w3, i2) => ({ rad: PARTS[w3.t].w, front: i2 < 2, tread: PARTS[w3.t].tread, m: PARTS[w3.t].m }));
  } else {
    mounts = wheels.map(w => [w.x - cx, my, w.z - cz]);
    // esterçam as rodas do trecho da frente (até 0,9 m da roda mais adiantada)
    wheelInfo = wheels.map(w => ({ rad: PARTS[w.t].w, front: zFront - w.z < .9, tread: PARTS[w.t].tread, m: PARTS[w.t].m }));
  }
  const radF = wheelInfo[0].rad, radR = wheelInfo[wheelInfo.length - 1].rad;
  const gripAvg = wheels.reduce((a3, w) => a3 + (PARTS[w.t].gw || 1), 0) / wheels.length;
  const mudAvg = wheels.reduce((a3, w) => a3 + (PARTS[w.t].mw || 1), 0) / wheels.length;
  const tandem = 0;
  let pw = 1, water = 1;
  for (const p2 of P) { const Q = PARTS[p2.t]; if (Q.pw) pw *= Q.pw; if (Q.water) water = Math.min(water, Q.water); }
  let power = 0, torque = 0, rpmMax = 0, bigE = 0;
  for (const en of P.filter(p => PARTS[p.t].e)) {
    const Q = PARTS[en.t];
    let mult = 1, n = 0;
    for (const t of P.filter(p => PARTS[p.t].t)) {
      if (n >= 2) break;
      if (Math.hypot(t.x - en.x, t.z - en.z) < 1.3) { mult *= PARTS[t.t].t; n++; }
    }
    power += Q.e * mult * pw; torque += Q.e * mult * pw * (Q.tq || 1) / 22;
    if (Q.e > bigE) { bigE = Q.e; rpmMax = Q.rpm; }
  }
  const k = m * G / (Math.max(4, bike ? 4 : wheels.length) * comp);
  const cdK = .09 * sp[3], karK = .35 * sp[2];
  let I = new V3(0, 0, 0);
  for (const p of P) {
    const Q = PARTS[p.t], dx = p.x - cx, dy = partY(p) - cy, dz = p.z - cz;
    I.x += Q.m * (dy * dy + dz * dz); I.y += Q.m * (dx * dx + dz * dz); I.z += Q.m * (dx * dx + dy * dy);
  }
  I.set(Math.max(I.x * 1.3, bike ? m * .75 : 80), Math.max(I.y * 1.3, bike ? m * .7 : 80), Math.max(I.z * 1.6, bike ? m * .23 : 50));
  const aero = 1.3 * (P.some(p => PARTS[p.t].aero) ? .88 : 1);
  let xmax = .6, zmin = -1.6, zmax = 1.6, ymax = .8;
  for (const p of P) {
    const odd = (p.r || 0) % 2, Q = PARTS[p.t], sw = Q.w ? Q.w : (odd ? Q.s[2] : Q.s[0]) / 2, sl = Q.w ? Q.w : (odd ? Q.s[0] : Q.s[2]) / 2;
    xmax = Math.max(xmax, Math.abs(p.x - cx) + sw); zmax = Math.max(zmax, p.z - cz + sl); zmin = Math.min(zmin, p.z - cz - sl);
    ymax = Math.max(ymax, partY(p) - cy + (Q.w ? Q.w : Q.s[1] / 2));
  }
  const seat = P.find(p => PARTS[p.t].seat), sx = seat.x - cx, sy = partY(seat) - cy, sz2 = seat.z - cz;
  const guid = P.some(p2 => PARTS[p2.t].bar);
  const spec = {
    id: 'custom', name: BUILD.name || 'Meu projeto', custom: 1, waterM: water,
    rad: radF, radRear: radR, tireW: bike ? .6 : 1, rpmMax: rpmMax || undefined, diffCenter: wheels.length > 4 ? .8 : undefined, rest, maxc: rest * sp[1], k, cd: k * cdK, kar: k * karK, suspName,
    tandem: undefined, wheelInfo,
    bike: bike || undefined, lean: bike || undefined, rwd: bike || undefined, tc: bike || undefined,
    stab: bike ? m * 34 : undefined, yawAssist: bike ? .82 : undefined, steerRate: bike ? 5 : undefined,
    steerKind: (bike || guid) ? 'bar' : undefined,
    buildBar: (bike || guid) ? function (v, spin) {
      handlebar(v, spin, .4, .09);
      for (const s2 of [1, -1]) {
        const f2 = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .9, 8), v.M.metal);
        f2.position.set(s2 * .075, -.44, 0); f2.castShadow = true; spin.add(f2);
      }
    } : undefined,
    mass: m, inertia: I, force: Math.min(torque * 1000, m * G * (bike ? 1.15 : 1.5)), power, top: clamp(Math.cbrt(power / aero) * 3.6, 55, 230),
    steer: .58, aero, pitch: clamp(power / m / 90, .6, 2.2), grip: gripAvg, mudGrip: mudAvg,
    mounts, corners: cornersOf([-xmax * .95, xmax * .95], [-cy - .1, ymax], [zmin, zmax], []),
    cockpit: new V3(bike ? 0 : sx, sy + (bike ? .72 : .52), sz2 + (bike ? .2 : .05)), hood: new V3(0, sy + .5, zmax - .4), camTilt: bike ? -.3 : -.12,
    wheelPos: (bike || guid) ? new V3(bike ? 0 : sx, sy + .5, sz2 + .72) : new V3(sx, sy + .3, sz2 + .55),
    wheelTilt: (bike || guid) ? -.3 : .62,
    dialPos: (bike || guid) ? new V3(0, .07, .03) : new V3(sx, sy + .35, sz2 + .75), dialTilt: (bike || guid) ? .95 : .3,
    anchors: (bike || guid) ? { bikeBars: true } : { front: [zmax - .05, -cy + .1, xmax * .7], rear: [zmin + .05, -cy + .1, xmax * .7], side: [xmax * .9, -cy + .15, zmin * .6, zmax * .6], hood: [sy + .45, zmax - .8, 1.0] },
    color: BUILD.color || 0xb54a24, rough: .45, metal: .35, shirt: 0x2f4f6b,
    parts: P.map(p => ({ t: p.t, x: p.x - cx, y: partY(p) - cy, z: p.z - cz, r: p.r || 0, m: p.m || 0, px: p.px || 0, pz: p.pz || 0, deco: PARTS[p.t].w && !isDriveWheel(p) })),
    hasWinch: P.some(p => PARTS[p.t].winch),
    build(v) {
      for (const p of this.parts) {
        if (PARTS[p.t].w && !p.deco) continue;
        const g2 = partMesh(p.t);
        g2.traverse(o => { if (o.material === PM.lataria || o.material === PM.tubo) o.material = v.M.body; });
        orientPart(g2, p);
        g2.position.set(p.x, p.y, p.z);
        v.group.add(g2);
      }
      const st = this.parts.find(p => PARTS[p.t].seat);
      if (st) {
        const head = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), v.M.helmet);
        head.position.set(st.x, st.y + .52, st.z - .05); head.castShadow = true; v.group.add(head); v.driverParts.push(head);
        v.driverParts.push(v.box(.4, .46, .24, v.M.shirt, st.x, st.y + .28, st.z - .08));
      }
    }
  };
  return spec;
}
function applyCustom() {
  const sp = BUILD.gen; if (!sp) return;
  const idx = SPECS.findIndex(s2 => s2.id === 'custom');
  if (idx >= 0) { scene.remove(vehicles[idx].group); SPECS[idx] = sp; vehicles[idx] = makeVehicle(effSpec(idx)); vehicles[idx].group.visible = false; }
  else {
    SPECS.push(sp); GARAGE.custom = { desc: 'Veículo montado por você na bancada. Peso, potência e equilíbrio saem direto das peças que você encaixou.' };
    vehicles.push(makeVehicle(effSpec(SPECS.length - 1)));
    vehicles[vehicles.length - 1].group.visible = false;
    rebuildDots();
  }
  if (sp.hasWinch) { const mm = getMods('custom'); if (!mm.winch) mm.winch = 'elec'; }
}
function rebuildDots() {
  const dots = $('gDots'); dots.innerHTML = '';
  SPECS.forEach((sp, i) => {
    const d = document.createElement('button');
    d.className = 'dot'; d.setAttribute('role', 'tab'); d.textContent = sp.name; d.setAttribute('aria-label', sp.name);
    d.addEventListener('click', () => selectVehicle(i, i > vIdx ? 1 : -1));
    dots.appendChild(d);
  });
}
function buildPoint(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  _bv.set((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  _bray.setFromCamera(_bv, camera);
  _bp.constant = -BUILD.origin.y;
  if (!_bray.ray.intersectPlane(_bp, _bhit)) return null;
  return { x: Math.round((_bhit.x - BUILD.origin.x) * 4) / 4, z: Math.round((_bhit.z - BUILD.origin.z) * 4) / 4 };
}
const PART_CATS = [
  ['Modelos', []],
  ['Estrutura', ['chassi', 'chassiL', 'chassiW', 'chassiT', 'chassiCarbono', 'motoQuadro', 'balanca', 'garfo']],
  ['Gaiolas', ['gaiola', 'gaiolaAl', 'gaiolaCromo', 'gaiolaCarbono', 'gaiolaTitanio', 'santantonio', 'gaiolaTeto']],
  ['Rodas', ['rodaXS', 'rodaP', 'roda', 'rodaG', 'rodaXG', 'rodaMonstro', 'rodaPaddle', 'rodaGarra', 'rodaGarraXG', 'rodaMoto', 'rodaMotoT', 'rodaMotoGarra']],
  ['Suspensão', ['suspComum', 'suspCoil', 'suspFeixe', 'suspAr', 'suspLong', 'suspTrofeu']],
  ['Motor', ['motor16', 'moto1000', 'motorV8', 'motorD', 'turbo', 'turboG', 'intercooler', 'radiador']],
  ['Escape', ['coletor', 'ponteira', 'escapeLat', 'escapeAlto', 'snorkel']],
  ['Carroceria', ['banco', 'bancoMoto', 'guidao', 'cabine', 'cacamba', 'parachoque', 'asa', 'tanque', 'tanqueMoto']],
  ['Acessórios', ['guincho', 'lastro', 'bagageiro', 'farol', 'placa']]
];
const BUILD_COLORS = [0xb54a24, 0xe9e9e4, 0x9e1f1a, 0x1f4f8f, 0x1f1f21, 0xe2a91e, 0x4d5d33, 0xd06a20, 0x6b3a8a];
let buildUid = 1;
function buildLoad() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem('trilha-barro-build') || 'null'); } catch (e) { d = null; }
  if (Array.isArray(d)) d = { parts: d };
  d = d || { parts: [] };
  BUILD.parts = d.parts || []; BUILD.name = d.name || 'Meu projeto'; BUILD.color = d.color || BUILD_COLORS[0];
  for (const p of BUILD.parts) { p.id = p.id || buildUid++; buildUid = Math.max(buildUid, p.id + 1); }
}
function buildSave() {
  try { localStorage.setItem('trilha-barro-build', JSON.stringify({ parts: BUILD.parts, name: BUILD.name, color: BUILD.color })); } catch (e) { }
}
function pushHist() {
  BUILD.hist.push(JSON.stringify(BUILD.parts));
  if (BUILD.hist.length > 50) BUILD.hist.shift();
}
function buildUndo() {
  const h = BUILD.hist.pop(); if (!h) return;
  BUILD.parts = JSON.parse(h); BUILD.sel = null; buildSave(); renderBuild();
}
const twinOf = p => p && p.twin ? BUILD.parts.find(q => q.id === p.twin) : null;
const BIKE_AXIS = { rodaMoto: 1, rodaMotoT: 1, rodaMotoGarra: 1, garfo: 1, balanca: 1, guidao: 1, bancoMoto: 1, tanqueMoto: 1, moto1000: 1, motor16: 1 };
function bikeSnap(p) {
  const b = BUILD.parts.find(q => PARTS[q.t].base);
  if (b && PARTS[b.t].bike && (BIKE_AXIS[p.t] || PARTS[p.t].w)) { p.x = b.x; return true; }
  return false;
}
function addPart(t, x, z, r, dy) {
  const np = { id: buildUid++, t, x, z, r: r || 0, dy: dy || 0 };
  if (bikeSnap(np)) { BUILD.parts.push(np); return np; }
  BUILD.parts.push(np);
  if (BUILD.mirror && !PARTS[t].base) makeTwin(np);
  return np;
}
function makeTwin(p) {
  const mx = mirrorX();
  if (Math.abs(p.x - mx) <= .12 || twinOf(p)) return null;
  const tw = { id: buildUid++, t: p.t, x: 0, z: p.z, r: 0, dy: p.dy || 0, m: p.m ? 0 : 1, twin: p.id };
  p.twin = tw.id; BUILD.parts.push(tw); syncTwin(p);
  return tw;
}
function dropTwin(p) {
  const tw = twinOf(p); if (!tw) return;
  BUILD.parts = BUILD.parts.filter(q => q !== tw); delete p.twin;
}
function buildMeshes() {
  const h = BUILD.holder;
  if (!h) return;
  while (h.children.length) h.remove(h.children[0]);
  // levanta tudo para as rodas encostarem no piso da bancada
  let rmax = .34; for (const p of BUILD.parts) if (PARTS[p.t].w) rmax = Math.max(rmax, PARTS[p.t].w);
  h.position.y = rmax;
  const tw = twinOf(BUILD.sel);
  for (const p of BUILD.parts) {
    const m = partMesh(p.t);
    orientPart(m, p);
    m.position.set(p.x, partY(p), p.z);
    m.userData.p = p; h.add(m);
    if (BUILD.sel === p || tw === p) {
      const box = new THREE.Box3().setFromObject(m), sz2 = box.getSize(new V3());
      const hl = new THREE.Mesh(new THREE.BoxGeometry(sz2.x + .1, sz2.y + .1, sz2.z + .1),
        new THREE.MeshBasicMaterial({ color: BUILD.sel === p ? 0xf2b928 : 0x8fc46a, wireframe: true }));
      hl.position.copy(m.position); hl.userData.p = p; h.add(hl);
    }
  }
  // centro de gravidade
  if (BUILD.parts.length) {
    let m2 = 0, cx = 0, cy = 0, cz = 0;
    for (const p of BUILD.parts) { const Q = PARTS[p.t]; m2 += Q.m; cx += Q.m * p.x; cy += Q.m * partY(p); cz += Q.m * p.z; }
    cx /= m2; cy /= m2; cz /= m2;
    const cg = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), new THREE.MeshBasicMaterial({ color: 0xf2b928, depthTest: false }));
    cg.position.set(cx, cy, cz); cg.renderOrder = 9; h.add(cg);
    const ln = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, cy + .02, 6), new THREE.MeshBasicMaterial({ color: 0xf2b928, depthTest: false }));
    ln.position.set(cx, cy / 2, cz); ln.renderOrder = 9; h.add(ln);
  }
  // linha de simetria
  if (BUILD.mirror) {
    const sl = new THREE.Mesh(new THREE.BoxGeometry(.03, .01, 8.6), new THREE.MeshBasicMaterial({ color: 0x8fc46a }));
    sl.position.set(mirrorX(), .02 - h.position.y, 0); h.add(sl);
  }
}
function buildStatsSpec(g) {
  return Object.assign({}, g, { base: Object.assign({}, g, { grip: 1, mudGrip: 1 }), mudGrip: g.mudGrip || 1, grip: g.grip || 1, waterM: g.waterM || 1, winch: g.hasWinch ? { range: 30 } : null });
}
function renderBuild() {
  const tabs = PART_CATS.map(([n2]) => '<button class="cat" data-c="' + n2 + '" aria-selected="' + (BUILD.cat === n2) + '">' + n2 + '</button>').join('');
  if ($('bTabs').dataset.h !== tabs) { $('bTabs').dataset.h = tabs; $('bTabs').innerHTML = tabs; }
  const list = (PART_CATS.find(c => c[0] === BUILD.cat) || PART_CATS[0])[1];
  const cat = BUILD.cat === 'Modelos' ? BUILD_TPL.map((T, i) => '<button class="bp tpl" data-tpl="' + i + '"><i class="glyph" style="background:#f2b928"></i><b>' + T.n + '</b><em>' + T.d + '</em></button>').join('') : list.map(t => {
    const P = PARTS[t], n = BUILD.parts.filter(p => p.t === t).length;
    return '<button class="bp' + (BUILD.arm === t ? ' arm' : '') + '" data-t="' + t + '"><i class="glyph" style="background:#' +
      ((P.c || 0x2a2a2a) >>> 0).toString(16).padStart(6, '0') + '"></i><b>' + P.n + '</b><em>' + P.m + ' kg' + (n ? ' · ' + n + ' na bancada' : '') + '</em></button>';
  }).join('');
  if ($('bCat').dataset.h !== cat) { $('bCat').dataset.h = cat; $('bCat').innerHTML = cat; }
  buildCheck();
  $('bList').innerHTML = BUILD.msg.map(([c, t]) => '<div class="chk ' + (c ? 'ok' : 'no') + '">' + t + '</div>').join('');
  const g = BUILD.gen;
  if (g) {
    const st = statsHTML(buildStatsSpec(g));
    const zs = g.mounts.map(q => q[2]), zf = Math.max(...zs), zr = Math.min(...zs);
    const frente = zf > zr ? Math.round(clamp(-zr / (zf - zr), 0, 1) * 100) : 50;
    $('bStats').innerHTML = st.bars;
    $('bNums').innerHTML = '<div class="nums"><span>Peso <b>' + nf(g.mass) + ' kg</b></span><span>Potência <b>' + nf(g.power / 735.5) + ' cv</b></span>' +
      '<span>Máxima <b>' + Math.round(g.top) + ' km/h</b></span><span>Peso na frente <b>' + frente + '%</b></span><span>Suspensão <b>' + g.suspName + '</b></span></div>';
  } else {
    $('bStats').innerHTML = '';
    $('bNums').innerHTML = '<div class="nums"><span>Complete a lista de verificação para ver o desempenho.</span></div>';
  }
  $('bTest').disabled = !BUILD.ok;
  const P = BUILD.sel ? PARTS[BUILD.sel.t] : null;
  const alt = BUILD.sel ? ((BUILD.sel.dy || 0) >= 0 ? '+' : '') + (BUILD.sel.dy || 0).toFixed(1).replace('.', ',') + ' m' : '';
  $('bSel').innerHTML = P ? '<b>' + P.n + '</b><span>' + P.d + '</span><span class="dim">Altura ' + alt +
    (BUILD.sel.px ? ', ' + Math.abs(BUILD.sel.px * 15) + '° ' + (BUILD.sel.px > 0 ? 'para a frente' : 'para trás') : '') +
    (BUILD.sel.pz ? ', ' + Math.abs(BUILD.sel.pz * 15) + '° de lado' : '') +
    (twinOf(BUILD.sel) ? ', espelhada' : '') + (P.w && !isDriveWheel(BUILD.sel) ? ', roda de enfeite' : '') +
    '. Q e E sobem e descem, I e K inclinam para frente e trás, J e L tombam de lado.</span>' :
    (BUILD.arm ? '<b>' + PARTS[BUILD.arm].n + '</b><span>Clique na bancada para colocar, pode ser em cima do chassi. Esc ou um clique na peça da lista para parar e poder mover.</span>'
      : '<span>Escolha uma peça e clique na bancada. Arraste peças para mover. Arraste o fundo para girar a câmera.</span>');
  $('bMirror').setAttribute('aria-pressed', BUILD.mirror ? 'true' : 'false');
  $('bUndo').disabled = !BUILD.hist.length;
  for (const id of ['bRot', 'bDel', 'bDup', 'bUp', 'bDown', 'bMirSel', 'bTiltF', 'bTiltB', 'bRollL', 'bRollR', 'bLevel']) $(id).disabled = !BUILD.sel;
  $('bMirSel').textContent = BUILD.sel && twinOf(BUILD.sel) ? 'Separar' : 'Espelhar peça';
  $('bColors').innerHTML = BUILD_COLORS.map(c => '<button class="swc" data-c="' + c + '" aria-pressed="' + (c === BUILD.color) + '" style="background:#' + c.toString(16).padStart(6, '0') + '" aria-label="Cor"></button>').join('');
  if (document.activeElement !== $('bName')) $('bName').value = BUILD.name;
  buildMeshes();
}
// modelos prontos para começar a montagem
const BUILD_TPL = [
  { n: 'Moto trail', d: 'Quadro, garfo, balança e motor 1000cc alinhados.', parts: [
    { t: 'motoQuadro', x: 0, z: 0 }, { t: 'rodaMoto', x: 0, z: 1.05 }, { t: 'rodaMotoT', x: 0, z: -1.05 },
    { t: 'moto1000', x: 0, z: .05, dy: -.32 }, { t: 'garfo', x: 0, z: .88, dy: -.2 }, { t: 'guidao', x: 0, z: .74, dy: .28 },
    { t: 'balanca', x: 0, z: -.62, dy: -.45 }, { t: 'bancoMoto', x: 0, z: -.38, dy: -.02 }, { t: 'tanqueMoto', x: 0, z: .3, dy: -.06 },
    { t: 'ponteira', x: .2, z: -.72, dy: -.2 }] },
  { n: 'Moto de morro', d: 'Balança estendida, garradeira atrás e turbo.', parts: [
    { t: 'motoQuadro', x: 0, z: 0 }, { t: 'rodaMoto', x: 0, z: 1.2 }, { t: 'rodaMotoGarra', x: 0, z: -1.4 },
    { t: 'moto1000', x: 0, z: .05, dy: -.32 }, { t: 'turbo', x: .22, z: -.15, dy: -.3 }, { t: 'garfo', x: 0, z: 1.0, dy: -.2 },
    { t: 'guidao', x: 0, z: .86, dy: .28 }, { t: 'balanca', x: 0, z: -.8, dy: -.45 }, { t: 'balanca', x: 0, z: -1.05, dy: -.45 },
    { t: 'bancoMoto', x: 0, z: -.4, dy: -.02 }, { t: 'tanqueMoto', x: 0, z: .3, dy: -.06 }, { t: 'escapeLat', x: .22, z: -.7, dy: -.1 }] },
  { n: 'Buggy de trilha', d: 'Chassi tubular, V8 atrás e gaiola de cromo.', parts: [
    { t: 'chassiT', x: 0, z: 0 }, { t: 'rodaGarra', x: 1.0, z: 1.15 }, { t: 'rodaGarra', x: -1.0, z: 1.15, m: 1 },
    { t: 'rodaGarra', x: 1.0, z: -1.15 }, { t: 'rodaGarra', x: -1.0, z: -1.15, m: 1 },
    { t: 'motorV8', x: 0, z: -.9 }, { t: 'turbo', x: .55, z: -.9 }, { t: 'banco', x: -.3, z: .15 }, { t: 'gaiolaCromo', x: 0, z: .1 },
    { t: 'suspLong', x: .72, z: 1.15 }, { t: 'suspLong', x: -.72, z: 1.15, m: 1 }, { t: 'suspLong', x: .72, z: -1.15 }, { t: 'suspLong', x: -.72, z: -1.15, m: 1 },
    { t: 'asa', x: 0, z: -1.45, dy: .7 }, { t: 'farol', x: 0, z: 1.3, dy: .2 }] },
  { n: 'Picape 6x6', d: 'Diesel turbo, cabine, caçamba, snorkel e seis rodas.', parts: [
    { t: 'chassiL', x: 0, z: 0 },
    { t: 'rodaG', x: 1.1, z: 1.75 }, { t: 'rodaG', x: -1.1, z: 1.75, m: 1 }, { t: 'rodaG', x: 1.1, z: -.9 }, { t: 'rodaG', x: -1.1, z: -.9, m: 1 },
    { t: 'rodaG', x: 1.1, z: -1.9 }, { t: 'rodaG', x: -1.1, z: -1.9, m: 1 },
    { t: 'motorD', x: 0, z: 1.55 }, { t: 'turboG', x: .55, z: 1.2 }, { t: 'intercooler', x: 0, z: 2.2 }, { t: 'cabine', x: 0, z: .3 },
    { t: 'banco', x: -.4, z: .3 }, { t: 'cacamba', x: 0, z: -1.4 }, { t: 'snorkel', x: -.9, z: 1.05, dy: .4 }, { t: 'escapeAlto', x: .9, z: -.5, dy: .3 },
    { t: 'parachoque', x: 0, z: 2.35 }, { t: 'guincho', x: 0, z: 2.15, dy: .05 }] },
  { n: 'Trophy de carbono', d: 'Long travel, garradeira gigante e gaiola de fibra de carbono.', parts: [
    { t: 'chassiW', x: 0, z: 0 },
    { t: 'rodaGarraXG', x: 1.3, z: 1.35 }, { t: 'rodaGarraXG', x: -1.3, z: 1.35, m: 1 }, { t: 'rodaGarraXG', x: 1.3, z: -1.35 }, { t: 'rodaGarraXG', x: -1.3, z: -1.35, m: 1 },
    { t: 'suspTrofeu', x: .85, z: 1.35 }, { t: 'suspTrofeu', x: -.85, z: 1.35, m: 1 }, { t: 'suspTrofeu', x: .85, z: -1.35 }, { t: 'suspTrofeu', x: -.85, z: -1.35, m: 1 },
    { t: 'motorV8', x: 0, z: -.6 }, { t: 'turboG', x: .55, z: -.8 }, { t: 'turboG', x: -.55, z: -.8, m: 1 }, { t: 'intercooler', x: 0, z: -1.6 },
    { t: 'banco', x: -.35, z: .6 }, { t: 'gaiolaCarbono', x: 0, z: .5 }, { t: 'farol', x: 0, z: 1.0, dy: 1.0 }, { t: 'bagageiro', x: 0, z: .3, dy: 1.1 }] }
];
function loadTemplate(i) {
  const T = BUILD_TPL[i]; if (!T) return;
  pushHist();
  let id = buildUid;
  BUILD.parts = T.parts.map(p => Object.assign({ id: id++, r: 0, dy: 0 }, p));
  buildUid = id;
  // liga as peças espelhadas
  for (const p of BUILD.parts) if (p.m) {
    const o = BUILD.parts.find(q => !q.m && !q.twin && q.t === p.t && Math.abs(q.x + p.x - 2 * mirrorX()) < .05 && Math.abs(q.z - p.z) < .05);
    if (o) { o.twin = p.id; p.twin = o.id; }
  }
  BUILD.sel = null; BUILD.arm = null;
  BUILD.name = T.n;
  buildSave(); renderBuild();
}

function buildHit(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  _bv.set((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  _bray.setFromCamera(_bv, camera);
  for (const hit of _bray.intersectObjects(BUILD.holder.children, true)) {
    let o = hit.object;
    while (o && !o.userData.p) o = o.parent;
    if (o && o.userData.p) return o.userData.p;
  }
  return null;
}
const buildPtrs = new Map();
function buildDown(ev) {
  if (menu !== 'build') return;
  buildPtrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (buildPtrs.size >= 2) { BUILD.drag = null; BUILD.orbit = { pinch: pinchDist(), yaw: BUILD.yaw, pitch: BUILD.pitch, dist: BUILD.dist, mid: pinchMid() }; return; }
  if (ev.button === 2 || ev.button === 1) { BUILD.orbit = { x: ev.clientX, y: ev.clientY, yaw: BUILD.yaw, pitch: BUILD.pitch }; return; }
  const pt = buildPoint(ev); if (!pt) return;
  // com uma peça escolhida na lista, o clique sempre coloca (inclusive em cima do chassi)
  if (BUILD.arm) {
    pushHist();
    const np = addPart(BUILD.arm, pt.x, pt.z, 0);
    BUILD.sel = np; BUILD.drag = { p: np, dx: 0, dz: 0, moved: true };
    renderBuild(); return;
  }
  const p = buildHit(ev);
  if (p) { pushHist(); BUILD.sel = p; BUILD.drag = { p, dx: p.x - pt.x, dz: p.z - pt.z, moved: false }; renderBuild(); return; }
  // fundo vazio: gira a câmera
  BUILD.sel = null;
  BUILD.orbit = { x: ev.clientX, y: ev.clientY, yaw: BUILD.yaw, pitch: BUILD.pitch };
  renderBuild();
}
const pinchDist = () => { const a = [...buildPtrs.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; };
const pinchMid = () => { const a = [...buildPtrs.values()]; return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; };
function buildMove(ev) {
  if (menu !== 'build') return;
  if (buildPtrs.has(ev.pointerId)) buildPtrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  const o = BUILD.orbit;
  if (o) {
    if (o.pinch && buildPtrs.size >= 2) {
      const m2 = pinchMid();
      BUILD.dist = clamp(o.dist * o.pinch / pinchDist(), 5, 22);
      BUILD.yaw = o.yaw - (m2.x - o.mid.x) * .008;
      BUILD.pitch = clamp(o.pitch + (m2.y - o.mid.y) * .006, .12, 1.45);
    } else if (!o.pinch) {
      BUILD.yaw = o.yaw - (ev.clientX - o.x) * .008;
      BUILD.pitch = clamp(o.pitch + (ev.clientY - o.y) * .006, .12, 1.45);
    }
    return;
  }
  if (!BUILD.drag) return;
  const p = BUILD.drag.p;
  if (ev.shiftKey) {
    if (BUILD.drag.sy === undefined) { BUILD.drag.sy = ev.clientY; BUILD.drag.dy0 = p.dy || 0; }
    p.dy = clamp(Math.round((BUILD.drag.dy0 - (ev.clientY - BUILD.drag.sy) * .01) * 10) / 10, -.4, 3);
  } else {
    BUILD.drag.sy = undefined;
    const pt = buildPoint(ev); if (!pt) return;
    p.x = clamp(pt.x + BUILD.drag.dx, -4.2, 4.2);
    p.z = clamp(pt.z + BUILD.drag.dz, -4.2, 4.2);
    if (bikeSnap(p)) dropTwin(p);
    if (PARTS[p.t].base) { for (const q of BUILD.parts) if (q.twin && !q.m) syncTwin(q); }
  }
  BUILD.drag.moved = true;
  syncTwin(p);
  buildMeshes();
}
function buildUp(ev) {
  if (ev && ev.pointerId !== undefined) buildPtrs.delete(ev.pointerId);
  if (BUILD.orbit) { if (!buildPtrs.size) BUILD.orbit = null; return; }
  if (BUILD.drag) {
    const p = BUILD.drag.p;
    if (!BUILD.drag.moved) BUILD.hist.pop();
    else if (twinOf(p) && Math.abs(p.x - mirrorX()) <= .12) dropTwin(p);   // juntou no meio: vira peça única
    BUILD.drag = null; buildSave(); renderBuild();
  }
}
function buildWheel(ev) {
  if (menu !== 'build') return;
  ev.preventDefault();
  const mouseWheel = ev.deltaMode === 1 || (ev.deltaX === 0 && Math.abs(ev.deltaY) >= 50 && Number.isInteger(ev.deltaY));
  if (ev.ctrlKey || mouseWheel) BUILD.dist = clamp(BUILD.dist * (1 + ev.deltaY * (ev.ctrlKey ? .01 : .0015)), 5, 22);
  else {
    BUILD.yaw -= ev.deltaX * .006;
    BUILD.pitch = clamp(BUILD.pitch - ev.deltaY * .004, .12, 1.45);
  }
}
function buildDel() {
  if (!BUILD.sel) return;
  pushHist();
  const tw = twinOf(BUILD.sel);
  BUILD.parts = BUILD.parts.filter(p => p !== BUILD.sel && p !== tw);
  for (const p of BUILD.parts) if (p.twin === BUILD.sel.id) delete p.twin;
  BUILD.sel = null; buildSave(); renderBuild();
}
function buildRot() {
  if (!BUILD.sel) return;
  pushHist();
  BUILD.sel.r = ((BUILD.sel.r || 0) + 1) % 4;
  syncTwin(BUILD.sel);
  buildSave(); renderBuild();
}
function buildTilt(axis, d) {
  if (!BUILD.sel) return;
  pushHist();
  BUILD.sel[axis] = clamp((BUILD.sel[axis] || 0) + d, -6, 6);
  syncTwin(BUILD.sel);
  buildSave(); renderBuild();
}
function buildLevel() {
  if (!BUILD.sel) return;
  pushHist();
  BUILD.sel.px = 0; BUILD.sel.pz = 0;
  syncTwin(BUILD.sel);
  buildSave(); renderBuild();
}
function buildLift(d) {
  if (!BUILD.sel) return;
  pushHist();
  BUILD.sel.dy = clamp(Math.round(((BUILD.sel.dy || 0) + d) * 10) / 10, -.4, 3);
  syncTwin(BUILD.sel);
  buildSave(); renderBuild();
}
function buildMirrorSel() {
  if (!BUILD.sel) return;
  pushHist();
  if (twinOf(BUILD.sel)) dropTwin(BUILD.sel); else makeTwin(BUILD.sel);
  buildSave(); renderBuild();
}
function buildDup() {
  if (!BUILD.sel) return;
  pushHist();
  const s2 = BUILD.sel, np = addPart(s2.t, clamp(s2.x + (s2.x >= mirrorX() ? .5 : -.5), -4.2, 4.2), clamp(s2.z - .5, -4.2, 4.2), s2.r, s2.dy);
  BUILD.sel = np; buildSave(); renderBuild();
}
