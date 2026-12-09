'use strict';
function switchVehicle(i, atStart) {
  applySpec(i); car.dirt = 0; car.wet = 0; loadBest();
  lap.start = null; lap.n = 1; lap.last = null; lap.prog = 0;
  resetCar(!!atStart);
  if (atStart) { for (let k = 0; k < 240; k++) physStep(H); car.vel.set(0, 0, 0); car.w.set(0, 0, 0); }
  $('vehT').textContent = VS.name + ', ' + MAP.name;
  mpSend({ t: 'veh', veh: vIdx, mods: mpMods(vIdx) });
}
