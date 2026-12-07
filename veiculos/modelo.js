'use strict';
function makeTreadTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#3a2a20'; x.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 24; i++) {
    const u = i * 512 / 24; x.fillStyle = '#1b1715';
    x.beginPath(); x.moveTo(u, 2); x.lineTo(u + 12, 2); x.lineTo(u + 20, 30); x.lineTo(u + 8, 30); x.fill();
    x.beginPath(); x.moveTo(u + 10, 34); x.lineTo(u + 22, 34); x.lineTo(u + 14, 62); x.lineTo(u + 2, 62); x.fill();
  }
  x.fillStyle = 'rgba(90,55,35,.35)'; for (let i = 0; i < 300; i++) x.fillRect(rand() * 512, rand() * 64, 3 + rand() * 8, 2 + rand() * 5);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
}
const tireGeo = new THREE.CylinderGeometry(.42, .42, .34, 28);
const treadMat = new THREE.MeshStandardMaterial({ map: makeTreadTex(), roughness: .95 });
const sideMat = new THREE.MeshStandardMaterial({ color: 0x2a221d, roughness: .95 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0x9b9a92, roughness: .45, metalness: .5 });
const rimGeo = new THREE.CylinderGeometry(.24, .24, .06, 16);
const nutGeo = new THREE.CylinderGeometry(.03, .03, .04, 6);
const alloyMat = new THREE.MeshStandardMaterial({ color: 0xd2d4d2, roughness: .25, metalness: .85 });
const lockMat = new THREE.MeshStandardMaterial({ color: 0xd06a20, roughness: .5, metalness: .4 });
const sportMat = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: .3, metalness: .8 });
const spokeGeo = new THREE.BoxGeometry(.05, .2, .06);
const lugGeo = new THREE.BoxGeometry(.1, .12, .1);
const lockGeo = new THREE.TorusGeometry(.3, .028, 6, 24);
const clawGeo = new THREE.BoxGeometry(.15, .1, .11), padGeo = new THREE.BoxGeometry(.32, .09, .05);
function makeWheel(side, rad = .42, width = 1, rim = 'iron', tread = null) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(tireGeo, [treadMat, sideMat, sideMat]); t.rotation.z = Math.PI / 2; t.castShadow = true; g.add(t);
  const mat = rim === 'alloy' || rim === 'chrome' ? alloyMat : rim === 'sport' ? sportMat : rim === 'beadlock' || rim === 'tractor' ? sideMat : rimMat;
  const big = rim === 'alloy' || rim === 'chrome' || rim === 'sport';
  const disc = new THREE.Mesh(rimGeo, mat); disc.rotation.z = Math.PI / 2; disc.position.x = side * .15; disc.scale.set(1, big ? 1.14 : rim === 'tractor' ? .78 : 1, big ? 1.14 : rim === 'tractor' ? .78 : 1); g.add(disc);
  if (rim === 'tractor') {
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, lug = new THREE.Mesh(lugGeo, sideMat);
      lug.position.set(0, Math.cos(a) * .4, Math.sin(a) * .4); lug.rotation.set(a, 0, 0); lug.scale.set(1.4, 1, 1); g.add(lug);
    }
  }
  if (big) {
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2, sp = new THREE.Mesh(spokeGeo, rim === 'sport' ? sportMat : alloyMat);
      sp.position.set(side * .17, Math.cos(a) * .13, Math.sin(a) * .13); sp.rotation.set(-a, Math.PI / 2, 0); g.add(sp);
    }
  } else if (rim === 'beadlock') {
    const ring = new THREE.Mesh(lockGeo, lockMat); ring.rotation.y = Math.PI / 2; ring.position.x = side * .17; g.add(ring);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, n = new THREE.Mesh(nutGeo, mat);
      n.rotation.z = Math.PI / 2; n.position.set(side * .2, Math.cos(a) * .3, Math.sin(a) * .3); g.add(n);
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, n = new THREE.Mesh(nutGeo, sideMat);
    n.rotation.z = Math.PI / 2; n.position.set(side * .19, Math.cos(a) * .1, Math.sin(a) * .1); g.add(n);
  }
  if (tread === 'claw') {
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2;
      for (const sx of [-1, 1]) {
        const lug = new THREE.Mesh(clawGeo, sideMat);
        lug.position.set(sx * .085, Math.cos(a) * .445, Math.sin(a) * .445);
        lug.rotation.set(a, sx * .38, 0); lug.castShadow = true; g.add(lug);
      }
    }
  } else if (tread === 'paddle') {
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, pad = new THREE.Mesh(padGeo, sideMat);
      pad.position.set(0, Math.cos(a) * .45, Math.sin(a) * .45); pad.rotation.x = a; pad.castShadow = true; g.add(pad);
    }
  }
  g.scale.set(width, rad / .42, rad / .42);
  return g;
}

// Mostrador do velocímetro (visto pelo motorista)
function makeDialTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#15110e'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.strokeStyle = '#8d8f8c'; x.lineWidth = 6; x.stroke();
  x.fillStyle = x.strokeStyle = '#efe3cc'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '600 26px "Saira Condensed","Arial Narrow",sans-serif';
  for (let v = 0; v <= 160; v += 10) {
    const a = (-135 + v / 160 * 270) * Math.PI / 180, big = v % 20 === 0;
    const r1 = big ? 92 : 100, r2 = 112;
    x.lineWidth = big ? 4 : 2;
    x.beginPath(); x.moveTo(128 + Math.sin(a) * r1, 128 - Math.cos(a) * r1); x.lineTo(128 + Math.sin(a) * r2, 128 - Math.cos(a) * r2); x.stroke();
    if (big) x.fillText(v, 128 + Math.sin(a) * 72, 128 - Math.cos(a) * 72);
  }
  x.font = '600 18px Saira,sans-serif'; x.fillStyle = '#f2b928'; x.fillText('km/h', 128, 180);
  return new THREE.CanvasTexture(c);
}
const dialTex = makeDialTex();

function buildAll(id) {
  MAP = MAPDEFS[id] || MAPDEFS.serra; HALF = MAP.half; CELL = MAP.cell; seed = MAP.seed; RW = MAP.rw || 4.6;
  FOGC.setRGB(...MAP.fog); scene.fog.color.copy(FOGC); scene.fog.density = MAP.fogD;
  applyTime();
  scene.remove(world); world.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  world = new THREE.Group(); scene.add(world);
  puddles = []; trees = []; mistParts = []; checkpoints = MAP.stair ? stairCheckpoints() : []; cpNow = 0; gd.fill(99); glat.fill(0); gs.fill(0); gry.fill(0);
  buildWorld(); buildTerrain(); buildRoad(); buildScenery(); buildMap(); buildTreeGrid();
  for (let i = 0; i < MARKS; i++) marks.setMatrixAt(i, zeroM);
  marks.instanceMatrix.needsUpdate = true;
  if (VS) loadBest();
}
function handlebar(v, spin, half, gripY) {
  const { M } = v;
  const mk = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; spin.add(m); return m; };
  const hb = mk(new THREE.CylinderGeometry(.018, .018, half * 2, 8), M.metal, 0, gripY, 0); hb.rotation.z = Math.PI / 2;
  mk(new THREE.CylinderGeometry(.025, .025, gripY + .04, 8), M.dark, 0, gripY / 2, 0);
  for (const s of [1, -1]) {
    const g = mk(new THREE.CylinderGeometry(.024, .024, .12, 10), M.dark, s * (half - .05), gripY, 0); g.rotation.z = Math.PI / 2;
    const hnd = mk(new THREE.SphereGeometry(.04, 10, 8), M.glove, s * (half - .05), gripY + .014, -.012); hnd.scale.set(1.5, 1, 1.1);
    mk(new THREE.BoxGeometry(.14, .008, .02), M.metal, s * (half - .1), gripY + .01, .05);
  }
}
function makeVehicle(spec) {
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  const body = new THREE.Group(); group.add(body);
  const bodyMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: spec.rough, metalness: spec.metal });
  const M = {
    body: bodyMat,
    dark: new THREE.MeshStandardMaterial({ color: 0x1d1b19, roughness: .9 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x2c2b2a, roughness: .6, metalness: .2 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x9a9c99, roughness: .35, metalness: .7 }),
    seat: new THREE.MeshStandardMaterial({ color: 0x2e2621, roughness: 1 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xa8bec8, roughness: .05, metalness: .3, transparent: true, opacity: .25, depthWrite: false }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff3c8, emissive: 0x6d6036, roughness: .2 }),
    red: new THREE.MeshStandardMaterial({ color: 0x9a1a12, emissive: 0x3a0503 }),
    amber: new THREE.MeshStandardMaterial({ color: 0xd98a1c, emissive: 0x4a2a05 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xc08a64, roughness: .8 }),
    shirt: new THREE.MeshStandardMaterial({ color: spec.shirt, roughness: .9 }),
    hat: new THREE.MeshStandardMaterial({ color: 0xcdb788, roughness: .9 }),
    glove: new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: .9 }),
    helmet: new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: .3, metalness: .1 })
  };
  const box = (w, h, d, m, x, y, z, p = body, shadow = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; p.add(b); return b; };
  const cyl = (r, len, m, x, y, z, rx = 0, ry = 0, rz = 0, p = body) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), m); c.position.set(x, y, z); c.rotation.set(rx, ry, rz); c.castShadow = true; p.add(c); return c; };
  const bar = (m, r, ax, ay, az, bx, by, bz) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), m);
    c.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    c.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(dx / len, dy / len, dz / len));
    c.castShadow = true; body.add(c); return c;
  };
  const driverParts = [];
  const v = { spec, group: body, bodyMat, M, box, cyl, bar, driverParts, clean: new THREE.Color(spec.color), mud: new THREE.Color(0x5a3a24) };
  spec.build(v);
  addKit(v, spec);
  addParts(v, spec);
  if (spec.winch) {
    const sc = (spec.anchors && spec.anchors.sc) || 1, hk = spec.hook;
    v.box(.5 * sc, .2 * sc, .18 * sc, v.M.dark, 0, hk.y - .02 * sc, hk.z - .1 * sc);
    const drum = v.cyl(.07 * sc, .34 * sc, spec.winch.big ? v.M.red : v.M.metal, 0, hk.y - .02 * sc, hk.z - .02 * sc, 0, 0, Math.PI / 2);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(.035 * sc, .012 * sc, 6, 12, 4.4), v.M.metal); hook.position.set(0, hk.y - .06 * sc, hk.z + .04 * sc); v.group.add(hook);
  }
  v.group = group; v.body = body;

  // Volante: aro de couro, miolo acolchoado e mãos que acompanham o giro
  const sw = new THREE.Group();
  sw.position.copy(spec.wheelPos); sw.rotation.x = spec.wheelTilt; sw.scale.setScalar(spec.wheelScale || 1); body.add(sw);
  const spin = new THREE.Group(); sw.add(spin);
  let dialParent = body;
  if (spec.steerKind === 'bar') { spec.buildBar(v, spin); v.hands = new THREE.Group(); dialParent = spin; } else {
  const leather = new THREE.MeshStandardMaterial({ color: 0x242120, roughness: .55, metalness: .05 });
  spin.add(new THREE.Mesh(new THREE.TorusGeometry(.185, .026, 14, 48), leather));
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(.068, .075, .045, 28), leather);
  pad.rotation.x = Math.PI / 2; pad.position.z = -.03; pad.scale.set(1.1, 1, .9); spin.add(pad);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(.016, 16), M.metal); badge.rotation.y = Math.PI; badge.position.z = -.054; spin.add(badge);
  for (const s of [1, -1]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(.1, .038, .016), leather);
    sp.position.set(s * .125, -.012, -.022); sp.rotation.z = s * -.12; spin.add(sp);
  }
  const low = new THREE.Mesh(new THREE.BoxGeometry(.03, .1, .016), leather); low.position.set(0, -.12, -.022); spin.add(low);
  const mark = new THREE.Mesh(new THREE.TorusGeometry(.185, .028, 8, 4, .12), M.metal);
  mark.rotation.z = Math.PI / 2 - .06; spin.add(mark);
  const hands = new THREE.Group(); sw.add(hands);
  for (const s of [1, -1]) {
    const fist = new THREE.Mesh(new THREE.TorusGeometry(.185, .04, 8, 8, .42), M.glove);
    fist.rotation.z = (s > 0 ? 0 : Math.PI) - .21 + s * .12; hands.add(fist);
  }
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.03, .04, .34, 8), M.dark);
  col.rotation.x = Math.PI / 2; col.position.z = .19; sw.add(col);
  v.hands = hands;

  }
  // Velocímetro com ponteiro
  const dial = new THREE.Group(); dial.position.copy(spec.dialPos); dial.rotation.x = spec.dialTilt; dialParent.add(dial);
  const face = new THREE.Mesh(new THREE.CircleGeometry(.075, 28), new THREE.MeshBasicMaterial({ map: dialTex })); face.rotation.y = Math.PI; dial.add(face);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(.078, .008, 6, 24), M.metal); dial.add(bezel);
  const needle = new THREE.Group(); needle.position.z = -.006; dial.add(needle);
  const nd = new THREE.Mesh(new THREE.BoxGeometry(.006, .062, .003), new THREE.MeshBasicMaterial({ color: 0xe0552b }));
  nd.position.y = .026; needle.add(nd);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(.009, 10), new THREE.MeshBasicMaterial({ color: 0x333333 })); cap.rotation.y = Math.PI; cap.position.z = -.004; needle.add(cap);

  v.wheelSpin = spin; v.needle = needle;
  v.W = spec.mounts.map((m, i) => {
    const side = m[0] > 0 ? 1 : -1;
    const pivot = new THREE.Group(), spinner = new THREE.Group();
    pivot.position.set(m[0], m[1] - spec.rest, m[2]); pivot.add(spinner);
    let pivot2 = null, spinner2 = null;
    if (!spec.bike || i % 2 === 0) {
      const wrad = spec.wheelInfo ? spec.wheelInfo[i].rad : (spec.radRear && i >= 2) ? spec.radRear : spec.rad;
      const wwid = spec.wheelInfo ? spec.tireW : (spec.tireWRear && i >= 2) ? spec.tireWRear : spec.tireW;
      const wtr = spec.wheelInfo ? (spec.wheelInfo[i].tread || spec.tread) : spec.tread;
      const mk = (g2, off) => { const wh = makeWheel(spec.bike ? 1 : side, wrad, wwid, spec.rim, wtr); wh.position.x = off; g2.add(wh); };
      mk(spinner, spec.bike ? -m[0] : 0);
      if (spec.tandem && i >= 2) {
        pivot2 = new THREE.Group(); spinner2 = new THREE.Group();
        pivot2.position.set(m[0], m[1] - spec.rest, m[2] - spec.tandem * 2);
        pivot2.add(spinner2); mk(spinner2, 0); body.add(pivot2);
        pivot.position.z = m[2];
      }
    }
    body.add(pivot);
    return {
      m: new V3(...m), mw: new V3(), front: spec.wheelInfo ? spec.wheelInfo[i].front : i < 2, side, pivot, spinner, pivot2, spinner2,
      rad: spec.wheelInfo ? spec.wheelInfo[i].rad : (spec.radRear && i >= 2) ? spec.radRear : spec.rad,
      t: 1, comp: 0, ground: false, hp: new V3(), n: new V3(0, 1, 0), wf: new V3(0, 0, 1), ws: new V3(1, 0, 0),
      vl: 0, vs: 0, spin: 0, mud: 0, d: 0, pud: -1, water: 0, waterY: 0, load: 0, rot: 0, ext: spec.rest, lastMark: new V3(1e9, 0, 0), wasWet: false
    };
  });
  return v;
}

function numTex(txt, bg, fg) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill();
  x.lineWidth = 5; x.strokeStyle = fg; x.stroke();
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '800 ' + (txt.length > 2 ? 54 : 70) + 'px "Saira Condensed","Arial Narrow",sans-serif'; x.fillText(txt, 64, 68);
  return new THREE.CanvasTexture(c);
}
// Carroceria genérica de carro/picape, usada pelos veículos de rua
function carBody(v, p) {
  const { box, bar, cyl, M, group, driverParts } = v, B = M.body;
  const hw = p.w, yb = p.y0, yt = p.y1, bh = yt - yb, by = (yb + yt) / 2;
  const [rz0, rz1] = p.roof, ry = p.roofY;
  box(hw * 2, bh, p.zf - p.zr, B, 0, by, (p.zf + p.zr) / 2);
  if (p.hood) { const [hz0, hz1, hy] = p.hood; box(hw * 1.94, .09, hz1 - hz0, B, 0, hy, (hz0 + hz1) / 2); }
  box(hw * 1.76, .08, rz1 - rz0, B, 0, ry, (rz0 + rz1) / 2);
  const glass = (y0, z0, y1, z1, w2) => {
    const dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dy, dz);
    const g = box(w2, l, .02, M.glass, 0, (y0 + y1) / 2, (z0 + z1) / 2, group, false);
    g.rotation.x = Math.atan2(dz, dy); return g;
  };
  glass(yt - .02, p.wsz, ry - .04, rz1, hw * 1.68);
  glass(yt - .02, p.rgz, ry - .04, rz0, hw * 1.62);
  for (const s of [1, -1]) {
    bar(B, p.boxy ? .05 : .045, s * hw * .86, yt - .04, p.wsz, s * hw * .8, ry - .03, rz1);
    bar(B, .055, s * hw * .86, yt - .04, p.rgz, s * hw * .8, ry - .03, rz0);
    box(.07, ry - yt - .02, .09, B, s * hw * .84, (ry + yt) / 2, (rz0 + rz1) / 2 + (rz1 - rz0) * .06);
    box(.02, (ry - yt) * .82, (rz1 - rz0) * .88, M.glass, s * hw * .87, (ry + yt) / 2 + .02, (rz0 + rz1) / 2, group, false);
    // paralamas: aba saindo da lateral + friso por baixo, sem peça solta
    for (const az of [p.axF, p.axR]) {
      box(.13, .1, 1.12, B, s * (hw + .045), yb + .3, az);
      box(.06, .22, 1.12, M.dark, s * (hw + .06), yb + .15, az);
      box(.04, .34, 1.0, M.dark, s * (hw - .01), yb + .2, az);
    }
    // caixa de roda fechada por baixo
    box(.1, .16, Math.abs(p.axF - p.axR) - 1.0, M.dark, s * (hw + .01), yb + .06, (p.axF + p.axR) / 2);
    // retrovisor com haste presa na coluna
    bar(B, .022, s * hw * .9, yt + .02, rz1 + .12, s * (hw + .07), yt + .02, rz1 + .16);
    box(.05, .15, .2, M.dark, s * (hw + .1), yt + .02, rz1 + .17);
    // faróis embutidos na chapa
    box(hw * .62, .15, .1, M.lamp, s * hw * .55, by + bh * .22, p.zf - .03);
    box(hw * .5, .16, .09, M.red, s * hw * .6, by + bh * .3, p.zr + .03);
    box(.03, .035, .13, M.metal, s * (hw + .012), yt - .12, (rz0 + rz1) / 2 - .1);
    box(.012, .5, .02, M.dark, s * (hw + .012), (yt + yb) / 2 + .06, rz1 - .02);
  }
  // para-choques encostados na chapa e tomada de ar embaixo
  box(hw * 2.02, .2, .16, M.trim, 0, yb + .12, p.zf - .02);
  box(hw * 1.98, .18, .14, M.trim, 0, yb + .12, p.zr + .02);
  box(hw * 1.45, .16, .08, M.dark, 0, by + bh * .3, p.zf - .03);
  box(hw * 1.1, .1, .06, M.dark, 0, yb + .24, p.zf - .02);
  // ponteira do escapamento
  cyl(.045, .16, M.metal, hw * .6, yb + .06, p.zr + .04, Math.PI / 2);
  // saia lateral ligando a carroceria ao chão
  for (const s of [1, -1]) box(.07, .18, (p.zf - p.zr) * .42, M.dark, s * (hw + .005), yb + .02, (p.axF + p.axR) / 2);
  // interior
  box(hw * 1.7, .05, p.wsz - p.rgz, M.dark, 0, yt - .02, (p.wsz + p.rgz) / 2);
  box(hw * 1.62, .18, .34, M.dark, 0, yt + .04, p.dashZ);
  box(hw * .5, .1, .16, M.trim, 0, yt + .14, p.dashZ - .1);
  const sz = p.seatZ;
  for (const s of [1, -1]) {
    box(.46, .12, .52, M.seat, s * p.driverX, yt - .16, sz);
    const bk = box(.46, .55, .1, M.seat, s * p.driverX, yt + .12, sz - .32); bk.rotation.x = -.1;
  }
  box(hw * 1.5, .12, .5, M.seat, 0, yt - .16, (rz0 + sz) / 2 - .1);
  // motorista
  const headY = Math.min(yt + .46, ry - .18), torsoY = headY - .3;
  driverParts.push(box(.42, .5, .26, M.shirt, p.driverX, torsoY, sz - .18));
  const head = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), M.skin);
  head.position.set(p.driverX, headY, sz - .14); head.castShadow = true; group.add(head); driverParts.push(head);
  for (const s of [1, -1]) driverParts.push(bar(M.shirt, .04, p.driverX + s * .19, torsoY + .14, sz - .16, p.driverX + s * .17, yt + .06, p.wsz - .45));
  const pass = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), M.skin);
  pass.position.set(-p.driverX, headY - .02, sz - .16); group.add(pass);
  box(.42, .5, .26, M.shirt, -p.driverX, torsoY - .02, sz - .2);
}
// Gaiola de trilha: chassi tubular
// moto de morro: balança estendida, pneu traseiro grande, motor de competição
function hillBike(v, p) {
  const o = p.zo || 0, M = v.M, B = M.body, group = v.group, driverParts = v.driverParts;
  const box = (w, h, d, m, x, y, z, pa, sh) => v.box(w, h, d, m, x, y, z + o, pa, sh);
  const bar = (m, r, ax, ay, az, bx, by, bz) => v.bar(m, r, ax, ay, az + o, bx, by, bz + o);
  const cyl = (r, l, m, x, y, z, rx, ry2, rz2) => v.cyl(r, l, m, x, y, z + o, rx, ry2, rz2);
  const rz = p.rearZ, ry = -.28;
  // chassi
  bar(M.trim, .035, 0, .48, .46, 0, .06, -.1);
  bar(M.trim, .03, 0, .48, .46, 0, .3, -.5);
  bar(M.trim, .03, 0, .06, -.1, 0, .3, -.5);
  bar(M.trim, .028, 0, .3, -.5, 0, .3, -.95);
  // tanque e banco comprido
  box(.26, .2, .42, B, 0, .42, .16);
  box(.24, .09, .9, M.seat, 0, .36, -.42);
  box(.2, .1, .3, B, 0, .34, -.95);
  box(.08, .05, .03, M.red, 0, .38, -1.12);
  // motor grande
  box(.3, .36, .4, M.trim, 0, .04, .02);
  box(.26, .12, .34, M.metal, 0, .26, .02);
  // escapamento subindo
  bar(M.metal, .05, .1, -.06, .14, .14, .16, -.5);
  cyl(.07, .5, M.metal, .16, .3, -.85, Math.PI / 2.4);
  // balança estendida até o eixo traseiro
  for (const s of [1, -1]) {
    bar(M.metal, .035, s * .1, .0, -.14, s * .1, ry, rz);
    bar(M.metal, .022, s * .1, .0, -.14, s * .1, ry + .16, rz * .55);
    bar(M.metal, .02, s * .1, ry + .16, rz * .55, s * .1, ry, rz);
    box(.07, .05, .28, M.metal, s * .16, -.1, .12);   // pedaleira
  }
  bar(M.metal, .02, -.1, ry + .12, rz * .75, .1, ry + .12, rz * .75);
  // amortecedor
  bar(M.red, .04, 0, .3, -.5, .0, ry + .12, rz * .55);
  // haste anti-empinamento com rodinha
  bar(M.metal, .028, .0, ry + .06, rz + .05, .0, ry - .16, rz - .5);
  const wl = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .06, 12), M.dark);
  wl.rotation.z = Math.PI / 2; wl.position.set(0, ry - .16, rz - .55 + o); group.add(wl);
  // para-lama traseiro
  box(.16, .03, .5, B, 0, .22, rz + .25);
  // piloto agachado para a frente
  const torso = box(.32, .48, .22, M.shirt, 0, .72, -.2); torso.rotation.x = .55; driverParts.push(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), M.helmet);
  head.position.set(0, 1.04, .12 + o); head.castShadow = true; group.add(head); driverParts.push(head);
  driverParts.push(box(.2, .08, .04, M.dark, 0, 1.04, .26));
  for (const s of [1, -1]) {
    driverParts.push(bar(M.shirt, .042, s * .17, .86, .02, s * .32, .68, .46));
    driverParts.push(bar(M.trim, .055, s * .12, .44, -.34, s * .19, .36, .04));
    driverParts.push(bar(M.trim, .05, s * .19, .36, .04, s * .17, -.06, .1));
  }
}

function cageBody(v, p) {
  const { box, bar, cyl, M, group, driverParts } = v, B = M.body;
  const w = p.w, y0 = p.y0, hy = p.hoop, zf = p.zf, zr = p.zr, r = .05, sz = p.seatZ;
  box(w * 1.85, .07, (zf - zr) * .62, M.dark, 0, y0, sz + .15);
  box(w * 1.2, .5, .5, M.dark, 0, y0 + .2, sz + .95);
  for (const s of [1, -1]) {
    bar(B, r, s * w, y0 + .06, zr + .05, s * w, y0 + .06, zf);
    bar(B, r * 1.15, s * w, y0 + .06, sz - .35, s * w, hy, sz - .35);
    bar(B, r, s * w, y0 + .06, sz + 1.0, s * w * .92, hy, sz + .55);
    bar(B, r, s * w, hy, sz - .35, s * w * .92, hy, sz + .55);
    bar(B, r, s * w, hy, sz - .35, s * w, y0 + .5, zr + .05);
    bar(B, r * .9, s * w, y0 + .06, sz - .35, s * w, y0 + .45, sz + .55);
    bar(B, r * .8, s * w, y0 + .5, zr + .05, s * w, y0 + .06, zr + .05);
    bar(B, r * .8, s * w * .55, hy, sz - .35, s * w, y0 + .06, sz - .9);
    box(.4, .1, .46, M.seat, s * p.driverX, y0 + .2, sz);
    const bk = box(.42, .62, .1, M.seat, s * p.driverX, y0 + .52, sz - .28); bk.rotation.x = -.12;
    cyl(.1, .09, M.lamp, s * w * .5, y0 + .42, zf + .02, Math.PI / 2);
    box(.1, .1, .04, M.red, s * w * .5, y0 + .5, zr + .02);
  }
  bar(B, r * 1.15, -w, hy, sz - .35, w, hy, sz - .35);
  bar(B, r, -w * .92, hy, sz + .55, w * .92, hy, sz + .55);
  bar(B, r, -w, y0 + .06, zf, w, y0 + .06, zf);
  bar(B, r, -w, y0 + .5, zr + .05, w, y0 + .5, zr + .05);
  bar(B, r * .8, -w, hy - .1, sz - .35, w, y0 + .5, zr + .05);
  if (p.roof) box(w * 1.75, .04, 1.15, B, 0, hy + .04, sz + .15);
  // motor traseiro e escapamento
  box(.66, .44, .6, M.trim, 0, y0 + .32, p.engineZ);
  box(.5, .12, .3, M.metal, 0, y0 + .58, p.engineZ);
  for (const s of [1, -1]) cyl(.05, .85, M.metal, s * .26, y0 + .12, p.engineZ - .3, Math.PI / 2.3);
  // painel e coluna
  box(w * 1.1, .12, .26, M.dark, 0, y0 + .34, sz + .62);
  bar(B, r * .8, -w, y0 + .46, sz + .62, w, y0 + .46, sz + .62);
  // piloto e navegador
  const headY = Math.min(y0 + .95, hy - .14);
  driverParts.push(box(.4, .46, .24, M.shirt, p.driverX, headY - .3, sz - .1));
  const head = new THREE.Mesh(new THREE.SphereGeometry(.14, 14, 10), M.helmet);
  head.position.set(p.driverX, headY, sz - .06); head.castShadow = true; group.add(head); driverParts.push(head);
  driverParts.push(box(.2, .07, .04, M.dark, p.driverX, headY, sz + .08));
  const co = new THREE.Mesh(new THREE.SphereGeometry(.14, 14, 10), M.helmet);
  co.position.set(-p.driverX, headY - .02, sz - .08); group.add(co);
  box(.4, .46, .24, M.shirt, -p.driverX, headY - .32, sz - .12);
  for (const s of [1, -1]) driverParts.push(bar(M.shirt, .04, p.driverX + s * .18, headY - .16, sz - .08, p.driverX + s * .16, y0 + .56, sz + .42));
}

function pickupBed(v, p) {
  const { box, M } = v, B = M.body, len = p.z1 - p.z0;
  box(p.w * 2, .1, len, M.dark, 0, p.y0 + .04, (p.z0 + p.z1) / 2);
  for (const s of [1, -1]) {
    box(.09, p.top - p.y0, len, B, s * p.w, (p.y0 + p.top) / 2 + .06, (p.z0 + p.z1) / 2);
    box(.14, .05, len, M.trim, s * p.w, p.top + .09, (p.z0 + p.z1) / 2);
  }
  box(p.w * 2, p.top - p.y0, .08, B, 0, (p.y0 + p.top) / 2 + .06, p.z0);
  box(p.w * 1.1, .05, .03, M.trim, 0, p.top, p.z0 - .05);
}

const cornersOf = (xs, ys, zs, extra) => { const c = []; for (const x of xs) for (const y of ys) for (const z of zs) c.push(new V3(x, y, z)); return c.concat(extra); };
