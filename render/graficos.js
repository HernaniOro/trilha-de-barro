'use strict';
/* ---------- Gráficos: hora do dia, níveis de qualidade, pós-processamento, vento e água ---------- */
const GFX = { hi: !isTouch, tod: 'dia', t: 0, water: null };
try { Object.assign(GFX, JSON.parse(localStorage.getItem('trilha-barro-gfx') || '{}')); } catch (e) { }
const saveGfx = () => { try { localStorage.setItem('trilha-barro-gfx', JSON.stringify({ hi: GFX.hi, tod: GFX.tod })); } catch (e) { } };
// Luzes em unidades físicas (sol em lux relativos). Ambiente: no Alto vem do céu (mapa de ambiente); no Leve vem da luz de
// hemisfério (amb em cima, ground embaixo). ex = exposição do AgX.
// sky: [turbidez, rayleigh, mie, mieG]; tint multiplica a cor da névoa de cada mapa (sRGB).
const TOD = {
  manha: { n: 'Manhã', sun: [-.62, .36, .45], sunC: 0xffdcb4, sunI: 2.6, env: .28, ex: .9, sky: [5, 1.6, .006, .8], amb: 0xaec3e0, ground: 0x5d4a36, tint: [.97, 1.0, 1.06], sat: .3, bloom: .5, lights: false },
  dia: { n: 'Meio-dia', sun: [.55, .72, .38], sunC: 0xfff0d6, sunI: 3.0, env: .3, ex: .9, sky: [3, 1.3, .005, .8], amb: 0xa6c6ee, ground: 0x6a5238, tint: [1, 1, 1], sat: .32, bloom: .4, lights: false },
  tarde: { n: 'Entardecer', sun: [.72, .16, -.28], sunC: 0xffa257, sunI: 2.8, env: .22, ex: .9, sky: [8, 2.6, .006, .85], amb: 0xd8a98c, ground: 0x5a3c28, tint: [1.14, .86, .72], sat: .36, bloom: .7, lights: true }
};
// Níveis (tabela do plano): Alto até 1,25x de resolução (cai para 1x e depois sem N8AO se pesar), cascatas de 2048, N8AO e pós; Leve até 1x (1,25x no celular), uma sombra de 1024 perto do carro (sunLo), sem pós.
const QUALITY = {
  hi: { pixelRatio: 1.25, shadowSize: 2048, shadowFar: 150, post: true, tufts: 1, tuftFar: 70 },
  lo: { pixelRatio: isTouch ? 1.25 : 1, post: false, tufts: isTouch ? 1 : .3, tuftFar: 40 }
};
const quality = () => GFX.hi ? QUALITY.hi : QUALITY.lo;
// farol do jogador (só no entardecer)
const headlight = new THREE.SpotLight(0xfff1c8, 900, 70, .55, .55, 1.5);
const headTarget = new THREE.Object3D(); scene.add(headlight, headTarget); headlight.target = headTarget; headlight.visible = false;

// sol com sombras em cascata (2 cascatas, reajustadas à câmera a cada quadro pela própria luz)
const sun = new SunLight(0xffffff, 1);
sun.castShadow = true; sun.shadow.bias = -.0003; sun.shadow.normalBias = .06;
scene.add(sun);
// Leve: uma só sombra de 1024, só perto do carro (como antes do r187); o Alto usa o SunLight em cascata
const sunLo = new THREE.DirectionalLight(0xffffff, 1);
sunLo.castShadow = true; sunLo.shadow.mapSize.set(1024, 1024); sunLo.shadow.bias = -.0003; sunLo.shadow.normalBias = .06;
Object.assign(sunLo.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 220 });
scene.add(sunLo, sunLo.target);
// luz ambiente do Leve: hemisfério no lugar do mapa de ambiente do céu (que só o Alto calcula)
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 0);
scene.add(hemi);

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

// pós-processamento (só no Alto): N8AO, brilho, AgX, saturação, contraste, vinheta, grão e SMAA
let composer = null, n8ao = null, bloomFx = null, satFx = null, noiseFx = null;
function buildComposer() {
  composer = new PP.EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
  composer.addPass(new PP.RenderPass(scene, camera));
  n8ao = new N8AOPostPass(scene, camera, innerWidth, innerHeight);
  Object.assign(n8ao.configuration, { aoRadius: 2.2, distanceFalloff: 1.2, intensity: 3.2, color: new THREE.Color(0, 0, 0), halfRes: true, gammaCorrection: false, aoSamples: 8, denoiseSamples: 4 });
  composer.addPass(n8ao);
  bloomFx = new PP.BloomEffect({ intensity: .4, luminanceThreshold: .9, luminanceSmoothing: .3, mipmapBlur: true, radius: .72 });
  satFx = new PP.HueSaturationEffect({ saturation: .3 });
  const contrastFx = new PP.BrightnessContrastEffect({ contrast: .1 });
  noiseFx = new PP.NoiseEffect({ premultiply: true }); noiseFx.blendMode.opacity.value = .1;
  composer.addPass(new PP.EffectPass(camera, bloomFx, new PP.ToneMappingEffect({ mode: PP.ToneMappingMode.AGX }), satFx, contrastFx,
    new PP.VignetteEffect({ darkness: .5, offset: .3 }), noiseFx));
  composer.addPass(new PP.EffectPass(camera, new PP.SMAAEffect()));
}
function renderFrame() {
  if (quality().post) { if (!composer) buildComposer(); composer.render(); }
  else renderer.render(scene, camera);
}
function applyTime() {
  const T = TOD[GFX.tod] || TOD.dia;
  SUN.set(T.sun[0], T.sun[1], T.sun[2]).normalize();
  const mud = MAP && MAP.mud;
  sun.position.copy(SUN).multiplyScalar(100);
  for (const l of [sun, sunLo]) { l.color.setHex(T.sunC); l.intensity = T.sunI * (mud ? .75 : 1); }
  for (const sk of [sky, envSky]) {
    const u = sk.material.uniforms, k = T.sky;
    u.turbidity.value = k[0]; u.rayleigh.value = k[1]; u.mieCoefficient.value = k[2]; u.mieDirectionalG.value = k[3];
    u.sunPosition.value.copy(SUN);
  }
  envGround.material.color.setHex(T.ground);
  const k = T.env * (mud ? .95 : 1);
  if (GFX.hi) { updateEnvironment(); scene.environmentIntensity = k; hemi.intensity = 0; }
  else { clearEnvironment(); hemi.color.setHex(T.amb); hemi.groundColor.setHex(T.ground); hemi.intensity = k * 3.2; }
  FOGC.setRGB(MAP.fog[0] * T.tint[0], MAP.fog[1] * T.tint[1], MAP.fog[2] * T.tint[2], THREE.SRGBColorSpace);
  renderer.toneMappingExposure = T.ex;
  if (satFx) { satFx.saturation = T.sat; bloomFx.intensity = T.bloom; }
  headlight.visible = T.lights;
}
// aplica o nível escolhido: resolução, sombras, ambiente, pós-processamento e capim
// quedas do Alto quando pesa: 1 = resolução em 1x, 2 = também sem N8AO; só voltam ao trocar de nível
let dropStage = 0, slowT = 0;
function applyPixelRatio() {
  renderer.setPixelRatio(dropStage ? 1 : Math.min(devicePixelRatio, quality().pixelRatio));
  onResize();
}
function applyQuality() {
  const q = quality();
  dropStage = 0; slowT = 0; if (n8ao) n8ao.enabled = true;
  sun.visible = GFX.hi; sunLo.visible = !GFX.hi;
  sun.shadow.map?.dispose(); sun.shadow.map = null;
  if (GFX.hi) { sun.shadow.mapSize.set(q.shadowSize, q.shadowSize); sun.shadow.camera.far = q.shadowFar; }
  applyPixelRatio();
  applyTime();
  applyGrass();
}
function gfxUpdate(dt) {
  WIND.value += dt;
  if (sunLo.visible) {
    // na bancada a sombra fica nela (o carro pode estar longe); o centro anda em passos de 4 m para não tremer
    const c = menu === 'build' ? BUILD.origin : car.pos;
    sunLo.target.position.set(Math.round(c.x / 4) * 4, Math.round(c.y / 4) * 4, Math.round(c.z / 4) * 4);
    sunLo.position.copy(sunLo.target.position).addScaledVector(SUN, 100);
  }
  // Alto cai se pesar: ~2 s de quadros acima de 34 ms derrubam um degrau (resolução 1x, depois sem N8AO)
  if (GFX.hi && dropStage < 2) {
    slowT = dt > .034 ? slowT + dt : Math.max(0, slowT - dt);
    if (slowT > 2) {
      slowT = 0; dropStage++;
      if (dropStage === 1) applyPixelRatio(); else if (n8ao) n8ao.enabled = false;
    }
  }
  rippleTex.offset.x += dt * .018; rippleTex.offset.y += dt * .011;
  if (headlight.visible && veh) {
    const fw = _gf.set(0, 0, 1).applyQuaternion(car.q);
    headlight.position.copy(car.pos).addScaledVector(fw, 1.6); headlight.position.y += .5;
    headTarget.position.copy(car.pos).addScaledVector(fw, 22); headTarget.position.y -= 1.5;
  }
}
const _gf = new V3();
