// Compara a ordem de quem sobe mais alto nas três rampas do Morro do Desafio entre duas saídas de baseline.mjs.
import { readFileSync } from 'node:fs';
const ler = f => Object.fromEntries(readFileSync(f, 'utf8').split('\n').filter(l => l.includes('"r0"')).map(l => { const i = l.indexOf(' '); const o = JSON.parse(l.slice(i + 1)); return [l.slice(0, i), o.r0.ymax + o.r1.ymax + o.r2.ymax]; }));
const a = ler(process.argv[2]), b = ler(process.argv[3]);
const ks = Object.keys(a), rank = o => { const s = ks.slice().sort((x, y) => o[y] - o[x]); return Object.fromEntries(s.map((k, i) => [k, i + 1])); };
const ra = rank(a), rb = rank(b); let d2 = 0;
for (const k of ks) d2 += (ra[k] - rb[k]) ** 2;
const n = ks.length, rho = 1 - 6 * d2 / (n * (n * n - 1));
console.log(ks.map(k => `${k}: ${ra[k]} -> ${rb[k]}`).join('\n'));
console.log('Spearman', rho.toFixed(3));
