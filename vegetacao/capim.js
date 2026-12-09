'use strict';
/* ---------- Capim em tufos que seguem o jogador ----------
   O mundo é dividido em células de 4 m; um conjunto fixo de instâncias cobre as células em volta da câmera e cada
   célula tem seus tufos sorteados pelo hash da própria posição (sempre os mesmos). Ao cruzar uma célula, só a fileira
   que entrou é recalculada. Dois capins do campo gaúcho: annoni (touceira larga, dourada) e caninha (alto e ereto). */
const GR = { cell: 4, W: 0, K: [0, 0], meshes: [], slot: null, cx: 1e9, cz: 1e9, R: 0 };

function tuftGeometry(cell, w, h, cards) {
  const g = new GB(), [u0, v0, u1, v1] = ATLAS.cells[cell];
  for (let i = 0; i < cards; i++) {
    const a = i / cards * Math.PI, dx = Math.cos(a) * w, dz = Math.sin(a) * w, base = g.P.length / 3;
    for (const [s, hy] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      const k = hy ? 1 : .5; // pé escurecido: sombra própria do tufo
      g.vert(dx * s, hy * h, dz * s, 0, 1, 0, s < 0 ? u0 : u1, hy ? v1 : v0, [k, k, k], hy);
    }
    g.I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return g.geometry(h, 1, .22);
}

function grassRebuild() {
  if (!FLORA.geo || typeof MAP === 'undefined') return;
  for (const m of GR.meshes) { world.remove(m); m.dispose(); }
  GR.meshes.length = 0;
  const q = quality(), R = q.tuftFar;
  GR.R = R; GR.W = Math.ceil(2 * R / GR.cell) + 1;
  const total = q.tufts * MAP.tuft, cells = Math.PI / 4 * GR.W * GR.W;
  GR.K = [Math.max(1, Math.round(total * .55 / cells)), Math.max(1, Math.round(total * .45 / cells))];
  const defs = [['annoni', .5, .9, 3], ['caninha', .32, 1.2, 3]];
  defs.forEach(([cell, w, h, cards], t) => {
    const m = new THREE.InstancedMesh(tuftGeometry(cell, w, h, cards), VEG.grass, GR.W * GR.W * GR.K[t]);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.receiveShadow = true; m.frustumCulled = false;
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.count * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    GR.meshes.push(m); world.add(m);
  });
  GR.slot = new Int32Array(GR.W * GR.W * 2).fill(-2147483648); GR.cx = GR.cz = 1e9;
  grassUpdate(true);
}

const _gm = new THREE.Matrix4(), _gq = new THREE.Quaternion(), _gp = new V3(), _gs = new V3(), _gc = new THREE.Color(), _gy = new V3(0, 1, 0);
function fillCell(cx, cz, slot) {
  const { cell, W } = GR, wet = MAP.mud || 0;
  const xm = cx * cell, zm = cz * cell;
  // mancha de annoni (dourado) ou caninha (verde azulado), ralo onde é barro
  const patch = fbm(xm * .012 + 5, zm * .012 - 2, 2), pA = sstep(-.45, .35, patch), pC = 1 - pA * .75;
  [pA, pC].forEach((prob, t) => {
    const mesh = GR.meshes[t], K = GR.K[t], base = slot * K;
    for (let j = 0; j < K; j++) {
      const i = base + j, h1 = hash(cx * 97 + j * 13 + t * 5, cz * 31 + j), h2 = hash(cx * 17 - j * 7, cz * 53 + j * 3 + t), h3 = hash(cx * 5 + j * 41, cz * 11 - j * 9 + t * 3);
      const x = xm + h1 * cell, z = zm + h2 * cell;
      let ok = h3 < prob * (1 - wet * .55) && Math.abs(x) < HALF - 4 && Math.abs(z) < HALF - 4;
      if (ok) { sample(x, z); ok = !(S.d < RW * 1.12 || S.pud >= 0 || S.bog > .25 || onTrail(x, z, 7)); }
      if (!ok) { _gm.makeScale(0, 0, 0); mesh.setMatrixAt(i, _gm); continue; }
      const tall = hash(cx + j, cz * 3 + t) < .22, sc = t === 0 ? (tall ? 1.0 + h3 * .7 : .55 + h3 * .8) : .7 + h1 * .5 * (tall ? 1.3 : 1);
      _gp.set(x, S.h - .03, z); _gq.setFromAxisAngle(_gy, h2 * 6.283); _gs.set(sc * 1.15, sc * (.75 + h1 * .5), sc * 1.15);
      _gm.compose(_gp, _gq, _gs); mesh.setMatrixAt(i, _gm);
      if (t === 0) _gc.setHSL(.12 + h1 * .06, .3 + h2 * .25, (wet ? .36 : .5) + h3 * .22, THREE.SRGBColorSpace);
      else _gc.setHSL(.22 + h1 * .08, .22 + h2 * .2, (wet ? .32 : .42) + h3 * .2, THREE.SRGBColorSpace);
      mesh.setColorAt(i, _gc);
    }
  });
}

function grassUpdate(force) {
  if (!GR.meshes.length) return;
  const { cell, W } = GR, ccx = Math.floor(camera.position.x / cell), ccz = Math.floor(camera.position.z / cell);
  if (!force && ccx === GR.cx && ccz === GR.cz) return;
  GR.cx = ccx; GR.cz = ccz;
  const x0 = ccx - (W >> 1), z0 = ccz - (W >> 1);
  let changed = false;
  for (let sx = 0; sx < W; sx++) for (let sz = 0; sz < W; sz++) {
    const cx = x0 + (((sx - x0) % W) + W) % W, cz = z0 + (((sz - z0) % W) + W) % W, slot = sz * W + sx;
    if (GR.slot[slot * 2] === cx && GR.slot[slot * 2 + 1] === cz) continue;
    GR.slot[slot * 2] = cx; GR.slot[slot * 2 + 1] = cz; fillCell(cx, cz, slot); changed = true;
  }
  if (changed) for (const m of GR.meshes) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
}
