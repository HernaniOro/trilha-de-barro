'use strict';
/* ---------- Mundo (grade de 1 m) ---------- */
let HALF = 450, CELL = 1, RW = 4.6; const N = 901;
const MAPDEFS = {
  serra: { id: 'serra', name: 'Trilha da Serra', half: 450, cell: 1, seed: 20260916, amp: 34, freq: .0042, ridge: 0, nc: 26, smooth: 22, span: 720,
    road: (i, t) => 235 + 45 * Math.sin(3 * t + .5) + 22 * Math.sin(5 * t + 1.3) + (hash(i, 3) - .5) * 36,
    pl: [5, 8], pw: [2.3, 1.8], ps: [55, 80], dens: 1, tuft: 1, fog: [0.78, 0.83, 0.84], fogD: .0019 },
  vale: { id: 'vale', name: 'Travessia do Vale', half: 1350, cell: 3, seed: 7731, amp: 62, freq: .0017, ridge: 28, nc: 56, smooth: 36, span: 2350,
    road: (i, t) => 790 + 150 * Math.sin(2 * t + .3) + 80 * Math.sin(5 * t + 1) + 35 * Math.sin(9 * t + 2) + (hash(i, 5) - .5) * 60,
    pl: [5, 11], pw: [2.4, 2.4], ps: [45, 85], dens: 1.9, tuft: 1.3, fog: [0.74, 0.80, 0.84], fogD: .0016 },
  morro: { id: 'morro', name: 'Morro do Desafio', half: 450, cell: 1, seed: 9091, amp: 4, freq: .004, ridge: 0, nc: 64, smooth: 8, span: 800, rw: 5.5,
    ramps: [[-205, .45, 54, 104], [0, .58, 54, 98], [205, .82, 54, 92]], rz0: 150, rocky: .5,
    road: (i, t) => { const A = 300, B = 80; return A * B / Math.hypot(B * Math.cos(t), A * Math.sin(t)); },
    pl: [5, 7], pw: [2.4, 1.6], ps: [90, 120], pudSlope: .3, dens: .45, tuft: .9, mud: .12, fog: [0.78, 0.82, 0.84], fogD: .0018 },
  gigante: { id: 'gigante', name: 'Morro Gigante', half: 630, cell: 1.4, seed: 5150, amp: 8, freq: .004, ridge: 0, nc: 64, smooth: 8, span: 1300, rw: 5.5, edge0: .96, rocky: .5,
    stair: { cx: 0, w: 130, z0: 110, flat: 16, stages: [[.40, 46], [.50, 46], [.58, 46], [.66, 46], [.74, 46], [.84, 46], [.94, 46], [1.05, 46]] },
    road: (i, t) => { const A = 300, B = 70; return A * B / Math.hypot(B * Math.cos(t), A * Math.sin(t)); },
    pl: [5, 7], pw: [2.4, 1.6], ps: [90, 120], pudSlope: .3, dens: .5, tuft: .9, mud: .15, fog: [0.76, 0.80, 0.84], fogD: .002 },
  atoleiro: { id: 'atoleiro', name: 'Atoleiro', half: 450, cell: 1, seed: 4242, amp: 46, freq: .0062, ridge: 14, nc: 34, smooth: 16, span: 720, rw: 2.9,
    road: (i, t) => 215 + 48 * Math.sin(3 * t + 1.1) + 26 * Math.sin(7 * t + .4) + (hash(i, 9) - .5) * 40,
    pl: [5, 8], pw: [2.2, 1.4], ps: [18, 24], pudDeep: 1.9, pudSlope: .75, dens: 2.6, tuft: 1.1, forest: -.75, mud: .9, bog: 1, bogK: .55, roadBog: true,
    roadTrees: 420, fog: [0.66, 0.70, 0.66], fogD: .0055, mist: 1 }
};
let trees = [], mistParts = [], checkpoints = [], cpNow = 0, cpBest = 0;
let MAP = MAPDEFS.serra;
const base = new Float32Array(N * N), hf = new Float32Array(N * N), gd = new Float32Array(N * N).fill(99);
const glat = new Float32Array(N * N), gs = new Float32Array(N * N), gry = new Float32Array(N * N);
let NS, DS, L, PX, PZ, TX, TZ, RY, puddles = [], pIdx;

function baseHeight(x, z) {
  let h = fbm(x * MAP.freq + 10, z * MAP.freq - 5, 5) * MAP.amp + fbm(x * .016, z * .016, 3) * 4.5;
  if (MAP.ridge) h += Math.abs(fbm(x * .0035 + 40, z * .0035, 3)) * MAP.ridge;
  const r = Math.hypot(x, z);
  if (MAP.hill) {
    const H = MAP.hill;
    h += Math.max(0, H[0] - r) * H[1] + Math.max(0, H[2] - r) * H[3];
  }
  if (MAP.ramps) {
    const dz = z - MAP.rz0;
    if (dz > -12) for (const R2 of MAP.ramps) {
      const dx = x - R2[0], a2 = Math.abs(dx);
      if (a2 > R2[3] * .8) continue;
      const climb = Math.min(R2[2], Math.max(0, dz) * R2[1] * sstep(0, 14, dz));
      if (climb > 0) h += climb * (1 - sstep(R2[3] * .5, R2[3] * .74, a2));
      if (a2 < 9 && dz > -8) {
        const face = sstep(-6, 4, dz) * (1 - sstep(R2[2] / R2[1] + 2, R2[2] / R2[1] + 12, dz));
        // canal da trilha, com banquetas dos lados
        h -= face * .85 * (1 - sstep(3.4, 6.2, a2));
        h += face * .38 * Math.exp(-((a2 - 5.4) * (a2 - 5.4)) / 1.6);
        // sulcos de erosão e degraus
        const rutM = face * (1 - sstep(2.6, 4.2, a2));
        h -= rutM * .2 * Math.exp(-((a2 - 1.05) * (a2 - 1.05)) / .5) * (.6 + .4 * Math.sin(z * .33 + R2[0]));
        h += rutM * (vnoise(x * .55 + 12, z * .42) * .13 + vnoise(x * .2, z * .16 + 5) * .1);
      }
    }
  }
  const e0 = MAP.edge0 || .8;
  if (MAP.stair) {
    const S = MAP.stair, dz = z - S.z0, dx = x - S.cx, a2 = Math.abs(dx);
    if (dz > -14 && a2 < S.w * .8) {
      h += stairH(Math.max(0, dz)) * sstep(0, 12, dz + 12) * (1 - sstep(S.w * .5, S.w * .74, a2));
      if (a2 < 9 && dz > -8) {
        const face = sstep(-6, 4, dz);
        h -= face * .85 * (1 - sstep(3.4, 6.2, a2));
        h += face * .38 * Math.exp(-((a2 - 5.4) * (a2 - 5.4)) / 1.6);
        const rutM = face * (1 - sstep(2.6, 4.2, a2));
        h -= rutM * .2 * Math.exp(-((a2 - 1.05) * (a2 - 1.05)) / .5) * (.6 + .4 * Math.sin(z * .33));
        h += rutM * (vnoise(x * .55 + 12, z * .42) * .13 + vnoise(x * .2, z * .16 + 5) * .1);
      }
    }
  }
  return h + sstep(HALF * e0, HALF * (e0 + .18), r) * 50 + sstep(HALF * (e0 + .15), HALF * 1.4, r) * 40;
}
function roadYAt(s) {
  s = ((s % L) + L) % L; const f = s / DS, i = Math.floor(f) % NS, t = f - Math.floor(f);
  return lerp(RY[i], RY[(i + 1) % NS], t);
}

const RI = { det: 0, mud: 0, pud: -1 };
function roadInfo(s, lat) {
  const a = Math.abs(lat); let det = 0, mud = 0; RI.pud = -1;
  if (a < 6.5) {
    const surf = 1 - sstep(RW * .83, RW * 1.13, a);
    const rn = vnoise(s * .05, 7.7);
    const rut = Math.exp(-((a - RW * .19) * (a - RW * .19)) / (.04 * RW / 4.6));
    let d = -rut * (.06 + .05 * (rn * .5 + .5));
    d += vnoise(s * .45, lat * .5 + 20) * .035 + vnoise(s * .09, lat * .15 + 40) * .07;
    const ph = vnoise(s * .25 + 90, lat * .55); if (ph > .42) d -= (ph - .42) * .55;
    if (MAP.rocky) {
      d += vnoise(s * .55 + 31, lat * .6) * .085 * MAP.rocky;
      const st2 = vnoise(s * .22 + 61, lat * .25);
      if (st2 > .35) d -= (st2 - .35) * .55 * MAP.rocky;
    }
    d -= a * a * .004 * (4.6 / RW);
    det = d * surf + Math.exp(-((a - RW * 1.02) * (a - RW * 1.02)) / (.35 * RW / 4.6)) * .16;
    const st = sstep(.05, .5, vnoise(s * .012, 3.3));
    mud = st * surf * (.35 + .65 * rut);
  }
  const k = s | 0, pi = pIdx[k < 0 ? 0 : k >= pIdx.length ? pIdx.length - 1 : k];
  if (pi >= 0) {
    const p = puddles[pi]; let ds = s - p.s; if (ds > L / 2) ds -= L; else if (ds < -L / 2) ds += L;
    const e = (ds / p.len) ** 2 + ((lat - p.off) / p.w) ** 2;
    if (e < 2.6) {
      const bowl = 1 - sstep(.15, 1.2, e);
      det = det * (1 - bowl) - .42 * (MAP.pudDeep || 1) * bowl;
      mud = Math.max(mud, 1 - sstep(.9, 2.5, e));
      if (e < 1.5) RI.pud = pi;
    }
  }
  RI.det = det; RI.mud = mud; return RI;
}

const S = { h: 0, d: 99, lat: 0, s: 0, mud: 0, pud: -1, bog: 0 };
function sample(x, z) {
  const gx = clamp((x + HALF) / CELL, 0, N - 1.001), gz = clamp((z + HALF) / CELL, 0, N - 1.001);
  const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j;
  const k00 = j * N + i, k10 = k00 + 1, k01 = k00 + N, k11 = k01 + 1;
  const w00 = (1 - fx) * (1 - fz), w10 = fx * (1 - fz), w01 = (1 - fx) * fz, w11 = fx * fz;
  let h = hf[k00] * w00 + hf[k10] * w10 + hf[k01] * w01 + hf[k11] * w11;
  const d00 = gd[k00], d10 = gd[k10], d01 = gd[k01], d11 = gd[k11];
  const d = d00 * w00 + d10 * w10 + d01 * w01 + d11 * w11;
  S.d = d; S.mud = 0; S.pud = -1;
  if (d < 10) {
    const s0 = gs[k00], s1 = gs[k10], s2 = gs[k01], s3 = gs[k11];
    let lat, s;
    if (Math.max(s0, s1, s2, s3) - Math.min(s0, s1, s2, s3) > L * .5 || Math.max(d00, d10, d01, d11) > 15.9) {
      let k = k00, bw = w00;
      if (w10 > bw) { bw = w10; k = k10; } if (w01 > bw) { bw = w01; k = k01; } if (w11 > bw) { k = k11; }
      lat = glat[k]; s = gs[k];
    } else {
      lat = glat[k00] * w00 + glat[k10] * w10 + glat[k01] * w01 + glat[k11] * w11;
      s = s0 * w00 + s1 * w10 + s2 * w01 + s3 * w11;
    }
    roadInfo(s, lat);
    const f = 1 - sstep(8, 10, d);
    h += RI.det * f; S.mud = RI.mud * f; S.pud = RI.pud; S.lat = lat; S.s = s;
  }
  const off = sstep(5, 9, d);
  if (off > 0) h += vnoise(x * .45, z * .45) * .05 * off;
  if (MAP.mud) {
    let bog = MAP.bog ? sstep(.2, .6, vnoise(x * .022 + 7, z * .022 - 3)) : 0;
    if (MAP.roadBog && d < 10) bog = Math.max(bog, (.45 + .55 * sstep(-.25, .65, vnoise(S.s * .018, 5.5))) * (1 - sstep(6.5, 10, d)));
    S.bog = bog; S.mud = Math.max(S.mud, MAP.mud * (.8 + .2 * vnoise(x * .1, z * .1)), bog);
    h -= bog * .32;
  } else S.bog = 0;
  S.h = h; return S;
}
function gridH(x, z) {
  const gx = clamp((x + HALF) / CELL, 0, N - 1.001), gz = clamp((z + HALF) / CELL, 0, N - 1.001);
  const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, k = j * N + i;
  return lerp(lerp(hf[k], hf[k + 1], fx), lerp(hf[k + N], hf[k + N + 1], fx), fz);
}
const slopeAt = (x, z) => Math.hypot(gridH(x + 1, z) - gridH(x - 1, z), gridH(x, z + 1) - gridH(x, z - 1)) * .5;
function groundNormal(x, z, out) {
  const e = .35;
  const hx = sample(x + e, z).h - sample(x - e, z).h;
  const hz = sample(x, z + e).h - sample(x, z - e).h;
  return out.set(-hx, 2 * e, -hz).normalize();
}

function surfColor(x, z, out) {
  sample(x, z);
  const d = S.d, lat = S.lat, mudv = S.mud, bogv = S.bog;
  const n = fbm(x * .03, z * .03, 3) * .5 + .5, n2 = vnoise(x * .7, z * .7) * .5 + .5;
  const dry = sstep(.1, .6, vnoise(x * .011 + 5, z * .011));
  let r = lerp(.27, .45, n), g = lerp(.39, .49, n), b = lerp(.17, .23, n);
  r = lerp(r, .56, dry * .45); g = lerp(g, .52, dry * .3); b = lerp(b, .30, dry * .35);
  const k = .86 + n2 * .28; r *= k; g *= k; b *= k;
  const se = sstep(.45, .85, slopeAt(x, z));
  r = lerp(r, .52, se); g = lerp(g, .30, se); b = lerp(b, .20, se);
  if (MAP.stair) {
    const S = MAP.stair, dz2 = z - S.z0, a3 = Math.abs(x - S.cx);
    if (dz2 > -8 && a3 < 8) {
      const tm = sstep(-6, 4, dz2) * (1 - sstep(3.4, 6.4, a3));
      if (tm > .01) {
        const rutC = Math.exp(-((a3 - 1.05) * (a3 - 1.05)) / .6);
        r = lerp(r, (.55 + n2 * .1) * (1 - rutC * .22), tm);
        g = lerp(g, (.37 + n2 * .07) * (1 - rutC * .24), tm);
        b = lerp(b, (.25 + n2 * .05) * (1 - rutC * .24), tm);
      }
    }
  }
  if (MAP.ramps) {
    const dz2 = z - MAP.rz0;
    if (dz2 > -8) for (const R2 of MAP.ramps) {
      const a3 = Math.abs(x - R2[0]);
      if (a3 > 8) continue;
      const face2 = sstep(-6, 4, dz2) * (1 - sstep(R2[2] / R2[1] + 2, R2[2] / R2[1] + 12, dz2));
      const tm = face2 * (1 - sstep(3.4, 6.4, a3));
      if (tm > .01) {
        const rutC = Math.exp(-((a3 - 1.05) * (a3 - 1.05)) / .6);
        r = lerp(r, (.55 + n2 * .1) * (1 - rutC * .22), tm);
        g = lerp(g, (.37 + n2 * .07) * (1 - rutC * .24), tm);
        b = lerp(b, (.25 + n2 * .05) * (1 - rutC * .24), tm);
      }
    }
  }
  if (MAP.mud) {
    const mm = clamp(mudv * (.9 + .4 * n), 0, 1) * .96;
    r = lerp(r, .25 + n2 * .06, mm); g = lerp(g, .16 + n2 * .04, mm); b = lerp(b, .10 + n2 * .025, mm);
    r = lerp(r, .125, bogv * .9); g = lerp(g, .08, bogv * .9); b = lerp(b, .05, bogv * .9);
  }
  if (d < 10) {
    const a = Math.abs(lat);
    const roadMask = 1 - sstep(RW * .76, RW * 1.15 + n * 1.3, a);
    const dust = (1 - sstep(5, 9.5, a)) * .45;
    r = lerp(r, .58, dust); g = lerp(g, .43, dust); b = lerp(b, .29, dust);
    let dr = lerp(.55, .70, n2), dg = lerp(.33, .46, n2), db = lerp(.21, .30, n2);
    const rut = Math.exp(-((a - RW * .19) ** 2) / (.05 * RW / 4.6));
    dr *= 1 - rut * .16; dg *= 1 - rut * .2; db *= 1 - rut * .2;
    const stone = sstep(.55, .8, vnoise(x * 2.1, z * 2.1)) * (1 - rut) * .5;
    dr = lerp(dr, .62, stone); dg = lerp(dg, .56, stone); db = lerp(db, .50, stone);
    dr = lerp(dr, .25, mudv); dg = lerp(dg, .145, mudv); db = lerp(db, .09, mudv);
    r = lerp(r, dr, roadMask); g = lerp(g, dg, roadMask); b = lerp(b, db, roadMask);
  }
  out.setRGB(r, g, b, THREE.SRGBColorSpace);
}

function buildWorld() {
  for (let j = 0; j < N; j++) { const z = j * CELL - HALF; for (let i = 0; i < N; i++) base[j * N + i] = baseHeight(i * CELL - HALF, z); }
  const ctrl = [], NC = MAP.nc;
  for (let i = 0; i < NC; i++) {
    const t = i / NC * Math.PI * 2;
    const r = MAP.road(i, t);
    ctrl.push(new V3(Math.cos(t) * r, 0, Math.sin(t) * r));
  }
  const curve = new THREE.CatmullRomCurve3(ctrl, true, 'centripetal');
  L = curve.getLength(); NS = Math.round(L); DS = L / NS;
  const pts = curve.getSpacedPoints(NS);
  PX = new Float32Array(NS); PZ = new Float32Array(NS); TX = new Float32Array(NS); TZ = new Float32Array(NS); RY = new Float32Array(NS);
  for (let i = 0; i < NS; i++) { PX[i] = pts[i].x; PZ[i] = pts[i].z; }
  for (let i = 0; i < NS; i++) {
    const a = (i + NS - 1) % NS, b = (i + 1) % NS;
    let tx = PX[b] - PX[a], tz = PZ[b] - PZ[a]; const l = Math.hypot(tx, tz); TX[i] = tx / l; TZ[i] = tz / l;
    const gi = Math.round((PX[i] + HALF) / CELL), gj = Math.round((PZ[i] + HALF) / CELL); RY[i] = base[gj * N + gi];
  }
  const tmp = new Float32Array(NS), W = MAP.smooth;
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < NS; i++) { let s = 0; for (let k = -W; k <= W; k++) s += RY[(i + k + NS) % NS]; tmp[i] = s / (2 * W + 1); }
    RY.set(tmp);
  }
  const R = 16, RC = Math.ceil(R / CELL);
  for (let k = 0; k < NS; k++) {
    const px = PX[k], pz = PZ[k], sx = -TZ[k], sz = TX[k];
    const ci = Math.round((px + HALF) / CELL), cj = Math.round((pz + HALF) / CELL);
    for (let dj = -RC; dj <= RC; dj++) {
      const j = cj + dj; if (j < 0 || j >= N) continue;
      for (let di = -RC; di <= RC; di++) {
        const i = ci + di; if (i < 0 || i >= N) continue;
        const dx = i * CELL - HALF - px, dz = j * CELL - HALF - pz, d = Math.hypot(dx, dz), idx = j * N + i;
        if (d < R && d < gd[idx]) { gd[idx] = d; glat[idx] = dx * sx + dz * sz; gs[idx] = k * DS; gry[idx] = RY[k]; }
      }
    }
  }
  for (let idx = 0; idx < N * N; idx++) {
    const d = gd[idx];
    hf[idx] = d < R ? lerp(base[idx], gry[idx], 1 - sstep(RW * 1.3, R, d)) : base[idx];
  }
  pIdx = new Int16Array(Math.ceil(L) + 2).fill(-1);
  let s = 70;
  while (s < L - 70) {
    const len = MAP.pl[0] + hash(s | 0, 11) * MAP.pl[1], w = MAP.pw[0] + hash(s | 0, 12) * MAP.pw[1], off = (hash(s | 0, 13) - .5) * 1.6;
    if (Math.abs(roadYAt(s - len) - roadYAt(s + len)) < (MAP.pudSlope || .3)) {
      puddles.push({ s, len, w, off, y: Math.min(roadYAt(s - len * 1.25), roadYAt(s + len * 1.25), roadYAt(s) - .05) - .1 });
      for (let q = Math.floor(s - len * 1.7); q <= Math.ceil(s + len * 1.7); q++) pIdx[((q % Math.ceil(L)) + Math.ceil(L)) % Math.ceil(L)] = puddles.length - 1;
      s += MAP.ps[0] + hash(s | 0, 14) * MAP.ps[1];
    } else s += 12;
  }
}
