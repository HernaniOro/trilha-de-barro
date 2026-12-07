'use strict';
let vehicles = [], vIdx = 0;
function applySpec(i) {
  vIdx = i; veh = vehicles[i]; VS = veh.spec;
  RAD = VS.rad; REST = VS.rest; MAXC = VS.maxc; K = VS.k; CD = VS.cd; KAR = VS.kar; MASS = VS.mass; I = VS.inertia; CORNERS = VS.corners; W = veh.W;
  vehicles.forEach((v, k) => v.group.visible = k === i);
  for (const w of W) { w.ext = REST; w.spin = 0; w.omega = 0; w.lastMark.set(1e9, 0, 0); }
  buildDriveline(); resetPowertrain();
}
