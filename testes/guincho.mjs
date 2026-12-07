// Guincho em árvore: carro parado, sem motor, deve ser puxado até perto da árvore (intenção: guincho preservado).
import { abrir } from './cdp.mjs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const dir = resolve(process.argv[2] || '.');
const p = await abrir('file://' + dir + '/index.html');
await p.eval(readFileSync(new URL('./piloto.js', import.meta.url), 'utf8'));
const r = await p.eval(`(()=>{
  const i = SPECS.findIndex(s => !s.bike);
  buildAll('vale'); running = true; getMods(SPECS[i].id).winch = 'elec'; rebuildVehicle(i); switchVehicle(i, false);
  const t = trees.find(t => treesNear(t.x, t.z, 25).length >= 1 && sample(t.x, t.z - 14).h - sample(t.x, t.z).h < 1.5 && Math.abs(sample(t.x, t.z - 14).h - sample(t.x, t.z).h) < 1.5);
  const x = t.x, z = t.z - 14;
  PILOTO.posicionar(i, 'vale', x, z, 0);
  car.q.setFromAxisAngle(new V3(0,1,0), Math.atan2(t.x - car.pos.x, t.z - car.pos.z));
  winchCand = findTarget(); const cand = !!winchCand;
  toggleWinch();
  const d0 = Math.hypot(t.x - car.pos.x, t.z - car.pos.z);
  let tmax = 0;
  for (let n = 0; n < 120 * 20; n++) { keys.winch = true; physStep(1/120); tmax = Math.max(tmax, winch.tension); }
  const d1 = Math.hypot(t.x - car.pos.x, t.z - car.pos.z);
  return { cand, on: winch.on, d0, d1, tmax, v: car.vel.length() };
})()`);
console.log(JSON.stringify(r), 'erros', JSON.stringify(p.erros.slice(0, 5)));
await p.fechar();
process.exit(r.cand && r.on && r.d1 < r.d0 - 4 && r.tmax > 0 && !p.erros.length ? 0 : 1);
