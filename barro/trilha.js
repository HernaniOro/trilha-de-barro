'use strict';
/* ---------- Trilhas no barro: malha fina que segue o carro ---------- */
// Um quadrado de malha de 20 cm (RUT_N x RUT_N vértices) centrado no carro mostra o relevo da grade de barro
// (barro/grade.js): cada vértice fica na altura do mapa menos rutAt, a mesma conta da física. Dentro dele o terreno
// e a estrada comuns são recortados no shader (RUTU.box, em barro/material.js). Na faixa de fora (RUT_RING vértices)
// a malha desce por baixo do chão comum, que continua desenhado ali, para a emenda não abrir buraco.
const RUT_N = 121, RUT_S = .2, RUT_RING = 8, RUT_SNAP = 5;
const RUT = { mesh: null, ox: 1e9, oz: 1e9, ver: -1, n: 0 };
{
  const n = RUT_N, n2 = n * n;
  RUT.baseH = new Float32Array(n2); RUT.wtab = new Float32Array(n2); RUT.hy = new Float32Array(n2); RUT.low = new Float32Array(n2);
  RUT.pos = new Float32Array(n2 * 3); RUT.nor = new Float32Array(n2 * 3); RUT.col = new Float32Array(n2 * 3);
  RUT.mixw = new Float32Array(n2 * 4); RUT.rutw = new Float32Array(n2 * 2);
  RUT.tmp = new Float32Array(n2 * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const e = Math.min(i, j, n - 1 - i, n - 1 - j);
    RUT.low[j * n + i] = e >= RUT_RING ? 0 : .03 + .12 * (1 - e / RUT_RING);
    RUT.nor[(j * n + i) * 3 + 1] = 1;
  }
  const ind = new Uint32Array((n - 1) * (n - 1) * 6); let p = 0;
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    ind[p++] = a; ind[p++] = c; ind[p++] = b; ind[p++] = b; ind[p++] = c; ind[p++] = d;
  }
  const g = new THREE.BufferGeometry();
  for (const [name, arr, sz] of [['position', RUT.pos, 3], ['normal', RUT.nor, 3], ['color', RUT.col, 3], ['mixw', RUT.mixw, 4], ['rutw', RUT.rutw, 2]]) {
    const a = new THREE.BufferAttribute(arr, sz); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a);
  }
  g.setIndex(new THREE.BufferAttribute(ind, 1));
  RUT.mesh = new THREE.Mesh(g, makeGroundMaterial(null, true));
  RUT.mesh.frustumCulled = false; RUT.mesh.receiveShadow = true; RUT.mesh.visible = false; scene.add(RUT.mesh);
}
const _rc = new THREE.Color();
// dados do mapa de um vértice: altura, lençol d'água, cor e mistura das camadas (o que não muda com as trilhas)
function rutFill(i, j) {
  const k = j * RUT_N + i, x = (RUT.ox + i) * RUT_S, z = (RUT.oz + j) * RUT_S;
  sample(x, z);
  RUT.baseH[k] = S.h; RUT.wtab[k] = mudPan(S.mud, S.bog) > .05 ? mudWater(S.mud, S.bog) : 9;
  surfColor(x, z, _rc); RUT.col[k * 3] = _rc.r; RUT.col[k * 3 + 1] = _rc.g; RUT.col[k * 3 + 2] = _rc.b;
  groundMix(x, z, RUT.mixw, k * 4);
  RUT.pos[k * 3] = x; RUT.pos[k * 3 + 2] = z;
}
function rutShift(arr, sz, di, dj) {
  const n = RUT_N, t = RUT.tmp.subarray(0, n * n * sz); t.set(arr);
  const i0 = Math.max(0, -di), i1 = Math.min(n, n - di);
  for (let j = Math.max(0, -dj); j < Math.min(n, n - dj); j++) arr.set(t.subarray(((j + dj) * n + i0 + di) * sz, ((j + dj) * n + i1 + di) * sz), (j * n + i0) * sz);
}
// alturas e normais dos vértices de [i0, i1] x [j0, j1], lidas da grade de barro
function rutRefresh(i0, i1, j0, j1) {
  const n = RUT_N, hy = RUT.hy, pos = RUT.pos, rw = RUT.rutw;
  i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(n - 1, i1); j1 = Math.min(n - 1, j1);
  for (let j = j0; j <= j1; j++) for (let i = i0, k = j * n + i0; i <= i1; i++, k++) {
    const x = pos[k * 3], z = pos[k * 3 + 2], dep = rutAt(x, z), wd = dep - RUT.wtab[k];
    // onde a trilha passa do lençol d'água, o vértice fica no nível da água; rutw.y leva a profundidade com sinal
    // (negativa no seco) para a margem da água ser traçada no shader, entre os vértices, e não em degraus
    hy[k] = RUT.baseH[k] - (wd > 0 ? RUT.wtab[k] : dep);
    pos[k * 3 + 1] = hy[k] - RUT.low[k];
    rw[k * 2] = Math.min(1, Math.abs(dep) / .06) * .7 + slickAt(x, z) * .3; rw[k * 2 + 1] = clamp(wd / .05, -2, 1);
  }
  const nor = RUT.nor;
  for (let j = Math.max(1, j0 - 1); j <= Math.min(n - 2, j1 + 1); j++) for (let i = Math.max(1, i0 - 1), k = j * n + i; i <= Math.min(n - 2, i1 + 1); i++, k++) {
    const hx = hy[k - 1] - hy[k + 1], hz = hy[k - n] - hy[k + n], l = 1 / Math.hypot(hx, 2 * RUT_S, hz);
    nor[k * 3] = hx * l; nor[k * 3 + 1] = 2 * RUT_S * l; nor[k * 3 + 2] = hz * l;
  }
  const a = RUT.mesh.geometry.attributes; a.position.needsUpdate = true; a.normal.needsUpdate = true; a.rutw.needsUpdate = true;
}
// chamado a cada quadro com o ponto que a malha segue; anda em passos de 1 m, alinhada à mesma rede de 20 cm
function rutUpdate(cx, cz) {
  const n = RUT_N, h = (n - 1) / 2;
  const ox = Math.round(cx / (RUT_S * RUT_SNAP)) * RUT_SNAP - h, oz = Math.round(cz / (RUT_S * RUT_SNAP)) * RUT_SNAP - h;
  const di = ox - RUT.ox, dj = oz - RUT.oz;
  let all = RUT.map !== MAP.id || RUT.n !== world.id;
  const dirty = RUT.ver !== MUD.ver;
  if (di || dj || all) {
    RUT.map = MAP.id; RUT.n = world.id;
    if (all || Math.abs(di) >= n || Math.abs(dj) >= n) {
      RUT.ox = ox; RUT.oz = oz; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) rutFill(i, j);
      rutRefresh(0, n - 1, 0, n - 1);
    } else {
      // a malha andou: o que continua dentro dela só muda de lugar nos vetores; só as faixas novas são lidas do mapa e da grade
      for (const [arr, sz] of [[RUT.baseH, 1], [RUT.wtab, 1], [RUT.hy, 1], [RUT.pos, 3], [RUT.nor, 3], [RUT.col, 3], [RUT.mixw, 4], [RUT.rutw, 2]]) rutShift(arr, sz, di, dj);
      RUT.ox = ox; RUT.oz = oz;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (i + di < 0 || i + di >= n || j + dj < 0 || j + dj >= n) rutFill(i, j);
      if (di) rutRefresh(di > 0 ? n - 1 - di : 0, di > 0 ? n - 1 : -di, 0, n - 1);
      if (dj) rutRefresh(0, n - 1, dj > 0 ? n - 1 - dj : 0, dj > 0 ? n - 1 : -dj);
      // a faixa que desce por baixo do chão comum é da borda da malha, não do lugar
      for (let k = 0; k < n * n; k++) RUT.pos[k * 3 + 1] = RUT.hy[k] - RUT.low[k];
    }
    const a = RUT.mesh.geometry.attributes; a.color.needsUpdate = true; a.mixw.needsUpdate = true;
    RUTU.box.value.set((ox + h) * RUT_S, (oz + h) * RUT_S, (h - RUT_RING) * RUT_S, 1);
    RUT.mesh.visible = true;
  }
  if (dirty && !all) rutRefresh(Math.floor(MUD.x0 / RUT_S) - ox, Math.ceil(MUD.x1 / RUT_S) - ox, Math.floor(MUD.z0 / RUT_S) - oz, Math.ceil(MUD.z1 / RUT_S) - oz);
  RUT.ver = MUD.ver; MUD.x0 = MUD.z0 = 1e9; MUD.x1 = MUD.z1 = -1e9;
}
