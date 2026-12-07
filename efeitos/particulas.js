'use strict';
/* ---------- Partículas ---------- */
function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
const PMAX = 1800;
const pPos = new Float32Array(PMAX * 3), pCol = new Float32Array(PMAX * 3), pSize = new Float32Array(PMAX), pAlpha = new Float32Array(PMAX);
const pVel = new Float32Array(PMAX * 3), pLife = new Float32Array(PMAX), pMax = new Float32Array(PMAX), pKind = new Uint8Array(PMAX);
const pS0 = new Float32Array(PMAX), pS1 = new Float32Array(PMAX), pA0 = new Float32Array(PMAX), pFloor = new Float32Array(PMAX);
pMax.fill(1); pLife.fill(2);
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('pcolor', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('size', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('alpha', new THREE.BufferAttribute(pAlpha, 1).setUsage(THREE.DynamicDrawUsage));
const pMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { map: { value: softDot() }, scale: { value: 1 }, fogColor: { value: FOGC } },
  vertexShader: `attribute float size;attribute float alpha;attribute vec3 pcolor;varying float vA;varying vec3 vC;varying float vF;uniform float scale;
    void main(){vA=alpha;vC=pcolor;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*scale/max(-mv.z,.1);vF=smoothstep(80.,600.,-mv.z);gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `uniform sampler2D map;uniform vec3 fogColor;varying float vA;varying vec3 vC;varying float vF;
    void main(){float a=texture2D(map,gl_PointCoord).a*vA;if(a<.01)discard;gl_FragColor=vec4(mix(pow(vC,vec3(2.2)),fogColor,vF),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
});
const points = new THREE.Points(pGeo, pMat); points.frustumCulled = false; scene.add(points);
let pNext = 0;
function emit(x, y, z, vx, vy, vz, kind, floorY) {
  const i = pNext; pNext = (pNext + 1) % PMAX;
  pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
  pVel[i * 3] = vx; pVel[i * 3 + 1] = vy; pVel[i * 3 + 2] = vz;
  pLife[i] = 0; pKind[i] = kind; pFloor[i] = floorY;
  if (kind === 0) { pMax[i] = 2 + Math.random() * 1.8; pS0[i] = .8 + Math.random() * .6; pS1[i] = 4 + Math.random() * 3; pA0[i] = .28; const v = .78 + Math.random() * .08; pCol[i * 3] = v; pCol[i * 3 + 1] = v * .82; pCol[i * 3 + 2] = v * .66; }
  else if (kind === 1) { pMax[i] = 1.4; pS0[i] = .12 + Math.random() * .18; pS1[i] = pS0[i]; pA0[i] = 1; const v = .2 + Math.random() * .08; pCol[i * 3] = v * 1.25; pCol[i * 3 + 1] = v * .75; pCol[i * 3 + 2] = v * .5; }
  else { pMax[i] = .9 + Math.random() * .4; pS0[i] = .25; pS1[i] = .9; pA0[i] = .75; const v = .5 + Math.random() * .12; pCol[i * 3] = v; pCol[i * 3 + 1] = v * .85; pCol[i * 3 + 2] = v * .7; }
}
function updateParticles(dt) {
  for (let i = 0; i < PMAX; i++) {
    if (pLife[i] >= pMax[i]) { pAlpha[i] = 0; pSize[i] = 0; continue; }
    pLife[i] += dt; const t = pLife[i] / pMax[i], k = pKind[i], o = i * 3;
    if (k === 0) { pVel[o] *= 1 - 1.6 * dt; pVel[o + 2] *= 1 - 1.6 * dt; pVel[o + 1] = pVel[o + 1] * (1 - 1.2 * dt) + .25 * dt; }
    else pVel[o + 1] -= G * dt;
    pPos[o] += pVel[o] * dt; pPos[o + 1] += pVel[o + 1] * dt; pPos[o + 2] += pVel[o + 2] * dt;
    if (k !== 0 && pPos[o + 1] < pFloor[i]) { pLife[i] = pMax[i]; pAlpha[i] = 0; continue; }
    pSize[i] = lerp(pS0[i], pS1[i], Math.sqrt(t));
    pAlpha[i] = pA0[i] * (k === 0 ? Math.min(1, t * 6) * (1 - t) : (1 - t * t));
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.size.needsUpdate = true;
  pGeo.attributes.alpha.needsUpdate = true; pGeo.attributes.pcolor.needsUpdate = true;
}
