'use strict';
/* ---------- Volta e mapa ---------- */
let best = null;
function loadBest() {
  best = null; cpBest = 0;
  try {
    const v = localStorage.getItem('trilha-barro-v2-best-' + MAP.id + '-' + VS.id); if (v) best = parseFloat(v);
    const c = localStorage.getItem('trilha-barro-v2-cp-' + MAP.id + '-' + VS.id); if (c) cpBest = parseInt(c, 10) || 0;
  } catch (e) { }
}
loadBest();
const lap = { n: 1, start: null, prog: 0, lastS: null, last: null };
const fmt = s => { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); };
const mapC = $('map'), mctx = mapC.getContext('2d');
let mapBg = null;
let MAPS = 300 / 720;
const mx = x => 150 + x * MAPS, mz = z => 150 + z * MAPS;
function buildMap() {
  MAPS = 300 / MAP.span;
  mapBg = document.createElement('canvas'); mapBg.width = mapBg.height = 300;
  const c = mapBg.getContext('2d');
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = 'rgba(146,89,58,.9)'; c.lineWidth = 7;
  c.beginPath(); for (let i = 0; i <= NS; i += 3) { const k = i % NS; i ? c.lineTo(mx(PX[k]), mz(PZ[k])) : c.moveTo(mx(PX[k]), mz(PZ[k])); } c.closePath(); c.stroke();
  c.strokeStyle = 'rgba(239,227,204,.7)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#6b8fa3';
  for (const p of puddles) { const k = Math.round(p.s / DS) % NS; c.beginPath(); c.arc(mx(PX[k]), mz(PZ[k]), 4, 0, 7); c.fill(); }
  c.fillStyle = '#f2b928'; c.fillRect(mx(PX[0]) - 6, mz(PZ[0]) - 6, 12, 12);
}
function drawMap() {
  mctx.clearRect(0, 0, 300, 300);
  mctx.drawImage(mapBg, 0, 0);
  const x = mx(car.pos.x), z = mz(car.pos.z), a = Math.atan2(_fw.x, _fw.z);
  mctx.save(); mctx.translate(x, z); mctx.rotate(-a);
  mctx.fillStyle = '#f2b928'; mctx.strokeStyle = '#1a110b'; mctx.lineWidth = 3;
  mctx.beginPath(); mctx.moveTo(0, 13); mctx.lineTo(8, -8); mctx.lineTo(0, -3); mctx.lineTo(-8, -8); mctx.closePath(); mctx.stroke(); mctx.fill();
  mctx.restore();
}
