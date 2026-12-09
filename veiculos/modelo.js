'use strict';
// Pneu: perfil de revolução (ombro arredondado), banda com blocos de rodagem e texto na lateral.
// A textura vai no perfil pelo índice do ponto: v = j/9, com a banda nos pontos 3 a 6.
function makeTreadTex() {
  const W = 1024, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const h = document.createElement('canvas'); h.width = W; h.height = H; const y = h.getContext('2d');
  x.fillStyle = '#26211e'; x.fillRect(0, 0, W, H); y.fillStyle = '#808080'; y.fillRect(0, 0, W, H);
  const top = H * (1 - 6 / 9), bot = H * (1 - 3 / 9), n = 28;
  y.fillStyle = '#c8c8c8'; y.fillRect(0, top, W, bot - top); x.fillStyle = '#2b2623'; x.fillRect(0, top, W, bot - top);
  for (let i = 0; i < n; i++) {
    const u = i * W / n, bw = W / n;
    for (const [y0, y1, sk] of [[top + 2, (top + bot) / 2 - 3, 1], [(top + bot) / 2 + 3, bot - 2, -1]]) {
      y.fillStyle = '#e8e8e8'; x.fillStyle = '#34302c';
      for (const g of [x, y]) { g.beginPath(); g.moveTo(u + 4, y0); g.lineTo(u + bw - 6, y0); g.lineTo(u + bw - 6 + sk * 7, y1); g.lineTo(u + 4 + sk * 7, y1); g.fill(); }
    }
  }
  y.fillStyle = '#707070'; y.fillRect(0, (top + bot) / 2 - 2, W, 4);
  x.fillStyle = 'rgba(120,70,40,.28)'; for (let i = 0; i < 700; i++) x.fillRect(rand() * W, rand() * H, 2 + rand() * 8, 2 + rand() * 4);
  x.fillStyle = '#4a433e'; x.font = '700 26px "Saira Condensed","Arial Narrow",sans-serif'; x.textBaseline = 'middle';
  for (const [yy, txt] of [[H * (1 - 1.5 / 9), 'TRILHA  A/T  OFF-ROAD  4X4  •  M+S'], [H * (1 - 7.5 / 9), 'TRILHA  A/T  OFF-ROAD  4X4  •  M+S']]) x.fillText(txt, 40, yy);
  const t = canvasTex(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  const b = new THREE.CanvasTexture(h); b.wrapS = THREE.RepeatWrapping; b.anisotropy = 4;
  return [t, b];
}
const tireLathe = new THREE.LatheGeometry([[.255, -.16], [.33, -.178], [.385, -.165], [.412, -.115], [.423, -.055], [.423, .055], [.412, .115], [.385, .165], [.33, .178], [.255, .16]].map(p => new V3(p[0], p[1], 0)), 40);
const [treadMap, treadBump] = makeTreadTex();
// perfis de revolução têm o sentido das normais ligado à ordem dos pontos; DoubleSide evita pneu e aro invisíveis por dentro
const treadMat = new THREE.MeshStandardMaterial({ map: treadMap, bumpMap: treadBump, bumpScale: 1.6, roughness: .95, side: THREE.DoubleSide });
const sideMat = new THREE.MeshStandardMaterial({ color: 0x2a221d, roughness: .95, side: THREE.DoubleSide });
const rimMat = new THREE.MeshStandardMaterial({ color: 0x9b9a92, roughness: .45, metalness: .5, side: THREE.DoubleSide });
const alloyMat = new THREE.MeshStandardMaterial({ color: 0xd2d4d2, roughness: .25, metalness: .85, side: THREE.DoubleSide });
const lockMat = new THREE.MeshStandardMaterial({ color: 0xd06a20, roughness: .5, metalness: .4 });
const sportMat = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: .3, metalness: .8, side: THREE.DoubleSide });
const discMat = new THREE.MeshStandardMaterial({ color: 0x55575a, roughness: .5, metalness: .7 });
const nutGeo = new THREE.CylinderGeometry(.03, .03, .04, 6);
// barril (cilindro interno) e prato do aro, em perfis de revolução
const barrelGeo = new THREE.LatheGeometry([[.255, -.15], [.25, -.12], [.25, .12], [.255, .15], [.27, .17], [.262, .19]].map(p => new V3(p[0], p[1], 0)), 28);
const dishGeo = new THREE.LatheGeometry([[0, .09], [.045, .1], [.075, .085], [.1, .06], [.2, .055], [.25, .065]].map(p => new V3(p[0], p[1], 0)), 28);
const hubGeo = new THREE.CylinderGeometry(.06, .07, .06, 16);
const discGeo = new THREE.CylinderGeometry(.19, .19, .025, 24);
const spokeGeo = roundedBoxGeo(.045, .19, .05, .012, 1);
const lugGeo = roundedBoxGeo(.1, .12, .1, .014, 1);
const lockGeo = new THREE.TorusGeometry(.3, .028, 8, 28);
const clawGeo = roundedBoxGeo(.15, .1, .11, .018, 1), padGeo = roundedBoxGeo(.32, .09, .05, .012, 1);
function makeWheel(side, rad = .42, width = 1, rim = 'iron', tread = null) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(tireLathe, treadMat); t.rotation.z = Math.PI / 2; t.castShadow = true; g.add(t);
  const mat = rim === 'alloy' || rim === 'chrome' ? (rim === 'chrome' ? CHROME : alloyMat) : rim === 'sport' ? sportMat : rim === 'beadlock' || rim === 'tractor' ? sideMat : rimMat;
  const big = rim === 'alloy' || rim === 'chrome' || rim === 'sport';
  const rimScale = big ? 1.1 : rim === 'tractor' ? .8 : 1;
  const rg = new THREE.Group(); rg.rotation.z = -Math.PI / 2 * side; rg.scale.set(rimScale, 1, rimScale);
  rg.add(new THREE.Mesh(barrelGeo, rim === 'tractor' || rim === 'beadlock' ? sideMat : big ? mat : rimMat));
  const dish = new THREE.Mesh(dishGeo, mat); dish.position.y = .0; rg.add(dish);
  const dsc = new THREE.Mesh(discGeo, discMat); dsc.position.y = -.07; rg.add(dsc);
  g.add(rg);
  if (rim === 'tractor') {
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, lug = new THREE.Mesh(lugGeo, sideMat);
      lug.position.set(0, Math.cos(a) * .4, Math.sin(a) * .4); lug.rotation.set(a, 0, 0); lug.scale.set(1.4, 1, 1); g.add(lug);
    }
  }
  if (big) {
    const n = rim === 'sport' ? 6 : 5;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, sp = new THREE.Mesh(spokeGeo, rim === 'sport' ? sportMat : mat);
      sp.position.set(side * .16, Math.cos(a) * .15, Math.sin(a) * .15); sp.rotation.set(-a, Math.PI / 2, 0); sp.scale.set(1, 1.15, rim === 'sport' ? .7 : 1); g.add(sp);
    }
  } else if (rim === 'beadlock') {
    const ring = new THREE.Mesh(lockGeo, lockMat); ring.rotation.y = Math.PI / 2; ring.position.x = side * .17; g.add(ring);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, n = new THREE.Mesh(nutGeo, discMat);
      n.rotation.z = Math.PI / 2; n.position.set(side * .2, Math.cos(a) * .3, Math.sin(a) * .3); g.add(n);
    }
  } else if (rim === 'iron') {
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, h = new THREE.Mesh(nutGeo, RUBBER); h.scale.set(2.2, .4, 2.2);
      h.rotation.z = Math.PI / 2; h.position.set(side * .165, Math.cos(a) * .17, Math.sin(a) * .17); g.add(h);
    }
  }
  const hub = new THREE.Mesh(hubGeo, CHROME); hub.rotation.z = Math.PI / 2; hub.position.x = side * .18; g.add(hub);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, n = new THREE.Mesh(nutGeo, CHROME);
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
  return canvasTex(c);
}
const dialTex = makeDialTex();

function buildAll(id) {
  MAP = MAPDEFS[id] || MAPDEFS.serra; HALF = MAP.half; CELL = MAP.cell; seed = MAP.seed; RW = MAP.rw || 4.6;
  FOGC.setRGB(...MAP.fog, THREE.SRGBColorSpace); scene.fog.color.copy(FOGC); scene.fog.density = MAP.fogD;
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
  const bodyMat = paintMat(spec.color, spec.rough, spec.metal);
  const M = {
    body: bodyMat,
    dark: new THREE.MeshStandardMaterial({ color: 0x1d1b19, roughness: .9 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x2c2b2a, roughness: .6, metalness: .2 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x9a9c99, roughness: .3, metalness: .85 }),
    chrome: CHROME, rubber: RUBBER, grill: GRILL,
    seat: new THREE.MeshStandardMaterial({ color: 0x2e2621, roughness: 1 }),
    glass: GLASS,
    lamp: LENS,
    red: TAIL,
    amber: new THREE.MeshStandardMaterial({ color: 0xd98a1c, emissive: 0x4a2a05 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xc08a64, roughness: .65 }),
    shirt: new THREE.MeshStandardMaterial({ color: spec.shirt, roughness: .9 }),
    hat: new THREE.MeshStandardMaterial({ color: 0xcdb788, roughness: .9 }),
    glove: new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: .9 }),
    helmet: new THREE.MeshPhysicalMaterial({ color: 0xe8e2d4, roughness: .25, metalness: .1, clearcoat: .8, clearcoatRoughness: .1 }),
    visor: new THREE.MeshPhysicalMaterial({ color: 0x1a2128, roughness: .05, metalness: .4, clearcoat: 1 })
  };
  // Caixas arredondadas: o raio cresce com a menor medida (até 5 cm), então chapas finas ficam retas e blocos ganham quina suave. Vidro fica reto.
  const box = (w, h, d, m, x, y, z, p = body, shadow = true) => { const mn = Math.min(w, h, d), b = new THREE.Mesh(m === M.glass ? new THREE.BoxGeometry(w, h, d) : roundedBoxGeo(w, h, d, Math.min(.05, mn * .3), 2), m); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; p.add(b); return b; };
  const cyl = (r, len, m, x, y, z, rx = 0, ry = 0, rz = 0, p = body) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, r > .12 ? 24 : 14), m); c.position.set(x, y, z); c.rotation.set(rx, ry, rz); c.castShadow = true; p.add(c); return c; };
  const bar = (m, r, ax, ay, az, bx, by, bz) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), m);
    c.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    c.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(dx / len, dy / len, dz / len));
    c.castShadow = true; body.add(c); return c;
  };
  const driverParts = [];
  const mudU = newMudState();
  for (const m of [bodyMat, M.dark, M.trim, M.metal]) mudify(m, mudU);
  const v = { spec, mudU, group: body, bodyMat, M, box, cyl, bar, driverParts, clean: new THREE.Color(spec.color), mud: new THREE.Color(0x5a3a24) };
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
  return canvasTex(c);
}
// Para-lama curvo: meia casca cilíndrica sobre a roda (eixo em x), com friso escuro na borda
function fenderShell(v, x, wy, wz, R, width, mat) {
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(R, R, width, 24, 1, true, 0, Math.PI), mat || v.M.body);
  sh.rotation.z = Math.PI / 2; sh.position.set(x, wy, wz); sh.castShadow = true; sh.receiveShadow = true; v.group.add(sh);
  for (const e of [-1, 1]) {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(R, .018, 6, 24, Math.PI), v.M.dark); lip.rotation.y = Math.PI / 2; lip.position.set(x + e * width / 2, wy, wz); v.group.add(lip);
  }
  return sh;
}
// Farol redondo: caçamba escura, lente em cúpula e aro cromado. dir: +1 para a frente, -1 para trás.
function headlamp(v, x, y, z, r, dir = 1) {
  const M = v.M, g = new THREE.Group(); g.position.set(x, y, z); if (dir < 0) g.rotation.y = Math.PI; v.group.add(g);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * .9, r * .8, 20), M.dark); cup.rotation.x = Math.PI / 2; cup.position.z = -r * .3; g.add(cup);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), dir < 0 ? M.red : M.lamp); lens.rotation.x = Math.PI / 2; lens.scale.set(1, 1, .6); g.add(lens);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.04, r * .12, 6, 24), M.chrome); g.add(ring);
  return g;
}

// Capacete de moto/quadri: casca, viseira escura e pala. Entra em driverParts.
function riderHelmet(v, x, y, z, r = .15) {
  const parts = [], mk = (geo, mat, px, py, pz) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); o.castShadow = true; v.group.add(o); v.driverParts.push(o); parts.push(o); return o; };
  const hm = mk(new THREE.SphereGeometry(r, 20, 14), v.M.helmet, x, y, z); hm.scale.set(.95, 1.02, 1.1);
  mk(new THREE.BoxGeometry(r * 1.35, r * .5, r * .35), v.M.visor, x, y - r * .03, z + r * .9);
  mk(new THREE.BoxGeometry(r * 1.35, r * .1, r * .65), v.M.helmet, x, y + r * .48, z + r * .9);
  return parts;
}
// Motorista: tronco, pescoço, cabeça com orelhas e boné/chapéu/capacete, braços até as mãos. Tudo entra em driverParts
// (a câmera de dentro esconde). Devolve a cabeça para quem quiser ajustar.
function driverFigure(v, o) {
  const { M, group, driverParts } = v, k = o.sc || 1, x = o.x, z = o.z, ty = o.ty;
  const put = m => { m.castShadow = true; group.add(m); driverParts.push(m); return m; };
  const torso = v.box(.42 * k, .5 * k, .26 * k, M.shirt, x, ty, z - .18 * k, group); driverParts.push(torso); torso.rotation.x = o.lean || 0;
  const sh = v.box(.46 * k, .1 * k, .24 * k, M.shirt, x, ty + .22 * k, z - .18 * k, group); driverParts.push(sh);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.05 * k, .06 * k, .1 * k, 10), M.skin); neck.position.set(x, ty + .3 * k, z - .15 * k); put(neck);
  const hy = ty + .42 * k;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.12 * k, 18, 14), M.skin); head.scale.set(.92, 1.08, 1); head.position.set(x, hy, z - .14 * k); put(head);
  for (const s of [1, -1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(.03 * k, 8, 6), M.skin); ear.scale.set(.5, 1, .8); ear.position.set(x + s * .115 * k, hy, z - .14 * k); put(ear); }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.02 * k, 8, 6), M.skin); nose.position.set(x, hy - .01 * k, z - .14 * k + .12 * k); put(nose);
  for (const s of [1, -1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.014 * k, 6, 6), M.dark); eye.position.set(x + s * .04 * k, hy + .025 * k, z - .14 * k + .105 * k); put(eye); }
  if (o.hat) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(.24 * k, .25 * k, .02 * k, 24), M.hat); brim.position.set(x, hy + .09 * k, z - .14 * k); put(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(.115 * k, .14 * k, .12 * k, 18), M.hat); crown.position.set(x, hy + .15 * k, z - .14 * k); put(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(.142 * k, .145 * k, .03 * k, 18), M.dark); band.position.set(x, hy + .11 * k, z - .14 * k); put(band);
  } else if (o.cap) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.128 * k, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.trim); cap.position.set(x, hy + .03 * k, z - .14 * k); put(cap);
    const vis = new THREE.Mesh(new THREE.CylinderGeometry(.1 * k, .1 * k, .015 * k, 16, 1, false, -Math.PI / 2, Math.PI), M.trim); vis.position.set(x, hy + .045 * k, z - .14 * k + .1 * k); vis.scale.z = 1.2; put(vis);
  } else if (o.helmet) {
    const hm = new THREE.Mesh(new THREE.SphereGeometry(.15 * k, 20, 14), M.helmet); hm.scale.set(.95, 1.02, 1.08); hm.position.set(x, hy + .01 * k, z - .14 * k); put(hm);
    const vs = new THREE.Mesh(new THREE.BoxGeometry(.2 * k, .075 * k, .05 * k), M.visor); vs.position.set(x, hy + .0, z - .14 * k + .135 * k); put(vs);
    const peak = new THREE.Mesh(new THREE.BoxGeometry(.2 * k, .015 * k, .09 * k), M.helmet); peak.position.set(x, hy + .075 * k, z - .14 * k + .13 * k); put(peak);
  }
  for (const s of [1, -1]) {
    const a = o.arm ? o.arm(s) : null; if (!a) continue;
    driverParts.push(v.bar(M.shirt, .045 * k, x + s * .2 * k, ty + .15 * k, z - .16 * k, a[0], a[1], a[2]));
  }
  return head;
}

// Carroceria genérica de carro/picape, usada pelos veículos de rua
function carBody(v, p) {
  const { box, bar, cyl, M, group, driverParts } = v, B = M.body, sp = v.spec;
  const hw = p.w, yb = p.y0, yt = p.y1, bh = yt - yb, by = (yb + yt) / 2;
  const [rz0, rz1] = p.roof, ry = p.roofY;
  const wc = sp.mounts[0][1] - sp.rest + .12, ar = sp.rad + .1, arches = [{ z: p.axF, cy: wc, R: ar }, { z: p.axR, cy: wc, R: ar }];
  // miolo da carroceria entre as caixas de roda e painéis laterais com arco de roda recortado
  box(hw * 1.7, bh * .8, p.zf - p.zr - .1, B, 0, by + bh * .06, (p.zf + p.zr) / 2);
  for (const s of [1, -1]) {
    const pn = new THREE.Mesh(sidePanelGeo(p.zr, p.zf, yb, yt, arches, .1), B);
    pn.position.x = s * (hw - .05); pn.castShadow = pn.receiveShadow = true; group.add(pn);
    // friso do arco e caixa de roda escura
    for (const a of arches) {
      const tr = new THREE.Mesh(new THREE.TorusGeometry(a.R + .01, .028, 6, 24, Math.PI), M.dark); tr.rotation.y = Math.PI / 2; tr.position.set(s * (hw + .005), a.cy, a.z); group.add(tr);
      const top = a.cy + a.R * .92; box(.04, top - yb, a.R * 1.9, M.dark, s * (hw - .12), (top + yb) / 2, a.z, group, false);
    }
  }
  if (p.hood) { const [hz0, hz1, hy] = p.hood; const hd = box(hw * 1.92, .1, hz1 - hz0, B, 0, hy, (hz0 + hz1) / 2); hd.rotation.x = .035; box(hw * .5, .015, (hz1 - hz0) * .5, M.trim, 0, hy + .06, (hz0 + hz1) / 2 + .1); }
  // deck traseiro (porta-malas) fecha o topo atrás do vidro
  if (p.zr < rz0 - .1 && !p.bed) box(hw * 1.8, .08, Math.max(.1, rz0 - p.zr), B, 0, yt + .0, (rz0 + p.zr) / 2 - .02);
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
    // soleira de baixo das janelas, frisos de borracha e calha de chuva
    box(.04, .03, (rz1 - rz0) * .9, M.dark, s * (hw * .88), yt + .0, (rz0 + rz1) / 2);
    // linhas de porta e maçanetas na lateral
    const dz0 = rz1 + .02, dz1 = rz0 - .02, dm = (dz0 + dz1) / 2;
    for (const z of [dz0 + .03, dm - (dz0 - dz1) * .1, dz1 - .04]) box(.012, bh * .7, .014, M.dark, s * (hw + .007), by + bh * .02, z, group, false);
    box(.012, .014, (dz0 - dz1) * 1.1, M.dark, s * (hw + .007), yt - .02, dm, group, false);
    for (const z of [dz0 - .22, dm - (dz0 - dz1) * .1 - .22]) box(.03, .03, .13, CHROME, s * (hw + .015), yt - .1, z, group, false);
    // retrovisor com haste presa na coluna: carcaça na cor da lataria e espelho
    bar(B, .022, s * hw * .9, yt + .02, rz1 + .12, s * (hw + .07), yt + .02, rz1 + .16);
    box(.06, .14, .2, B, s * (hw + .1), yt + .04, rz1 + .17);
    box(.012, .11, .16, M.metal, s * (hw + .1), yt + .04, rz1 + .17 + .015 * 0);
    // faróis: carcaça escura, lente e aro cromado
    const fx = s * hw * .62, fy = by + bh * .24, fz = p.zf - .03;
    box(hw * .6, .17, .09, M.dark, fx, fy, fz);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(.075, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.lamp); lens.rotation.x = Math.PI / 2; lens.scale.set(1.5, 1.5, .75); lens.position.set(fx, fy, fz + .035); group.add(lens);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.09, .012, 6, 24), CHROME); ring.scale.set(1.3, 1, 1); ring.position.set(fx, fy, fz + .045); group.add(ring);
    // lanterna traseira com lente
    box(hw * .46, .15, .08, M.dark, s * hw * .62, by + bh * .3, p.zr + .02);
    box(hw * .4, .11, .05, M.red, s * hw * .62, by + bh * .3, p.zr - .015);
    box(.03, .035, .13, M.metal, s * (hw + .012), yt - .12, (rz0 + rz1) / 2 - .1);
    // limpador de para-brisa: duas pontas sobre o vidro inclinado
    const gl = t => [yt - .02 + t * (ry - .04 - yt + .02) + .015, p.wsz + t * (rz1 - p.wsz) - .005];
    bar(M.dark, .008, s * hw * .08, gl(.1)[0], gl(.1)[1], s * hw * .72, gl(.26)[0], gl(.26)[1]);
  }
  // para-choques com ponta, grade com colmeia e tomada de ar
  box(hw * 2.02, .2, .16, M.trim, 0, yb + .12, p.zf - .02);
  box(hw * 1.98, .18, .14, M.trim, 0, yb + .12, p.zr + .02);
  box(hw * 1.1, .16, .08, M.grill, 0, by + bh * .3, p.zf - .035);
  for (let i = 0; i < 4; i++) box(hw * 1.05, .012, .03, CHROME, 0, by + bh * .3 - .055 + i * .037, p.zf - .02);
  box(hw * .9, .12, .06, M.grill, 0, yb + .24, p.zf - .02);
  for (const s of [1, -1]) cyl(.055, .04, M.lamp, s * hw * .78, yb + .22, p.zf + .0, Math.PI / 2);
  // placa e ponteira do escapamento
  box(.4, .13, .015, new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: .5 }), 0, yb + .22, p.zr - .008, group, false);
  cyl(.045, .16, M.chrome, hw * .6, yb + .06, p.zr + .04, Math.PI / 2);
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
    box(.2, .13, .08, M.seat, s * p.driverX, yt + .44, sz - .36);
  }
  box(hw * 1.5, .12, .5, M.seat, 0, yt - .16, (rz0 + sz) / 2 - .1);
  // motorista de boné, com passageiro ao lado
  const headY = Math.min(yt + .46, ry - .18), torsoY = headY - .3;
  driverFigure(v, { x: p.driverX, z: sz, ty: headY - .4, cap: true, arm: s => [p.driverX + s * .17, yt + .06, p.wsz - .45] });
  const pass = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), M.skin);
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
  // para-lama traseiro, mola do amortecedor, aletas do radiador e protetor de cárter
  box(.16, .03, .5, B, 0, .22, rz + .25);
  for (let i = 0; i < 8; i++) { const k = i / 8, t = new THREE.Mesh(new THREE.TorusGeometry(.05, .012, 6, 12), M.metal); t.position.set(0, .3 + (ry + .12 - .3) * k, -.5 + (rz * .55 + .5) * k + o); t.rotation.x = Math.PI / 2; group.add(t); }
  for (const s2 of [1, -1]) box(.04, .26, .3, B, s2 * .17, .38, .3);
  box(.32, .05, .5, M.metal, 0, -.18, .0);
  // piloto agachado para a frente, de capacete com viseira e luvas
  const torso = box(.32, .48, .22, M.shirt, 0, .72, -.2); torso.rotation.x = .55; driverParts.push(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 14), M.helmet);
  head.scale.set(.95, 1.02, 1.1); head.position.set(0, 1.04, .12 + o); head.castShadow = true; group.add(head); driverParts.push(head);
  const vis = new THREE.Mesh(new THREE.BoxGeometry(.2, .075, .05), M.visor); vis.position.set(0, 1.03, .26 + o); group.add(vis); driverParts.push(vis);
  const peak = new THREE.Mesh(new THREE.BoxGeometry(.2, .015, .1), M.helmet); peak.position.set(0, 1.11, .27 + o); group.add(peak); driverParts.push(peak);
  for (const s of [1, -1]) {
    driverParts.push(bar(M.shirt, .042, s * .17, .86, .02, s * .32, .68, .46));
    driverParts.push(bar(M.trim, .055, s * .12, .44, -.34, s * .19, .36, .04));
    driverParts.push(bar(M.trim, .05, s * .19, .36, .04, s * .17, -.06, .1));
    driverParts.push(box(.1, .09, .12, M.dark, s * .17, -.1, .1));
  }
}

function cageBody(v, p) {
  const { box, bar, cyl, M, group, driverParts } = v, B = M.body, sp = v.spec;
  const w = p.w, y0 = p.y0, hy = p.hoop, zf = p.zf, zr = p.zr, r = .05, sz = p.seatZ;
  const wc = sp.mounts[0][1] - sp.rest + .06, wr = sp.rad;
  box(w * 1.85, .07, (zf - zr) * .62, M.dark, 0, y0, sz + .15);
  box(w * 1.2, .5, .5, M.dark, 0, y0 + .2, sz + .95);
  // assoalho de alumínio, protetor de cárter e para-choques tubulares dianteiro e traseiro
  box(w * 1.5, .03, (zf - zr) * .5, M.metal, 0, y0 - .04, sz + .1);
  for (const s of [1, -1]) {
    bar(B, r, s * w, y0 + .06, zr + .05, s * w, y0 + .06, zf);
    bar(B, r * 1.15, s * w, y0 + .06, sz - .35, s * w, hy, sz - .35);
    bar(B, r, s * w, y0 + .06, sz + 1.0, s * w * .92, hy, sz + .55);
    bar(B, r, s * w, hy, sz - .35, s * w * .92, hy, sz + .55);
    bar(B, r, s * w, hy, sz - .35, s * w, y0 + .5, zr + .05);
    bar(B, r * .9, s * w, y0 + .06, sz - .35, s * w, y0 + .45, sz + .55);
    bar(B, r * .8, s * w, y0 + .5, zr + .05, s * w, y0 + .06, zr + .05);
    bar(B, r * .8, s * w * .55, hy, sz - .35, s * w, y0 + .06, sz - .9);
    // banco concha com apoio de cabeça e cinto de 4 pontos
    box(.4, .1, .46, M.seat, s * p.driverX, y0 + .2, sz);
    const bk = box(.42, .62, .1, M.seat, s * p.driverX, y0 + .52, sz - .28); bk.rotation.x = -.12;
    box(.2, .14, .08, M.seat, s * p.driverX, y0 + .88, sz - .3);
    for (const sb of [-1, 1]) box(.05, .5, .012, M.red, s * p.driverX + sb * .12, y0 + .52, sz - .22, group, false).rotation.x = -.12;
    // faróis redondos com aro e lente, lanternas traseiras
    const hl = new THREE.Mesh(new THREE.SphereGeometry(.1, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.lamp); hl.rotation.x = Math.PI / 2; hl.scale.set(1, 1, .8); hl.position.set(s * w * .5, y0 + .42, zf + .02); group.add(hl);
    const hr = new THREE.Mesh(new THREE.TorusGeometry(.105, .016, 6, 24), CHROME); hr.position.set(s * w * .5, y0 + .42, zf + .02); group.add(hr);
    box(.12, .1, .05, M.red, s * w * .5, y0 + .5, zr + .02);
    // paralama de fibra sobre as rodas (aba curva), na cor da lataria
    for (const [az, rad, ln] of [[sp.mounts[0][2], wr, .9], [sp.mounts[2][2], wr, .9]]) {
      const fd = new THREE.Mesh(new THREE.TorusGeometry(rad + .08, .035, 8, 22, Math.PI), B); fd.rotation.y = Math.PI / 2; fd.position.set(s * (w + .06), wc, az); fd.castShadow = true; group.add(fd);
      box(.16, .035, ln * .9, B, s * (w + .1), wc + rad + .08, az);
    }
  }
  bar(B, r * 1.15, -w, hy, sz - .35, w, hy, sz - .35);
  bar(B, r, -w * .92, hy, sz + .55, w * .92, hy, sz + .55);
  bar(B, r, -w, y0 + .06, zf, w, y0 + .06, zf);
  bar(B, r, -w, y0 + .5, zr + .05, w, y0 + .5, zr + .05);
  bar(B, r * .8, -w, hy - .1, sz - .35, w, y0 + .5, zr + .05);
  bar(M.metal, .035, -w * .9, y0 + .1, zf + .1, w * .9, y0 + .1, zf + .1);
  bar(M.metal, .035, -w * .9, y0 + .1, zr - .08, w * .9, y0 + .1, zr - .08);
  if (p.roof) box(w * 1.75, .04, 1.15, B, 0, hy + .04, sz + .15);
  // motor boxer traseiro com cabeçotes, filtro de ar, ventoinha e escapamento
  box(.66, .44, .6, M.trim, 0, y0 + .32, p.engineZ);
  for (const s of [1, -1]) { box(.2, .3, .5, M.metal, s * .38, y0 + .32, p.engineZ); for (let i = 0; i < 5; i++) box(.22, .015, .5, M.dark, s * .38, y0 + .2 + i * .06, p.engineZ, group, false); }
  box(.5, .12, .3, M.metal, 0, y0 + .58, p.engineZ);
  cyl(.12, .1, M.dark, 0, y0 + .68, p.engineZ - .05);
  for (const s of [1, -1]) cyl(.05, .85, M.chrome, s * .26, y0 + .12, p.engineZ - .3, Math.PI / 2.3);
  // painel e coluna de direção
  box(w * 1.1, .12, .26, M.dark, 0, y0 + .34, sz + .62);
  bar(B, r * .8, -w, y0 + .46, sz + .62, w, y0 + .46, sz + .62);
  // piloto e navegador de capacete
  const headY = Math.min(y0 + .95, hy - .14);
  driverFigure(v, { x: p.driverX, z: sz, ty: headY - .42, sc: .96, helmet: true, arm: s => [p.driverX + s * .16, y0 + .56, sz + .42] });
  const co = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), M.helmet);
  co.position.set(-p.driverX, headY - .02, sz - .08); group.add(co);
  box(.4, .46, .24, M.shirt, -p.driverX, headY - .32, sz - .12);
}

function pickupBed(v, p) {
  const { box, M } = v, B = M.body, len = p.z1 - p.z0, sp = v.spec;
  const wc = sp.mounts[2][1] - sp.rest + .12, ar = sp.rad + .1;
  const arches = [{ z: sp.mounts[2][2], cy: wc, R: ar }];
  if (sp.tandem) arches.push({ z: sp.mounts[2][2] - sp.tandem * 2, cy: wc, R: ar });
  box(p.w * 2, .1, len, M.dark, 0, p.y0 + .04, (p.z0 + p.z1) / 2);
  for (const s of [1, -1]) {
    // lateral da caçamba com arco de roda; friso cromado em cima e caixa de roda interna
    const pn = new THREE.Mesh(sidePanelGeo(p.z0, p.z1, p.y0 + .06, p.top + .06, arches, .09), B);
    pn.position.x = s * p.w; pn.castShadow = pn.receiveShadow = true; v.group.add(pn);
    box(.14, .05, len, M.trim, s * p.w, p.top + .09, (p.z0 + p.z1) / 2);
    for (const a of arches) box(.22, .22, ar * 1.5, M.dark, s * (p.w - .18), p.y0 + .2, a.z);
  }
  box(p.w * 2, p.top - p.y0, .08, B, 0, (p.y0 + p.top) / 2 + .06, p.z0);
  box(p.w * 1.9, p.top - p.y0 - .1, .06, M.dark, 0, (p.y0 + p.top) / 2, p.z1 + .02);
  box(p.w * 1.1, .05, .03, M.trim, 0, p.top, p.z0 - .05);
  box(.26, .05, .02, M.metal, 0, p.top - .04, p.z0 - .05);
  for (const s of [1, -1]) { box(.12, .16, .06, M.dark, s * p.w * .7, p.y0 + .3, p.z0 - .05); box(.1, .12, .02, M.red, s * p.w * .7, p.y0 + .3, p.z0 - .09); }
}

const cornersOf = (xs, ys, zs, extra) => { const c = []; for (const x of xs) for (const y of ys) for (const z of zs) c.push(new V3(x, y, z)); return c.concat(extra); };
