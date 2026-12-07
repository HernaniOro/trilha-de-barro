'use strict';
function buildScenery() {
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  const place = (count, minD, test, cb) => {
    let n = 0, tries = 0;
    while (n < count && tries < count * 40) {
      tries++;
      const x = (rand() * 2 - 1) * (HALF - 20), z = (rand() * 2 - 1) * (HALF - 20);
      const d = gd[Math.round((z + HALF) / CELL) * N + Math.round((x + HALF) / CELL)];
      if (d < minD || onTrail(x, z, 10) || !test(x, z)) continue;
      if (Math.hypot(x - PX[0], z - PZ[0]) < 14) continue;
      cb(x, z, n++);
    }
    return n;
  };
  const trunkG = new THREE.CylinderGeometry(.22, .38, 1, 6); trunkG.translate(0, .5, 0);
  const araG = new THREE.ConeGeometry(1, .6, 11); araG.rotateX(Math.PI);
  const bushyG = new THREE.IcosahedronGeometry(1, 1);
  const trunkM = new THREE.MeshStandardMaterial({ roughness: 1,  color: 0x5b4331 });
  const araM = windify(new THREE.MeshStandardMaterial({ color: 0x35532e, flatShading: true, roughness: .92 }), .025);
  const leafM = windify(new THREE.MeshStandardMaterial({ color: 0x4a6a35, flatShading: true, roughness: .92 }), .035);
  const RT = MAP.roadTrees || 0, AR = Math.round(520 * MAP.dens), BU = Math.round(1450 * MAP.dens) + RT, BS = Math.round(1900 * MAP.dens), RK = Math.round(380 * MAP.dens), PM = Math.round(900 * MAP.dens), LG = Math.round(90 * MAP.dens);
  const trunks = new THREE.InstancedMesh(trunkG, trunkM, AR + BU);
  const aras = new THREE.InstancedMesh(araG, araM, AR * 3);
  const bushy = new THREE.InstancedMesh(bushyG, leafM, BU + BS + 8);
  let ti = 0, ai = 0, bi = 0;
  const forest = (x, z) => fbm(x * .008 + 3, z * .008 + 9, 3) > (MAP.forest !== undefined ? MAP.forest : -.16) && slopeAt(x, z) < 1.0;
  place(AR, RW + 5, forest, (x, z) => {
    const h = 13 + rand() * 8, y = gridH(x, z) - .2, r = 4 + rand() * 2.2;
    dummy.position.set(x, y, z); dummy.rotation.set(0, rand() * 6, 0); dummy.scale.set(.9 + rand() * .3, h, .9 + rand() * .3);
    dummy.updateMatrix(); trunks.setMatrixAt(ti++, dummy.matrix); trees.push({ x, y, z });
    col.setHSL(.26 + rand() * .05, .3 + rand() * .18, .19 + rand() * .1, THREE.SRGBColorSpace);
    dummy.scale.set(r, 1.8, r); dummy.position.y = y + h + .2; dummy.updateMatrix(); aras.setMatrixAt(ai, dummy.matrix); aras.setColorAt(ai++, col);
    dummy.scale.set(r * .72, 1.5, r * .72); dummy.position.y = y + h - 1.6; dummy.updateMatrix(); aras.setMatrixAt(ai, dummy.matrix); aras.setColorAt(ai++, col);
    dummy.scale.set(r * .45, 1.2, r * .45); dummy.position.y = y + h - 3.1; dummy.updateMatrix(); aras.setMatrixAt(ai, dummy.matrix); aras.setColorAt(ai++, col);
  });
  const bushyAt = (x, z) => {
    const h = 3 + rand() * 3, y = gridH(x, z) - .2, r = 2.6 + rand() * 2;
    dummy.position.set(x, y, z); dummy.rotation.set(0, rand() * 6, 0); dummy.scale.set(1, h, 1);
    dummy.updateMatrix(); trunks.setMatrixAt(ti++, dummy.matrix); trees.push({ x, y, z });
    dummy.position.y = y + h + r * .55; dummy.scale.set(r, r * (.7 + rand() * .3), r * (.9 + rand() * .2)); dummy.updateMatrix();
    bushy.setMatrixAt(bi, dummy.matrix); col.setHSL(.24 + rand() * .06, .35 + rand() * .15, .28 + rand() * .1, THREE.SRGBColorSpace); bushy.setColorAt(bi++, col);
  };
  place(BU - RT, RW + 3.2, forest, bushyAt);
  for (let k = 0, tries = 0; k < RT && tries < RT * 20; tries++) {
    const s0 = rand() * L, side = rand() < .5 ? -1 : 1, lat = side * (RW + 2.4 + rand() * 13), f0 = roadFrame(s0, {});
    const x = f0.x - f0.tz * lat, z = f0.z + f0.tx * lat;
    if (gd[Math.round((z + HALF) / CELL) * N + Math.round((x + HALF) / CELL)] < RW + 2) continue;
    bushyAt(x, z); k++;
  }
  place(Math.round(BS * .55), RW + 2.6, (x, z) => slopeAt(x, z) < 1, (x, z) => {
    const r = .6 + rand() * 1.2;
    dummy.position.set(x, gridH(x, z) + r * .2, z); dummy.rotation.set(0, rand() * 6, 0); dummy.scale.set(r * 1.3, r * .8, r);
    dummy.updateMatrix(); bushy.setMatrixAt(bi, dummy.matrix); col.setHSL(.2 + rand() * .08, .3 + rand() * .2, .3 + rand() * .1, THREE.SRGBColorSpace); bushy.setColorAt(bi++, col);
  });
  // moitas na beira da estrada
  for (let k = 0, tries = 0, want = Math.round(BS * .45); k < want && tries < want * 12; tries++) {
    const s0 = rand() * L, side = rand() < .5 ? -1 : 1, lat = side * (RW + 1.6 + Math.pow(rand(), 1.4) * 22), f0 = roadFrame(s0, {});
    const x = f0.x - f0.tz * lat + (rand() - .5) * 2, z = f0.z + f0.tx * lat + (rand() - .5) * 2;
    sample(x, z); if (S.d < 6 || S.pud >= 0) continue;
    const r = .5 + rand() * 1.3;
    dummy.position.set(x, S.h + r * .18, z); dummy.rotation.set(0, rand() * 6, 0); dummy.scale.set(r * 1.4, r * (.7 + rand() * .5), r * 1.1);
    dummy.updateMatrix(); bushy.setMatrixAt(bi, dummy.matrix);
    col.setHSL(.22 + rand() * .08, .32 + rand() * .2, .26 + rand() * .12, THREE.SRGBColorSpace); bushy.setColorAt(bi++, col); k++;
  }
  trunks.count = ti; aras.count = ai; bushy.count = bi;
  for (const m of [trunks, aras, bushy]) { m.castShadow = true; m.receiveShadow = true; world.add(m); }

  const rockM = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: .92 });
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rockM, RK);
  const rn = place(RK, RW + 1.4, () => true, (x, z, i) => {
    const r = .25 + rand() * rand() * 2.2;
    dummy.position.set(x, gridH(x, z) + r * .1, z); dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3); dummy.scale.set(r * (1 + rand() * .5), r * .6, r);
    dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
    const v = .42 + rand() * .15; col.setRGB(v * 1.1, v, v * .9, THREE.SRGBColorSpace); rocks.setColorAt(i, col);
  });
  rocks.count = rn; rocks.castShadow = true; rocks.receiveShadow = true; world.add(rocks);

  const logG = new THREE.CylinderGeometry(.22, .28, 1, 7); logG.rotateZ(Math.PI / 2);
  const logs = new THREE.InstancedMesh(logG, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: .92 }), LG);
  const ln = place(LG, 8, (x, z) => slopeAt(x, z) < .8, (x, z, i) => {
    const l = 2.5 + rand() * 4;
    dummy.position.set(x, gridH(x, z) + .22, z); dummy.rotation.set((rand() - .5) * .3, rand() * 6, (rand() - .5) * .2);
    dummy.scale.set(l, .8 + rand() * .5, .8 + rand() * .5);
    dummy.updateMatrix(); logs.setMatrixAt(i, dummy.matrix);
    const v = .3 + rand() * .12; col.setRGB(v * 1.25, v, v * .72, THREE.SRGBColorSpace); logs.setColorAt(i, col);
  });
  logs.count = ln; logs.castShadow = true; logs.receiveShadow = true; world.add(logs);

  // Tufos de capim
  const tc = document.createElement('canvas'); tc.width = 64; tc.height = 64;
  const tx = tc.getContext('2d');
  for (let i = 0; i < 22; i++) {
    const bx = 6 + rand() * 52, lean = (rand() - .5) * 26, top = 4 + rand() * 26;
    tx.strokeStyle = `hsl(${70 + rand() * 25},${30 + rand() * 25}%,${38 + rand() * 25}%)`; tx.lineWidth = 1.5 + rand() * 1.5;
    tx.beginPath(); tx.moveTo(bx, 64); tx.quadraticCurveTo(bx + lean * .3, 36, bx + lean, top); tx.stroke();
  }
  const tuftTex = canvasTex(tc);
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0, 0, 0, -.5, 0, 0, .5, 0, 1, .5, 0, 1, -.5]), 3));
  tg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]), 2));
  tg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
  tg.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6]);
  const TC = Math.round((isTouch ? 15000 : 40000) * MAP.tuft);
  const tufts = new THREE.InstancedMesh(tg, limitDistance(windify(new THREE.MeshStandardMaterial({ roughness: 1,  map: tuftTex, alphaTest: .4 }), .13), GRASS.far), TC);
  const fr = {};
  let tn = 0;
  for (let i = 0; i < TC; i++) {
    let x, z;
    if (i < TC * .7) {
      const s = rand() * L; roadFrame(s, fr);
      const lat = (rand() < .5 ? -1 : 1) * (RW * 1.15 + Math.pow(rand(), 1.6) * 34);
      x = fr.x - fr.tz * lat + (rand() - .5) * .8; z = fr.z + fr.tx * lat + (rand() - .5) * .8;
    } else { x = (rand() * 2 - 1) * (HALF - 30); z = (rand() * 2 - 1) * (HALF - 30); }
    sample(x, z);
    if (S.d < RW * 1.12 || S.pud >= 0 || S.bog > .25 || onTrail(x, z, 7)) continue;
    const tall = rand() < .22;
    const sc = (tall ? 1.0 + rand() * .7 : .5 + rand() * .6);
    dummy.position.set(x, S.h - .03, z); dummy.rotation.set(0, rand() * 6, 0); dummy.scale.set(sc * 1.2, sc * (.7 + rand() * .5), sc * 1.2);
    dummy.updateMatrix(); tufts.setMatrixAt(tn, dummy.matrix);
    col.setHSL(.17 + rand() * .1, .18 + rand() * .25, (MAP.mud ? .38 : .5) + rand() * .3, THREE.SRGBColorSpace); tufts.setColorAt(tn++, col);
  }
  GRASS.mesh = tufts; GRASS.n = tn; applyGrass(); tufts.receiveShadow = true; world.add(tufts);

  if (MAP.mist) {
    const mc = document.createElement('canvas'); mc.width = mc.height = 128;
    const mx2 = mc.getContext('2d'), grd = mx2.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,255,255,.55)'); grd.addColorStop(.55, 'rgba(255,255,255,.22)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    mx2.fillStyle = grd; mx2.fillRect(0, 0, 128, 128);
    const mMat = new THREE.MeshBasicMaterial({ map: canvasTex(mc), transparent: true, opacity: .5, depthWrite: false, fog: true, color: new THREE.Color().setRGB(...MAP.fog, THREE.SRGBColorSpace) });
    const mg = new THREE.PlaneGeometry(1, 1); mg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 26; i++) {
      const s0 = rand() * L, lat = (rand() - .5) * 60, f0 = roadFrame(s0, {});
      const x = f0.x - f0.tz * lat, z = f0.z + f0.tx * lat;
      const m2 = new THREE.Mesh(mg, mMat);
      m2.position.set(x, gridH(x, z) + .6 + rand() * 2.2, z);
      m2.scale.set(40 + rand() * 50, 1, 40 + rand() * 50);
      m2.rotation.y = rand() * 6; m2.renderOrder = 2;
      mistParts.push(m2); world.add(m2);
    }
  }

  // Cercas de arame farpado
  const postM = new THREE.MeshStandardMaterial({ roughness: 1,  color: 0x6b5440 });
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(.11, 1.3, .11), postM, PM);
  const wires = []; let pn = 0; const prev = {};
  for (let s = 20; s < L - 20 && pn < PM; s += 3.2) {
    for (const side of [-1, 1]) {
      const on = vnoise(s * .006, side * 9) > .05;
      const key = side;
      if (!on) { prev[key] = null; continue; }
      roadFrame(s, fr);
      const lat = side * (RW + 3.6), x = fr.x - fr.tz * lat, z = fr.z + fr.tx * lat, y = sample(x, z).h;
      if (S.pud >= 0) { prev[key] = null; continue; }
      dummy.position.set(x, y + .55, z); dummy.rotation.set((rand() - .5) * .08, rand() * 3, (rand() - .5) * .08); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); posts.setMatrixAt(pn++, dummy.matrix);
      if (prev[key]) for (const hh of [.45, .78, 1.1]) wires.push(prev[key].x, prev[key].y + hh, prev[key].z, x, y + hh - .02, z);
      prev[key] = { x, y, z };
    }
  }
  posts.count = pn; posts.castShadow = true; world.add(posts);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  world.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x4d4a47 })));

  if (MAP.ramps) {
    const nomes = ['Morro médio', 'Morro difícil', 'Quase impossível'];
    MAP.ramps.forEach((R2, i2) => {
      const gz = MAP.rz0 - 20, gy = gridH(R2[0], gz), g2 = new THREE.Group();
      const woodM2 = new THREE.MeshStandardMaterial({ roughness: 1,  color: 0x5e4632 });
      for (const sx of [-2.9, 2.9]) {
        const po = new THREE.Mesh(new THREE.BoxGeometry(.22, 4.8, .22), woodM2);
        po.position.set(sx, 2.2, 0); po.castShadow = true; g2.add(po);
      }
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 150;
      const cx2 = cv.getContext('2d');
      cx2.fillStyle = '#1a110b'; cx2.fillRect(0, 0, 512, 150);
      cx2.fillStyle = '#f2b928'; cx2.fillRect(8, 8, 496, 134);
      cx2.fillStyle = '#1a110b'; cx2.textAlign = 'center'; cx2.textBaseline = 'middle';
      let fs2 = 62; do { cx2.font = '800 ' + fs2 + 'px "Saira Condensed","Arial Narrow",sans-serif'; fs2 -= 2; } while (cx2.measureText(nomes[i2]).width > 460 && fs2 > 20);
      cx2.fillText(nomes[i2], 256, 58);
      cx2.font = '600 40px Saira,Arial,sans-serif';
      cx2.fillText('rampa de ' + Math.round(R2[1] * 100) + '%', 256, 108);
      const pl2 = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.6), new THREE.MeshStandardMaterial({ roughness: 1,  map: canvasTex(cv), side: THREE.DoubleSide }));
      pl2.position.set(0, 3.7, 0); pl2.rotation.y = Math.PI; g2.add(pl2);
      g2.position.set(R2[0], gy, gz); world.add(g2);
    });
  }

  buildRampScene(world, dummy, col);
  if (MAP.stair) buildStairScene(world, dummy, col);

  // Porteira de largada
  roadFrame(0, fr);
  const gate = new THREE.Group();
  const woodM = new THREE.MeshStandardMaterial({ roughness: 1,  color: 0x5e4632 });
  const mk = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodM); b.position.set(x, y, z); b.castShadow = true; gate.add(b); };
  const gy = sample(fr.x, fr.z).h;
  const gw = RW + 1.6;
  mk(.3, 5.2, .3, gw, 2.4, 0); mk(.3, 5.2, .3, -gw, 2.4, 0); mk(gw * 2.1, .32, .32, 0, 4.9, 0);
  const sc2 = document.createElement('canvas'); sc2.width = 512; sc2.height = 128;
  const sx = sc2.getContext('2d');
  sx.fillStyle = '#1a110b'; sx.fillRect(0, 0, 512, 128); sx.fillStyle = '#f2b928'; sx.fillRect(8, 8, 496, 112);
  sx.fillStyle = '#1a110b'; let fs = 76; do { sx.font = '800 ' + fs + 'px "Saira Condensed","Arial Narrow",sans-serif'; fs -= 2; } while (sx.measureText('Largada e chegada').width > 470 && fs > 20); sx.textAlign = 'center'; sx.textBaseline = 'middle';
  sx.fillText('Largada e chegada', 256, 68);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshStandardMaterial({ roughness: 1,  map: canvasTex(sc2), side: THREE.DoubleSide }));
  sign.position.set(0, 4.05, -.2); sign.rotation.y = Math.PI; gate.add(sign);
  gate.position.set(fr.x, gy, fr.z); gate.rotation.y = Math.atan2(fr.tx, fr.tz); world.add(gate);
}
