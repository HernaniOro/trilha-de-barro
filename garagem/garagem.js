'use strict';
const GARAGE = {
  jipe: { desc: 'Clássico 4x4 curto e ágil. Esterça fechado e passa em qualquer trilha, mas capota se você abusar nas curvas.', s: [2, 3, 3, 2] },
  camionete: { desc: 'Cabine dupla, pesada e forte. Estável nas curvas e tranquila no barro fundo.', s: [3, 3, 3, 4] },
  moto: { desc: 'Trail leve com tração traseira. Inclina nas curvas e é a mais divertida nos trechos estreitos.', s: [3, 3, 4, 2] },
  quadri: { desc: 'Pequeno 4x4 com guidão. Desvia das poças com facilidade e não tem medo de atoleiro.', s: [2, 3, 4, 3] },
  rally: { desc: 'Hatch de rally com tração 4x4 e muita potência. O mais rápido do jogo, feito para derrapar.', s: [5, 5, 5, 3] },
  caminhao: { desc: 'Oito toneladas e pneus gigantes. Demora a frear, mas passa por cima de buracos e barrancos.', s: [3, 2, 3, 5] },
  montana: { desc: 'Picape compacta de 2007 com tração nas quatro rodas. Leve, ágil e com uma caçamba curta para o peso extra.' },
  corolla: { desc: 'Sedã 2005 convertido para 4x4. Motor esperto e boa estabilidade, mas o vão livre é baixo para barro fundo.' },
  uno: { desc: 'O quadradinho 2013 com tração 4x4. Pouca potência e muito leve, o que ajuda a boiar em cima da lama.' },
  f1000: { desc: 'Picape diesel de 1988. Lenta e pesada, mas com tranco de sobra e suspensão de curso longo.' },
  s10: { desc: 'Picape média 2013 a diesel. Forte, estável e com caçamba grande, boa para trilha pesada.' },
  d40: { desc: 'Camionete grande com três eixos, seis rodas em linha. Três toneladas e meia de tranco diesel, ótima para rebocar os outros.' },
  gaiola1600: { desc: 'Gaiola de tubos com motor 1600 atrás. Leve, barulhenta e divertida, mas escorrega fácil no barro.' },
  gaiolaturbo: { desc: 'Gaiola turbo com aerofólio. Muita potência para pouco peso, exige mão firme no acelerador.' },
  gaiola4x4: { desc: 'Gaiola cross com tração nas quatro rodas, pneus altos e teto de tubos. A melhor do pacote na trilha pesada.' },
  exped: { desc: 'Caminhonete 6x6 de expedição, seis rodas em linha e módulo fechado atrás. Pesadíssima, lenta e praticamente imparável no barro.' },
  hill450: { desc: 'Moto de morro 450 com balança estendida e pneu traseiro alto. Leve, esperta e feita para atacar rampa.' },
  hill1000: { desc: 'Moto de morro 1000cc: balança bem longa, pneu traseiro enorme e haste anti-empinamento. A arma para as subidas impossíveis.' }
};
SPECS.forEach((sp, i) => {
  const d = document.createElement('button');
  d.className = 'dot'; d.setAttribute('role', 'tab'); d.textContent = sp.name; d.setAttribute('aria-label', sp.name);
  d.addEventListener('click', () => selectVehicle(i, i > vIdx ? 1 : -1));
  $('gDots').appendChild(d);
});
function renderGarage(dir) {
  const g = GARAGE[VS.id], st = statsHTML(VS);
  $('gName').textContent = VS.name; $('gDesc').textContent = g.desc;
  $('gCount').textContent = (vIdx + 1) + ' de ' + SPECS.length;
  $('gStats').innerHTML = st.bars; $('gNums').innerHTML = st.nums;
  [...$('gDots').children].forEach((d, k) => d.setAttribute('aria-selected', k === vIdx ? 'true' : 'false'));
  if (dir) {
    const el = $('gInfo'); el.classList.remove('swap'); void el.offsetWidth;
    el.style.setProperty('--dx', (dir > 0 ? 28 : -28) + 'px'); el.classList.add('swap');
  }
}
