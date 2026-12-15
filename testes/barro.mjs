// Verificações do barro que afunda pelo navegador de verdade: node testes/barro.mjs [pasta]
// Cada bloco cita a intenção do plano do jogo que ele cobre (parte "barro que afunda" e a resposta "atola de verdade").
import { abrir } from './cdp.mjs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const dir = resolve(process.argv[2] || '.');
const p = await abrir('file://' + dir + '/index.html');
await p.eval(readFileSync(new URL('./piloto.js', import.meta.url), 'utf8'));
let falhas = 0;
const confere = (nome, ok, dado) => { console.log(ok ? 'ok  ' : 'FALHA', nome, dado === undefined ? '' : JSON.stringify(dado)); if (!ok) falhas++; };

// Intenção: "a roda afunda pela carga" e "empurra barro". A mesma roda parada 1 s num barro de 50 cm, com 3 kN e
// com 9 kN: a mais pesada desce mais, e o barro ao lado dela sobe acima do nível original.
const carga = await p.eval(`(()=>{ buildAll('atoleiro'); mudReset();
  const aperta = (x, N) => { for (let n = 0; n < 120; n++) mudPress(x, 0, rutAt(x, 0), .5, N, .4, .25, 0, 0, 1, 0, 1 / 120); return rutAt(x, 0); };
  const leve = aperta(0, 3000), pesada = aperta(20, 9000);
  return { leve, pesada, leira: rutAt(20.5, 0) }; })()`);
confere('roda com 9 kN afunda mais que com 3 kN e levanta leira ao lado', carga.leve > .02 && carga.pesada > carga.leve * 1.3 && carga.leira < -.003, carga);

// Intenção: "passar duas vezes pelo mesmo ponto aprofunda a trilha (medido)". O jipe anda 8 s a 4 m/s na estrada do
// Atoleiro; a profundidade é a média da grade nos pontos onde as rodas encostaram entre 3 s e 6 s da primeira passada.
const passadas = await p.eval(`(()=>{ const i = SPECS.findIndex(s => s.id === 'jipe'); buildAll('atoleiro'); mudReset();
  const pts = [], passa = guarda => { const k0 = 85; PILOTO.posicionar(i, 'atoleiro', PX[k0], PZ[k0], Math.atan2(TX[k0], TZ[k0]));
    let k = k0;
    for (let n = 0; n < 8 * 120; n++) {
      let bd = 1e9, bk = k; for (let j = -6; j <= 30; j++) { const q = (k + j + NS) % NS, d = (PX[q] - car.pos.x) ** 2 + (PZ[q] - car.pos.z) ** 2; if (d < bd) { bd = d; bk = q; } }
      k = bk; PILOTO.dirige(PX[(k + 8) % NS], PZ[(k + 8) % NS]); keys.gas = PILOTO.vel() < 4; physStep(1 / 120);
      if (guarda && n >= 360 && n < 720 && n % 12 === 0) for (const w of W) if (w.ground) pts.push([w.hp.x, w.hp.z]);
    }
    PILOTO.limpar(); return pts.reduce((s, q) => s + rutAt(q[0], q[1]), 0) / pts.length; };
  const uma = passa(true), duas = passa(false);
  // para o jipe onde está: o contato da física é o do começo do passo, e a 4 m/s o carro anda 3 cm por passo
  car.vel.set(0, 0, 0); car.w.set(0, 0, 0); physStep(1 / 120);
  running = false; window.PTS = pts;
  return { pontos: pts.length, uma, duas }; })()`);
confere('a segunda passada do jipe aprofunda a trilha em mais de 5 mm', passadas.pontos > 60 && passadas.uma > .03 && passadas.duas > passadas.uma + .005, passadas);

// Intenção: "a roda fica na mesma altura na física e na tela". Depois das passadas, com o jipe parado dentro da trilha,
// um quadro é desenhado; a base de cada roda desenhada, o ponto de contato da física e a malha fina desenhada ali
// precisam coincidir.
// Onde a trilha passa do lençol d'água, a malha mostra a água: a roda fica abaixo dela pela profundidade da água.
const altura = await p.eval(`(()=>{
  // os quadros são chamados aqui, não esperados: a janela sem foco do navegador sem tela pode parar de pedir quadros.
  // O veículo recém-trocado cresce até o tamanho final em alguns quadros.
  for (let n = 0; n < 200 && (n < 3 || veh.group.scale.x < 1); n++) frame(last + 1000 / 60);
  const up = new V3(0, 1, 0).applyQuaternion(car.q), v = new V3(); let roda = 0, malha = 0, fundo = 0;
  veh.group.updateMatrixWorld(true);
  for (const w of W) { if (!w.ground) continue;
    w.pivot.getWorldPosition(v).addScaledVector(up, -w.rad);
    roda = Math.max(roda, v.distanceTo(w.hp));
    const gx = w.hp.x / RUT_S - RUT.ox, gz = w.hp.z / RUT_S - RUT.oz, i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, k = j * RUT_N + i, h = RUT.hy;
    const hm = (h[k] * (1 - fx) + h[k + 1] * fx) * (1 - fz) + (h[k + RUT_N] * (1 - fx) + h[k + RUT_N + 1] * fx) * fz;
    malha = Math.max(malha, Math.abs(hm - w.hp.y - Math.max(0, w.zr - mudWater(w.mud, w.bog)))); fundo = Math.max(fundo, w.zr);
  }
  return { roda, malha, fundo, visivel: RUT.mesh.visible }; })()`);
confere('roda desenhada, contato da física e malha da trilha coincidem (até 2 cm e 4 cm) com a roda afundada', altura.visivel && altura.fundo > .05 && altura.roda < .02 && altura.malha < .04, altura);

// Intenção: "as trilhas duram a sessão e alisam devagar". Em 10 s a trilha quase não muda; em 15 min ainda guarda
// mais da metade da profundidade (meia-vida de uns 40 min, mais o espalhamento para os lados).
const alisa = await p.eval(`(()=>{ const media = () => PTS.reduce((s, q) => s + rutAt(q[0], q[1]), 0) / PTS.length;
  const antes = media(); for (let n = 0; n < 50; n++) mudRelax(.2); const s10 = media();
  for (let n = 0; n < 890; n++) mudRelax(1); return { antes, s10, min15: media() }; })()`);
confere('trilha guarda 95% em 10 s e entre 50% e 90% em 15 min', alisa.s10 > alisa.antes * .95 && alisa.min15 > alisa.antes * .5 && alisa.min15 < alisa.antes * .9, alisa);

// Intenção: resposta "atola de verdade: no Atoleiro, quem para afunda e precisa de reduzida, bloqueio ou guincho".
// O jipe para 6 s no atoleiro mais fundo (bog >= 0,95) a 12 m de uma árvore; 20 s de acelerador, com reduzida e
// bloqueio automáticos, não o tiram do lugar; o guincho na árvore tira. No mesmo lugar: a barriga arrasta, a trilha
// passa do lençol d'água e as rodas patinando alisam o barro, que segura menos.
const atola = await p.eval(`(()=>{ const i = SPECS.findIndex(s => s.id === 'jipe'); buildAll('atoleiro'); mudReset();
  getMods(SPECS[i].id).winch = 'elec'; rebuildVehicle(i);
  let lugar = null;
  for (const t of trees) { for (let a = 0; a < 8 && !lugar; a++) { const x = t.x + Math.cos(a * Math.PI / 4) * 12, z = t.z + Math.sin(a * Math.PI / 4) * 12;
    sample(x, z); const h = S.h; if (S.bog < .95 || S.pud >= 0) continue;
    let plano = true; for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [t.x - x, t.z - z]]) { sample(x + dx, z + dz); if (Math.abs(S.h - h) > .35 || S.pud >= 0) plano = false; }
    if (plano && treesNear(x, z, 9).length === 0) lugar = { x, z, t }; } if (lugar) break; }
  if (!lugar) return { lugar: null };
  const { x, z, t } = lugar, dist = () => Math.hypot(t.x - car.pos.x, t.z - car.pos.z);
  PILOTO.posicionar(i, 'atoleiro', x, z, Math.atan2(t.x - x, t.z - z)); PILOTO.limpar();
  for (let n = 0; n < 6 * 120; n++) physStep(1 / 120);
  const d0 = dist(), fundo = Math.max(...W.map(w => w.zr));
  let barriga = 0, agua = 0;
  for (let n = 0; n < 20 * 120; n++) { PILOTO.dirige(t.x, t.z); keys.gas = true; physStep(1 / 120); barriga = Math.max(barriga, car.belly); agua = Math.max(agua, ...W.map(w => w.rutW)); }
  const d1 = dist(), reduzida = car.eng.low, bloqueio = car.eng.diffLock;
  const w = W.reduce((a, b) => slickAt(b.hp.x, b.hp.z) > slickAt(a.hp.x, a.hp.z) ? b : a), liso = slickAt(w.hp.x, w.hp.z), muLiso = w.S.mu;
  const guarda = MUD.list.map(b => b.smo.slice()); for (const b of MUD.list) b.smo.fill(0);
  physStep(1 / 120); const muFresco = w.S.mu; MUD.list.forEach((b, n) => b.smo.set(guarda[n]));
  PILOTO.limpar(); winchCand = findTarget(); const alvo = !!winchCand; toggleWinch();
  for (let n = 0; n < 30 * 120; n++) { keys.winch = true; physStep(1 / 120); }
  const d2 = dist(); PILOTO.limpar(); if (winch.on) toggleWinch(); running = false;
  return { lugar: [Math.round(x), Math.round(z)], fundo, andou: d0 - d1, reduzida, bloqueio, barriga, agua, liso, muLiso, muFresco, alvo, guincho: d1 - d2 }; })()`);
confere('achou atoleiro fundo perto de árvore', !!atola.lugar, atola.lugar);
if (atola.lugar) {
  confere('jipe parado no atoleiro fundo não sai com 20 s de acelerador (menos de 2 m)', atola.fundo > .2 && Math.abs(atola.andou) < 2 && atola.reduzida && atola.bloqueio, atola);
  confere('a barriga arrasta e a trilha junta água', atola.barriga > 0 && atola.agua > .02, { barriga: atola.barriga, agua: atola.agua });
  confere('barro alisado pela roda patinando segura menos', atola.liso > .3 && atola.muLiso < atola.muFresco * .95, { liso: atola.liso, muLiso: atola.muLiso, muFresco: atola.muFresco });
  confere('o guincho na árvore tira o jipe atolado (mais de 4 m)', atola.alvo && atola.guincho > 4, { alvo: atola.alvo, guincho: atola.guincho });
}

// Intenção: "as trilhas zeram na troca de mapa".
const troca = await p.eval(`(()=>{ const antes = MUD.list.length; buildAll('serra'); return { antes, depois: MUD.list.length, fundo: rutAt(${atola.lugar ? atola.lugar[0] : 0}, ${atola.lugar ? atola.lugar[1] : 0}) }; })()`);
confere('trocar de mapa apaga as trilhas', troca.antes > 0 && troca.depois === 0 && troca.fundo === 0, troca);

confere('sem erros no console', p.erros.length === 0, p.erros.slice(0, 5));
await p.fechar();
process.exit(falhas ? 1 : 0);
