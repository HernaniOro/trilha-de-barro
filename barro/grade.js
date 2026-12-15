'use strict';
/* ---------- Grade de barro ---------- */
// O barro que afunda mora numa grade de 25 cm, guardada em blocos de 32 m criados só onde uma roda deforma barro.
// Cada nó guarda dep (m que o chão desceu; negativo é barro empurrado para cima) e smo (0..255, o quanto o barro
// foi alisado por roda patinando). A física (fisica/fisica.js) e o desenho (barro/trilha.js) leem a mesma grade por
// rutAt, então a roda encosta na altura que aparece na tela.
const MUD_C = .25, MUD_B = 128, MUD_OFF = 4096, MUD_MAXB = 300;
// pressão (Pa) em que a roda afunda até o chão firme; abaixo dela afunda pela lei de Bekker, z ~ p^0,6.
// A área de contato é a largura do pneu vezes 1,05 raio: roda grande e larga flutua mais.
const MUD_P0 = 290000;
// MUD_TAU: tempo (s) para a roda chegar à profundidade de Bekker; MUD_DIG: m cavados por m de pneu patinando, até MUD_DIGMAX m/s
const MUD_TAU = .035, MUD_DIG = .004, MUD_DIGMAX = .025;
// fração do que falta afundar que o barro já pisado cede por metro rodado em cima dele
const MUD_PASS = .6;
const MUD = { blocks: new Map(), list: [], lk: -1, lb: null, ver: 0, clock: 0, relaxI: 0, relaxT: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };

// espessura (m) da camada mole até o chão firme: barro raso de estrada até 12 cm, atoleiro até 57 cm
const mudPan = (mud, bog) => .12 * sstep(.2, .6, mud) + .45 * bog;
// profundidade (m) do lençol d'água abaixo da superfície do barro: a trilha mais funda que isso junta água
const mudWater = (mud, bog) => .09 - .02 * sstep(.2, .6, mud) - .05 * bog;

function mudReset() {
  MUD.blocks.clear(); MUD.list.length = 0; MUD.lk = -1; MUD.lb = null; MUD.relaxI = 0; MUD.ver++;
  MUD.x0 = -1e9; MUD.x1 = 1e9; MUD.z0 = -1e9; MUD.z1 = 1e9;
}
function mudBlock(ci, cj, make) {
  const k = (cj >> 7) * 4096 + (ci >> 7);
  if (k === MUD.lk && (MUD.lb || !make)) return MUD.lb;
  let b = MUD.blocks.get(k);
  if (!b && make) {
    if (MUD.list.length >= MUD_MAXB) {
      // memória limitada: o bloco tocado há mais tempo dá lugar ao novo
      let o = 0; for (let i = 1; i < MUD.list.length; i++) if (MUD.list[i].t < MUD.list[o].t) o = i;
      MUD.blocks.delete(MUD.list[o].k); MUD.list.splice(o, 1);
    }
    b = { k, ci: ci >> 7, cj: cj >> 7, dep: new Float32Array(MUD_B * MUD_B), smo: new Uint8Array(MUD_B * MUD_B), t: MUD.clock, rt: MUD.clock };
    MUD.blocks.set(k, b); MUD.list.push(b);
  }
  MUD.lk = k; MUD.lb = b || null;
  return MUD.lb;
}
function mudCell(ci, cj) { const b = mudBlock(ci, cj, false); return b ? b.dep[(cj & 127) * MUD_B + (ci & 127)] : 0; }
// quanto o chão desceu em (x, z), em metros, interpolado entre os 4 nós vizinhos
function rutAt(x, z) {
  if (!MUD.blocks.size) return 0;
  const gx = (x + MUD_OFF) / MUD_C, gz = (z + MUD_OFF) / MUD_C, i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
  const li = i & 127, lj = j & 127;
  if (li < 127 && lj < 127) {
    const b = mudBlock(i, j, false); if (!b) return 0;
    const d = b.dep, k = lj * MUD_B + li;
    return lerp(lerp(d[k], d[k + 1], fx), lerp(d[k + MUD_B], d[k + MUD_B + 1], fx), fz);
  }
  return lerp(lerp(mudCell(i, j), mudCell(i + 1, j), fx), lerp(mudCell(i, j + 1), mudCell(i + 1, j + 1), fx), fz);
}
// barro alisado (0..1) no nó mais próximo
function slickAt(x, z) {
  if (!MUD.blocks.size) return 0;
  const i = Math.round((x + MUD_OFF) / MUD_C), j = Math.round((z + MUD_OFF) / MUD_C), b = mudBlock(i, j, false);
  return b ? b.smo[(j & 127) * MUD_B + (i & 127)] / 255 : 0;
}

// Uma roda em (x, z) aperta o barro por dt segundos.
//  zr: quanto o chão já desceu ali; pan: espessura da camada mole; load: carga (N); rr e bw: raio e largura do pneu (m);
//  vsl: velocidade de escorregamento do pneu (m/s); (fx, fz): direção da roda no chão; vl: velocidade da roda nessa direção (m/s)
// Afunda rápido até a profundidade de Bekker da pressão do pneu. Depois disso, cada roda que passa de novo aprofunda um
// quarto do que falta até 1,6 vez essa profundidade, e no barro fundo a roda parada desce devagar até o dobro (quem para,
// afunda). Metade do barro deslocado sobe em leiras dos lados e na frente da roda; roda patinando cava até o chão
// firme e alisa o barro.
function mudPress(x, z, zr, pan, load, rr, bw, vsl, fx, fz, vl, dt) {
  if (pan < .01 || load <= 0) return;
  const zb = pan * Math.min(1, Math.pow(load / (bw * 1.05 * rr) / MUD_P0, .6)), dir = clamp(vl / .3, -1, 1);
  let d = zr < zb ? Math.min(2.5, (zb - zr) / MUD_TAU) * dt
    : (Math.max(0, Math.min(pan, zb * (1 + sstep(.3, .5, pan))) - zr) / 4 + Math.max(0, Math.min(pan, zb * 1.6) - zr) * MUD_PASS * Math.abs(vl)) * dt;
  const spin = vsl > 1.5;
  const g = spin && zr < pan ? Math.min(MUD_DIGMAX, MUD_DIG * (vsl - 1.5)) * sstep(.3, .5, pan) * dt : 0;
  if (d + g < 1e-6 && !spin) return;
  const R = Math.max(.3, bw * .5 + .16), R2 = R + .45, ext = Math.ceil(R2 / MUD_C);
  const ci = Math.round((x + MUD_OFF) / MUD_C), cj = Math.round((z + MUD_OFF) / MUD_C);
  const sm = spin ? Math.min(60, vsl * dt * 40) : 0;
  let vol = 0, qs = 0;
  for (let dj = -ext; dj <= ext; dj++) for (let di = -ext; di <= ext; di++) {
    const px = (ci + di) * MUD_C - MUD_OFF - x, pz = (cj + dj) * MUD_C - MUD_OFF - z, dist = Math.hypot(px, pz);
    if (dist >= R2) continue;
    if (dist < R) {
      const b = mudBlock(ci + di, cj + dj, true), k = ((cj + dj) & 127) * MUD_B + ((ci + di) & 127);
      const kk = 1 - sstep(R * .5, R, dist), v0 = b.dep[k], v1 = Math.max(v0, Math.min(pan, v0 + (d + g) * kk));
      b.dep[k] = v1; vol += v1 - v0; b.t = MUD.clock;
      if (sm) b.smo[k] = Math.min(255, b.smo[k] + sm * kk);
    } else {
      const f = (px * fx + pz * fz) * dir, lat = Math.abs(px * fz - pz * fx);
      qs += (1 - Math.abs((dist - R) / .225 - 1)) * (lat > R * .6 ? 1 : f > 0 ? .5 : 0);
    }
  }
  vol *= .5 * d / (d + g || 1);
  if (vol > 0 && qs > 0) for (let dj = -ext; dj <= ext; dj++) for (let di = -ext; di <= ext; di++) {
    const px = (ci + di) * MUD_C - MUD_OFF - x, pz = (cj + dj) * MUD_C - MUD_OFF - z, dist = Math.hypot(px, pz);
    if (dist < R || dist >= R2) continue;
    const f = (px * fx + pz * fz) * dir, lat = Math.abs(px * fz - pz * fx);
    const q = (1 - Math.abs((dist - R) / .225 - 1)) * (lat > R * .6 ? 1 : f > 0 ? .5 : 0);
    if (q <= 0) continue;
    const b = mudBlock(ci + di, cj + dj, true), k = ((cj + dj) & 127) * MUD_B + ((ci + di) & 127);
    b.dep[k] = Math.max(-.18, b.dep[k] - vol * q / qs);
  }
  MUD.ver++;
  if (x - R2 < MUD.x0) MUD.x0 = x - R2; if (x + R2 > MUD.x1) MUD.x1 = x + R2;
  if (z - R2 < MUD.z0) MUD.z0 = z - R2; if (z + R2 > MUD.z1) MUD.z1 = z + R2;
}

// As trilhas alisam devagar: a cada 0,2 s um bloco perde um pouco da profundidade (meia-vida de uns 40 min) e se
// espalha para os vizinhos; bloco que ficou plano é devolvido.
function mudRelax(dt) {
  MUD.clock += dt;
  if (!MUD.list.length || (MUD.relaxT += dt) < .2) return;
  MUD.relaxT = 0;
  const b = MUD.list[MUD.relaxI = (MUD.relaxI + 1) % MUD.list.length], e = MUD.clock - b.rt;
  if (e < 5) return;
  b.rt = MUD.clock;
  const f = Math.exp(-e / 3600), a = Math.min(.2, e / 2400), fs = Math.exp(-e / 400), d = b.dep, s = b.smo;
  let mx = 0;
  for (let j = 0, k = 0; j < MUD_B; j++) for (let i = 0; i < MUD_B; i++, k++) {
    const v = d[k], in2 = i > 0 && j > 0 && i < MUD_B - 1 && j < MUD_B - 1;
    if (v === 0 && (!in2 || (d[k - 1] === 0 && d[k + 1] === 0 && d[k - MUD_B] === 0 && d[k + MUD_B] === 0))) continue;
    // as bordas do bloco só perdem profundidade: os vizinhos delas estão em outro bloco
    const n = (in2 ? v + a * ((d[k - 1] + d[k + 1] + d[k - MUD_B] + d[k + MUD_B]) * .25 - v) : v) * f;
    d[k] = Math.abs(n) < 5e-4 ? 0 : n; if (Math.abs(n) > mx) mx = Math.abs(n);
    s[k] *= fs;
  }
  const x0 = b.ci * MUD_B * MUD_C - MUD_OFF, z0 = b.cj * MUD_B * MUD_C - MUD_OFF, sz = MUD_B * MUD_C;
  if (mx < .004 && MUD.clock - b.t > 30) {
    MUD.blocks.delete(b.k); MUD.list.splice(MUD.relaxI, 1); MUD.lk = -1; MUD.lb = null;
  }
  MUD.ver++;
  MUD.x0 = Math.min(MUD.x0, x0); MUD.x1 = Math.max(MUD.x1, x0 + sz); MUD.z0 = Math.min(MUD.z0, z0); MUD.z1 = Math.max(MUD.z1, z0 + sz);
}

// Trilhas dos outros jogadores: cada roda do veículo remoto, na posição transmitida, aperta a mesma grade com o peso
// do veículo repartido entre as rodas. Também devolve em w.ext a extensão da suspensão que põe a roda no chão.
const _mrU = new V3(), _mrF = new V3(), _mrP = new V3();
function mudRemote(p, dt) {
  const sp = p.v.spec, Wr = p.v.W, q = p.visQ;
  _mrU.set(0, 1, 0).applyQuaternion(q); _mrF.set(0, 0, 1).applyQuaternion(q);
  if (_mrU.y < .3) return;
  const load = sp.mass * G / Wr.length * (sp.bike ? 2 : 1);
  for (const w of Wr) {
    _mrP.copy(w.m).applyQuaternion(q).add(p.vis);
    sample(_mrP.x, _mrP.z);
    const pan = mudPan(S.mud, S.bog), zr = rutAt(_mrP.x, _mrP.z), t = (_mrP.y - (S.h - zr)) / _mrU.y;
    w.ext = clamp(t - w.rad, .06, sp.rest);
    if (t - w.rad < sp.rest + .05) mudPress(_mrP.x - _mrU.x * t, _mrP.z - _mrU.z * t, zr, pan, load, w.rad, w.bw, 0, _mrF.x, _mrF.z, p.vx * _mrF.x + p.vz * _mrF.z, dt);
  }
}
