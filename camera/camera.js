'use strict';
/* ---------- Câmera ---------- */
let camMode = 0;
const camPos = new V3(), camFlat = new V3(0, 0, 1), _ct = new V3(), _look = new V3(), _tf = new V3();
const qFlip = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), Math.PI);
const qTilt = new THREE.Quaternion(), _xAxis = new V3(1, 0, 0), qLean = new THREE.Quaternion(), _zAxis = new V3(0, 0, 1), _lu = new V3(), _lf = new V3();
let menu = 'title', menuAng = .6, viewOff = null;
function menuCam(dt) {
  veh.driverParts.forEach(p => p.visible = true);
  if (menu === 'build') {
    const o = BUILD.origin, cp2 = Math.cos(BUILD.pitch), sp3 = Math.sin(BUILD.pitch);
    camera.position.set(o.x + Math.sin(BUILD.yaw) * BUILD.dist * cp2, o.y + BUILD.dist * sp3, o.z + Math.cos(BUILD.yaw) * BUILD.dist * cp2);
    _look.copy(o); _look.y += .4; camera.up.set(0, 1, 0); camera.lookAt(_look); camera.fov = 46;
    const sw2 = innerWidth, sh2 = innerHeight;
    let ox2 = 0, oy2 = 0;
    if (sw2 > 760) ox2 = -45; else oy2 = sh2 * .18;
    const key2 = sw2 + 'x' + sh2 + ':b' + ox2 + ':' + oy2;
    if (viewOff !== key2) { camera.setViewOffset(sw2, sh2, ox2, oy2, sw2, sh2); viewOff = key2; }
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    sun.position.copy(o).addScaledVector(SUN, 120); sun.target.position.copy(o);
    return;
  }
  menuAng += dt * (menu === 'title' ? .12 : .3);
  const big = VS.id === 'caminhao' ? 2.1 : VS.id === 'moto' || VS.id === 'quadri' ? .85 : 1;
  const r = (menu === 'title' ? 11 : 6.4) * big * Math.max(1, .95 / camera.aspect), hh = (menu === 'title' ? 3.2 : 1.5) * big;
  camera.position.set(car.pos.x + Math.sin(menuAng) * r, car.pos.y + hh, car.pos.z + Math.cos(menuAng) * r);
  const gh = sample(camera.position.x, camera.position.z).h + .8; if (camera.position.y < gh) camera.position.y = gh;
  _look.copy(car.pos); _look.y += .25 * big; camera.up.set(0, 1, 0); camera.lookAt(_look);
  camera.fov = 45;
  const sw = innerWidth, sh = innerHeight; let ox = 0, oy = 0;
  if (menu === 'garage' || menu === 'shop') { if (sw > 760) ox = menu === 'shop' ? -120 : -195; else oy = sh * .22; }
  const key = sw + 'x' + sh + ':' + ox + ':' + oy;
  if (viewOff !== key) { if (ox || oy) camera.setViewOffset(sw, sh, ox, oy, sw, sh); else camera.clearViewOffset(); viewOff = key; }
  camera.updateProjectionMatrix();
  sky.position.copy(camera.position);
  sun.position.copy(car.pos).addScaledVector(SUN, 120); sun.target.position.copy(car.pos);
}
function updateCamera(dt) {
  _up.set(0, 1, 0).applyQuaternion(car.q); _fw.set(0, 0, 1).applyQuaternion(car.q);
  if (menu !== 'game') { menuCam(dt); return; }
  if (viewOff) { camera.clearViewOffset(); viewOff = null; }
  veh.driverParts.forEach(p => p.visible = camMode !== 2);
  if (camMode < 2) {
    const big = VS.id === 'camionete', dist = (camMode ? 12 : 7) + (VS.camD || 0), hgt = (camMode ? 4.6 : 2.5) + (VS.camH || 0);
    _tf.set(_fw.x, 0, _fw.z);
    if (_tf.lengthSq() > .01) { _tf.normalize(); camFlat.lerp(_tf, 1 - Math.exp(-dt * 3)).normalize(); }
    _ct.copy(car.pos).addScaledVector(camFlat, -dist); _ct.y += hgt;
    const gh = sample(_ct.x, _ct.z).h + 1.1; if (_ct.y < gh) _ct.y = gh;
    camPos.lerp(_ct, 1 - Math.exp(-dt * 6));
    const gh2 = sample(camPos.x, camPos.z).h + .8; if (camPos.y < gh2) camPos.y = gh2;
    camera.position.copy(camPos);
    _look.copy(car.pos).addScaledVector(camFlat, 3); _look.y += .9;
    camera.up.set(0, 1, 0); camera.lookAt(_look);
    camera.fov = lerp(camera.fov, 60 + Math.min(12, car.vel.length() * .35), 1 - Math.exp(-dt * 2));
  } else {
    const p = camMode === 2 ? VS.cockpit : VS.hood;
    qTilt.setFromAxisAngle(_xAxis, camMode === 2 ? VS.camTilt : -.05);
    qLean.setFromAxisAngle(_zAxis, veh.body.rotation.z);
    camera.position.copy(p).applyQuaternion(qLean).applyQuaternion(car.q).add(car.pos);
    camera.quaternion.copy(car.q).multiply(qLean).multiply(qFlip).multiply(qTilt);
    camera.fov = lerp(camera.fov, 72, 1 - Math.exp(-dt * 4));
  }
  camera.updateProjectionMatrix();
  sky.position.copy(camera.position);
  sun.position.copy(car.pos).addScaledVector(SUN, 120);
  sun.target.position.copy(car.pos);
}
