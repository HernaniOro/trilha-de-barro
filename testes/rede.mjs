// Duas janelas pelo servidor da rede local: uma vê a outra e a guincha (intenção: guincho entre jogadores preservado)
// e uma vê a trilha que a outra deixa no barro.
import { abrir } from './cdp.mjs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
const dir = resolve(process.argv[2] || '.');
const porta = 3100 + Math.floor(Math.random() * 500);
const srv = spawn('node', ['server.js', String(porta)], { cwd: dir, stdio: 'ignore' });
const dorme = ms => new Promise(r => setTimeout(r, ms));
// o quadro de animação de uma janela sem foco pode parar: cada página é movida na mão
let pa, pb_;
const bomba = async (n) => { for (let k = 0; k < n; k++) { for (const p of [pa, pb_]) await p.eval('MP.acc = 0; mpUpdate(.05); updateWinch(.05); 0'); await dorme(50); } };
await dorme(800);
let a, b, ok = false;
try {
  a = await abrir(`http://127.0.0.1:${porta}/`); b = await abrir(`http://127.0.0.1:${porta}/`); pa = a; pb_ = b;
  for (const p of [a, b]) await p.eval(`getMods(SPECS[${1}].id).winch = 'elec'; rebuildVehicle(${1}); vIdx = ${1}; startRace(); 0`);
  await dorme(500);
  // B fica parado; A é posto a 12 m dele, de frente
  const pb = await b.eval(`({x: car.pos.x, y: car.pos.y, z: car.pos.z})`);
  await a.eval(`car.pos.set(${pb.x}, ${pb.y}, ${pb.z - 12}); car.vel.set(0,0,0); car.q.set(0,0,0,1); 0`);
  let vis = false;
  for (let t = 0; t < 40 && !vis; t++) { await bomba(5); vis = await a.eval(`[...MP.players.values()].some(p => p.v.group.visible)`); }
  let visB = false; for (let t = 0; t < 40 && !visB; t++) { await bomba(5); visB = await b.eval(`[...MP.players.values()].some(p => p.v.group.visible)`); }
  await bomba(10);
  const r = await a.eval(`(()=>{ treeGrid.clear(); winchCand = findTarget(); const c = winchCand && winchCand.kind; toggleWinch(); return { c, kind: winch.kind, on: winch.on, n: MP.players.size }; })()`);
  await a.eval(`keys.winch = true; 0`);
  let pulled = false;
  for (let t = 0; t < 40 && !pulled; t++) { await bomba(5); pulled = await b.eval(`!!MP.pulledBy`); }
  const d = await a.eval(`winch.tension`);
  // Intenção: "as trilhas dos outros jogadores são desenhadas a partir das posições transmitidas". A solta o guincho e
  // é posto parado num trecho de barro da estrada; na janela de B, a grade de barro afunda debaixo das rodas de A.
  const barro = await a.eval(`(()=>{ if (winch.on) toggleWinch(); keys.winch = false; const dy = car.pos.y - sample(car.pos.x, car.pos.z).h;
    let m = null; for (let k = 0; k < NS; k++) for (const o of [0, 1.5, -1.5]) { const x = PX[k] + TZ[k] * o, z = PZ[k] - TX[k] * o; sample(x, z);
      if (S.pud < 0 && (!m || S.mud > m.mud)) m = { x, z, h: S.h, mud: S.mud }; }
    if (m && m.mud > .5) { car.pos.set(m.x, m.h + dy, m.z); car.vel.set(0, 0, 0); car.w.set(0, 0, 0); car.q.set(0, 0, 0, 1); return true; }
    return false; })()`);
  await bomba(60);
  const trilha = await b.eval(`(()=>{ const p = [...MP.players.values()][0], v = new V3();
    return Math.max(...p.v.W.map(w => { v.copy(w.m).applyQuaternion(p.visQ).add(p.vis); return rutAt(v.x, v.z); })); })()`);
  console.log(JSON.stringify({ vis, visB, ...r, pulled, tensao: d, barro, trilha }), 'erros', JSON.stringify([...a.erros, ...b.erros].slice(0, 5)));
  ok = vis && visB && r.c === 'player' && r.on && pulled && barro && trilha > .01 && !a.erros.length && !b.erros.length;
} finally { if (a) await a.fechar(); if (b) await b.fechar(); srv.kill(); }
process.exit(ok ? 0 : 1);
