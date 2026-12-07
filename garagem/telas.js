'use strict';
function selectVehicle(i, dir) {
  i = (i + SPECS.length) % SPECS.length;
  if (i === vIdx) return;
  switchVehicle(i, true);
  veh.group.scale.setScalar(.82);
  menuAng += dir * .5;
  renderGarage(dir);
}
function showScreen(name) {
  menu = name;
  $('title').hidden = name !== 'title';
  $('shop').hidden = name !== 'shop';
  $('build').hidden = name !== 'build';
  if (BUILD.group) BUILD.group.visible = name === 'build';
  $('garage').hidden = name !== 'garage';
  document.body.classList.toggle('playing', name === 'game');
  if (name !== 'game') { releaseWinch(); running = false; for (const k in keys) keys[k] = false; $('toast').classList.remove('on'); }
}
function openGarage() {
  showScreen('garage'); renderGarage(0);
  $('goRace').focus();
}
function startRace() {
  if ($('goRace').disabled) return;
  initAudio();
  switchVehicle(vIdx, true);
  for (const k in keys) keys[k] = false;
  camFlat.set(_fw.x, 0, _fw.z).normalize();
  _fw.set(0, 0, 1).applyQuaternion(car.q); camFlat.set(_fw.x, 0, _fw.z).normalize();
  camPos.copy(car.pos).addScaledVector(camFlat, -7); camPos.y += 2.5;
  showScreen('game');
  running = true; last = performance.now();
  canvas.focus();
}
$('toGarage').addEventListener('click', openGarage);
$('gBack').addEventListener('click', () => { showScreen('title'); $('toGarage').focus(); });
$('goRace').addEventListener('click', startRace);
$('gPrev').addEventListener('click', () => selectVehicle(vIdx - 1, -1));
$('gNext').addEventListener('click', () => selectVehicle(vIdx + 1, 1));
$('menuBtn').addEventListener('click', openGarage);
let swipeX = null;
canvas.addEventListener('pointerdown', e => { if (menu === 'garage') swipeX = e.clientX; });
addEventListener('pointerup', e => {
  if (menu === 'garage' && swipeX !== null) { const dx = e.clientX - swipeX; if (Math.abs(dx) > 50) selectVehicle(vIdx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
  swipeX = null;
});
