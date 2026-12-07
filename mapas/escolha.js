'use strict';
let pendingV = 0, pendingMap = 'serra';
document.querySelectorAll('.mpick').forEach(b => b.addEventListener('click', () => {
  if (running) return;
  document.querySelectorAll('.mpick').forEach(o => o.setAttribute('aria-checked', o === b ? 'true' : 'false'));
  pendingMap = b.dataset.m;
  if (!mapBg || MAP.id === pendingMap) return;
  $('goRace').disabled = true; $('gLoad').textContent = 'Preparando o terreno…';
  setTimeout(() => { buildAll(pendingMap); switchVehicle(vIdx, true); $('goRace').disabled = false; $('gLoad').textContent = ''; mpSend({ t: 'map', map: pendingMap }); }, 40);
}));
