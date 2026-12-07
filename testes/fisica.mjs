// Verificações da física nova pelo navegador de verdade (sem renderizar): node testes/fisica.mjs [pasta]
// Cada bloco cita a intenção do plano do jogo que ele cobre.
import { abrir } from './cdp.mjs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const dir = resolve(process.argv[2] || '.');
const p = await abrir('file://' + dir + '/index.html');
await p.eval(readFileSync(new URL('./piloto.js', import.meta.url), 'utf8'));
let falhas = 0;
const confere = (nome, ok, dado) => { console.log(ok ? 'ok  ' : 'FALHA', nome, dado === undefined ? '' : JSON.stringify(dado)); if (!ok) falhas++; };

// Os 5 mapas carregam e um passo de física roda sem erro no console, para cada veículo.
for (const m of ['serra', 'vale', 'morro', 'gigante', 'atoleiro']) {
  const r = await p.eval(`(()=>{ let nan = 0; for (let i = 0; i < SPECS.length; i++) { PILOTO.posicionar(i, '${m}', 0, 0, 0); car.eng && (keys.gas = true); for (let k = 0; k < 240; k++) physStep(1/120); if (![car.pos.x, car.pos.y, car.pos.z, car.vel.x].every(isFinite)) nan++; PILOTO.limpar(); } return nan; })()`);
  confere('mapa ' + m + ' sem NaN em ' + await p.eval('SPECS.length') + ' veículos', r === 0, r);
}

// Pneu de tamanho gigante cresce todas as rodas, a roda traseira da moto de trilha e as da bancada incluídas.
const raios = await p.eval(`(()=>{ const o = {}; for (let i = 0; i < SPECS.length; i++) {
  const a = effSpec(i, { tsize: 'orig' }), b = effSpec(i, { tsize: 'xl' }), n = a.mounts.length;
  o[SPECS[i].id] = Array.from({ length: n }, (_, k) => +(wheelRadOf(b, k) / wheelRadOf(a, k)).toFixed(2)); } return o; })()`);
for (const id in raios) confere('pneu xl cresce todas as rodas de ' + id, raios[id].every(x => Math.abs(x - 1.3) < .02), raios[id]);
const banc = await p.eval(`(()=>{ const o = {}; for (let t = 0; t < BUILD_TPL.length; t++) { loadTemplate(t); buildCheck(); if (!BUILD.gen) { o[t] = null; continue; }
  SPECS.push(BUILD.gen); const i = SPECS.length - 1; const a = effSpec(i, {}), b = effSpec(i, { tsize: 'xl' });
  o[BUILD_TPL[t].n] = Array.from({ length: a.mounts.length }, (_, k) => +(wheelRadOf(b, k) / wheelRadOf(a, k)).toFixed(2)); SPECS.pop(); } return o; })()`);
for (const id in banc) confere('pneu xl cresce todas as rodas do modelo ' + id, banc[id] && banc[id].every(x => Math.abs(x - 1.3) < .02), banc[id]);

// Bancada com 10 rodas dirige reto: o trem de força aceita até 10 rodas.
const dez = await p.eval(`(()=>{
  loadTemplate(3); const ws = BUILD.parts.filter(isDriveWheel); let id = 9000;
  for (const w of ws.slice(0, 4)) BUILD.parts.push(Object.assign({}, w, { id: id++, z: w.z - 1.1 }));
  buildCheck(); if (!BUILD.gen) return { gen: false, msg: BUILD.msg };
  SPECS.push(BUILD.gen); const i = SPECS.length - 1; vehicles.push(makeVehicle(effSpec(i))); vehicles[i].group.visible = false;
  PILOTO.planoLigar(true); PILOTO.posicionar(i, 'vale', 0, -1250, 0);
  let vmax = 0; for (let n = 0; n < 120 * 40; n++) { PILOTO.dirige(0, car.pos.z + 40); keys.gas = true; physStep(1/120); vmax = Math.max(vmax, car.vel.length()); }
  const r = { gen: true, rodas: W.length, kmh: Math.round(vmax * 3.6), x: Math.round(car.pos.x), ok: [car.pos.x, car.pos.y].every(isFinite) };
  PILOTO.limpar(); PILOTO.planoLigar(false); return r; })()`);
confere('bancada com 10 rodas anda reto', dez.gen && dez.rodas === 10 && dez.kmh > 30 && Math.abs(dez.x) < 40 && dez.ok, dez);

// Recordes usam a chave nova.
const chaves = await p.eval(`Object.keys(localStorage).filter(k => /^trilha-barro-/.test(k))`);
confere('nenhum recorde usa a chave antiga', !chaves.some(k => /^trilha-barro-(best|cp)-/.test(k)), chaves);

confere('sem erros no console', p.erros.length === 0, p.erros.slice(0, 3));
await p.fechar();
process.exit(falhas ? 1 : 0);
