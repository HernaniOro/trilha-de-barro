import { abrir } from './cdp.mjs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const dir = resolve(process.argv[2]), modo = process.argv[3];
const p = await abrir('file://' + dir + '/index.html');
await p.eval(readFileSync(new URL('./piloto.js', import.meta.url), 'utf8'));
const n = await p.eval('SPECS.length');
const nomes = await p.eval('SPECS.map(s=>s.id)');
const out = {};
for (let i = 0; i < n; i++) {
  if (process.env.SO && !process.env.SO.split(',').includes(nomes[i])) continue;
  if (modo === 'topo') {
    const alvo = await p.eval(`(()=>{const e=effSpec(${i});return statsOf(e).s, Math.min(e.top, Math.cbrt(e.power/e.aero)*3.6)})()`);
    const r = await p.eval(`PILOTO.topo(${i}, 'vale', 70)`);
    out[nomes[i]] = { alvo: Math.round(alvo), ...r, vmax: Math.round(r.vmax) };
  } else if (modo === 'plano') {
    const alvo = await p.eval(`(()=>{const e=effSpec(${i});return Math.min(e.top, Math.cbrt(e.power/e.aero)*3.6)})()`);
    const r = await p.eval(`PILOTO.topoPlano(${i}, 75)`);
    out[nomes[i]] = { alvo: Math.round(alvo), vmax: Math.round(r.vmax), razao: +(r.vmax / alvo).toFixed(2), gear: r.gear, rpm: r.rpm, z: Math.round(r.z) };
  } else if (modo === 'volta') {
    const v = +(process.env.VEL || 14);
    out[nomes[i]] = await p.eval(`(()=>{ const L0 = 0; const r = PILOTO.seguirEstrada(${i}, 'serra', 200, ${v}); return r; })()`);
    out[nomes[i]].v = v;
  } else if (modo === 'subida') {
    // média de três aproximações por rampa: uma única corrida na encosta esburacada é caótica
    const rampa = async r => { let y = 0, z = 0; for (const rec of [55, 70, 85]) { const o = await p.eval(`PILOTO.subida(${i}, ${r}, 45, ${!!process.env.BAIXA}, ${rec})`); y += o.ymax / 3; z += o.zmax / 3; } return { ymax: +y.toFixed(1), zmax: +z.toFixed(1) }; };
    out[nomes[i]] = { r0: await rampa(0), r1: await rampa(1), r2: await rampa(2) };
  }
  console.log(nomes[i], JSON.stringify(out[nomes[i]]));
}

console.log('erros', JSON.stringify(p.erros.slice(0, 5)));
await p.fechar();
