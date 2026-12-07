'use strict';
function buildTerrain() {
  const step = Math.max(1, Math.round(2 / CELL)), NT = Math.floor((N - 1) / step) + 1;
  const pos = new Float32Array(NT * NT * 3), col = new Float32Array(NT * NT * 3), uv = new Float32Array(NT * NT * 2);
  const c = new THREE.Color();
  for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
    const gi = i * step, gj = j * step, idx = gj * N + gi, k = j * NT + i;
    const x = gi * CELL - HALF, z = gj * CELL - HALF, d = gd[idx];
    pos[k * 3] = x; pos[k * 3 + 1] = hf[idx] - .5 * (1 - sstep(RW * 1.2, RW * 1.63, d)); pos[k * 3 + 2] = z;
    surfColor(x, z, c); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    uv[k * 2] = x * .25; uv[k * 2 + 1] = z * .25;
  }
  const ind = new Uint32Array((NT - 1) * (NT - 1) * 6); let p = 0;
  for (let j = 0; j < NT - 1; j++) for (let i = 0; i < NT - 1; i++) {
    const a = j * NT + i, b = a + 1, cc = a + NT, d = cc + 1;
    ind[p++] = a; ind[p++] = cc; ind[p++] = b; ind[p++] = b; ind[p++] = cc; ind[p++] = d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(ind, 1));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: groundTex, normalMap: detailNormal, normalScale: new THREE.Vector2(.45, .45), roughness: MAP.mud ? .62 : .88 }));
  m.receiveShadow = true; world.add(m);
}

function roadFrame(s, o) {
  s = ((s % L) + L) % L; const f = s / DS, i = Math.floor(f) % NS, j = (i + 1) % NS, t = f - Math.floor(f);
  o.x = lerp(PX[i], PX[j], t); o.z = lerp(PZ[i], PZ[j], t);
  let tx = lerp(TX[i], TX[j], t), tz = lerp(TZ[i], TZ[j], t); const l = Math.hypot(tx, tz);
  o.tx = tx / l; o.tz = tz / l; return o;
}

function buildRoad() {
  const LAT = 9, STEP_L = .5, COLS = LAT * 2 / STEP_L + 1, ROWS = Math.floor(L / .6);
  const pos = new Float32Array(ROWS * COLS * 3), col = new Float32Array(ROWS * COLS * 3), uv = new Float32Array(ROWS * COLS * 2);
  const c = new THREE.Color(), fr = {};
  for (let r = 0; r < ROWS; r++) {
    const s = r * L / ROWS; roadFrame(s, fr);
    const sx = -fr.tz, sz = fr.tx;
    for (let q = 0; q < COLS; q++) {
      const lat = -LAT + q * STEP_L, x = fr.x + sx * lat, z = fr.z + sz * lat, k = r * COLS + q;
      pos[k * 3] = x; pos[k * 3 + 1] = sample(x, z).h + .02; pos[k * 3 + 2] = z;
      surfColor(x, z, c); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      uv[k * 2] = lat * .25; uv[k * 2 + 1] = s * .25;
    }
  }
  const ind = new Uint32Array(ROWS * (COLS - 1) * 6); let p = 0;
  for (let r = 0; r < ROWS; r++) {
    const rn = (r + 1) % ROWS;
    for (let q = 0; q < COLS - 1; q++) {
      const a = r * COLS + q, b = a + 1, cc = rn * COLS + q, d = cc + 1;
      ind[p++] = a; ind[p++] = b; ind[p++] = cc; ind[p++] = b; ind[p++] = d; ind[p++] = cc;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(ind, 1));
  g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: groundTex, normalMap: detailNormal, normalScale: new THREE.Vector2(.55, .55), roughness: MAP.mud ? .62 : .88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.receiveShadow = true; world.add(m);

  const wm = new THREE.MeshStandardMaterial({ color: MAP.mud ? 0x4a3826 : 0x5e4630, roughness: .06, metalness: 0, normalMap: rippleTex, normalScale: new THREE.Vector2(.35, .35), transparent: true, opacity: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const cg = new THREE.CircleGeometry(1, 36); cg.rotateX(-Math.PI / 2);
  for (const pd of puddles) {
    roadFrame(pd.s, fr);
    const w = new THREE.Mesh(cg, wm);
    w.position.set(fr.x - fr.tz * pd.off, pd.y, fr.z + fr.tx * pd.off);
    w.rotation.y = Math.atan2(fr.tx, fr.tz);
    w.scale.set(pd.w * 1.25, 1, pd.len * 1.25);
    w.receiveShadow = true; world.add(w);
  }
}

// altura acumulada da escada do Morro Gigante
function stairH(dz) {
  const S = MAP.stair; let h = 0, z = 0;
  for (let i = 0; i < S.stages.length; i++) {
    const sl = S.stages[i][0], len = S.stages[i][1];
    if (dz < z + len) return h + Math.max(0, dz - z) * sl;
    h += len * sl; z += len;
    if (dz < z + S.flat) return h;
    z += S.flat;
  }
  return h;
}
function stairCheckpoints() {
  const S = MAP.stair, out = []; let h = 0, z = 0;
  for (let i = 0; i < S.stages.length; i++) {
    const sl = S.stages[i][0], len = S.stages[i][1];
    h += len * sl; z += len;
    out.push({ n: i + 1, z: S.z0 + z + S.flat * .5, h: Math.round(h), slope: sl });
    z += S.flat;
  }
  return out;
}
// muros de pneus, portais de checkpoint e público no Morro Gigante
function buildStairScene(world, dummy, col) {
  const S = MAP.stair, top = S.z0 + S.stages.reduce((a, s2) => a + s2[1], 0) + S.flat * (S.stages.length - 1);
  const tg = new THREE.TorusGeometry(.36, .14, 6, 12); tg.rotateX(-Math.PI / 2);
  const tires = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ roughness: 1,  color: 0x24211f }), 1800);
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, 2.2, .1), new THREE.MeshStandardMaterial({ roughness: 1,  color: 0x6b5440 }), 200);
  const flags = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, .5, .03), new THREE.MeshStandardMaterial({ roughness: 1,  color: 0xffffff, side: THREE.DoubleSide }), 200);
  const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(.38, .75, .24), new THREE.MeshStandardMaterial({ roughness: 1,  color: 0xffffff }), 260);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshStandardMaterial({ roughness: 1,  color: 0xc08a64 }), 260);
  const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: .92 }), 700);
  let ti = 0, pi = 0, fi = 0, ci = 0, si = 0;
  for (let z = S.z0 + 1; z < top + 6; z += 1.3) {
    for (const sx of [-5.6, 5.6]) {
      const wy = gridH(S.cx + sx, z), nh = 2 + (rand() < .45 ? 1 : 0);
      for (let k = 0; k < nh && ti < 1800; k++) {
        dummy.position.set(S.cx + sx + (rand() - .5) * .25, wy + .16 + k * .26, z + (rand() - .5) * .2);
        dummy.rotation.set((rand() - .5) * .25, rand() * 6, (rand() - .5) * .25); dummy.scale.set(1, 1, 1);
        dummy.updateMatrix(); tires.setMatrixAt(ti++, dummy.matrix);
      }
    }
    if ((z - S.z0) % 11 < 1.3 && pi < 200) {
      const px = S.cx + 7.2, py = gridH(px, z);
      dummy.position.set(px, py + 1.1, z); dummy.rotation.set(0, rand() * 6, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); posts.setMatrixAt(pi++, dummy.matrix);
      dummy.position.set(px + .7, py + 1.85, z); dummy.rotation.set(0, Math.PI / 2, (rand() - .5) * .1);
      dummy.updateMatrix(); flags.setMatrixAt(fi, dummy.matrix);
      col.setHSL(rand(), .6, .5, THREE.SRGBColorSpace); flags.setColorAt(fi++, col);
    }
    if (rand() < .16 && ci < 260) {
      const s2 = rand() < .5 ? -1 : 1, px = S.cx + s2 * (8.5 + rand() * 5), py = gridH(px, z);
      dummy.position.set(px, py + .38, z); dummy.rotation.set(0, s2 > 0 ? -Math.PI / 2 : Math.PI / 2, 0); dummy.scale.set(1, .9 + rand() * .2, 1);
      dummy.updateMatrix(); crowd.setMatrixAt(ci, dummy.matrix);
      col.setHSL(rand(), .55, .45 + rand() * .2, THREE.SRGBColorSpace); crowd.setColorAt(ci, col);
      dummy.position.y = py + .88; dummy.scale.set(1, 1, 1); dummy.updateMatrix(); heads.setMatrixAt(ci, dummy.matrix); ci++;
    }
    if (rand() < .5 && si < 700) {
      const px = S.cx + (rand() - .5) * 9, py = gridH(px, z), r2 = .12 + rand() * rand() * .55;
      dummy.position.set(px, py + r2 * .25, z + (rand() - .5) * .9);
      dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3); dummy.scale.set(r2 * 1.4, r2 * .7, r2);
      dummy.updateMatrix(); stones.setMatrixAt(si, dummy.matrix);
      const v = .4 + rand() * .15; col.setRGB(v * 1.1, v, v * .88, THREE.SRGBColorSpace); stones.setColorAt(si++, col);
    }
  }
  tires.count = ti; posts.count = pi; flags.count = fi; crowd.count = ci; heads.count = ci; stones.count = si;
  for (const m of [tires, posts, flags, crowd, heads, stones]) { m.castShadow = true; m.receiveShadow = true; world.add(m); }
  // portais de checkpoint
  const woodM2 = new THREE.MeshStandardMaterial({ roughness: 1,  color: 0x5e4632 });
  for (const cp of checkpoints) {
    const g2 = new THREE.Group(), gy = gridH(S.cx, cp.z);
    for (const sx of [-6.2, 6.2]) {
      const po = new THREE.Mesh(new THREE.BoxGeometry(.24, 5.4, .24), woodM2);
      po.position.set(sx, 2.5, 0); po.castShadow = true; g2.add(po);
    }
    const bm = new THREE.Mesh(new THREE.BoxGeometry(12.8, .3, .3), woodM2); bm.position.set(0, 5.1, 0); g2.add(bm);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    const cx2 = cv.getContext('2d');
    cx2.fillStyle = '#1a110b'; cx2.fillRect(0, 0, 512, 128);
    cx2.fillStyle = '#f2b928'; cx2.fillRect(6, 6, 500, 116);
    cx2.fillStyle = '#1a110b'; cx2.textAlign = 'center'; cx2.textBaseline = 'middle';
    cx2.font = '800 54px "Saira Condensed","Arial Narrow",sans-serif';
    cx2.fillText('Checkpoint ' + cp.n + '  ·  ' + cp.h + ' m', 256, 46);
    cx2.font = '600 34px Saira,Arial,sans-serif';
    cx2.fillText('próxima rampa ' + Math.round((S.stages[Math.min(cp.n, S.stages.length - 1)][0]) * 100) + '%', 256, 94);
    const pl2 = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.6), new THREE.MeshStandardMaterial({ roughness: 1,  map: canvasTex(cv), side: THREE.DoubleSide }));
    pl2.position.set(0, 4.0, 0); pl2.rotation.y = Math.PI; g2.add(pl2);
    g2.position.set(S.cx, gy, cp.z); world.add(g2);
  }
}

function onTrail(x, z, m) {
  if (MAP.stair) {
    const S = MAP.stair;
    return z > S.z0 - 12 && Math.abs(x - S.cx) < m;
  }
  if (!MAP.ramps) return false;
  const dz = z - MAP.rz0;
  if (dz < -12) return false;
  for (const R2 of MAP.ramps) if (Math.abs(x - R2[0]) < m && dz < R2[2] / R2[1] + 14) return true;
  return false;
}
// trilha esculpida, muro de pneus, faixas e público nos morros de desafio
function buildRampScene(world, dummy, col) {
  if (!MAP.ramps) return;
  const tireGeo2 = new THREE.TorusGeometry(.36, .14, 6, 12); tireGeo2.rotateX(-Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ roughness: 1,  color: 0x24211f });
  const tires = new THREE.InstancedMesh(tireGeo2, tireMat, 1400);
  const postM = new THREE.MeshStandardMaterial({ roughness: 1,  color: 0x6b5440 });
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, 2.2, .1), postM, 160);
  const flagM = new THREE.MeshStandardMaterial({ roughness: 1,  color: 0xffffff, side: THREE.DoubleSide });
  const flags = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, .5, .03), flagM, 160);
  const bodyM = new THREE.MeshStandardMaterial({ roughness: 1,  color: 0xffffff });
  const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(.38, .75, .24), bodyM, 200);
  const headM = new THREE.MeshStandardMaterial({ roughness: 1,  color: 0xc08a64 });
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 8, 6), headM, 200);
  const rockM2 = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: .92 });
  const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rockM2, 500);
  let ti = 0, pi = 0, fi = 0, ci = 0, si = 0;
  for (const R2 of MAP.ramps) {
    const cx = R2[0], top = R2[2] / R2[1];
    for (let dz = 1; dz < top + 8; dz += 1.15) {
      const z = MAP.rz0 + dz;
      // muro de pneus do lado esquerdo
      const wx = cx - 5.4, wy = gridH(wx, z);
      const nh = 2 + (rand() < .5 ? 1 : 0);
      for (let k = 0; k < nh && ti < 1400; k++) {
        dummy.position.set(wx + (rand() - .5) * .25, wy + .16 + k * .26, z + (rand() - .5) * .2);
        dummy.rotation.set((rand() - .5) * .25, rand() * 6, (rand() - .5) * .25);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix(); tires.setMatrixAt(ti++, dummy.matrix);
      }
      // faixas e postes do outro lado
      if (dz % 9 < 1.15 && pi < 160) {
        const px = cx + 5.6, py = gridH(px, z);
        dummy.position.set(px, py + 1.1, z); dummy.rotation.set(0, rand() * 6, 0); dummy.scale.set(1, 1, 1);
        dummy.updateMatrix(); posts.setMatrixAt(pi++, dummy.matrix);
        dummy.position.set(px + .7, py + 1.85, z); dummy.rotation.set(0, Math.PI / 2, (rand() - .5) * .1);
        dummy.updateMatrix(); flags.setMatrixAt(fi, dummy.matrix);
        col.setHSL(rand(), .6, .5, THREE.SRGBColorSpace); flags.setColorAt(fi++, col);
      }
      // público em cima do barranco
      if (rand() < .22 && ci < 200) {
        const s2 = rand() < .5 ? -1 : 1, px = cx + s2 * (7.5 + rand() * 4), py = gridH(px, z);
        dummy.position.set(px, py + .38, z); dummy.rotation.set(0, s2 > 0 ? -Math.PI / 2 : Math.PI / 2, 0); dummy.scale.set(1, .9 + rand() * .2, 1);
        dummy.updateMatrix(); crowd.setMatrixAt(ci, dummy.matrix);
        col.setHSL(rand(), .55, .45 + rand() * .2, THREE.SRGBColorSpace); crowd.setColorAt(ci, col);
        dummy.position.y = py + .88; dummy.scale.set(1, 1, 1); dummy.updateMatrix(); heads.setMatrixAt(ci, dummy.matrix);
        ci++;
      }
      // pedras soltas na pista
      if (rand() < .55 && si < 500) {
        const px = cx + (rand() - .5) * 8, py = gridH(px, z), r2 = .12 + rand() * rand() * .5;
        dummy.position.set(px, py + r2 * .25, z + (rand() - .5) * .8);
        dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3); dummy.scale.set(r2 * 1.4, r2 * .7, r2);
        dummy.updateMatrix(); stones.setMatrixAt(si, dummy.matrix);
        const v = .4 + rand() * .15; col.setRGB(v * 1.1, v, v * .88, THREE.SRGBColorSpace); stones.setColorAt(si++, col);
      }
    }
  }
  tires.count = ti; posts.count = pi; flags.count = fi; crowd.count = ci; heads.count = ci; stones.count = si;
  for (const m of [tires, posts, flags, crowd, heads, stones]) { m.castShadow = true; m.receiveShadow = true; world.add(m); }
}
