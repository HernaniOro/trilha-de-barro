'use strict';
/* ---------- Montagem livre: monte um veículo peça por peça ---------- */
const PARTS = {
  chassi: { n: 'Chassi curto', m: 190, s: [1.6, .18, 3.2], c: 0x3c3c40, base: 1, d: 'Base do veículo. Tudo precisa ficar em cima dele.' },
  chassiL: { n: 'Chassi longo', m: 260, s: [1.7, .2, 4.6], c: 0x3c3c40, base: 1, d: 'Mais espaço para peças, mas pesa mais.' },
  roda: { n: 'Roda média', m: 30, w: .34, d: 'Precisa ficar fora da largura do chassi, duas na frente e duas atrás.' },
  rodaG: { n: 'Roda grande', m: 44, w: .45, d: 'Mais vão livre e mais agarre no barro.' },
  rodaXG: { n: 'Roda gigante', m: 68, w: .58, d: 'Passa por cima de tudo, mas é pesada.' },
  motor16: { n: 'Motor 1.6', m: 120, s: [.6, .5, .62], c: 0x63676b, e: 60000, rpm: 6800, d: 'Motor leve de rua.' },
  motorV8: { n: 'Motor V8', m: 235, s: [.82, .6, .82], c: 0x6d5a3c, e: 185000, rpm: 6200, d: 'Muita potência, muito peso.' },
  motorD: { n: 'Motor diesel', m: 300, s: [.8, .68, .92], c: 0x43484b, e: 130000, rpm: 4200, tq: 1.5, d: 'Pouca rotação, muito tranco.' },
  moto1000: { n: 'Motor 1000cc', m: 75, s: [.44, .42, .46], c: 0x8a8f93, e: 95000, rpm: 10500, d: 'Motor de moto: leve e esperto.' },
  turbo: { n: 'Turbo', m: 24, s: [.3, .3, .3], c: 0xb0632a, t: 1.35, d: 'Precisa ficar a menos de 1,3 m de um motor.' },
  turboG: { n: 'Turbo grande', m: 38, s: [.4, .4, .4], c: 0xd47f28, t: 1.65, d: 'Mais pressão ainda. Dois por motor é o limite.' },
  tanque: { n: 'Tanque', m: 48, s: [.72, .36, .54], c: 0x9aa0a4, d: 'Peso extra, ajuda a equilibrar o carro.' },
  banco: { n: 'Banco do piloto', m: 22, s: [.5, .55, .55], c: 0x2e2621, seat: 1, d: 'Obrigatório: é de onde você dirige.' },
  gaiola: { n: 'Gaiola de aço', m: 80, s: [1.55, 1.05, 1.9], c: 0xb5322a, cage: 1, d: 'Tubo de aço comum: forte, barato e pesado. Pega a cor da lataria.' },
  gaiolaAl: { n: 'Gaiola de alumínio', m: 44, s: [1.55, 1.05, 1.9], c: 0xd4d7da, cage: 1, d: 'Metade do peso do aço, brilho de alumínio polido.' },
  gaiolaCromo: { n: 'Gaiola de cromo-molibdênio', m: 55, s: [1.55, 1.05, 1.9], c: 0x4e5a6a, cage: 1, d: 'O tubo das competições: leve e muito resistente.' },
  gaiolaCarbono: { n: 'Gaiola de fibra de carbono', m: 26, s: [1.55, 1.05, 1.9], c: 0x1c1d20, cage: 1, d: 'Trama de carbono, levíssima. A mais cara da bancada.' },
  gaiolaTitanio: { n: 'Gaiola de titânio', m: 34, s: [1.55, 1.05, 1.9], c: 0xb7a98a, cage: 1, d: 'Tubos finos de titânio, quase tão leves quanto carbono.' },
  santantonio: { n: 'Santantônio', m: 30, s: [1.5, .9, .8], c: 0xb5322a, cage: 1, d: 'Só o arco atrás dos bancos, com duas escoras.' },
  gaiolaTeto: { n: 'Gaiola com teto', m: 105, s: [1.6, 1.1, 2.0], c: 0xb5322a, cage: 1, d: 'Gaiola de aço com chapa no teto e barras laterais.' },
  chassiCarbono: { n: 'Chassi de carbono', m: 85, s: [1.5, .2, 3.0], c: 0x1c1d20, base: 1, d: 'Monobloco de fibra de carbono: leve demais.' },
  cabine: { n: 'Cabine fechada', m: 170, s: [1.66, 1.1, 1.6], c: 0xb9bcc0, d: 'Fecha o posto de pilotagem.' },
  cacamba: { n: 'Caçamba', m: 115, s: [1.66, .62, 1.9], c: 0x7a7d80, d: 'Espaço de carga na traseira.' },
  parachoque: { n: 'Para-choque', m: 45, s: [1.8, .3, .25], c: 0x2b2b2d, d: 'Aguenta as batidas da frente.' },
  asa: { n: 'Aerofólio', m: 18, s: [1.5, .08, .4], c: 0x18181a, aero: .88, d: 'Menos arrasto e um pouco mais de aderência.' },
  guincho: { n: 'Guincho', m: 42, s: [.5, .26, .3], c: 0x8a8f93, winch: 1, d: 'Precisa ficar na ponta da frente do chassi.' },
  lastro: { n: 'Lastro de chumbo', m: 130, s: [.5, .2, .5], c: 0x4a4a52, d: 'Peso puro, para jogar tração onde você quiser.' },
  rodaXS: { n: 'Roda pequena', m: 18, w: .24, d: 'Aro baixinho, de kart. Acelera fácil e raspa em tudo.' },
  rodaP: { n: 'Roda curta', m: 24, w: .29, d: 'Pouco vão livre, boa em piso firme.' },
  rodaMonstro: { n: 'Roda monstro', m: 95, w: .72, d: 'Pneu de monster truck. Sobe em qualquer coisa e pesa muito.' },
  rodaMoto: { n: 'Roda de moto', m: 16, w: .33, d: 'Estreita, para chassi de moto.' },
  rodaMotoT: { n: 'Roda traseira de moto', m: 26, w: .5, d: 'Pneu paddle grande, para cravar na subida.' },
  rodaPaddle: { n: 'Roda paddle', m: 42, w: .44, tread: 'paddle', gw: 1.22, mw: 1.65, d: 'Cravos em pá: crava na rampa e joga terra longe.' },
  rodaGarra: { n: 'Roda garradeira', m: 60, w: .5, tread: 'claw', gw: 1.3, mw: 1.95, d: 'Garras enormes em V. Tração absurda no barro e na subida.' },
  rodaGarraXG: { n: 'Garradeira gigante', m: 92, w: .66, tread: 'claw', gw: 1.34, mw: 2.05, d: 'Garradeira de trator, alta e larguíssima. Nada escorrega.' },
  rodaMotoGarra: { n: 'Traseira de moto garradeira', m: 32, w: .54, tread: 'paddle', gw: 1.32, mw: 1.75, d: 'Paddle de moto de morro, crava até em parede.' },
  chassiW: { n: 'Chassi largo', m: 250, s: [2.1, .2, 3.6], c: 0x3c3c40, base: 1, d: 'Bitola larga, bem difícil de capotar.' },
  chassiT: { n: 'Chassi tubular', m: 130, s: [1.5, .22, 3.0], c: 0xb5322a, base: 1, tube: 1, d: 'Estrutura de gaiola: leve e resistente.' },
  motoQuadro: { n: 'Quadro de moto', m: 55, s: [.34, .5, 1.5], c: 0x2a5da8, base: 1, bike: 1, d: 'Base de moto. Use duas rodas, banco e guidão.' },
  balanca: { n: 'Balança estendida', m: 22, s: [.3, .12, 1.2], c: 0x8d9095, d: 'Alonga a traseira da moto e segura o empinamento.' },
  garfo: { n: 'Garfo dianteiro', m: 18, s: [.34, .9, .2], c: 0x8d9095, d: 'Suspensão da roda da frente da moto.' },
  guidao: { n: 'Guidão', m: 6, s: [.8, .12, .14], c: 0x24242a, bar: 1, d: 'Direção de moto e quadriciclo.' },
  bancoMoto: { n: 'Banco de moto', m: 9, s: [.28, .14, .8], c: 0x2e2621, seat: 1, d: 'Banco baixo e comprido.' },
  tanqueMoto: { n: 'Tanque de moto', m: 14, s: [.34, .26, .5], c: 0xd47f28, d: 'Tanque pequeno entre as pernas.' },
  coletor: { n: 'Coletor de escape', m: 14, s: [.4, .24, .4], c: 0x8d9095, pw: 1.03, d: 'Coletor livre: um pouco mais de potência.' },
  ponteira: { n: 'Ponteira esportiva', m: 10, s: [.22, .22, .7], c: 0x9aa0a4, pw: 1.03, d: 'Escape mais solto e barulhento.' },
  escapeLat: { n: 'Escape lateral', m: 20, s: [.2, .2, 1.6], c: 0x9aa0a4, pw: 1.05, d: 'Saída na lateral, à moda antiga.' },
  escapeAlto: { n: 'Escape alto', m: 24, s: [.22, 1.3, .22], c: 0x9aa0a4, pw: 1.04, water: .6, d: 'Sobe acima da carroceria: atravessa água funda.' },
  radiador: { n: 'Radiador', m: 26, s: [.8, .5, .12], c: 0x3c6a72, pw: 1.03, d: 'Segura a temperatura do motor forçado.' },
  intercooler: { n: 'Intercooler', m: 30, s: [.9, .32, .16], c: 0x6d7d86, pw: 1.06, d: 'Esfria o ar do turbo e libera mais pressão.' },
  snorkel: { n: 'Snorkel', m: 12, s: [.16, 1.3, .16], c: 0x2b2b2d, water: .5, d: 'Tomada de ar alta para travessia de água.' },
  bagageiro: { n: 'Bagageiro', m: 28, s: [1.3, .12, 1.2], c: 0x8d9095, d: 'Rack de teto com estrado de tubos.' },
  farol: { n: 'Barra de faróis', m: 9, s: [1.1, .14, .12], c: 0xf0e2b0, d: 'Ilumina a trilha de madrugada.' },
  placa: { n: 'Placa de número', m: 3, s: [.5, .4, .04], c: 0xe9e9e4, d: 'Só estilo, quase sem peso.' },
  suspComum: { n: 'Mola e amortecedor', m: 28, s: [.22, .5, .22], c: 0xc9b23a, sp: [.45, .8, 1, 1], d: 'Conjunto padrão, equilibrado.' },
  suspCoil: { n: 'Coilover esportivo', m: 34, s: [.2, .42, .2], c: 0xd0302a, sp: [.33, .7, 1.55, 1.4], d: 'Baixo e firme: curva de trilho, sofre nos buracos.' },
  suspFeixe: { n: 'Feixe de molas', m: 62, s: [.26, .18, 1.1], c: 0x3c3f44, sp: [.47, .72, 1.3, .9], d: 'Robusto e pesado, aguenta muita carga.' },
  suspAr: { n: 'Bolsa de ar', m: 44, s: [.3, .36, .3], c: 0x24242a, sp: [.5, .8, .9, 1.15], d: 'Macia e estável, segura bem a carroceria.' },
  suspLong: { n: 'Long travel', m: 55, s: [.24, .7, .24], c: 0x2a7ab5, sp: [.64, .85, .8, 1.25], d: 'Curso longo: passa por cima de buraco em alta.' },
  suspTrofeu: { n: 'Trophy truck', m: 78, s: [.28, .9, .28], c: 0xe0661c, sp: [.82, .86, .72, 1.45], d: 'Curso enorme de caminhão de rali do deserto.' }
};
// modelos das peças da bancada (usados na bancada e no veículo pronto)
const PM = {
  metal: new THREE.MeshStandardMaterial({ color: 0x8d9095, roughness: .35, metalness: .75 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x24242a, roughness: .7, metalness: .3 }),
  bloco: new THREE.MeshStandardMaterial({ color: 0x5f646a, roughness: .55, metalness: .5 }),
  ferro: new THREE.MeshStandardMaterial({ color: 0x3c3f44, roughness: .6, metalness: .45 }),
  cobre: new THREE.MeshStandardMaterial({ color: 0xb5702e, roughness: .4, metalness: .7 }),
  laranja: new THREE.MeshStandardMaterial({ color: 0xd47f28, roughness: .4, metalness: .6 }),
  couro: new THREE.MeshStandardMaterial({ color: 0x2e2621, roughness: .95 }),
  lataria: paintMat(0xb54a24, .45, .35),
  vidro: GLASS,
  chumbo: new THREE.MeshStandardMaterial({ color: 0x4a4a52, roughness: .8, metalness: .4 }),
  tubo: new THREE.MeshStandardMaterial({ color: 0xb5322a, roughness: .5, metalness: .35 })
};
function carbonTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const on = (i + j) % 2 === 0; x.fillStyle = on ? '#2a2c30' : '#16171a'; x.fillRect(i * 8, j * 8, 8, 8);
    x.fillStyle = on ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.03)'; x.fillRect(i * 8, j * 8, 8, 3);
  }
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 6); return t;
}
const CAGE_MAT = {
  gaiola: PM.tubo, santantonio: PM.tubo, gaiolaTeto: PM.tubo,
  gaiolaAl: new THREE.MeshStandardMaterial({ color: 0xd4d7da, roughness: .28, metalness: .85 }),
  gaiolaCromo: new THREE.MeshStandardMaterial({ color: 0x4e5a6a, roughness: .3, metalness: .85 }),
  gaiolaCarbono: new THREE.MeshStandardMaterial({ color: 0xffffff, map: carbonTex(), roughness: .25, metalness: .4 }),
  gaiolaTitanio: new THREE.MeshStandardMaterial({ color: 0xb7a98a, roughness: .22, metalness: .9 })
};
function partMesh(t) {
  const P = PARTS[t], g = new THREE.Group();
  const bx = (w, h, d, m, x, y, z, rx, ry, rz) => {
    // mesma regra de quinas dos veículos (modelo.js): raio cresce com a menor medida; vidro fica reto
    const o = new THREE.Mesh(m === PM.vidro ? new THREE.BoxGeometry(w, h, d) : roundedBoxGeo(w, h, d, Math.min(.04, Math.min(w, h, d) * .3), 2), m);
    o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0);
    o.castShadow = true; o.receiveShadow = true; g.add(o); return o;
  };
  const cy = (r, l, m, x, y, z, rx, ry, rz, seg) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg || (r > .1 ? 24 : 14)), m);
    o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0);
    o.castShadow = true; g.add(o); return o;
  };
  if (P.w) { const w = makeWheel(1, P.w, 1, 'iron', P.tread); g.add(w); return g; }
  const s = P.s, hw = s[0] / 2, hh = s[1] / 2, hl = s[2] / 2;
  switch (t) {
    case 'chassi': case 'chassiL':
      for (const sx of [-1, 1]) bx(.16, s[1], s[2], PM.ferro, sx * (hw - .08), 0, 0);
      for (let i = -2; i <= 2; i++) bx(s[0] - .1, .1, .12, PM.ferro, 0, 0, i * hl * .42);
      bx(s[0] - .3, .05, s[2] * .5, PM.dark, 0, hh - .02, 0);
      break;
    case 'motor16': case 'moto1000':
      bx(s[0], s[1] * .62, s[2], PM.bloco, 0, -hh * .3, 0);
      bx(s[0] * .86, s[1] * .3, s[2] * .82, PM.metal, 0, hh * .55, 0);
      cy(.07, s[0] * .9, PM.cobre, 0, hh * .2, -hl * .7, 0, 0, Math.PI / 2);
      for (let i = 0; i < 4; i++) cy(.035, .18, PM.metal, -hw * .5 + i * hw * .33, hh * .85, hl * .3, 0, 0, 0, 8);
      cy(.12, .1, PM.metal, hw * .8, -hh * .2, hl * .6, Math.PI / 2, 0, 0);
      for (let i = 0; i < 6; i++) cy(.012, .02, PM.dark, -hw * .38 + (i % 3) * hw * .38, hh * .72, -hl * .28 + Math.floor(i / 3) * hl * .56, 0, 0, 0, 8);
      for (let i = 0; i < 5; i++) bx(s[0] * 1.01, .012, s[2] * .9, PM.metal, 0, -hh * .55 + i * .035, 0);
      break;
    case 'motorV8':
      bx(s[0] * .55, s[1] * .55, s[2], PM.bloco, 0, -hh * .35, 0);
      for (const sx of [-1, 1]) bx(s[0] * .42, s[1] * .42, s[2] * .9, PM.bloco, sx * hw * .42, hh * .18, 0, 0, 0, sx * .38);
      bx(s[0] * .5, s[1] * .22, s[2] * .6, PM.metal, 0, hh * .72, 0);
      cy(.1, .12, PM.dark, 0, hh * .95, 0);
      for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) bx(.04, .04, hl * .4, PM.cobre, sx * hw * .2, hh * .72, -hl * .6 + i * hl * .4);
      for (const sx of [-1, 1]) for (let i = 0; i < 4; i++)
        cy(.04, .3, PM.metal, sx * hw * .78, -hh * .3 + i * .06, -hl * .6 + i * hl * .4, 0, 0, sx * .5, 8);
      break;
    case 'motorD':
      bx(s[0], s[1] * .6, s[2], PM.ferro, 0, -hh * .3, 0);
      bx(s[0] * .9, s[1] * .28, s[2] * .85, PM.bloco, 0, hh * .5, 0);
      cy(.09, s[2] * .8, PM.dark, hw * .72, hh * .2, 0, Math.PI / 2);
      cy(.13, .26, PM.metal, -hw * .6, hh * .2, hl * .55, 0, 0, Math.PI / 2);
      bx(.1, .3, .1, PM.metal, 0, hh * .95, -hl * .5);
      break;
    case 'turbo': case 'turboG': {
      const r = hw;
      cy(r, r * 1.1, PM.metal, -r * .35, 0, 0, 0, 0, Math.PI / 2, 16);
      cy(r * .82, r * .9, t === 'turboG' ? PM.laranja : PM.cobre, r * .5, 0, 0, 0, 0, Math.PI / 2, 16);
      cy(r * .45, r * .8, PM.metal, 0, r * .95, 0, 0, 0, 0, 10);
      cy(r * .4, r * .7, PM.dark, -r * .9, 0, r * .8, Math.PI / 2, 0, 0, 10);
      break;
    }
    case 'tanque':
      cy(hh, s[0] * .96, PM.metal, 0, 0, 0, 0, 0, Math.PI / 2, 16);
      for (const sz of [-1, 1]) bx(s[0] * .98, .05, .08, PM.dark, 0, 0, sz * hl * .5);
      cy(.05, .1, PM.dark, 0, hh + .04, hl * .3);
      break;
    case 'banco': {
      bx(s[0], .12, s[2] * .8, PM.couro, 0, -hh + .16, hl * .1);
      const b2 = bx(s[0], s[1] * .9, .12, PM.couro, 0, hh * .1, -hl * .55); b2.rotation.x = -.12;
      bx(s[0] * .5, .16, .12, PM.couro, 0, hh * .75, -hl * .5);
      bx(s[0] * .9, .06, .5, PM.ferro, 0, -hh + .04, 0);
      break;
    }
    case 'gaiola': case 'gaiolaAl': case 'gaiolaCromo': case 'gaiolaCarbono': case 'gaiolaTitanio': case 'santantonio': case 'gaiolaTeto': {
      const mat = CAGE_MAT[t] || PM.tubo, rr = t === 'gaiolaCarbono' ? .058 : t === 'gaiolaTitanio' ? .042 : .05;
      const T = (ax, ay, az, bx2, by, bz, k) => {
        const dx = bx2 - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz);
        const o = new THREE.Mesh(new THREE.CylinderGeometry(rr * (k || 1), rr * (k || 1), l, t === 'gaiolaCarbono' ? 6 : 8), mat);
        o.position.set((ax + bx2) / 2, (ay + by) / 2, (az + bz) / 2);
        o.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(dx / l, dy / l, dz / l));
        o.castShadow = true; g.add(o);
      };
      if (t === 'santantonio') {
        for (const sx of [-1, 1]) { T(sx * hw, -hh, 0, sx * hw, hh, 0); T(sx * hw, hh, 0, sx * hw * .9, -hh, -hl); }
        T(-hw, hh, 0, hw, hh, 0); T(-hw, hh * .1, 0, hw, hh * .1, 0, .8);
        break;
      }
      for (const sx of [-1, 1]) {
        T(sx * hw, -hh, -hl * .5, sx * hw, hh, -hl * .5);
        T(sx * hw, hh, -hl * .5, sx * hw * .85, hh * .75, hl);
        T(sx * hw, -hh, hl * .9, sx * hw * .85, hh * .75, hl);
        T(sx * hw, -hh, -hl, sx * hw, hh, -hl * .5);
        T(sx * hw, -hh * .1, -hl * .5, sx * hw, -hh * .1, hl * .9, .8);
      }
      T(-hw, hh, -hl * .5, hw, hh, -hl * .5);
      T(-hw * .85, hh * .75, hl, hw * .85, hh * .75, hl);
      T(-hw, hh, -hl * .5, hw * .85, hh * .75, hl);
      if (t === 'gaiolaTeto') {
        const roof = new THREE.Mesh(new THREE.BoxGeometry(s[0] * .9, .04, s[2] * .72), PM.ferro);
        roof.position.set(0, hh * .9, hl * .22); roof.rotation.x = .12; roof.castShadow = true; g.add(roof);
        for (const sx of [-1, 1]) T(sx * hw, -hh * .2, hl * .9, sx * hw, -hh * .2, -hl, .8);
      }
      break;
    }
    case 'cabine':
      bx(s[0], s[1] * .45, s[2], PM.lataria, 0, -hh * .55, 0);
      bx(s[0] * .94, .09, s[2] * .9, PM.lataria, 0, hh * .92, 0);
      for (const sx of [-1, 1]) {
        bx(.09, s[1] * .5, .09, PM.lataria, sx * hw * .9, hh * .3, hl * .88);
        bx(.09, s[1] * .5, .09, PM.lataria, sx * hw * .9, hh * .3, -hl * .88);
        bx(.03, s[1] * .42, s[2] * .78, PM.vidro, sx * hw * .93, hh * .28, 0);
      }
      bx(s[0] * .86, s[1] * .44, .03, PM.vidro, 0, hh * .28, hl * .9);
      bx(s[0] * .86, s[1] * .38, .03, PM.vidro, 0, hh * .28, -hl * .9);
      break;
    case 'cacamba':
      bx(s[0], .1, s[2], PM.ferro, 0, -hh + .05, 0);
      for (const sx of [-1, 1]) bx(.1, s[1], s[2], PM.lataria, sx * (hw - .05), 0, 0);
      bx(s[0], s[1], .1, PM.lataria, 0, 0, hl - .05);
      bx(s[0], s[1] * .9, .09, PM.lataria, 0, -hh * .05, -hl + .05);
      for (const sx of [-1, 1]) bx(.14, .06, s[2], PM.dark, sx * (hw - .05), hh, 0);
      break;
    case 'parachoque':
      bx(s[0], s[1] * .7, s[2] * .8, PM.dark, 0, 0, 0);
      for (const sx of [-1, 1]) bx(.12, .12, s[2] * 1.4, PM.ferro, sx * hw * .55, -hh * .3, -hl * .6);
      for (const sx of [-1, 1]) cy(.05, .3, PM.metal, sx * hw * .75, hh * .2, hl * .2, Math.PI / 2);
      break;
    case 'asa':
      bx(s[0], s[1], s[2], PM.dark, 0, hh * 2.2, 0, -.12, 0, 0);
      for (const sx of [-1, 1]) {
        bx(.04, .26, s[2] * 1.15, PM.dark, sx * hw, hh * 2.1, 0);
        bx(.06, .3, .1, PM.metal, sx * hw * .6, hh * .6, -s[2] * .1);
      }
      break;
    case 'guincho':
      bx(s[0], s[1] * .7, s[2] * .8, PM.dark, 0, -hh * .1, 0);
      cy(hh * .8, s[0] * .8, PM.metal, 0, hh * .2, 0, 0, 0, Math.PI / 2, 14);
      cy(.03, .3, PM.metal, 0, hh * .2, hl * .9, Math.PI / 2);
      break;
    case 'lastro':
      for (let i = 0; i < 3; i++) bx(s[0] * (1 - i * .08), s[1] / 3 - .01, s[2] * (1 - i * .08), PM.chumbo, 0, -hh + s[1] / 3 * (i + .5), 0);
      break;
    case 'chassiCarbono': {
      const cm = CAGE_MAT.gaiolaCarbono;
      for (const sx of [-1, 1]) bx(.18, s[1], s[2], cm, sx * (hw - .09), 0, 0);
      for (let i = -2; i <= 2; i++) bx(s[0] - .1, .08, .14, cm, 0, 0, i * hl * .42);
      bx(s[0] - .2, .04, s[2] * .7, cm, 0, hh - .02, 0);
      break;
    }
    case 'chassiW':
      for (const sx of [-1, 1]) bx(.18, s[1], s[2], PM.ferro, sx * (hw - .09), 0, 0);
      for (let i = -2; i <= 2; i++) bx(s[0] - .1, .1, .14, PM.ferro, 0, 0, i * hl * .42);
      bx(s[0] - .4, .05, s[2] * .5, PM.dark, 0, hh - .02, 0);
      break;
    case 'chassiT': {
      const T2 = (ax, ay, az, bx2, by, bz, rr) => {
        const dx = bx2 - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz);
        const o = new THREE.Mesh(new THREE.CylinderGeometry(rr || .05, rr || .05, l, 8), PM.tubo);
        o.position.set((ax + bx2) / 2, (ay + by) / 2, (az + bz) / 2);
        o.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(dx / l, dy / l, dz / l));
        o.castShadow = true; g.add(o);
      };
      for (const sx of [-1, 1]) {
        T2(sx * hw, 0, -hl, sx * hw, 0, hl);
        T2(sx * hw, 0, -hl, sx * hw * .4, hh, -hl * .6);
        T2(sx * hw, 0, hl, sx * hw * .4, hh, hl * .6);
      }
      for (const dz of [-.7, -.2, .3, .8]) T2(-hw, 0, dz * hl, hw, 0, dz * hl, .04);
      T2(-hw * .4, hh, -hl * .6, hw * .4, hh, -hl * .6, .04);
      break;
    }
    case 'motoQuadro': {
      const T3 = (ax, ay, az, bx2, by, bz, rr) => {
        const dx = bx2 - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz);
        const o = new THREE.Mesh(new THREE.CylinderGeometry(rr || .045, rr || .045, l, 8), PM.tubo);
        o.position.set((ax + bx2) / 2, (ay + by) / 2, (az + bz) / 2);
        o.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(dx / l, dy / l, dz / l));
        o.castShadow = true; g.add(o);
      };
      T3(0, hh, hl * .8, 0, -hh * .4, -hl * .1);
      T3(0, hh, hl * .8, 0, hh * .2, -hl * .7);
      T3(0, hh * .2, -hl * .7, 0, -hh * .4, -hl * .1);
      for (const sx of [-1, 1]) T3(sx * hw * .7, -hh * .4, -hl * .1, sx * hw * .7, -hh * .2, hl * .3, .035);
      bx(.2, .26, .3, PM.bloco, 0, -hh * .2, hl * .1);
      break;
    }
    case 'balanca':
      for (const sx of [-1, 1]) bx(.07, .1, s[2], PM.metal, sx * hw * .7, 0, 0);
      bx(s[0] * .9, .06, .12, PM.metal, 0, 0, hl * .6);
      cy(.06, .5, PM.tubo, 0, .16, hl * .5, 0, 0, Math.PI / 2.6);
      break;
    case 'garfo':
      for (const sx of [-1, 1]) cy(.045, s[1], PM.metal, sx * hw * .7, 0, 0, .18);
      bx(s[0] * .8, .1, .14, PM.dark, 0, hh * .7, .02);
      bx(s[0] * .5, .12, .1, PM.dark, 0, hh * .3, .02);
      break;
    case 'guidao':
      cy(.022, s[0], PM.metal, 0, 0, 0, 0, 0, Math.PI / 2, 10);
      for (const sx of [-1, 1]) { cy(.032, .14, PM.dark, sx * (hw - .08), 0, 0, 0, 0, Math.PI / 2, 10); bx(.14, .012, .03, PM.metal, sx * (hw - .18), .01, .06); }
      cy(.03, .16, PM.dark, 0, -.08, 0);
      break;
    case 'bancoMoto':
      bx(s[0], s[1], s[2], PM.couro, 0, 0, 0);
      bx(s[0] * .9, .03, s[2] * .5, PM.dark, 0, hh, -hl * .3);
      break;
    case 'tanqueMoto':
      bx(s[0], s[1] * .8, s[2], new THREE.MeshStandardMaterial({ color: P.c, roughness: .35, metalness: .5 }), 0, 0, 0);
      cy(.05, .06, PM.metal, 0, hh * .9, hl * .2);
      break;
    case 'coletor':
      for (let i = 0; i < 4; i++) cy(.035, .26, PM.metal, -hw * .6 + i * hw * .4, hh * .4 - i * .03, 0, .5, 0, 0, 8);
      cy(.06, .3, PM.metal, hw * .5, -hh * .3, 0, 0, 0, Math.PI / 2.2);
      break;
    case 'ponteira':
      cy(.055, s[2] * .8, PM.metal, 0, 0, -hl * .1, Math.PI / 2, 0, 0);
      cy(.09, .16, PM.metal, 0, 0, hl * .8, Math.PI / 2, 0, 0);
      break;
    case 'escapeLat':
      cy(.07, s[2] * .92, PM.metal, 0, 0, 0, Math.PI / 2, 0, 0);
      cy(.085, .14, PM.metal, 0, 0, hl * .9, Math.PI / 2, 0, 0);
      for (const dz of [-.4, .4]) bx(.1, .04, .06, PM.dark, 0, .09, dz * hl);
      break;
    case 'escapeAlto':
      cy(.075, s[1] * .9, PM.metal, 0, 0, 0);
      cy(.09, .12, PM.dark, 0, hh * .95, 0);
      bx(.14, .06, .12, PM.dark, 0, -hh * .6, 0);
      break;
    case 'radiador':
      bx(s[0], s[1], s[2] * .6, new THREE.MeshStandardMaterial({ color: P.c, roughness: .6, metalness: .5 }), 0, 0, 0);
      for (let i = -3; i <= 3; i++) bx(.04, s[1] * .9, s[2] * .8, PM.dark, i * s[0] * .13, 0, 0);
      cy(.04, .2, PM.dark, hw * .8, hh * .8, 0, 0, 0, Math.PI / 2, 8);
      break;
    case 'intercooler':
      bx(s[0], s[1], s[2] * .5, new THREE.MeshStandardMaterial({ color: P.c, roughness: .4, metalness: .7 }), 0, 0, 0);
      for (let i = -4; i <= 4; i++) bx(.03, s[1] * .85, s[2] * .7, PM.metal, i * s[0] * .1, 0, 0);
      for (const sx of [-1, 1]) cy(.05, .18, PM.metal, sx * hw * .95, 0, 0, 0, 0, Math.PI / 2, 8);
      break;
    case 'snorkel':
      cy(.06, s[1] * .85, PM.dark, 0, -hh * .05, 0);
      bx(.14, .12, .2, PM.dark, 0, hh * .82, .04);
      for (const dy of [-.3, .2]) bx(.1, .04, .08, PM.dark, 0, dy, .05);
      break;
    case 'bagageiro':
      for (const sx of [-1, 1]) cy(.035, s[2], PM.metal, sx * hw * .92, 0, 0, Math.PI / 2, 0, 0, 8);
      for (let i = -2; i <= 2; i++) cy(.03, s[0] * .95, PM.metal, 0, 0, i * hl * .42, 0, 0, Math.PI / 2, 8);
      for (const sx of [-1, 1]) cy(.03, .2, PM.metal, sx * hw * .92, -.1, hl * .9, 0, 0, 0, 8);
      break;
    case 'farol':
      bx(s[0], s[1], s[2] * .6, PM.dark, 0, 0, 0);
      bx(s[0] * .92, s[1] * .55, .03, new THREE.MeshStandardMaterial({ color: 0xfff3c8, emissive: 0x6d6036 }), 0, 0, s[2] * .34);
      for (const sx of [-1, 1]) bx(.05, .1, .05, PM.metal, sx * hw * .7, -hh, 0);
      break;
    case 'suspComum': case 'suspCoil': case 'suspLong': case 'suspTrofeu': {
      const molaM = new THREE.MeshStandardMaterial({ color: P.c, roughness: .4, metalness: .6 });
      cy(.045, s[1], PM.metal, 0, 0, 0, 0, 0, 0, 10);
      cy(.07, s[1] * .45, PM.dark, 0, -hh * .5, 0, 0, 0, 0, 12);
      const nv = Math.round(s[1] / .07);
      for (let i = 0; i < nv; i++) {
        const tor = new THREE.Mesh(new THREE.TorusGeometry(hw * .75, .022, 6, 14), molaM);
        tor.rotation.x = Math.PI / 2; tor.position.y = -hh * .4 + i * (s[1] * .8 / nv); tor.castShadow = true; g.add(tor);
      }
      for (const yy of [-hh, hh]) cy(.06, .06, PM.metal, 0, yy, 0, 0, 0, Math.PI / 2, 8);
      break;
    }
    case 'suspFeixe':
      for (let i = 0; i < 5; i++) bx(s[0] * .8, .025, s[2] * (1 - i * .15), PM.ferro, 0, -hh + .03 + i * .03, 0);
      for (const sz of [-1, 1]) cy(.04, s[0], PM.metal, 0, hh * .3, sz * hl * .95, 0, 0, Math.PI / 2, 8);
      bx(s[0] * .9, .06, .12, PM.metal, 0, hh * .6, 0);
      break;
    case 'suspAr':
      cy(hw * .95, s[1] * .55, PM.dark, 0, 0, 0, 0, 0, 0, 16);
      for (const yy of [-hh * .7, hh * .7]) cy(hw * .8, .05, PM.metal, 0, yy, 0, 0, 0, 0, 14);
      cy(.03, .2, PM.cobre, hw * .7, hh * .7, 0, 0, 0, Math.PI / 2, 8);
      break;
    case 'placa':
      bx(s[0], s[1], s[2], new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: .5 }), 0, 0, 0);
      bx(s[0] * .5, s[1] * .45, .01, PM.dark, 0, 0, s[2] * .6);
      break;
    default:
      bx(s[0], s[1], s[2], new THREE.MeshStandardMaterial({ color: P.c, roughness: .55, metalness: .3 }), 0, 0, 0);
  }
  return g;
}
