'use strict';
/* ---------- Oficina (modificações) ---------- */
const MODS = {
  susp: { name: 'Suspensão', opts: [
    { id: 'orig', name: 'Original', desc: 'Acerto de fábrica, equilibrado.' },
    { id: 'sport', name: 'Esportiva', desc: 'Mais baixa e firme. Estável na terra batida, sofre nos buracos.', p: -.01, f: { restM: .8, maxcM: .72, kM: 1.4, cdM: 1.25, karM: 1.6, lift: -.07 } },
    { id: 'off', name: 'Off-road elevada', desc: 'Mais alta, com curso longo. Passa por tudo, mas inclina mais nas curvas.', p: .025, f: { restM: 1.25, maxcM: 1.3, kM: .85, karM: .8, lift: .14 } },
    { id: 'rally', name: 'Rally de longo curso', desc: 'Curso longo e muito amortecida. Engole buracos em alta velocidade.', p: .015, f: { restM: 1.12, maxcM: 1.25, kM: 1.05, cdM: 1.5, karM: 1.25, lift: .05 } },
    { id: 'coil', name: 'Coilover', desc: 'Rosca ajustável, baixa e muito firme. Faz curva no trilho.', p: .004, f: { restM: .74, maxcM: .66, kM: 1.6, cdM: 1.45, karM: 1.8, lift: -.1 } },
    { id: 'air', name: 'Bolsa de ar', desc: 'Macia, estável e nivelada. Conforto de estrada de terra.', p: .012, f: { restM: 1.05, maxcM: 1.05, kM: .9, cdM: 1.2, karM: 1.45, lift: .03 } },
    { id: 'leaf', name: 'Feixe de molas reforçado', desc: 'Pesado e duro, aguenta carga e pancada.', p: .03, f: { restM: 1.0, maxcM: .9, kM: 1.35, cdM: .95, karM: 1.3, lift: .02 } },
    { id: 'trophy', name: 'Trophy truck', desc: 'Curso gigantesco de rali do deserto. Voa em cima de buraco.', p: .04, f: { restM: 1.55, maxcM: 1.6, kM: .75, cdM: 1.7, karM: 1.1, lift: .2 } }
  ] },
  tsize: { name: 'Tamanho dos pneus', opts: [
    { id: 'xs', name: 'Rebaixado', desc: 'Pneu bem baixo, de rua. Ótimo no seco, ruim em qualquer buraco.', p: -.016, f: { radM: .8, gripM: 1.04 } },
    { id: 's', name: 'Aro menor', desc: 'Pneu mais baixo. Arranca mais forte, mas perde velocidade final e vão livre.', p: -.01, f: { radM: .88 } },
    { id: 'orig', name: 'Original', desc: 'Medida de fábrica.' },
    { id: 'm', name: 'Um número acima', desc: 'Um pouco mais alto, sem perder muita arrancada.', p: .012, f: { radM: 1.07 } },
    { id: 'l', name: 'Grande', desc: 'Mais alto e largo. Passa melhor no barro, arranca um pouco menos.', p: .025, f: { radM: 1.14 } },
    { id: 'xl', name: 'Gigante', desc: 'Pneus enormes. Atravessa atoleiros, mas pesa e deixa o veículo alto.', p: .05, f: { radM: 1.3 } },
    { id: 'monster', name: 'Monstro', desc: 'Pneu de monster truck. Sobe em cima de qualquer coisa e capota com a mesma facilidade.', p: .085, f: { radM: 1.5 } }
  ] },
  ttype: { name: 'Tipo de pneu', opts: [
    { id: 'orig', name: 'Misto', desc: 'Serve para terra e barro sem se destacar em nenhum.' },
    { id: 'mud', name: 'Lameiro', desc: 'Cravos grandes. Muita tração no barro, escorrega mais na terra seca.', p: .01, f: { dirt: .9, mud: 1.5 } },
    { id: 'gravel', name: 'Cascalho de rally', desc: 'Agarra muito na terra batida, mas patina no barro.', p: .004, f: { dirt: 1.13, mud: .78 } },
    { id: 'street', name: 'Esportivo', desc: 'Leve e rápido no seco, péssimo na lama e na água.', p: -.004, f: { dirt: 1.04, mud: .55, topM: 1.03 } },
    { id: 'paddle', name: 'Paddle de cravos', desc: 'Cravos em pá, como pneu de moto de morro. Crava na rampa e joga terra longe.', p: .02, f: { dirt: 1.2, mud: 1.65, topM: .96, tread: 'paddle' } },
    { id: 'claw', name: 'Garradeira gigante', desc: 'Garras enormes em V. Tração absurda no barro, na terra e na subida. Pesa e perde velocidade final.', p: .032, f: { dirt: 1.3, mud: 1.95, topM: .92, tread: 'claw' } }
  ] },
  track: { name: 'Espaçamento das rodas', noBike: true, opts: [
    { id: 'orig', name: 'Original', desc: 'Bitola de fábrica.' },
    { id: 'wide', name: 'Largo', desc: 'Rodas mais para fora. Bem mais estável, esterça um pouco pior.', p: .015, f: { trackAdd: .1, steerM: .96 } },
    { id: 'xwide', name: 'Extra largo', desc: 'Quase impossível de capotar, mas fica pesado de manobrar.', p: .03, f: { trackAdd: .2, steerM: .9 } }
  ] },
  engine: { name: 'Motor', opts: [
    { id: 'orig', name: 'Original', desc: 'Motor de fábrica.' },
    { id: 'prep', name: 'Preparado', desc: 'Admissão, escape e mapa novos. Mais força sem muito peso.', p: .01, f: { powM: 1.2, forceM: 1.12 } },
    { id: 'turbo', name: 'Turbo', desc: 'Um turbo grande. Muito mais potência, com peso extra do intercooler.', p: .025, f: { powM: 1.5, forceM: 1.25 } },
    { id: 'biturbo', name: 'Biturbo', desc: 'Dois turbos e reforço interno. Brutal, mas pesado e difícil de segurar.', p: .045, f: { powM: 1.85, forceM: 1.38 } }
  ] },
  turbo: { name: 'Turbo', opts: [
    { id: 'orig', name: 'Aspirado', desc: 'Sem turbo, resposta imediata no acelerador.' },
    { id: 'small', name: 'Turbo pequeno', desc: 'Sopra cedo. Muito tranco embaixo, ganho pequeno em cima.', p: .012, f: { powM: 1.22, forceM: 1.38 } },
    { id: 'mid', name: 'Turbo médio', desc: 'O equilibrado: empurra bem em toda a faixa.', p: .018, f: { powM: 1.5, forceM: 1.24 } },
    { id: 'big', name: 'Turbo grande', desc: 'Demora a soprar e perde embaixo, mas voa em cima.', p: .026, f: { powM: 1.9, forceM: 1.02 } },
    { id: 'twin', name: 'Biturbo', desc: 'Dois turbos em sequência. Caro em peso, brutal em tudo.', p: .04, f: { powM: 2.2, forceM: 1.3 } }
  ] },
  boost: { name: 'Pressão do turbo', opts: [
    { id: 'orig', name: '0,6 bar', desc: 'Pressão de fábrica. Só vale com turbo instalado.' },
    { id: 'b10', name: '1,0 bar', desc: 'Um tapa na pressão, ainda tranquilo para o motor.', p: .002, f: { boost: 1.12 } },
    { id: 'b14', name: '1,4 bar', desc: 'Pressão alta, o carro empurra forte.', p: .004, f: { boost: 1.26 } },
    { id: 'b18', name: '1,8 bar', desc: 'Pressão de competição. Muito ganho e muito peso de intercooler.', p: .008, f: { boost: 1.42 } }
  ] },
  exhaust: { name: 'Escapamento', opts: [
    { id: 'orig', name: 'Original', desc: 'Silencioso de fábrica.' },
    { id: 'sport', name: 'Esportivo', desc: 'Mais livre e mais barulhento. Um pouco mais de potência.', p: -.003, f: { powM: 1.04, exh: 'sport' } },
    { id: 'side', name: 'Lateral', desc: 'Saída na lateral, à moda antiga. Solta bem o motor.', p: .002, f: { powM: 1.06, exh: 'side' } },
    { id: 'high', name: 'Alto com snorkel', desc: 'Escape para cima e tomada de ar alta. Atravessa água sem medo.', p: .01, f: { powM: 1.03, water: .5, exh: 'high' } }
  ] },
  wheels: { name: 'Rodas', opts: [
    { id: 'orig', name: 'Aro de ferro', desc: 'Roda de aço, pesada e indestrutível.' },
    { id: 'alloy', name: 'Liga leve', desc: 'Mais leve, ajuda a acelerar e a frear.', p: -.006, f: { rim: 'alloy' } },
    { id: 'sport', name: 'Liga esportiva', desc: 'Aro largo e escuro, bem leve, com pneu mais colado no seco.', p: -.01, f: { rim: 'sport', gripM: 1.03 } },
    { id: 'chrome', name: 'Cromada', desc: 'Puro estilo, e um pouco mais de peso.', p: .006, f: { rim: 'chrome' } },
    { id: 'beadlock', name: 'Beadlock', desc: 'Trava o pneu no aro, permite rodar murcho e agarrar mais no barro.', p: .008, f: { rim: 'beadlock', mud: 1.12 } },
    { id: 'tractor', name: 'Aro de trator', desc: 'Aro estreito com pneu de garras enormes. Come barro, mas pesa e trepida.', p: .02, f: { rim: 'tractor', mud: 1.3, gripM: .94 } }
  ] },
  hood: { name: 'Capô', opts: [
    { id: 'orig', name: 'Original', desc: 'Chapa de fábrica.' },
    { id: 'scoop', name: 'Com tomada de ar', desc: 'Entrada de ar sobre o motor.', p: .003, f: { hood: 'scoop' } },
    { id: 'fiber', name: 'De fibra', desc: 'Bem mais leve que o original, com presilhas.', p: -.022, f: { hood: 'fiber' } },
    { id: 'vent', name: 'Vazado com saídas', desc: 'Saídas de calor e presilhas de competição.', p: -.012, f: { hood: 'vent' } }
  ] },
  bumper: { name: 'Para-choque', opts: [
    { id: 'orig', name: 'Original', desc: 'O de fábrica.' },
    { id: 'tube', name: 'Tubular', desc: 'Tubos leves na frente e atrás, protegem sem pesar muito.', p: .01, f: { bump: 'tube' } },
    { id: 'heavy', name: 'Impulsão pesado', desc: 'Chapa grossa com ganchos. Aguenta empurrar outro veículo.', p: .032, f: { bump: 'heavy' } },
    { id: 'sport', name: 'Esportivo baixo', desc: 'Leve e rente ao chão. Bonito, mas raspa em tudo.', p: -.01, f: { bump: 'sport', aeroM: .95 } }
  ] },
  lights: { name: 'Faróis', opts: [
    { id: 'orig', name: 'Original', desc: 'Só os faróis de fábrica.' },
    { id: 'fog', name: 'Faróis de milha', desc: 'Par de milhas no para-choque.', p: .003, f: { lights: 'fog' } },
    { id: 'bar', name: 'Barra de LED', desc: 'Barra no teto, para trilha de madrugada.', p: .006, f: { lights: 'bar' } },
    { id: 'full', name: 'Kit completo', desc: 'Barra no teto e milhas na frente.', p: .01, f: { lights: 'full' } }
  ] },
  kit: { name: 'Body kit', opts: [
    { id: 'orig', name: 'Original', desc: 'Carroceria de fábrica.' },
    { id: 'light', name: 'Leve em fibra', desc: 'Painéis de fibra de carbono. Bem mais leve, sem proteção nenhuma.', p: -.07, f: {} },
    { id: 'prot', name: 'Proteção off-road', desc: 'Para-choque de impulsão, protetores laterais e faróis extras. Pesado, mas sofre menos na água.', p: .06, f: { water: .55 } },
    { id: 'aero', name: 'Aerodinâmico', desc: 'Aerofólio, saias e defletor. Mais aderência em alta e menos arrasto.', p: .015, f: { gripM: 1.06, aeroM: .85, topM: 1.04 } }
  ] },
  winch: { name: 'Guincho', noBike: true, opts: [
    { id: 'orig', name: 'Sem guincho', desc: 'Nada na frente do para-choque.' },
    { id: 'elec', name: 'Guincho elétrico', desc: 'Cabo de 30 m com força moderada. Resolve a maioria dos atoleiros.', p: .02, f: { winch: [1.4, 30, 2.0] } },
    { id: 'hyd', name: 'Guincho hidráulico', desc: 'Cabo de 45 m e muita força. Tira o veículo de qualquer buraco.', p: .035, f: { winch: [2.2, 45, 2.6] } }
  ] },
  paint: { name: 'Pintura', opts: [
    { id: 'orig', name: 'Original', desc: 'Cor de fábrica.' },
    { id: 'branco', name: 'Branco', color: 0xe9e9e4 }, { id: 'vermelho', name: 'Vermelho', color: 0x9e1f1a },
    { id: 'azul', name: 'Azul', color: 0x1f4f8f }, { id: 'preto', name: 'Preto', color: 0x1f1f21 },
    { id: 'amarelo', name: 'Amarelo', color: 0xe2a91e }, { id: 'verde', name: 'Verde oliva', color: 0x4d5d33 },
    { id: 'laranja', name: 'Laranja', color: 0xc4561d }
  ] }
};
let modStore = {};
try { modStore = JSON.parse(localStorage.getItem('trilha-barro-mods') || '{}') || {}; } catch (e) { modStore = {}; }
const getMods = id => (modStore[id] = modStore[id] || {});
const saveMods = () => { try { localStorage.setItem('trilha-barro-mods', JSON.stringify(modStore)); } catch (e) { } };
// sem escolha salva vale a opção original, que nem sempre é a primeira da lista (pneus)
const modPick = (cat, id) => MODS[cat].opts.find(o => o.id === id) || MODS[cat].opts.find(o => o.id === 'orig') || MODS[cat].opts[0];
const modOpt = (id, cat) => modPick(cat, getMods(id)[cat]);

function effSpec(i, mods) {
  const b = SPECS[i], src = mods || getMods(b.id);
  const pick = c => modPick(c, src[c]);
  const sel = Object.keys(MODS).map(pick);
  const mul = k => sel.reduce((a, o) => a * ((o.f && o.f[k]) || 1), 1);
  const add = k => sel.reduce((a, o) => a + ((o.f && o.f[k]) || 0), 0);
  const str = k => { let v = null; for (const o of sel) if (o.f && o.f[k]) v = o.f[k]; return v; };
  const mass = b.mass * (1 + sel.reduce((a, o) => a + (o.p || 0), 0));
  const mr = mass / b.mass, radM = mul('radM'), size = b.rest / .5;
  const lift = add('lift') * size;
  const halfT = Math.max(.3, ...b.mounts.map(q => Math.abs(q[0])));
  const trackAdd = b.bike ? 0 : add('trackAdd') * halfT / .8;
  const e = Object.assign({}, b);
  e.base = b; e.mass = mass;
  const tw = radM > 1 ? 1 + (radM - 1) * .9 : 1;
  e.rad = b.rad * radM; e.tireW = b.tireW * tw;
  // o pneu novo vale para todas as rodas: a traseira das motos de morro e as rodas da bancada tinham raios próprios
  if (b.radRear) e.radRear = b.radRear * radM;
  if (b.tireWRear) e.tireWRear = b.tireWRear * tw;
  if (b.wheelInfo) e.wheelInfo = b.wheelInfo.map(w => Object.assign({}, w, { rad: w.rad * radM }));
  e.rest = b.rest * mul('restM'); e.maxc = b.maxc * mul('maxcM');
  e.k = b.k * mul('kM') * mr; e.cd = b.cd * mul('cdM') * mr; e.kar = b.kar * mul('karM') * mr;
  e.mounts = b.mounts.map(([x, y, z]) => [x + Math.sign(x) * trackAdd, y - lift, z]);
  // 6x6 e 6 rodas: o terceiro eixo é um contato de verdade, e a mola de cada roda divide a carga por seis
  if (b.tandem && e.mounts.length === 4) {
    for (const m of e.mounts.slice(2)) e.mounts.push([m[0], m[1], m[2] - b.tandem * 2]);
    e.k *= 4 / 6; e.cd *= 4 / 6; e.kar *= 4 / 6;
  }
  const tr = (halfT + trackAdd) / halfT;
  e.inertia = new V3(b.inertia.x * mr, b.inertia.y * mr * (1 + (tr - 1) * .5), b.inertia.z * mr * tr * tr);
  const boost = pick('turbo').id === 'orig' ? 1 : mul('boost');
  const powM = mul('powM') * boost;
  e.power = b.power * powM;
  e.force = b.force * mul('forceM') * (.35 + .65 * boost) / Math.sqrt(radM);
  e.top = b.top * Math.sqrt(radM) * (1 + (powM - 1) * .22) * mul('topM');
  e.grip = (b.grip || 1) * mul('gripM') * mul('dirt');
  e.mudGrip = (b.mudGrip || 1) * mul('mud') * (radM > 1 ? 1 + (radM - 1) * .6 : 1);
  e.aero = b.aero * mul('aeroM');
  e.waterM = mul('water');
  e.steer = b.steer * mul('steerM');
  e.rim = str('rim') || 'iron'; e.tread = str('tread');
  e.hoodMod = str('hood'); e.bumpMod = str('bump'); e.lightsMod = str('lights'); e.exhMod = str('exh');
  e.kit = src.kit || 'orig';
  const paint = pick('paint'); if (paint.color) e.color = paint.color;
  if (e.kit === 'light') { e.rough = .22; e.metal = .55; }
  const wf = str('winch');
  e.winch = wf && !b.bike ? { force: mass * G * wf[0], range: wf[1], speed: wf[2], k: mass * 80, c: mass * 9, big: wf[0] > 2 } : null;
  let zmax = 0; for (const c of b.corners) zmax = Math.max(zmax, c.z);
  const A0 = b.anchors || {};
  let xm = 0, zmin = 0; for (const c of b.corners) { xm = Math.max(xm, Math.abs(c.x)); zmin = Math.min(zmin, c.z); }
  e.hookRear = A0.rear ? new V3(0, A0.rear[1] + .1 * (A0.sc || 1), A0.rear[0] - .1 * (A0.sc || 1)) : new V3(0, 0, zmin);
  e.bodyR = xm + .05;
  const nC = Math.max(2, Math.ceil((zmax - zmin) / (2 * e.bodyR)) + 1);
  e.colZ = Array.from({ length: nC }, (_, k) => lerp(zmin + e.bodyR * .8, zmax - e.bodyR * .8, k / (nC - 1)));
  e.hook = A0.front ? new V3(0, A0.front[1] + .12 * (A0.sc || 1), A0.front[0] + .12 * (A0.sc || 1)) : new V3(0, 0, zmax);
  e.camH = (b.camH || 0) + lift + (e.rad - b.rad);
  e.pt = ptOf(e);
  return e;
}

function statsOf(e) {
  const top = Math.min(e.top, Math.cbrt(e.power / e.aero) * 3.6);
  const pw = e.power / e.mass, a = Math.min(e.force, e.mass * G * .95 * e.grip) / e.mass;
  const comp = e.mass * G / Math.max(4, e.mounts.length) / e.k;
  const h = e.rad + e.rest - comp - e.mounts[0][1];
  const ssf = e.bike ? 1.15 : Math.max(.3, ...e.mounts.map(q => Math.abs(q[0]))) / h;
  const off = e.mudGrip * .5 + e.rad * 1.2 + e.maxc + (e.rwd ? -.2 : 0) - (e.waterM - 1) * .4 + (e.winch ? e.winch.range / 100 : 0);
  const c = x => clamp(x, 0, 1) * 5;
  return {
    s: [c((top - 60) / 130), c(.35 * a / 10 + .65 * pw / 170), c((e.grip - .72) / .6), c((ssf - .55) / .7 + (e.kar / e.mass - 8) / 40), c((off - .8) / 1.3)],
    kg: e.mass, cv: e.power / 735.5
  };
}
const STATN = ['Velocidade', 'Aceleração', 'Aderência', 'Estabilidade', 'Off-road'];
const nf = n => Math.round(n).toLocaleString('pt-BR');
function deltaTxt(a, b, unit, inv) {
  const d = Math.round(a - b);
  return d === 0 ? '' : ' <em class="' + ((d > 0) !== !!inv ? 'pos' : 'neg') + '">' + (d > 0 ? '+' : '−') + nf(Math.abs(d)) + ' ' + unit + '</em>';
}
function statsHTML(e) {
  const cur = statsOf(e), base = statsOf(Object.assign({}, e.base, { base: e.base, mudGrip: 1, waterM: 1, grip: e.base.grip || 1 }));
  const bars = STATN.map((n, k) => {
    const cv = cur.s[k], bv = base.s[k], lo = Math.min(cv, bv), hi = Math.max(cv, bv);
    return '<dt>' + n + '</dt><dd class="bar" aria-label="' + cv.toFixed(1).replace('.', ',') + ' de 5"><i class="fill" style="width:' + lo * 20 + '%"></i>' +
      (hi - lo > .04 ? '<i class="' + (cv > bv ? 'up' : 'down') + '" style="left:' + lo * 20 + '%;width:' + (hi - lo) * 20 + '%"></i>' : '') + '</dd>';
  }).join('');
  const nums = '<div class="nums"><span>Peso <b>' + nf(cur.kg) + ' kg</b>' + deltaTxt(cur.kg, base.kg, 'kg', true) + '</span>' +
    '<span>Potência <b>' + nf(cur.cv) + ' cv</b>' + deltaTxt(cur.cv, base.cv, 'cv') + '</span></div>';
  return { bars, nums };
}

// peças de tunagem visuais: para-choque, capô, faróis, escapamento
function addParts(v, e) {
  const A = e.anchors; if (!A) return;
  const { box, bar, cyl, M } = v, sc = A.sc || 1, carbon = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: .32, metalness: .5 });
  const F = A.front, R = A.rear, S = A.side, Rf = A.roof, H = A.hood;
  if (e.bumpMod && F) {
    const [fz, fy, hw] = F, z = fz + .06 * sc;
    if (e.bumpMod === 'tube') {
      bar(M.metal, .05 * sc, -hw, fy + .06 * sc, z, hw, fy + .06 * sc, z);
      for (const s of [1, -1]) {
        bar(M.metal, .045 * sc, s * hw, fy + .06 * sc, z, s * hw * .75, fy + .06 * sc, fz - .18 * sc);
        bar(M.metal, .04 * sc, s * hw * .6, fy + .06 * sc, z, s * hw * .6, fy + .42 * sc, z - .02 * sc);
      }
      bar(M.metal, .04 * sc, -hw * .6, fy + .42 * sc, z - .02 * sc, hw * .6, fy + .42 * sc, z - .02 * sc);
      if (R) { const [rz, ry, rhw] = R; bar(M.metal, .05 * sc, -rhw, ry + .06 * sc, rz - .06 * sc, rhw, ry + .06 * sc, rz - .06 * sc); }
    } else if (e.bumpMod === 'heavy') {
      box(hw * 2.1, .3 * sc, .18 * sc, M.trim, 0, fy + .05 * sc, z);
      for (const s of [1, -1]) {
        box(.14 * sc, .16 * sc, .12 * sc, M.red, s * hw * .5, fy + .05 * sc, z + .08 * sc);
        bar(M.metal, .05 * sc, s * hw * .8, fy + .05 * sc, z, s * hw * .8, fy + .5 * sc, z - .04 * sc);
        bar(M.metal, .04 * sc, s * hw * .8, fy + .5 * sc, z - .04 * sc, s * hw * .8, fy + .5 * sc, fz - .3 * sc);
      }
      bar(M.metal, .05 * sc, -hw * .8, fy + .5 * sc, z - .04 * sc, hw * .8, fy + .5 * sc, z - .04 * sc);
      if (R) { const [rz, ry, rhw] = R; box(rhw * 2.05, .28 * sc, .16 * sc, M.trim, 0, ry + .04 * sc, rz - .05 * sc); }
    } else if (e.bumpMod === 'sport') {
      box(hw * 2.1, .1 * sc, .3 * sc, carbon, 0, fy - .04 * sc, z + .02 * sc);
      if (R) { const [rz, ry, rhw] = R; box(rhw * 2.0, .1 * sc, .26 * sc, carbon, 0, ry - .04 * sc, rz - .04 * sc); }
    }
  }
  if (e.hoodMod && H) {
    const [hy, hz, hl] = H;
    if (e.hoodMod === 'scoop') {
      const sp = box(.42 * sc, .12 * sc, .5 * sc, M.body, 0, hy + .07 * sc, hz + .1 * sc);
      box(.36 * sc, .08 * sc, .04 * sc, M.dark, 0, hy + .09 * sc, hz + .34 * sc);
    } else if (e.hoodMod === 'fiber') {
      box(.9 * sc, .015, hl * .92, carbon, 0, hy + .05 * sc, hz);
      for (const s of [1, -1]) for (const dz of [-hl * .42, hl * .42]) cyl(.03 * sc, .04 * sc, M.metal, s * .38 * sc, hy + .07 * sc, hz + dz);
    } else if (e.hoodMod === 'vent') {
      for (const s of [1, -1]) for (let k = 0; k < 3; k++) box(.26 * sc, .02, .07 * sc, M.dark, s * .3 * sc, hy + .06 * sc, hz + (k - 1) * .16 * sc);
      for (const s of [1, -1]) for (const dz of [-hl * .42, hl * .42]) cyl(.03 * sc, .04 * sc, M.metal, s * .38 * sc, hy + .07 * sc, hz + dz);
    }
  }
  if (e.lightsMod) {
    const fog = e.lightsMod === 'fog' || e.lightsMod === 'full';
    const barL = e.lightsMod === 'bar' || e.lightsMod === 'full';
    if (fog && F) {
      const [fz, fy, hw] = F;
      for (const s of [1, -1]) {
        cyl(.1 * sc, .08 * sc, M.lamp, s * hw * .45, fy + .22 * sc, fz + .08 * sc, Math.PI / 2);
        bar(M.metal, .015 * sc, s * hw * .45, fy + .06 * sc, fz - .02 * sc, s * hw * .45, fy + .2 * sc, fz + .04 * sc);
      }
    }
    if (barL && Rf) {
      const [ry, rc, hw] = Rf;
      box(hw * 1.5, .1 * sc, .1 * sc, M.dark, 0, ry + .13 * sc, rc + .5 * sc);
      box(hw * 1.42, .07 * sc, .03 * sc, M.lamp, 0, ry + .13 * sc, rc + .55 * sc);
      for (const s of [1, -1]) bar(M.metal, .02 * sc, s * hw * .7, ry + .01 * sc, rc + .45 * sc, s * hw * .7, ry + .11 * sc, rc + .5 * sc);
    } else if (barL && F) {
      const [fz, fy, hw] = F;
      box(hw * 1.2, .09 * sc, .08 * sc, M.dark, 0, fy + .5 * sc, fz + .04 * sc);
      box(hw * 1.1, .06 * sc, .03 * sc, M.lamp, 0, fy + .5 * sc, fz + .08 * sc);
    }
  }
  if (e.exhMod && S) {
    const [sx, sy, z0, z1] = S;
    if (e.exhMod === 'sport') {
      cyl(.05 * sc, .7 * sc, M.metal, sx * .55, sy + .02 * sc, z0 + .1 * sc, Math.PI / 2);
      cyl(.075 * sc, .18 * sc, M.metal, sx * .55, sy + .04 * sc, z0 - .28 * sc, Math.PI / 2);
    } else if (e.exhMod === 'side') {
      cyl(.07 * sc, (z1 - z0) * .5, M.metal, sx + .05 * sc, sy + .08 * sc, (z0 + z1) / 2 - .1 * sc, Math.PI / 2);
      for (const dz of [-.3, .3]) bar(M.metal, .02 * sc, sx, sy + .2 * sc, (z0 + z1) / 2 + dz, sx + .05 * sc, sy + .08 * sc, (z0 + z1) / 2 + dz);
    } else if (e.exhMod === 'high') {
      const zc = Rf ? Rf[1] - Rf[3] : (z0 + z1) / 2;
      const top = (Rf ? Rf[0] : sy + 1.4 * sc) + .35 * sc;
      bar(M.metal, .06 * sc, sx * .92, sy + .1 * sc, zc, sx * .92, top, zc);
      cyl(.07 * sc, .12 * sc, M.dark, sx * .92, top + .06 * sc, zc);
      // snorkel do outro lado
      bar(M.trim, .06 * sc, -sx * .92, sy + .3 * sc, zc + .6 * sc, -sx * .92, top - .1 * sc, zc + .55 * sc);
      box(.16 * sc, .1 * sc, .2 * sc, M.trim, -sx * .92, top - .05 * sc, zc + .62 * sc);
    }
  }
}

function addKit(v, e) {
  const A = e.anchors; if (!A || e.kit === 'orig') return;
  const { box, bar, M } = v, sc = A.sc || 1, r = .035 * sc;
  const carbon = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: .3, metalness: .5 });
  if (e.kit === 'prot') {
    if (A.front) {
      const [fz, fy, hw] = A.front, z = fz + .08 * sc;
      for (const s of [1, -1]) {
        bar(M.metal, r, s * hw, fy, z, s * hw, fy + .62 * sc, z + .04 * sc);
        bar(M.metal, r, s * hw, fy + .62 * sc, z + .04 * sc, s * hw * .35, fy + .7 * sc, z + .06 * sc);
        const l = v.cyl(.09 * sc, .07 * sc, M.lamp, s * hw * .55, fy + .8 * sc, z + .05 * sc, Math.PI / 2);
      }
      bar(M.metal, r, -hw * .35, fy + .7 * sc, z + .06 * sc, hw * .35, fy + .7 * sc, z + .06 * sc);
      bar(M.metal, r, -hw, fy + .3 * sc, z + .02 * sc, hw, fy + .3 * sc, z + .02 * sc);
      box(hw * 2.1, .12 * sc, .1 * sc, M.dark, 0, fy, z);
    }
    if (A.rear) { const [rz, ry, hw] = A.rear; bar(M.metal, r * 1.2, -hw, ry, rz - .06 * sc, hw, ry, rz - .06 * sc); }
    if (A.side) {
      const [sx, sy, z0, z1] = A.side;
      for (const s of [1, -1]) bar(M.metal, r * 1.1, s * (sx + .03), sy, z0, s * (sx + .03), sy, z1);
    }
    if (A.roof) {
      const [ry, rc, hw, hl] = A.roof, y = ry + .08 * sc;
      for (const s of [1, -1]) {
        bar(M.metal, r * .8, s * hw, y, rc - hl, s * hw, y, rc + hl);
        bar(M.metal, r * .8, -hw, y, rc + s * hl, hw, y, rc + s * hl);
      }
      bar(M.metal, r * .6, -hw, y, rc, hw, y, rc);
      for (let k = 0; k < 4; k++) v.cyl(.08 * sc, .07 * sc, M.lamp, -hw * .75 + k * hw * .5, y + .1 * sc, rc + hl, Math.PI / 2);
    }
    if (A.bikeBars) for (const s of [1, -1]) {
      bar(M.metal, .02, s * .2, .3, .28, s * .24, -.02, .22);
      bar(M.metal, .02, s * .24, -.02, .22, s * .18, -.1, -.1);
    }
  } else if (e.kit === 'aero') {
    if (A.wing) {
      const [wy, wz, hw] = A.wing;
      box(hw * 2, .05 * sc, .42 * sc, carbon, 0, wy + .2 * sc, wz);
      for (const s of [1, -1]) { box(.03 * sc, .26 * sc, .46 * sc, carbon, s * hw, wy + .14 * sc, wz); box(.05 * sc, .22 * sc, .08 * sc, carbon, s * hw * .6, wy + .06 * sc, wz); }
    }
    if (A.side) { const [sx, sy, z0, z1] = A.side; for (const s of [1, -1]) box(.06 * sc, .14 * sc, z1 - z0, carbon, s * (sx + .03), sy, (z0 + z1) / 2); }
    if (A.front) { const [fz, fy, hw] = A.front; box(hw * 2.3, .035 * sc, .26 * sc, carbon, 0, fy - .08 * sc, fz + .05 * sc); }
    if (A.deflector) { const [dy, dz, hw] = A.deflector; const d = box(hw * 2, .5 * sc, .06, carbon, 0, dy, dz); d.rotation.x = -.5; }
    if (A.bikeBars) { box(.2, .02, .5, carbon, 0, .47, -.62); const ws = box(.24, .22, .02, M.glass, 0, .82, .5, v.group, false); ws.rotation.x = -.4; }
  } else if (e.kit === 'light') {
    if (A.side) { const [sx, sy, z0, z1] = A.side; for (const s of [1, -1]) box(.012, .07 * sc, (z1 - z0) * .9, carbon, s * (sx + .015), sy + .32 * sc, (z0 + z1) / 2); }
    if (A.hood) { const [hy, hz, hl] = A.hood; box(.5 * sc, .012, hl, carbon, 0, hy, hz); }
    if (A.bikeBars) box(.31, .02, .47, carbon, 0, .56, .14);
  }
}

vehicles = SPECS.map((sp, i) => makeVehicle(effSpec(i)));
function rebuildVehicle(i) {
  scene.remove(vehicles[i].group);
  vehicles[i] = makeVehicle(effSpec(i));
  if (i === vIdx) { switchVehicle(i, true); veh.group.scale.setScalar(.92); }
  else vehicles[i].group.visible = false;
}
