'use strict';
/* ---------- Entrada ---------- */
const keyMap = { KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyF: 'winch', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'hand' };
addEventListener('keydown', e => {
  if (menu === 'garage') {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { selectVehicle(vIdx - 1, -1); e.preventDefault(); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { selectVehicle(vIdx + 1, 1); e.preventDefault(); }
    else if (e.code === 'Enter' && !e.target.closest('button')) startRace();
    else if (e.code === 'Escape') showScreen('title');
    return;
  }
  if (menu === 'shop') { if (e.code === 'Escape') openGarage(); return; }
  if (menu === 'build') {
    if (e.target && e.target.id === 'bName') { if (e.code === 'Enter' || e.code === 'Escape') e.target.blur(); return; }
    if (e.code === 'Escape') { if (BUILD.arm || BUILD.sel) { BUILD.arm = null; BUILD.sel = null; renderBuild(); } else openGarage(); }
    else if (e.code === 'Delete' || e.code === 'Backspace') { buildDel(); e.preventDefault(); }
    else if (e.code === 'KeyR') buildRot();
    else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) { buildUndo(); e.preventDefault(); }
    else if (e.code === 'KeyD') buildDup();
    else if (e.code === 'KeyE' || e.code === 'PageUp') { buildLift(.1); e.preventDefault(); }
    else if (e.code === 'KeyI') buildTilt('px', 1);
    else if (e.code === 'KeyK') buildTilt('px', -1);
    else if (e.code === 'KeyJ') buildTilt('pz', 1);
    else if (e.code === 'KeyL') buildTilt('pz', -1);
    else if (e.code === 'KeyQ' || e.code === 'PageDown') { buildLift(-.1); e.preventDefault(); }
    else if (e.code === 'KeyM') { BUILD.mirror = !BUILD.mirror; renderBuild(); }
    else if (e.code === 'ArrowLeft') { BUILD.yaw += .13; e.preventDefault(); }
    else if (e.code === 'ArrowRight') { BUILD.yaw -= .13; e.preventDefault(); }
    else if (e.code === 'ArrowUp') { BUILD.pitch = clamp(BUILD.pitch + .07, .12, 1.45); e.preventDefault(); }
    else if (e.code === 'ArrowDown') { BUILD.pitch = clamp(BUILD.pitch - .07, .12, 1.45); e.preventDefault(); }
    else if (e.code === 'Equal' || e.code === 'NumpadAdd' || e.code === 'KeyW') BUILD.dist = clamp(BUILD.dist - .6, 5, 22);
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract' || e.code === 'KeyS') BUILD.dist = clamp(BUILD.dist + .6, 5, 22);
    return;
  }
  if (menu === 'title') return;
  if (e.code === 'Escape') { openGarage(); return; }
  if (keyMap[e.code]) { keys[keyMap[e.code]] = true; e.preventDefault(); }
  if (e.repeat) return;
  if (e.code === 'KeyR' && running) resetCar(false);
  if (e.code === 'KeyC') camMode = (camMode + 1) % 4;
  if (e.code === 'KeyM') muted = !muted;
  if (e.code === 'KeyV' && running) switchVehicle((vIdx + 1) % SPECS.length);
  if (e.code === 'KeyG') toggleWinch();
  if (e.code === 'KeyZ' && running && VS.pt.lowMul > 1) car.eng.lowMan = !car.eng.low;
  if (e.code === 'KeyX' && running) car.eng.lockMan = !car.eng.diffLock;
});
addEventListener('keyup', e => { if (keyMap[e.code]) keys[keyMap[e.code]] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const bindHold = (id, k) => {
  const el = $(id);
  const on = e => { e.preventDefault(); keys[k] = true; el.classList.add('on'); initAudio(); };
  const off = e => { e.preventDefault(); keys[k] = false; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
};
bindHold('tP', 'winch'); $('tW').addEventListener('pointerdown', e => { e.preventDefault(); toggleWinch(); });
bindHold('tL', 'left'); bindHold('tR', 'right'); bindHold('tG', 'gas'); bindHold('tB', 'brake'); bindHold('tH', 'hand');
$('tC').addEventListener('pointerdown', e => { e.preventDefault(); camMode = (camMode + 1) % 4; });
$('tX').addEventListener('pointerdown', e => { e.preventDefault(); if (running) resetCar(false); });
$('tV').addEventListener('pointerdown', e => { e.preventDefault(); if (running) switchVehicle((vIdx + 1) % SPECS.length); });
