'use strict';
/* ---------- Gerador de espécies ----------
   Cada espécie vira algumas geometrias (variantes) montadas em código: troncos em tubos e folhagem em cartões do atlas.
   Todas têm os mesmos atributos (position, normal, uv, color, aWind) para caberem em um único BatchedMesh. */
const _lc = new THREE.Color();
const lin = hex => { _lc.setHex(hex, THREE.SRGBColorSpace); return [_lc.r, _lc.g, _lc.b]; };
const jit = (c, R, a) => { const k = 1 + (R() - .5) * 2 * a; return [c[0] * k, c[1] * k * (1 + (R() - .5) * a * .5), c[2] * k]; };
function seeded(sd) { let s = sd >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// folhas de verdade deixam a luz passar: o albedo dos cartões sobe para a copa não ficar preta na sombra
const FOLIAGE_GAIN = 1.45;
class GB {
  constructor() { this.P = []; this.N = []; this.UV = []; this.C = []; this.F = []; this.I = []; }
  vert(x, y, z, nx, ny, nz, u, v, c, fl) {
    this.P.push(x, y, z); this.N.push(nx, ny, nz); this.UV.push(u, v); this.C.push(c[0], c[1], c[2]); this.F.push(fl);
    return this.P.length / 3 - 1;
  }
  // tubo cônico ao longo de uma poligonal; as pontas ficam abertas (o tronco entra no chão e a copa cobre o topo)
  tube(pts, rad, seg, col, colTop) {
    const [u0, v0, u1, v1] = ATLAS.cells.solido, u = (u0 + u1) / 2, v = (v0 + v1) / 2, base = this.P.length / 3;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      let rx = tz, ry = 0, rz = -tx; if (Math.hypot(rx, rz) < .05) { rx = 1; rz = 0; }
      const rl = Math.hypot(rx, ry, rz); rx /= rl; rz /= rl;
      const sx = ty * rz - tz * ry, sy = tz * rx - tx * rz, sz = tx * ry - ty * rx;
      const c = colTop ? [lerp(col[0], colTop[0], i / (pts.length - 1)), lerp(col[1], colTop[1], i / (pts.length - 1)), lerp(col[2], colTop[2], i / (pts.length - 1))] : col;
      for (let s = 0; s < seg; s++) {
        const an = s / seg * Math.PI * 2, cx = Math.cos(an), cs = Math.sin(an);
        const nx = rx * cx + sx * cs, ny = ry * cx + sy * cs, nz = rz * cx + sz * cs;
        this.vert(pts[i][0] + nx * rad[i], pts[i][1] + ny * rad[i], pts[i][2] + nz * rad[i], nx, ny, nz, u, v, c, 0);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < seg; s++) {
      const a = base + i * seg + s, b = base + i * seg + (s + 1) % seg, c2 = a + seg, d = b + seg;
      this.I.push(a, c2, b, b, c2, d);
    }
  }
  // cartão: centro, meia-largura (r), meia-altura (up), célula do atlas, cor, normal e quanto treme ao vento
  card(c, r, up, cell, col, n, fl) {
    const [u0, v0, u1, v1] = ATLAS.cells[cell], base = this.P.length / 3;
    col = [col[0] * FOLIAGE_GAIN, col[1] * FOLIAGE_GAIN, col[2] * FOLIAGE_GAIN];
    const corner = (sr, su, u, v) => this.vert(c[0] + r[0] * sr + up[0] * su, c[1] + r[1] * sr + up[1] * su, c[2] + r[2] * sr + up[2] * su, n[0], n[1], n[2], u, v, col, fl);
    corner(-1, -1, u0, v0); corner(1, -1, u1, v0); corner(1, 1, u1, v1); corner(-1, 1, u0, v1);
    this.I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // fronda: faixa que sobe e depois se curva para baixo (palmeiras)
  frond(b, dx, dz, len, wid, rise, droop, cell, col, fl, segs) {
    const [u0, v0, u1, v1] = ATLAS.cells[cell], base = this.P.length / 3, px = -dz, pz = dx;
    col = [col[0] * FOLIAGE_GAIN, col[1] * FOLIAGE_GAIN, col[2] * FOLIAGE_GAIN];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, h = len * t * Math.cos(rise), y = len * t * Math.sin(rise) - droop * len * t * t;
      const cx = b[0] + dx * h, cy = b[1] + y, cz = b[2] + dz * h, w = wid * (1 - .25 * t) * Math.sin(Math.min(1, t * 3 + .15) * 1.5);
      const nl = Math.hypot(.3, .9);
      for (const s of [-1, 1]) this.vert(cx + px * w * s, cy, cz + pz * w * s, dx * .3 / nl, .9 / nl, dz * .3 / nl, s < 0 ? u0 : u1, lerp(v0, v1, t), col, fl * t);
    }
    for (let i = 0; i < segs; i++) { const a = base + i * 2; this.I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  // nuvem de cartões em volta de um centro, com normais para fora (copa macia)
  blob(c, R, n, cell, size, col, rnd, fl, squash) {
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, e = Math.acos(1 - 2 * rnd()), d = Math.cbrt(rnd()) * R;
      const ox = Math.sin(e) * Math.cos(a), oz = Math.sin(e) * Math.sin(a), oy = Math.cos(e) * (squash || .75);
      const p = [c[0] + ox * d, c[1] + oy * d, c[2] + oz * d];
      const ra = rnd() * 6.283, tilt = (rnd() - .5) * 1.6, s = size * (.7 + rnd() * .6);
      const r = [Math.cos(ra) * s, Math.sin(tilt) * s * .5, Math.sin(ra) * s], up = [-Math.sin(ra) * Math.sin(tilt) * s * .6, Math.cos(tilt) * s, Math.cos(ra) * Math.sin(tilt) * s * .6];
      const nl = Math.hypot(ox, oy + .35, oz) || 1;
      this.card(p, r, up, cell, jit(col, rnd, .16), [ox / nl, (oy + .35) / nl, oz / nl], fl);
    }
  }
  geometry(H, farK, bendK) {
    const n = this.P.length / 3, wind = new Float32Array(n * 3);
    let maxR = 0;
    for (let i = 0; i < n; i++) {
      const y = Math.max(0, this.P[i * 3 + 1]) / H;
      wind[i * 3] = H * (bendK || .035) * y * y; wind[i * 3 + 1] = this.F[i]; wind[i * 3 + 2] = farK;
      maxR = Math.max(maxR, Math.hypot(this.P[i * 3], this.P[i * 3 + 2]));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.UV, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('aWind', new THREE.BufferAttribute(wind, 3));
    g.setIndex(this.I);
    g.userData = { H, W: maxR * 2 };
    return g;
  }
}

function straightTrunk(g, H, r0, r1, lean, R, colLow, colHigh, seg) {
  const n = Math.max(3, Math.round(H / 2.2)), pts = [], rad = [], lx = (R() - .5) * lean, lz = (R() - .5) * lean;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([lx * t * t * H, t * H - .3, lz * t * t * H]); rad.push(lerp(r0, r1, Math.pow(t, .8))); }
  g.tube(pts, rad, seg || 8, colLow, colHigh);
  return pts;
}

/* ---- espécies: cada função devolve a geometria da variante k ---- */
function araucaria(k) {
  const R = seeded(1000 + k * 77), g = new GB(), H = [15, 17.5, 20, 23, 26][k], cs = [.6, .52, .66, .56, .62][k];
  const bark = lin(0x4b3a2e), barkTop = lin(0x5d4a39), leaf = lin(0x3f6b3a);
  const pts = straightTrunk(g, H * .96, .34 + H * .008, .06, .015, R, bark, barkTop, 9);
  const wh = 5 + (k % 3);
  for (let w = 0; w < wh; w++) {
    const t = w / (wh - 1), y = lerp(H * cs, H * .93, t), nb = 6 + (w % 2), len = (1 - t * .55) * (H * .15 + 1.6) + R() * .5;
    for (let b = 0; b < nb; b++) {
      const a = (b / nb + w * .13 + (R() - .5) * .08) * 6.283, dx = Math.cos(a), dz = Math.sin(a);
      const up = .25 + t * .25 + R() * .15, bp = [];
      for (let i = 0; i < 5; i++) { const q = i / 4; bp.push([dx * len * q, y + len * (q * q * up * 1.6 + q * .1), dz * len * q]); }
      g.tube(bp, [.1, .085, .065, .05, .035], 5, bark);
      for (const q of [.55, .78, 1]) {
        const ci = Math.min(4, Math.round(q * 4)), p = bp[ci], sz = 1.0 + (1 - t) * .5 + q * .35;
        const nrm = [dx * .5, .8, dz * .5], c1 = jit(leaf, R, .12);
        g.card([p[0], p[1] + sz * .15, p[2]], [dx * sz, 0, dz * sz], [0, sz * .55, 0], 'araucaria', c1, nrm, .9);
        g.card([p[0], p[1] + sz * .1, p[2]], [dx * sz, 0, dz * sz], [-dz * sz * .8, 0, dx * sz * .8], 'araucaria', c1, [0, 1, 0], .9);
      }
    }
  }
  const top = pts[pts.length - 1];
  g.blob([top[0], top[1] - .4, top[2]], 1.3, 6, 'araucaria', 1.1, leaf, R, .9, .9);
  return g.geometry(H, 1, .03);
}

function eucalipto(k) {
  const R = seeded(2000 + k * 53), g = new GB(), H = [20, 24, 27, 30][k];
  const pts = straightTrunk(g, H, .3 + k * .02, .05, .012, R, lin(0x4c4132), lin(0x9a907a), 7);
  const leaf = lin(0x667f5c), nb = 7 + k;
  for (let b = 0; b < nb; b++) {
    const t = b / nb, y = H * (.5 + t * .43), a = R() * 6.283, len = (H * .13) * (1 - t * .5) + 1.2, dx = Math.cos(a), dz = Math.sin(a), up = .5 + R() * .4;
    const bp = [[0, y, 0], [dx * len * .5, y + len * up * .45, dz * len * .5], [dx * len, y + len * up * .9, dz * len]];
    g.tube(bp, [.07, .05, .03], 5, lin(0x7d7260));
    const tip = bp[2], sz = 1.5 + R() * .5, hang = sz * 1.05;
    for (let j = 0; j < 3; j++) {
      const ra = R() * 3.14, cx = Math.cos(ra), sx = Math.sin(ra);
      g.card([tip[0], tip[1] - hang * .55, tip[2]], [cx * sz, 0, sx * sz], [0, hang, 0], 'eucalipto', jit(leaf, R, .14), [cx * .3, .7, sx * .3], 1);
    }
  }
  return g.geometry(H, 1, .045);
}

function pinus(k) {
  const R = seeded(3000 + k * 31), g = new GB(), H = [14, 17, 20, 23][k];
  const bark = lin(0x4d3a2c);
  straightTrunk(g, H, .27 + k * .01, .035, .02, R, bark, lin(0x6d513a), 7);
  const leaf = lin(0x2f5b30), wh = Math.round(H / 1.25);
  for (let w = 0; w < wh; w++) {
    const t = w / (wh - 1), y = lerp(H * .22, H * .97, t), len = (1 - t * .85) * H * .2 + .6, nb = 5;
    for (let b = 0; b < nb; b++) {
      const a = (b / nb + w * .21 + R() * .06) * 6.283, dx = Math.cos(a), dz = Math.sin(a), droop = -.12 + t * .35;
      const c = [dx * len * .5, y + len * droop * .25, dz * len * .5], hl = len * .5, wd = len * .34 + .25;
      for (const tl of [.45, -.45]) {
        const px = -dz, pz = dx, rx = px * Math.cos(tl) * wd, rz = pz * Math.cos(tl) * wd, ry = Math.sin(tl) * wd;
        g.card(c, [rx, ry, rz], [dx * hl, len * droop * .5, dz * hl], 'pinus', jit(leaf, R, .12), [dx * .3, .85, dz * .3], .7);
      }
    }
  }
  return g.geometry(H, 1, .035);
}

function palmeira(k, jeriva) {
  const R = seeded((jeriva ? 5000 : 4000) + k * 19), g = new GB();
  const H = jeriva ? [9, 11, 12.5, 14][k] : [2.2, 3, 3.8, 4.6][k];
  const r0 = jeriva ? .2 : .27, r1 = jeriva ? .15 : .24, n = 4, pts = [], rad = [], lean = (R() - .5) * (jeriva ? .8 : .5);
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([lean * t * t, t * H - .2, 0]); rad.push(lerp(r0, r1, t) * (i === 0 ? 1.25 : 1)); }
  g.tube(pts, rad, 8, jeriva ? lin(0x7a7164) : lin(0x4d3d2d), jeriva ? lin(0x8c8374) : lin(0x6a5640));
  const top = pts[n], nf = jeriva ? 14 : 16, leaf = jeriva ? lin(0x4b7a3a) : lin(0x7f9f8a);
  for (let f = 0; f < nf; f++) {
    const a = (f / nf + R() * .04) * 6.283, up = f % 2 ? .75 : .4, len = jeriva ? 4.2 + R() * 1.2 : 2.6 + R() * .7;
    g.frond([top[0], top[1] - .1, top[2]], Math.cos(a), Math.sin(a), len, jeriva ? .85 : .65, up, jeriva ? .55 : .75, 'palmeira', jit(leaf, R, .1), 1, 5);
  }
  for (let f = 0; f < 3; f++) { const a = R() * 6.283; g.frond([top[0], top[1], top[2]], Math.cos(a) * .2, Math.sin(a) * .2, jeriva ? 2.8 : 1.6, .5, 1.3, .1, 'palmeira', leaf, .6, 3); }
  return g.geometry(H + 2.5, .8, .03);
}
const jeriva = k => palmeira(k, true);

function folhosa(k) {
  const R = seeded(6000 + k * 41), g = new GB(), H = [7.5, 9, 10.5, 12, 14][k];
  const bark = lin(0x57493c), leaf = lin([0x4f7d37, 0x56803a, 0x477434, 0x5c8540, 0x4b7a3a][k]);
  const trunkH = H * (.32 + R() * .12), pts = [];
  for (let i = 0; i <= 3; i++) pts.push([0, i / 3 * trunkH - .2, 0]);
  g.tube(pts, [.38, .3, .26, .22], 8, bark);
  const nl = 3 + (k % 3), spread = H * (.3 + R() * .1);
  for (let l = 0; l < nl; l++) {
    const a = (l / nl + R() * .15) * 6.283, dx = Math.cos(a), dz = Math.sin(a), top = H * (.72 + R() * .2);
    const lp = [[0, trunkH - .3, 0], [dx * spread * .35, lerp(trunkH, top, .5), dz * spread * .35], [dx * spread * .75, top, dz * spread * .75]];
    g.tube(lp, [.2, .14, .09], 6, bark);
    g.blob([lp[2][0], lp[2][1] + 1.0, lp[2][2]], H * .21, 26, 'folhosa', 1.15 + H * .012, leaf, R, 1, .8);
  }
  g.blob([0, H * .72, 0], H * .22, 22, 'folhosa', 1.2 + H * .012, leaf, R, 1, .75);
  return g.geometry(H * 1.1, 1, .03);
}

function marica(k) {
  const R = seeded(7000 + k * 13), g = new GB(), H = [3, 3.8, 4.4, 5][k], leaf = lin(0x86ad5c), bark = lin(0x5b4a38);
  const ns = 3 + (k % 3);
  for (let s = 0; s < ns; s++) {
    const a = (s / ns + R() * .1) * 6.283, dx = Math.cos(a), dz = Math.sin(a), h = H * (.7 + R() * .3), out = H * .28;
    const pts = [[dx * .12, -.1, dz * .12], [dx * out * .3, h * .45, dz * out * .3], [dx * out * .8, h * .85, dz * out * .8], [dx * out, h, dz * out]];
    g.tube(pts, [.07, .05, .035, .025], 5, bark);
    g.blob([dx * out, h - .2, dz * out], 1.3, 11, 'marica', 1.05, leaf, R, 1, .7);
  }
  return g.geometry(H, .6, .06);
}

function chirca(k) {
  const R = seeded(8000 + k * 17), g = new GB(), H = [1.4, 1.7, 2, 2.3][k], leaf = lin(0x7f8c5a), bark = lin(0x6a5a40);
  const ns = 9 + k * 2;
  for (let s = 0; s < ns; s++) {
    const a = R() * 6.283, dx = Math.cos(a), dz = Math.sin(a), h = H * (.65 + R() * .35), lean = .12 + R() * .22;
    const pts = [[dx * .05, 0, dz * .05], [dx * lean * h * .5, h * .55, dz * lean * h * .5], [dx * lean * h, h, dz * lean * h]];
    g.tube(pts, [.02, .015, .008], 4, bark);
    const t = pts[2], sz = .38 + R() * .22;
    for (let j = 0; j < 2; j++) { const ra = R() * 3.14; g.card([t[0], t[1] - sz * .45, t[2]], [Math.cos(ra) * sz, 0, Math.sin(ra) * sz], [0, sz * 1.05, 0], 'chirca', jit(leaf, R, .15), [dx * .3, .8, dz * .3], 1); }
  }
  return g.geometry(H, .35, .07);
}

function gravata(k) {
  const R = seeded(9000 + k * 23), g = new GB(), H = [.65, .8, .95, 1.1][k], leaf = lin(0x547536);
  const nb = 11 + k * 2;
  for (let b = 0; b < nb; b++) {
    const a = (b / nb + R() * .05) * 6.283, dx = Math.cos(a), dz = Math.sin(a), tilt = .85 + R() * .45 + (b % 2 ? .3 : 0), len = H * (.8 + R() * .5), wd = .09 + R() * .05;
    const ax = [dx * Math.sin(tilt), Math.cos(tilt), dz * Math.sin(tilt)];
    g.card([ax[0] * len * .5, ax[1] * len * .5, ax[2] * len * .5], [-dz * wd, 0, dx * wd], [ax[0] * len * .5, ax[1] * len * .5, ax[2] * len * .5], 'gravata', jit(leaf, R, .18), [dx * .5, .8, dz * .5], .6);
  }
  return g.geometry(H * 1.2, .3, .15);
}

function taquara(k) {
  const R = seeded(10000 + k * 29), g = new GB(), H = [4, 5, 6, 7][k], leaf = lin(0x8ea04c), stem = lin(0x8a8a3c);
  const nc = 14 + k * 2;
  for (let c = 0; c < nc; c++) {
    const a = R() * 6.283, d = Math.sqrt(R()) * .9, dx = Math.cos(a), dz = Math.sin(a), h = H * (.7 + R() * .3), lean = .1 + R() * .22;
    const pts = [[dx * d, -.1, dz * d], [dx * (d + lean * h * .4), h * .5, dz * (d + lean * h * .4)], [dx * (d + lean * h), h, dz * (d + lean * h)]];
    g.tube(pts, [.025, .018, .008], 4, stem);
    for (const q of [.6, .78, .95]) {
      const p = [lerp(pts[0][0], pts[2][0], q), h * q, lerp(pts[0][2], pts[2][2], q)], sz = .7 + R() * .4, ra = R() * 3.14;
      g.card([p[0], p[1] - sz * .3, p[2]], [Math.cos(ra) * sz, 0, Math.sin(ra) * sz], [0, sz * .9, 0], 'taquara', jit(leaf, R, .14), [dx * .4, .75, dz * .4], 1);
    }
  }
  return g.geometry(H, .6, .06);
}

// r: raio do tronco (m) para colisão e guincho; bill: ganha cartão de longe; n: número de variantes
const SPECIES = [
  { id: 'araucaria', nome: 'araucária', n: 5, make: araucaria, r: .5, tree: true },
  { id: 'eucalipto', nome: 'eucalipto', n: 4, make: eucalipto, r: .3, tree: true },
  { id: 'pinus', nome: 'pinus', n: 4, make: pinus, r: .27, tree: true },
  { id: 'butia', nome: 'butiá', n: 4, make: palmeira, r: .27, tree: true },
  { id: 'jeriva', nome: 'jerivá', n: 4, make: jeriva, r: .2, tree: true },
  { id: 'folhosa', nome: 'folhosa', n: 5, make: folhosa, r: .36, tree: true },
  { id: 'marica', nome: 'maricá', n: 4, make: marica, r: 0, tree: false },
  { id: 'chirca', nome: 'chirca', n: 4, make: chirca, r: 0, tree: false },
  { id: 'gravata', nome: 'gravatá', n: 4, make: gravata, r: 0, tree: false },
  { id: 'taquara', nome: 'taquara', n: 4, make: taquara, r: 0, tree: false }
];
