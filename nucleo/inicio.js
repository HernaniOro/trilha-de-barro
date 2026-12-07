'use strict';
setTimeout(() => {
  buildAll(pendingMap);
  mpConnect();
  buildLoad();
  if (BUILD.parts.length && buildCheck()) applyCustom();
  resetCar(true); $('vehT').textContent = VS.name + ', ' + MAP.name;
  if (pendingV) switchVehicle(pendingV, true);
  camPos.copy(car.pos).addScaledVector(camFlat, -7); camPos.y += 2.5;
  for (let i = 0; i < 240; i++) physStep(H);
  car.vel.set(0, 0, 0); car.w.set(0, 0, 0);
  $('toGarage').disabled = false; $('tLoad').textContent = '';
  $('toGarage').focus();
}, 60);
requestAnimationFrame(frame);
