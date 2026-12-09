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
  const PM = Math.round(900 * MAP.dens), RK = Math.round(380 * MAP.dens), LG = Math.round(90 * MAP.dens);
  buildFlora(place);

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

  grassRebuild();
  const fr = {};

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
