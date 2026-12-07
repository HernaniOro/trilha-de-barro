'use strict';
function openBuild() { showScreen('build'); buildBay(); renderBuild(); }
$('toBuild').addEventListener('click', openBuild);
$('bBack').addEventListener('click', () => { buildSave(); openGarage(); });
$('bRot').addEventListener('click', buildRot);
$('bDup').addEventListener('click', buildDup);
$('bUp').addEventListener('click', () => buildLift(.1));
$('bDown').addEventListener('click', () => buildLift(-.1));
$('bMirSel').addEventListener('click', buildMirrorSel);
$('bTiltF').addEventListener('click', () => buildTilt('px', 1));
$('bTiltB').addEventListener('click', () => buildTilt('px', -1));
$('bRollL').addEventListener('click', () => buildTilt('pz', 1));
$('bRollR').addEventListener('click', () => buildTilt('pz', -1));
$('bLevel').addEventListener('click', buildLevel);
$('bUndo').addEventListener('click', buildUndo);
$('bMirror').addEventListener('click', () => { BUILD.mirror = !BUILD.mirror; renderBuild(); });
$('bZoomIn').addEventListener('click', () => { BUILD.dist = clamp(BUILD.dist - 1.2, 5, 22); });
$('bZoomOut').addEventListener('click', () => { BUILD.dist = clamp(BUILD.dist + 1.2, 5, 22); });
$('bView').addEventListener('click', () => { BUILD.yaw = 0; BUILD.pitch = .78; BUILD.dist = 12; });
$('bTabs').addEventListener('click', e => { const b = e.target.closest('.cat'); if (!b) return; BUILD.cat = b.dataset.c; renderBuild(); });
$('bColors').addEventListener('click', e => { const b = e.target.closest('.swc'); if (!b) return; BUILD.color = +b.dataset.c; buildSave(); renderBuild(); });
$('bName').addEventListener('change', () => { BUILD.name = $('bName').value.trim().slice(0, 20) || 'Meu projeto'; buildSave(); renderBuild(); });
renderer.domElement.addEventListener('wheel', buildWheel, { passive: false });
addEventListener('pointercancel', buildUp);
$('bDel').addEventListener('click', buildDel);
$('bClear').addEventListener('click', () => { if (!BUILD.parts.length) return; pushHist(); BUILD.parts = []; BUILD.sel = null; buildSave(); renderBuild(); });
$('bCat').addEventListener('click', e => {
  const b = e.target.closest('.bp'); if (!b) return;
  if (b.dataset.tpl !== undefined) { loadTemplate(+b.dataset.tpl); return; }
  BUILD.arm = BUILD.arm === b.dataset.t ? null : b.dataset.t; renderBuild();
});
$('bTest').addEventListener('click', () => {
  if (!BUILD.ok) return;
  buildSave(); applyCustom();
  const idx = SPECS.findIndex(s2 => s2.id === 'custom');
  if (idx >= 0) { switchVehicle(idx, true); openGarage(); }
});
renderer.domElement.addEventListener('pointerdown', buildDown);
addEventListener('pointermove', buildMove);
addEventListener('pointerup', buildUp);
