'use strict';
/* ---------- Material do chão ---------- */
// MeshStandardMaterial com o fragmento trocado: quatro camadas (barro molhado, terra seca, capim, cascalho) misturadas
// pelos pesos de cada vértice (atributo mixw) e pela altura de cada textura, para o barro preencher as frestas da
// terra e o cascalho aparecer por cima. Mantém sombras, névoa e luz do ambiente do material padrão.
//  - sem repetição visível: cada camada é lida em duas escalas e as duas se misturam por um ruído lento
//  - triplanar nas encostas acima de ~40 graus, onde a projeção de cima esticaria a textura
//  - molhado: onde há barro o chão escurece e fica liso e brilhante
const GROUND_SCALE = [.42, .36, .3, .5];   // repetições por metro: barro, terra, capim, cascalho
const GROUND_ROUGH = [.26, .86, .9, .78];
// Quadrado onde a malha das trilhas (barro/trilha.js) substitui o chão comum: centro (x, z), meia largura e ligado (0 ou 1).
const RUTU = { box: { value: new THREE.Vector4(0, 0, 0, 0) } };
// rut: material da malha das trilhas. Lê o atributo rutw (x: barro revolvido ou alisado, 0..1; y: água parada, -2..1),
// que deixa o chão molhado e, com água (y acima de 0; negativo é seco), liso e escuro como as poças. Sem rut, o material recorta o quadrado de RUTU.box.
function makeGroundMaterial(opts, rut) {
  const mat = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 1 }, opts));
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTexD = { value: groundColorTex }; sh.uniforms.uTexN = { value: groundNormalTex };
    sh.uniforms.uScale = { value: new THREE.Vector4(...GROUND_SCALE) }; sh.uniforms.uRough = { value: new THREE.Vector4(...GROUND_ROUGH) };
    sh.uniforms.uBox = RUTU.box;
    sh.vertexShader = 'attribute vec4 mixw;\nattribute vec2 rutw;\nvarying vec2 vRut;\nvarying vec4 vMix;\nvarying vec3 vWP;\nvarying vec3 vWN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vRut = ${rut ? 'rutw' : 'vec2(0.0)'}; vMix = mixw; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2DArray uTexD; uniform sampler2DArray uTexN; uniform vec4 uScale; uniform vec4 uRough;
      varying vec4 vMix; varying vec3 vWP; varying vec3 vWN; varying vec2 vRut; uniform vec4 uBox;
      float gWet; float gRough; vec3 gNt; vec3 gNg;
      float hn(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hn(i), hn(i + vec2(1.0, 0.0)), f.x), mix(hn(i + vec2(0.0, 1.0)), hn(i + vec2(1.0, 1.0)), f.x), f.y); }
      // uma camada em duas escalas (anti-repetição): cor e normal tangente
      void tap(float l, vec2 p, vec2 dx, vec2 dy, float k, out vec3 c, out vec3 n) {
        vec2 q = p * .29 + vec2(13.7, 7.3);
        c = mix(textureGrad(uTexD, vec3(p, l), dx, dy).rgb, textureGrad(uTexD, vec3(q, l), dx * .29, dy * .29).rgb, k);
        n = mix(textureGrad(uTexN, vec3(p, l), dx, dy).rgb, textureGrad(uTexN, vec3(q, l), dx * .29, dy * .29).rgb, k) * 2.0 - 1.0;
      }`).replace('#include <color_fragment>', '').replace('#include <map_fragment>', `
      {
        ${rut ? '' : 'if (uBox.w > .5 && max(abs(vWP.x - uBox.x), abs(vWP.z - uBox.y)) < uBox.z) discard;'}
        vec3 Ng = normalize(vWN); gNg = Ng;
        float k = smoothstep(.3, .7, vn(vWP.xz * .06));
        float tri = smoothstep(.234, .4, 1.0 - Ng.y);
        vec3 aw = pow(abs(Ng), vec3(4.0)); aw /= aw.x + aw.y + aw.z;
        vec2 dxy = dFdx(vWP.xz), dyy = dFdy(vWP.xz), dxx = dFdx(vWP.zy), dyx = dFdy(vWP.zy), dxz = dFdx(vWP.xy), dyz = dFdy(vWP.xy);
        vec3 cc[4]; vec3 nn[4]; float a[4]; float W[4] = float[4](vMix.x + vRut.x * .8, vMix.y, vMix.z, vMix.w);
        float mx = 0.0;
        for (int i = 0; i < 4; i++) {
          cc[i] = vec3(0.0); nn[i] = vec3(0.0, 0.0, 1.0); a[i] = 0.0;
          if (W[i] > .004) {
            float sc = uScale[i];
            tap(float(i), vWP.xz * sc, dxy * sc, dyy * sc, k, cc[i], nn[i]);
            if (tri > .003) {
              vec3 cx, nx, cz, nz;
              tap(float(i), vWP.zy * sc, dxx * sc, dyx * sc, k, cx, nx);
              tap(float(i), vWP.xy * sc, dxz * sc, dyz * sc, k, cz, nz);
              vec3 cT = cc[i] * aw.y + cx * aw.x + cz * aw.z, nT = nn[i] * aw.y + nx * aw.x + nz * aw.z;
              cc[i] = mix(cc[i], cT, tri); nn[i] = mix(nn[i], nT, tri);
            }
            a[i] = W[i] + dot(cc[i], vec3(.3, .59, .11)) * .5;
            mx = max(mx, a[i]);
          }
        }
        float bs = 0.0; vec3 alb = vec3(0.0); vec3 nt = vec3(0.0); float rg = 0.0; float b[4];
        for (int i = 0; i < 4; i++) {
          b[i] = W[i] > .004 ? max(a[i] - (mx - .24), 0.0) : 0.0; bs += b[i];
        }
        for (int i = 0; i < 4; i++) {
          float bi = b[i] / bs; alb += cc[i] * bi; nt += nn[i] * bi; rg += uRough[i] * bi;
        }
        gWet = max(smoothstep(.12, .75, vMix.x), vRut.x);
        alb *= mix(vec3(1.0), vec3(vColor) * 1.9, .3);
        alb *= 1.0 - .4 * gWet;
        diffuseColor.rgb *= alb;
        gRough = clamp(rg * (.82 + .36 * vn(vWP.xz * 2.7)) * (1.0 - .45 * gWet), .06, 1.0);
        gNt = vec3(nt.xy * mix(.8, .45, gWet), max(nt.z, .3));
        float wk = smoothstep(0.0, .5, vRut.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.26, .095, .045), vec3(.05, .02, .012), clamp(vRut.y, 0.0, 1.0)), wk * .92);
        gRough = mix(gRough, .04, wk); gNt = mix(gNt, vec3(0.0, 0.0, 1.0), wk); gNg = normalize(mix(gNg, vec3(0.0, 1.0, 0.0), wk));
      }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', `
      {
        vec3 T = vec3(1.0, 0.0, 0.0) - gNg * gNg.x;
        T = length(T) > .01 ? normalize(T) : vec3(0.0, 0.0, 1.0);
        vec3 Bt = cross(gNg, T);
        vec3 nw = normalize(T * gNt.x + Bt * gNt.y + gNg * gNt.z);
        normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz);
      }`);
  };
  mat.customProgramCacheKey = () => rut ? 'ground-rut' : 'ground';
  return mat;
}
