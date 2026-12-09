'use strict';
/* ---------- Torrões de barro ---------- */
// Pedaços de barro de verdade (malha, não ponto): saem das rodas que patinam, voam com gravidade, giram e,
// ao cair, achatam no chão e somem. Pool fixo desenhado em uma única InstancedMesh.
const CLUMPS = 160;
const clumpGeo = new THREE.IcosahedronGeometry(1, 1);
{
  const p = clumpGeo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = .78 + hash(Math.round(p.getX(i) * 40), Math.round(p.getY(i) * 40) + Math.round(p.getZ(i) * 90)) * .44; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  clumpGeo.computeVertexNormals();
}
const clumps = new THREE.InstancedMesh(clumpGeo, new THREE.MeshStandardMaterial({ color: 0x3c1f12, roughness: .3, flatShading: false }), CLUMPS);
clumps.instanceMatrix.setUsage(THREE.DynamicDrawUsage); clumps.frustumCulled = false; clumps.castShadow = true;
const cPos = new Float32Array(CLUMPS * 3), cVel = new Float32Array(CLUMPS * 3), cRot = new Float32Array(CLUMPS * 3), cSpin = new Float32Array(CLUMPS * 3);
const cSize = new Float32Array(CLUMPS), cLife = new Float32Array(CLUMPS).fill(9), cRest = new Float32Array(CLUMPS);
let clumpNext = 0;
const _cm = new THREE.Matrix4(), _ce = new THREE.Euler(), _cq = new THREE.Quaternion(), _cs = new V3(), _cp = new V3();
const cZero = new THREE.Matrix4().makeScale(0, 0, 0);
for (let i = 0; i < CLUMPS; i++) clumps.setMatrixAt(i, cZero);
scene.add(clumps);
function emitClump(x, y, z, vx, vy, vz) {
  const i = clumpNext; clumpNext = (clumpNext + 1) % CLUMPS;
  cPos[i * 3] = x; cPos[i * 3 + 1] = y; cPos[i * 3 + 2] = z;
  cVel[i * 3] = vx; cVel[i * 3 + 1] = vy; cVel[i * 3 + 2] = vz;
  cRot[i * 3] = cRot[i * 3 + 1] = cRot[i * 3 + 2] = Math.random() * 6;
  cSpin[i * 3] = (Math.random() - .5) * 14; cSpin[i * 3 + 1] = (Math.random() - .5) * 14; cSpin[i * 3 + 2] = (Math.random() - .5) * 14;
  cSize[i] = .035 + Math.random() * Math.random() * .1; cLife[i] = 0; cRest[i] = 0;
}
function updateClumps(dt) {
  for (let i = 0; i < CLUMPS; i++) {
    if (cLife[i] >= 9) continue;
    const o = i * 3; cLife[i] += dt;
    if (cRest[i] === 0) {
      cVel[o + 1] -= G * dt;
      cPos[o] += cVel[o] * dt; cPos[o + 1] += cVel[o + 1] * dt; cPos[o + 2] += cVel[o + 2] * dt;
      cRot[o] += cSpin[o] * dt; cRot[o + 1] += cSpin[o + 1] * dt; cRot[o + 2] += cSpin[o + 2] * dt;
      const gy = gridH(cPos[o], cPos[o + 2]) + cSize[i] * .5;
      if (cPos[o + 1] < gy) { cPos[o + 1] = gy; cRest[i] = cLife[i]; }
    } else if (cLife[i] - cRest[i] > 3) { cLife[i] = 9; clumps.setMatrixAt(i, cZero); continue; }
    // pousado: achata (o torrão se esparrama) nos últimos instantes antes de sumir
    const flat = cRest[i] ? 1 - .6 * Math.min(1, (cLife[i] - cRest[i]) * 1.5) : 1, fade = cRest[i] ? Math.min(1, (3 - (cLife[i] - cRest[i])) * 2) : 1;
    _ce.set(cRot[o], cRot[o + 1], cRot[o + 2]); _cq.setFromEuler(_ce);
    _cs.set(cSize[i] * (2 - flat), cSize[i] * flat, cSize[i] * (2 - flat)).multiplyScalar(fade);
    _cp.set(cPos[o], cPos[o + 1], cPos[o + 2]);
    clumps.setMatrixAt(i, _cm.compose(_cp, _cq, _cs));
  }
  clumps.instanceMatrix.needsUpdate = true;
}
