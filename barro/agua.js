'use strict';
/* ---------- Poças ---------- */
// Água barrenta com profundidade: a borda é rasa e transparente, o centro fica escuro e opaco conforme a
// profundidade da poça (atributo pdepth), as marolas andam e o céu se reflete (mapa de ambiente do céu).
function makePuddleMaterial() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .035, metalness: 0, normalMap: rippleTex, normalScale: new THREE.Vector2(.3, .3), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float pdepth;\nvarying vec2 vPR;\nvarying float vPD;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPR = uv * 2.0 - 1.0; vPD = pdepth;');
    sh.fragmentShader = 'varying vec2 vPR;\nvarying float vPD;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float pr = length(vPR);
      float pdeep = clamp(vPD * (1.0 - pr * pr) * 1.8, 0.0, 1.0);
      diffuseColor.rgb = mix(vec3(.26, .095, .045), vec3(.05, .02, .012), pdeep);
      diffuseColor.a = (1.0 - smoothstep(.62, 1.0, pr)) * mix(.78, .99, pdeep);`);
  };
  mat.customProgramCacheKey = () => 'puddle';
  PUDDLE_ENV.length = 0; PUDDLE_ENV.push(mat);
  if (envRT) syncPuddleEnv();
  return mat;
}
// profundidade da poça: nível da água menos o chão no centro, em metros (rasa 0, funda 1 a partir de ~.9 m)
function puddleGeometry(pd, depth) {
  const g = new THREE.CircleGeometry(1, 36); g.rotateX(-Math.PI / 2);
  g.setAttribute('pdepth', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(clamp(depth / .9, .15, 1)), 1));
  return g;
}
