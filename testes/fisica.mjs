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

// Os 5 mapas carregam e 240 passos de cada veículo não forçam nenhum resetCar (physStep reseta quando algo vira NaN,
// então só a contagem de resets enxerga o problema).
for (const m of ['serra', 'vale', 'morro', 'gigante', 'atoleiro']) {
  const r = await p.eval(`(()=>{ let resets = 0; const orig = resetCar; resetCar = function () { resets++; return orig.apply(this, arguments); };
    for (let i = 0; i < SPECS.length; i++) { PILOTO.posicionar(i, '${m}', 0, 0, 0); resets = 0; keys.gas = true; for (let k = 0; k < 240; k++) physStep(1/120); PILOTO.limpar(); if (resets) { resetCar = orig; return SPECS[i].id; } }
    resetCar = orig; return null; })()`);
  confere('mapa ' + m + ' sem reset em 240 passos nos ' + await p.eval('SPECS.length') + ' veículos', r === null, r);
}

// Estrada de cada mapa a 14 m/s com o jipe: nenhum reset (physStep reseta quando algo vira NaN) e nenhum capotamento;
// em cada mapa o jipe precisa avançar ao menos a fração de volta medida (com margem), que no Atoleiro, de barro fundo, é pequena.
for (const [m, seg, voltas] of [['serra', 170, 1], ['vale', 100, .15], ['morro', 100, .5], ['gigante', 100, .5], ['atoleiro', 100, .07]]) {
  const r = await p.eval(`PILOTO.seguirEstrada(SPECS.findIndex(s => s.id === 'jipe'), '${m}', ${seg}, 14)`);
  confere('jipe segue a estrada de ' + m + ' sem reset nem capotar' + (voltas ? ' e avança ' + voltas + ' volta' : ''), r.resets === 0 && r.capot === 0 && r.voltas >= voltas, r);
}

// Freio, ré e rolar sem pedal no plano: o pedal sempre dá tração entre -1 e 1 m/s e o carro solto para sozinho.
const pedais = await p.eval(`(()=>{ const o = {}; const i = SPECS.findIndex(s => s.id === 'jipe');
  PILOTO.planoLigar(true); PILOTO.posicionar(i, 'vale', 0, -1250, 0);
  const vF = () => car.vel.dot(new V3(0, 0, 1).applyQuaternion(car.q));
  keys.brake = true; for (let k = 0; k < 120 * 6; k++) physStep(1/120); o.re = +vF().toFixed(1);
  keys.brake = false; keys.gas = true; for (let k = 0; k < 120 * 8; k++) physStep(1/120); o.frente = +vF().toFixed(1);
  keys.gas = false; keys.brake = true; let tf = 0; for (; tf < 120 * 8 && vF() > .5; tf++) physStep(1/120); keys.brake = false; o.freado = +(tf / 120).toFixed(1);
  PILOTO.posicionar(i, 'vale', 0, -1250, 0); car.vel.set(0, 0, 10); PILOTO.limpar();
  for (let k = 0; k < 120 * 60; k++) physStep(1/120); o.rolando = +car.vel.length().toFixed(2);
  PILOTO.posicionar(i, 'vale', 0, -1250, 0); PILOTO.limpar(); let vm = 0;
  for (let k = 0; k < 120 * 20; k++) { physStep(1/120); vm = Math.max(vm, car.vel.length()); } o.creep = +vm.toFixed(2);
  PILOTO.limpar(); PILOTO.planoLigar(false); return o; })()`);
confere('S parado dá ré, W depois vai para frente e o freio de 20 m/s a zero leva menos de 4 s', pedais.re < -3 && pedais.frente > 3 && pedais.freado < 4, pedais);
confere('sem pedal o jipe a 10 m/s para sozinho', pedais.rolando < .3, pedais.rolando);
confere('sem pedal o jipe parado não anda sozinho', pedais.creep < .3, pedais.creep);

// Reduzida e bloqueio entram sozinhos no barro devagar e saem ao chegar no chão firme com velocidade; Z e X mandam por cima.
const auto = await p.eval(`(()=>{ const o = {}; const i = SPECS.findIndex(s => s.id === 'jipe');
  const orig = window.sample, zFirme = -1050; PILOTO.planoLigar(true); const plano = window.sample;
  window.sample = function (x, z) { const r = plano(x, z); r.mud = z < zFirme ? 1 : 0; return r; };
  PILOTO.posicionar(i, 'vale', 0, -1250, 0); keys.gas = true;
  o.spinLama = 0; for (let k = 0; k < 120 * 2; k++) { PILOTO.dirige(0, car.pos.z + 40); physStep(1/120); o.spinLama = Math.max(o.spinLama, ...W.map(w => Math.abs(w.spin))); }
  o.spinLama = +o.spinLama.toFixed(2);
  // ré no barro: o torque é para trás, então a patinagem tem sinal negativo (a lama sai para frente)
  PILOTO.posicionar(i, 'vale', 0, -1250, 0); keys.gas = false; keys.brake = true; o.spinRe = 0;
  for (let k = 0; k < 120 * 3; k++) { physStep(1/120); for (const w of W) if (Math.abs(w.spin) > Math.abs(o.spinRe)) o.spinRe = w.spin; }
  o.spinRe = +o.spinRe.toFixed(2); keys.brake = false; keys.gas = true; PILOTO.posicionar(i, 'vale', 0, -1250, 0);
  o.lamaLow = car.eng.low; o.lamaTrava = car.eng.diffLock;
  let n = 0; for (; n < 120 * 60 && car.pos.z < zFirme + 40; n++) { PILOTO.dirige(0, car.pos.z + 40); physStep(1/120); }
  for (let k = 0; k < 120 * 12; k++) { PILOTO.dirige(0, car.pos.z + 40); physStep(1/120); }
  o.firmeLow = car.eng.low; o.firmeTrava = car.eng.diffLock; o.v = +car.vel.length().toFixed(0);
  car.eng.lowMan = true; car.eng.lockMan = true; physStep(1/120); o.zForca = car.eng.low; o.xForca = car.eng.diffLock;
  PILOTO.posicionar(i, 'vale', 0, -1250, 0); car.eng.lowMan = false; car.eng.lockMan = false; keys.gas = true;
  for (let k = 0; k < 120 * 2; k++) { PILOTO.dirige(0, car.pos.z + 40); physStep(1/120); }
  o.zDesliga = car.eng.low; o.xDesliga = car.eng.diffLock;
  window.sample = orig; PILOTO.limpar(); PILOTO.planoLigar(false); return o; })()`);
confere('rodas patinam no barro com acelerador (a lama e a poeira dependem de w.spin)', auto.spinLama > .15, auto.spinLama);
confere('de ré no barro a patinagem tem sinal negativo', auto.spinRe < -.15, auto.spinRe);
confere('no barro devagar entram reduzida e bloqueio', auto.lamaLow && auto.lamaTrava, auto);
confere('no chão firme e rápido saem reduzida e bloqueio', !auto.firmeLow && !auto.firmeTrava && auto.v > 14, auto);
confere('Z e X forçam ligado fora do barro e desligado dentro dele', auto.zForca && auto.xForca && !auto.zDesliga && !auto.xDesliga, auto);

// Motos e 6x6 andam retas (sem deriva lateral) depois de um tranco de rolagem; e os caminhões de 6 rodas têm 6 contatos (plano: moto assistida, 6x6).
const retas = await p.eval(`(()=>{ const o = {}; for (const id of ['moto', 'hill450', 'hill1000', 'd40', 'exped']) { const i = SPECS.findIndex(s => s.id === id);
  PILOTO.planoLigar(true); PILOTO.posicionar(i, 'vale', 0, -1250, 0); let minUp = 1;
  for (let k = 0; k < 120 * 40; k++) { if (k === 120 * 5) car.w.z += .6; PILOTO.dirige(0, car.pos.z + 40); keys.gas = true; physStep(1/120); }
  minUp = new V3(0, 1, 0).applyQuaternion(car.q).y;
  o[id] = { x: Math.round(car.pos.x), up: +minUp.toFixed(2), rodas: W.length, kmh: Math.round(car.vel.length() * 3.6) }; PILOTO.limpar(); PILOTO.planoLigar(false); } return o; })()`);
for (const id in retas) confere('anda reto e em pé: ' + id, Math.abs(retas[id].x) < 40 && retas[id].up > .9 && retas[id].kmh > 40, retas[id]);
confere('d40 e exped têm 6 contatos', retas.d40.rodas === 6 && retas.exped.rodas === 6, [retas.d40.rodas, retas.exped.rodas]);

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

// Recordes usam a chave nova: o tempo antigo é ignorado e o novo é lido.
const rec = await p.eval(`(()=>{ buildAll('serra'); switchVehicle(0, false);
  localStorage.setItem('trilha-barro-best-serra-' + VS.id, '3'); loadBest(); const semNovo = best;
  localStorage.setItem('trilha-barro-v2-best-serra-' + VS.id, '12.5'); loadBest(); return { semNovo, comNovo: best }; })()`);
confere('recorde lê só a chave v2', rec.semNovo === null && rec.comNovo === 12.5, rec);

confere('sem erros no console', p.erros.length === 0, p.erros.slice(0, 3));
await p.fechar();
process.exit(falhas ? 1 : 0);
