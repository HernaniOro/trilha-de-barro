'use strict';
/* ---------- Barro no veículo ---------- */
// O barro sobe da parte de baixo: a máscara compara a altura de cada ponto (no mundo) com um nível que cresce com a
// sujeira (car.dirt), recortada por ruído para ficar em manchas. Molhado é liso e brilhante; seco, fosco e mais claro.
function newMudState() { return { uLevel: { value: 0 }, uWet: { value: 1 }, uBase: { value: 0 } }; }
function mudify(mat, U) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vMW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vMW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `uniform float uLevel; uniform float uWet; uniform float uBase; varying vec3 vMW; float gMud;
      float mh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float mn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(mh(i), mh(i + vec3(1., 0., 0.)), f.x), mix(mh(i + vec3(0., 1., 0.)), mh(i + vec3(1., 1., 0.)), f.x), f.y),
                   mix(mix(mh(i + vec3(0., 0., 1.)), mh(i + vec3(1., 0., 1.)), f.x), mix(mh(i + vec3(0., 1., 1.)), mh(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        float nz = mn(vMW * 5.0) * .6 + mn(vMW * 17.0) * .4;
        float top = uLevel * 1.5;
        gMud = clamp((top - (vMW.y - uBase)) / .3 + (nz - .5) * 1.3, 0.0, 1.0) * step(.004, uLevel);
        vec3 mc = mix(vec3(.34, .19, .11), vec3(.16, .07, .04), uWet);
        diffuseColor.rgb = mix(diffuseColor.rgb, mc * (.85 + .3 * nz), gMud * .94);
      }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, mix(.92, .22, uWet), gMud);`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      #ifdef USE_CLEARCOAT
        material.clearcoat *= 1.0 - gMud;
      #endif`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      metalnessFactor *= 1.0 - gMud;`);
  };
  mat.customProgramCacheKey = () => 'mud';
  return mat;
}
// chamado a cada quadro com a sujeira (0..1), o quanto está molhada e a altura do chão sob o veículo
function setVehicleMud(v, dirt, wet, baseY) {
  const U = v.mudU; U.uLevel.value = dirt; U.uWet.value = wet; U.uBase.value = baseY;
}
