'use strict';
/* ---------- Árvores e arbustos ----------
   Todas as plantas de um mapa cabem em UM BatchedMesh (uma chamada de desenho); os cartões de longe são um InstancedMesh.
   A cada poucos metros de câmera, floraUpdate() decide quem aparece como malha completa, como cartão ou nenhum. */
const FLORA = { geo: null, mesh: null, bill: null, plants: [], billTex: null, billRT: null, last: new V3(1e9, 0, 1e9), dirty: true, nBill: 0 };
const BILL_CELL = 128, BILL_COLS = 8;

// geometrias de todas as variantes, geradas uma vez por sessão
function floraInit() {
  if (FLORA.geo) return;
  buildAtlas(); makeVegMaterials();
  FLORA.geo = SPECIES.map(sp => Array.from({ length: sp.n }, (_, k) => sp.make(k)));
  bakeBillboards();
  VEG.billMat = makeBillboardMaterial(FLORA.billTex);
}

// pinta cada árvore (não os arbustos) de lado em um atlas, para virar cartão de longe
function bakeBillboards() {
  const items = []; SPECIES.forEach((sp, i) => { if (sp.tree) FLORA.geo[i].forEach((g, k) => items.push([i, k, g])); });
  const size = BILL_CELL * BILL_COLS;
  const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xdbe8ff, 0x6a5a40, 1.5));
  const dl = new THREE.DirectionalLight(0xfff0d6, 2.4); dl.position.set(.5, .9, .8); sc.add(dl);
  const mat = new THREE.MeshLambertMaterial({ map: ATLAS.tex, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 400);
  const prevRT = renderer.getRenderTarget(), prevAuto = renderer.autoClear, pc = new THREE.Color(), pa = renderer.getClearAlpha();
  renderer.getClearColor(pc); renderer.autoClear = false; renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(rt); rt.scissorTest = false; renderer.clear();
  items.forEach(([i, k, g], n) => {
    const F = Math.max(g.userData.H, g.userData.W) * 1.08, cx = n % BILL_COLS, cy = (n / BILL_COLS) | 0;
    const m = new THREE.Mesh(g, mat); sc.add(m);
    cam.left = -F / 2; cam.right = F / 2; cam.bottom = -.04 * F; cam.top = .96 * F; cam.updateProjectionMatrix();
    cam.position.set(0, 0, 100); cam.lookAt(0, 0, 0);
    rt.viewport.set(cx * BILL_CELL, size - (cy + 1) * BILL_CELL, BILL_CELL, BILL_CELL); rt.scissor.copy(rt.viewport); rt.scissorTest = true;
    renderer.setRenderTarget(rt);   // o viewport e o scissor do alvo só valem a partir daqui
    renderer.render(sc, cam);
    sc.remove(m);
    FLORA.geo[i][k].userData.bill = { F, rect: [cx / BILL_COLS + .002, 1 - (cy + 1) / BILL_COLS + .002, (cx + 1) / BILL_COLS - .002, 1 - cy / BILL_COLS - .002] };
  });
  rt.scissorTest = false; renderer.setRenderTarget(prevRT); renderer.autoClear = prevAuto; renderer.setClearColor(pc, pa);
  mat.dispose();
  FLORA.billRT = rt; FLORA.billTex = rt.texture;
}

// Monta as plantas do mapa atual. scatter(n, minD, teste, cb) sorteia pontos fora da estrada, como no resto do cenário.
function buildFlora(scatter) {
  floraInit();
  const D = MAP.dens, wet = (MAP.mud || 0) > .5, open = D <= .55, RT = MAP.roadTrees || 0;
  const plants = [], dummy = new THREE.Object3D();
  const add = (si, x, z, s, extra) => {
    const sp = SPECIES[si], k = (rand() * sp.n) | 0, y = gridH(x, z) - .08;
    const p = { si, k, x, y, z, s, rot: rand() * 6.283, tint: [.9 + rand() * .2, .9 + rand() * .2, .88 + rand() * .22], id: -1, full: false, bill: false };
    plants.push(p);
    if (sp.tree) trees.push({ x, y, z, r: Math.max(.2, sp.r * s), sp: sp.id });
    return p;
  };
  const SI = Object.fromEntries(SPECIES.map((s, i) => [s.id, i]));
  const forest = (x, z) => fbm(x * .008 + 3, z * .008 + 9, 3) > (MAP.forest !== undefined ? MAP.forest : -.16) && slopeAt(x, z) < 1.0;
  const flat = (x, z) => slopeAt(x, z) < .7;
  const gdAt = (x, z) => gd[Math.round((z + HALF) / CELL) * N + Math.round((x + HALF) / CELL)];

  // araucárias nos capões de mata, folhosas em manchas, butiá em campo aberto, jerivá perto da estrada
  scatter(Math.round(240 * D * (wet ? .35 : 1)), RW + 5, forest, (x, z) => add(SI.araucaria, x, z, .85 + rand() * .4));
  scatter(Math.round(420 * D * (wet ? 1.2 : 1)), RW + 3.2, (x, z) => forest(x, z) || fbm(x * .013 + 40, z * .013 + 7, 2) > .12, (x, z) => add(SI.folhosa, x, z, .8 + rand() * .45));
  scatter(Math.round((open ? 150 : 110) * D + 40), RW + 5, (x, z) => flat(x, z) && fbm(x * .02 + 11, z * .02 + 5, 2) > .02, (x, z) => add(SI.butia, x, z, .85 + rand() * .35));
  for (let k = 0, tries = 0, want = Math.round(70 * D); k < want && tries < want * 14; tries++) {
    const s0 = rand() * L, side = rand() < .5 ? -1 : 1, lat = side * (RW + 4 + rand() * 26), f0 = roadFrame(s0, {});
    const x = f0.x - f0.tz * lat, z = f0.z + f0.tx * lat;
    if (gdAt(x, z) < RW + 3.5 || slopeAt(x, z) > 1) continue;
    add(SI.jeriva, x, z, .85 + rand() * .35); k++;
  }

  // talhões de eucalipto e pinus em fileiras
  const lot = (si, rows, cols, sx, sz, minFill) => {
    for (let t = 0; t < 40; t++) {
      const cx = (rand() * 2 - 1) * (HALF - 60), cz = (rand() * 2 - 1) * (HALF - 60), ang = rand() * 3.14, ca = Math.cos(ang), sa = Math.sin(ang);
      if (gdAt(cx, cz) < RW + 14 || Math.hypot(cx - PX[0], cz - PZ[0]) < 40 || !flat(cx, cz)) continue;
      const cand = [];
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
        const u = (j - cols / 2) * sx, v = (i - rows / 2) * sz, x = cx + u * ca - v * sa + (rand() - .5) * .5, z = cz + u * sa + v * ca + (rand() - .5) * .5;
        if (Math.abs(x) > HALF - 20 || Math.abs(z) > HALF - 20 || gdAt(x, z) < RW + 5 || slopeAt(x, z) > .9 || onTrail(x, z, 10)) continue;
        sample(x, z); if (S.pud >= 0 || S.bog > .25) continue;
        cand.push([x, z]);
      }
      if (cand.length < rows * cols * minFill) continue;
      for (const [x, z] of cand) add(si, x, z, .94 + rand() * .12);
      return cand.length;
    }
    return 0;
  };
  if (!wet) {
    const lotsE = open ? Math.round(D * 3) : Math.max(1, Math.round(2.4 * D)), lotsP = open ? 0 : Math.round(1.5 * D);
    for (let i = 0; i < lotsE; i++) lot(SI.eucalipto, 8 + (rand() * 4 | 0), 14 + (rand() * 10 | 0), 2.8, 3.2, .35);
    for (let i = 0; i < lotsP; i++) lot(SI.pinus, 8 + (rand() * 3 | 0), 12 + (rand() * 8 | 0), 2.6, 3, .35);
  }

  // arvores à beira da estrada (Atoleiro): folhosa, maricá e jerivá
  for (let k = 0, tries = 0; k < RT && tries < RT * 20; tries++) {
    const s0 = rand() * L, side = rand() < .5 ? -1 : 1, lat = side * (RW + 2.4 + rand() * 13), f0 = roadFrame(s0, {});
    const x = f0.x - f0.tz * lat, z = f0.z + f0.tx * lat;
    if (gdAt(x, z) < RW + 2) continue;
    const q = rand(); add(q < .5 ? SI.folhosa : q < .8 ? SI.marica : SI.jeriva, x, z, .75 + rand() * .4); k++;
  }

  // arbustos: maricá nas baixadas, chirca e gravatá pelo campo, taquara em touceiras
  scatter(Math.round(200 * D * (wet ? 1.6 : 1)), RW + 2.6, (x, z) => slopeAt(x, z) < .8 && fbm(x * .03 + 7, z * .03 - 4, 2) > (wet ? -.3 : .15), (x, z) => add(SI.marica, x, z, .8 + rand() * .5));
  scatter(Math.round(520 * D), RW + 2.2, (x, z) => slopeAt(x, z) < 1.1, (x, z) => add(SI.chirca, x, z, .8 + rand() * .6));
  scatter(Math.round(420 * D), RW + 2.2, (x, z) => slopeAt(x, z) < 1.1 && fbm(x * .025 - 9, z * .025 + 2, 2) > -.1, (x, z) => add(SI.gravata, x, z, .8 + rand() * .5));
  scatter(Math.round(90 * D * (wet ? 2 : 1)), RW + 3, (x, z) => slopeAt(x, z) < .9, (x, z) => add(SI.taquara, x, z, .85 + rand() * .4));
  // moitas na beira da estrada
  for (let k = 0, tries = 0, want = Math.round(380 * D); k < want && tries < want * 12; tries++) {
    const s0 = rand() * L, side = rand() < .5 ? -1 : 1, lat = side * (RW + 1.6 + Math.pow(rand(), 1.4) * 22), f0 = roadFrame(s0, {});
    const x = f0.x - f0.tz * lat + (rand() - .5) * 2, z = f0.z + f0.tx * lat + (rand() - .5) * 2;
    sample(x, z); if (S.d < RW + 1.5 || S.pud >= 0) continue;
    add(rand() < .6 ? SI.chirca : SI.gravata, x, z, .8 + rand() * .6); k++;
  }

  // o BatchedMesh recebe todas as variantes uma vez
  let nv = 0, ni = 0; for (const row of FLORA.geo) for (const g of row) { nv += g.attributes.position.count; ni += g.index.count; }
  const mesh = new THREE.BatchedMesh(plants.length, nv, ni, VEG.tree);
  mesh.customDepthMaterial = VEG.treeDepth; mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false; mesh.sortObjects = false; mesh.perObjectFrustumCulled = true;
  const gid = FLORA.geo.map(row => row.map(g => mesh.addGeometry(g)));
  const col = new THREE.Color();
  for (const p of plants) {
    p.id = mesh.addInstance(gid[p.si][p.k]);
    dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, p.rot, 0); dummy.scale.setScalar(p.s); dummy.updateMatrix();
    mesh.setMatrixAt(p.id, dummy.matrix);
    mesh.setColorAt(p.id, col.setRGB(p.tint[0], p.tint[1], p.tint[2]));
    mesh.setVisibleAt(p.id, false);
  }
  world.add(mesh);

  // cartões de longe: um quadrado com origem na base
  const nt = plants.filter(p => SPECIES[p.si].tree).length;
  const qg = new THREE.PlaneGeometry(1, 1); qg.translate(0, .5, 0);
  const cell = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, nt) * 4), 4); cell.setUsage(THREE.DynamicDrawUsage);
  qg.setAttribute('iCell', cell);
  const bill = new THREE.InstancedMesh(qg, VEG.billMat, Math.max(1, nt));
  bill.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bill.frustumCulled = false; bill.count = 0;
  world.add(bill);

  FLORA.mesh = mesh; FLORA.bill = bill; FLORA.plants = plants; FLORA.dirty = true; FLORA.last.set(1e9, 0, 1e9);
  floraUpdate(true);
}

// qualidade: distâncias das árvores e do capim
function applyVegetation() {
  const q = quality();
  VEG.far.value = q.treeFar; VEG.grassFar.value = q.tuftFar; VEG.billFar = q.billFar;
  FLORA.dirty = true;
  if (typeof grassRebuild === 'function') grassRebuild();
}

const _fv = [];
function floraUpdate(force) {
  const m = FLORA.mesh; if (!m) return;
  const c = camera.position;
  if (!force && !FLORA.dirty && Math.abs(c.x - FLORA.last.x) + Math.abs(c.z - FLORA.last.z) < 3) return;
  FLORA.last.copy(c); FLORA.dirty = false;
  const far = VEG.far.value, billFar = VEG.billFar, ba = FLORA.bill.instanceMatrix.array, bc = FLORA.bill.geometry.attributes.iCell, bca = bc.array;
  let nb = 0;
  for (const p of FLORA.plants) {
    const sp = SPECIES[p.si], dx = p.x - c.x, dz = p.z - c.z, dy = p.y - c.y, d = Math.sqrt(dx * dx + dz * dz + dy * dy * .25);
    const fk = sp.tree ? 1 : (p.fk || (p.fk = FLORA.geo[p.si][0].attributes.aWind.array[2]));
    const full = d < far * fk * 1.1;
    if (full !== p.full) { p.full = full; m.setVisibleAt(p.id, full); }
    if (sp.tree && d > far * .88 && d < billFar * 1.08) {
      const b = FLORA.geo[p.si][p.k].userData.bill, o = nb * 16, s = b.F * p.s;
      ba[o] = s; ba[o + 1] = 0; ba[o + 2] = 0; ba[o + 3] = 0; ba[o + 4] = 0; ba[o + 5] = s; ba[o + 6] = 0; ba[o + 7] = 0;
      ba[o + 8] = 0; ba[o + 9] = 0; ba[o + 10] = 1; ba[o + 11] = 0; ba[o + 12] = p.x; ba[o + 13] = p.y; ba[o + 14] = p.z; ba[o + 15] = 1;
      bca[nb * 4] = b.rect[p.rot > 3.14 ? 2 : 0]; bca[nb * 4 + 1] = b.rect[1]; bca[nb * 4 + 2] = b.rect[p.rot > 3.14 ? 0 : 2]; bca[nb * 4 + 3] = b.rect[3];
      nb++;
    }
  }
  FLORA.bill.count = nb; FLORA.nBill = nb;
  FLORA.bill.instanceMatrix.needsUpdate = true; bc.needsUpdate = true;
}
