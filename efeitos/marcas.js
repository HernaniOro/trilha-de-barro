'use strict';
/* ---------- Marcas de pneu ---------- */
const MARKS = 3000;
const markGeo = new THREE.PlaneGeometry(1, 1); markGeo.rotateX(-Math.PI / 2);
const marks = new THREE.InstancedMesh(markGeo, new THREE.MeshStandardMaterial({ roughness: 1,  color: 0xffffff, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), MARKS);
marks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
for (let i = 0; i < MARKS; i++) { marks.setMatrixAt(i, zeroM); marks.setColorAt(i, new THREE.Color(0, 0, 0)); }
marks.frustumCulled = false; marks.receiveShadow = true; scene.add(marks);
let markNext = 0;
const _mm = new THREE.Matrix4(), _mc = new THREE.Color(), _ctr = new V3();
function addMark(w) {
  const dist = w.hp.distanceTo(w.lastMark);
  if (dist < .45) return;
  if (dist > 2) { w.lastMark.copy(w.hp); return; }
  _ctr.addVectors(w.hp, w.lastMark).multiplyScalar(.5).addScaledVector(w.n, .035);
  _vt.subVectors(w.hp, w.lastMark).normalize();
  _r.crossVectors(w.n, _vt).normalize();
  _mm.makeBasis(_r, w.n, _vt).scale(new V3(.3, 1, dist + .04)).setPosition(_ctr);
  marks.setMatrixAt(markNext, _mm);
  if (w.mud > .35) _mc.setRGB(.16, .09, .05, THREE.SRGBColorSpace); else if (w.d > 5.5) _mc.setRGB(.25, .3, .14, THREE.SRGBColorSpace); else _mc.setRGB(.36, .21, .13, THREE.SRGBColorSpace);
  marks.setColorAt(markNext, _mc);
  markNext = (markNext + 1) % MARKS;
  marks.instanceMatrix.needsUpdate = true; marks.instanceColor.needsUpdate = true;
  w.lastMark.copy(w.hp);
}
