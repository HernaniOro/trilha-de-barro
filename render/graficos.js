'use strict';
/* ---------- Gráficos 2.0: pós-processamento, hora do dia, vento e água ---------- */
const GFX = { hi: !isTouch, tod: 'dia', t: 0, water: null };
try { Object.assign(GFX, JSON.parse(localStorage.getItem('trilha-barro-gfx') || '{}')); } catch (e) { }
const saveGfx = () => { try { localStorage.setItem('trilha-barro-gfx', JSON.stringify({ hi: GFX.hi, tod: GFX.tod })); } catch (e) { } };
const TOD = {
  manha: { n: 'Manhã', sun: [-.62, .36, .45], sunC: 0xffdcb4, sunI: .95, hs: 0xb9d0e8, hg: 0x5d4a36, hi: .6, tint: [.97, 1.0, 1.06], g: [1.03, 1.06, 1.07, .03, .06], lights: false },
  dia: { n: 'Meio-dia', sun: [.55, .72, .38], sunC: 0xfff0d6, sunI: 1.02, hs: 0xc4d8ea, hg: 0x6a5238, hi: .62, tint: [1, 1, 1], g: [1.0, 1.1, 1.08, .03, .03], lights: false },
  tarde: { n: 'Entardecer', sun: [.72, .16, -.28], sunC: 0xffa257, sunI: 1.12, hs: 0x9aa0c0, hg: 0x5a3c28, hi: .6, tint: [1.14, .86, .72], g: [1.1, 1.12, 1.06, .1, .07], lights: true }
};
// farol do jogador (só no entardecer)
const headlight = new THREE.SpotLight(0xfff1c8, 2.4, 70, .55, .55, 1.3);
const headTarget = new THREE.Object3D(); scene.add(headlight, headTarget); headlight.target = headTarget; headlight.visible = false;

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

// pós-processamento: brilho, gradação de cor, vinheta e grão
const isGL2 = renderer.capabilities.isWebGL2;
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), postScene = new THREE.Scene();
const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); postQuad.frustumCulled = false; postScene.add(postQuad);
let rtMain = null, rtA = null, rtB = null, blurW = 0, blurH = 0;
const VQ = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const brightMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, th: { value: .7 } }, vertexShader: VQ, depthTest: false, depthWrite: false,
  fragmentShader: 'uniform sampler2D t; uniform float th; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(max(c.r, c.g), c.b); gl_FragColor = vec4(c * smoothstep(th, th + .3, l), 1.); }' });
const blurMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: VQ, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * .227;
    c += texture2D(t, vUv + dir * 1.385).rgb * .316; c += texture2D(t, vUv - dir * 1.385).rgb * .316;
    c += texture2D(t, vUv + dir * 3.23).rgb * .07; c += texture2D(t, vUv - dir * 3.23).rgb * .07; gl_FragColor = vec4(c, 1.); }` });
const gradeMat = new THREE.ShaderMaterial({
  uniforms: { t: { value: null }, b: { value: null }, bloom: { value: .38 }, ex: { value: 1 }, sat: { value: 1.1 }, con: { value: 1.08 }, warm: { value: .03 }, cool: { value: .03 }, vig: { value: .34 }, time: { value: 0 }, grain: { value: .022 } },
  vertexShader: VQ, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D t, b; uniform float bloom, ex, sat, con, warm, cool, vig, time, grain; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(t, vUv).rgb * ex + texture2D(b, vUv).rgb * bloom;
      float l = dot(c, vec3(.299, .587, .114));
      c = mix(vec3(l), c, sat);
      c = (c - .5) * con + .5;
      c += vec3(warm, warm * .45, -warm * .4) * smoothstep(.45, 1., l) + vec3(-cool * .3, cool * .1, cool) * (1. - smoothstep(0., .45, l));
      vec2 q = vUv - .5; c *= 1. - vig * dot(q, q) * 2.2;
      c += (h(vUv * vec2(1731., 977.) + time) - .5) * grain;
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    }` });
function postSize() {
  const pr = renderer.getPixelRatio(), w = Math.max(4, Math.floor(innerWidth * pr)), h = Math.max(4, Math.floor(innerHeight * pr));
  const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
  if (rtMain) { rtMain.dispose(); rtA.dispose(); rtB.dispose(); }
  if (isGL2 && THREE.WebGLMultisampleRenderTarget) { rtMain = new THREE.WebGLMultisampleRenderTarget(w, h, o); rtMain.samples = 4; }
  else rtMain = new THREE.WebGLRenderTarget(w, h, o);
  const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2);
  rtA = new THREE.WebGLRenderTarget(bw, bh, o); rtB = new THREE.WebGLRenderTarget(bw, bh, o);
  blurW = 1 / bw; blurH = 1 / bh;
}
function renderFrame(dt) {
  if (!GFX.hi) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
  if (!rtMain) postSize();
  renderer.setRenderTarget(rtMain); renderer.render(scene, camera);
  postQuad.material = brightMat; brightMat.uniforms.t.value = rtMain.texture;
  renderer.setRenderTarget(rtA); renderer.render(postScene, postCam);
  postQuad.material = blurMat; blurMat.uniforms.t.value = rtA.texture; blurMat.uniforms.dir.value.set(blurW, 0);
  renderer.setRenderTarget(rtB); renderer.render(postScene, postCam);
  blurMat.uniforms.t.value = rtB.texture; blurMat.uniforms.dir.value.set(0, blurH);
  renderer.setRenderTarget(rtA); renderer.render(postScene, postCam);
  postQuad.material = gradeMat; gradeMat.uniforms.t.value = rtMain.texture; gradeMat.uniforms.b.value = rtA.texture;
  gradeMat.uniforms.time.value = (GFX.t += dt) % 97;
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
function applyTime() {
  const T = TOD[GFX.tod] || TOD.dia;
  SUN.set(T.sun[0], T.sun[1], T.sun[2]).normalize();
  sun.color.setHex(T.sunC); sun.intensity = T.sunI * (MAP.mud ? .75 : 1);
  hemi.color.setHex(T.hs); hemi.groundColor.setHex(T.hg); hemi.intensity = T.hi * (MAP.mud ? .95 : 1);
  FOGC.setRGB(MAP.fog[0] * T.tint[0], MAP.fog[1] * T.tint[1], MAP.fog[2] * T.tint[2]); scene.fog.color.copy(FOGC);
  const u = gradeMat.uniforms; u.ex.value = T.g[0]; u.sat.value = T.g[1]; u.con.value = T.g[2]; u.warm.value = T.g[3]; u.cool.value = T.g[4];
  headlight.visible = T.lights;
  renderer.toneMappingExposure = 1;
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
