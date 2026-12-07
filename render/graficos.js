'use strict';
/* ---------- Gráficos: hora do dia, níveis de qualidade, pós-processamento, vento e água ---------- */
const GFX = { hi: !isTouch, tod: 'dia', t: 0, water: null };
try { Object.assign(GFX, JSON.parse(localStorage.getItem('trilha-barro-gfx') || '{}')); } catch (e) { }
const saveGfx = () => { try { localStorage.setItem('trilha-barro-gfx', JSON.stringify({ hi: GFX.hi, tod: GFX.tod })); } catch (e) { } };
// Luzes em unidades físicas (sol em lux relativos, ambiente vem do céu). ex = exposição do AgX.
// sky: [turbidez, rayleigh, mie, mieG]; tint multiplica a cor da névoa de cada mapa (sRGB).
const TOD = {
  manha: { n: 'Manhã', sun: [-.62, .36, .45], sunC: 0xffdcb4, sunI: 2.6, env: .28, ex: .9, sky: [5, 1.6, .006, .8], ground: 0x5d4a36, tint: [.97, 1.0, 1.06], sat: .08, bloom: .5, lights: false },
  dia: { n: 'Meio-dia', sun: [.55, .72, .38], sunC: 0xfff0d6, sunI: 3.0, env: .3, ex: .9, sky: [3, 1.3, .005, .8], ground: 0x6a5238, tint: [1, 1, 1], sat: .1, bloom: .4, lights: false },
  tarde: { n: 'Entardecer', sun: [.72, .16, -.28], sunC: 0xffa257, sunI: 2.8, env: .22, ex: .9, sky: [8, 2.6, .006, .85], ground: 0x5a3c28, tint: [1.14, .86, .72], sat: .12, bloom: .7, lights: true }
};
// Níveis (tabela do plano): Alto até 1,5x de resolução, 2 cascatas de 2048, N8AO e pós; Leve até 1x, 1 sombra de 1024, sem pós.
const QUALITY = {
  hi: { pixelRatio: isTouch ? 1.25 : 1.5, cascades: 2, shadowSize: 2048, shadowFar: 150, post: true, tufts: 1, tuftFar: 70 },
  lo: { pixelRatio: 1, cascades: 1, shadowSize: 1024, shadowFar: 60, post: false, tufts: .3, tuftFar: 40 }
};
const quality = () => GFX.hi ? QUALITY.hi : QUALITY.lo;
// farol do jogador (só no entardecer)
const headlight = new THREE.SpotLight(0xfff1c8, 900, 70, .55, .55, 1.5);
const headTarget = new THREE.Object3D(); scene.add(headlight, headTarget); headlight.target = headTarget; headlight.visible = false;

// sombras em cascata: cada material iluminado precisa ser registrado no CSM, que sobrescreve onBeforeCompile
// (o vento, por exemplo). Por isso o gancho original é guardado e reencadeado a cada reconstrução.
let csm = null, csmGen = 0;
const csmMats = new Set();
function csmSetup(mat) {
  const own = mat.userData.beforeCompile0, key0 = mat.userData.cacheKey0;
  csm.setupMaterial(mat);
  // sem chave nova o three.js reaproveita o programa já compilado do material e não chama onBeforeCompile,
  // e os uniformes do CSM anterior (apagados por csm.dispose) ficam faltando
  mat.customProgramCacheKey = () => (key0 ? key0.call(mat) : '') + 'csm' + csmGen;
  const cs = mat.onBeforeCompile;
  mat.onBeforeCompile = function (sh, r) { cs.call(this, sh, r); if (own) own.call(this, sh, r); };
  mat.needsUpdate = true;
}
function csmRegister(mat) {
  if (csmMats.has(mat) || !(mat.isMeshStandardMaterial || mat.isMeshLambertMaterial || mat.isMeshPhongMaterial)) return;
  csmMats.add(mat);
  mat.userData.beforeCompile0 = mat.hasOwnProperty('onBeforeCompile') ? mat.onBeforeCompile : null;
  mat.userData.cacheKey0 = mat.hasOwnProperty('customProgramCacheKey') ? mat.customProgramCacheKey : null;
  if (csm) csmSetup(mat);
}
// todo objeto que entra na cena passa por aqui, de qualquer pasta
const _add = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (...objs) {
  _add.apply(this, objs);
  for (const o of objs) o.traverse(m => { if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach(csmRegister); });
  return this;
};
function buildCSM() {
  const q = quality();
  if (csm) { csm.dispose(); csm.remove(); }
  csmGen++;
  csm = new CSM({ camera, parent: scene, cascades: q.cascades, maxFar: q.shadowFar, mode: 'practical', shadowMapSize: q.shadowSize, shadowBias: -.0003, lightDirection: SUN.clone().negate(), lightNear: 1, lightFar: 800, lightMargin: 120 });
  csm.fade = q.cascades > 1;
  csm.lights.forEach((l, i) => { l.shadow.normalBias = .04 + i * .05; });
  csmMats.forEach(csmSetup);
  applyTime();
}

// vento na vegetação
const WIND = { value: 0 };
function windify(mat, amp) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uWind = WIND;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wp0 = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #else
        vec3 wp0 = vec3(0.0);
      #endif
      float sway = max(position.y, 0.0) * ${amp.toFixed(3)};
      transformed.x += sin(uWind * 1.6 + wp0.x * .35 + wp0.z * .21) * sway;
      transformed.z += cos(uWind * 1.25 + wp0.z * .31) * sway * .7;`);
  };
  mat.customProgramCacheKey = () => 'wind' + amp;
  return mat;
}
// some com a distância (encolhendo, sem estalo) além de uFar metros da câmera; o gancho do vento é mantido
function limitDistance(mat, far) {
  const wind = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    wind(sh);
    sh.uniforms.uFar = far;
    sh.vertexShader = 'uniform float uFar;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      float dd = distance(cameraPosition, (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);
      transformed *= 1.0 - smoothstep(uFar * .8, uFar, dd);
      #include <project_vertex>`);
  };
  mat.customProgramCacheKey = () => 'windfar';
  return mat;
}
const GRASS = { far: { value: 70 }, mesh: null, n: 0 };
function applyGrass() {
  if (!GRASS.mesh) return;
  GRASS.mesh.count = Math.round(GRASS.n * quality().tufts); GRASS.far.value = quality().tuftFar;
}
// relevo fino do chão (mapa de normais) e marolas da água
function makeNormalTex(scale, k) {
  const size = 256, c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), img = x.createImageData(size, size), hgt = new Float32Array(size * size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++)
    hgt[j * size + i] = .55 * pnoise(i / scale, j / scale, size / scale) + .3 * pnoise(i / (scale / 4), j / (scale / 4), size / (scale / 4)) + .15 * hash(i, j);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const dx = hgt[j * size + (i + 1) % size] - hgt[j * size + (i + size - 1) % size];
    const dy = hgt[((j + 1) % size) * size + i] - hgt[((j + size - 1) % size) * size + i];
    let nx = -dx * k, ny = -dy * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const o = (j * size + i) * 4;
    img.data[o] = (nx * .5 + .5) * 255; img.data[o + 1] = (ny * .5 + .5) * 255; img.data[o + 2] = (nz * .5 + .5) * 255; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const detailNormal = makeNormalTex(16, 3.2);
const rippleTex = makeNormalTex(32, 3);

// pós-processamento (só no Alto): N8AO, brilho, AgX, saturação, vinheta, grão e SMAA
let composer = null, n8ao = null, bloomFx = null, satFx = null, noiseFx = null;
function buildComposer() {
  composer = new PP.EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
  composer.addPass(new PP.RenderPass(scene, camera));
  n8ao = new N8AOPostPass(scene, camera, innerWidth, innerHeight);
  Object.assign(n8ao.configuration, { aoRadius: 2.2, distanceFalloff: 1.2, intensity: 3.2, color: new THREE.Color(0, 0, 0), halfRes: true, gammaCorrection: false, aoSamples: 12, denoiseSamples: 6 });
  composer.addPass(n8ao);
  bloomFx = new PP.BloomEffect({ intensity: .4, luminanceThreshold: .9, luminanceSmoothing: .3, mipmapBlur: true, radius: .72 });
  satFx = new PP.HueSaturationEffect({ saturation: .1 });
  noiseFx = new PP.NoiseEffect({ premultiply: true }); noiseFx.blendMode.opacity.value = .1;
  composer.addPass(new PP.EffectPass(camera, bloomFx, new PP.ToneMappingEffect({ mode: PP.ToneMappingMode.AGX }), satFx,
    new PP.VignetteEffect({ darkness: .5, offset: .3 }), noiseFx));
  composer.addPass(new PP.EffectPass(camera, new PP.SMAAEffect()));
}
function renderFrame() {
  csm.update();
  if (quality().post) { if (!composer) buildComposer(); composer.render(); }
  else renderer.render(scene, camera);
}
function applyTime() {
  const T = TOD[GFX.tod] || TOD.dia;
  SUN.set(T.sun[0], T.sun[1], T.sun[2]).normalize();
  const mud = MAP && MAP.mud;
  csm.lightDirection.copy(SUN).negate();
  csm.lights.forEach(l => { l.color.setHex(T.sunC); l.intensity = T.sunI * (mud ? .75 : 1); });
  for (const sk of [sky, envSky]) {
    const u = sk.material.uniforms, k = T.sky;
    u.turbidity.value = k[0]; u.rayleigh.value = k[1]; u.mieCoefficient.value = k[2]; u.mieDirectionalG.value = k[3];
    u.sunPosition.value.copy(SUN);
  }
  envGround.material.color.setHex(T.ground);
  updateEnvironment();
  scene.environmentIntensity = T.env * (mud ? .95 : 1);
  FOGC.setRGB(MAP.fog[0] * T.tint[0], MAP.fog[1] * T.tint[1], MAP.fog[2] * T.tint[2], THREE.SRGBColorSpace);
  renderer.toneMappingExposure = T.ex;
  if (satFx) { satFx.saturation = T.sat; bloomFx.intensity = T.bloom; }
  headlight.visible = T.lights;
}
// aplica o nível escolhido: resolução, sombras, pós-processamento e capim
function applyQuality() {
  const q = quality();
  renderer.setPixelRatio(Math.min(devicePixelRatio, q.pixelRatio));
  onResize();
  buildCSM();
  applyGrass();
}
function gfxUpdate(dt) {
  WIND.value += dt;
  rippleTex.offset.x += dt * .018; rippleTex.offset.y += dt * .011;
  if (headlight.visible && veh) {
    const fw = _gf.set(0, 0, 1).applyQuaternion(car.q);
    headlight.position.copy(car.pos).addScaledVector(fw, 1.6); headlight.position.y += .5;
    headTarget.position.copy(car.pos).addScaledVector(fw, 22); headTarget.position.y -= 1.5;
  }
}
const _gf = new V3();
