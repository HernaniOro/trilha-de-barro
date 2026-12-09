'use strict';
/* ---------- Render ---------- */
const { Sky: SkyMesh, SunLight, PP, N8AOPostPass } = LIBS;
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.AgXToneMapping;
const scene = new THREE.Scene();
let world = new THREE.Group(); scene.add(world);
// Cores de mapas e da hora do dia são escritas em sRGB; Color guarda linear.
const FOGC = new THREE.Color().setRGB(.78, .83, .84, THREE.SRGBColorSpace);
scene.fog = new THREE.FogExp2(FOGC.getHex(), .0019);
scene.fog.color = FOGC;
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 2600);
const SUN = new V3(.55, .72, .38).normalize();

// A névoa é aplicada antes do mapeamento de tons (e não depois, como no three.js), para que o
// resultado seja o mesmo com a renderização direta (Leve) e com a pós-processada (Alto).
THREE.ShaderChunk.fog_fragment = '';
THREE.ShaderChunk.tonemapping_fragment = `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif
#if defined( TONE_MAPPING )
  gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`;

const SKYU = { fog: { value: FOGC } };
function makeSky(scale) {
  const s = new SkyMesh(); s.scale.setScalar(scale); return s;
}
// o céu visível se funde com a névoa no horizonte
const sky = makeSky(2200);
sky.material.onBeforeCompile = sh => {
  sh.uniforms.uFog = SKYU.fog;
  sh.fragmentShader = 'uniform vec3 uFog;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>',
    'gl_FragColor.rgb = mix(gl_FragColor.rgb, uFog, pow(1.0 - clamp(direction.y * 1.6, 0.0, 1.0), 4.0));\n#include <tonemapping_fragment>');
};
scene.add(sky);

// luz ambiente: o próprio céu, filtrado como mapa de ambiente
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
const envSky = makeSky(1000); envScene.add(envSky);
// o disco do sol no mapa de ambiente iluminaria sem sombra e apagaria as sombras do SunLight
envSky.material.uniforms.showSunDisc.value = 0;
const envGround = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6a5238, side: THREE.BackSide }));
envScene.add(envGround);
let envRT = null;
const PUDDLE_ENV = [];
function updateEnvironment() {
  envSky.material.uniforms.sunPosition.value.copy(SUN);
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(envScene, 0, 1, 2000);
  scene.environment = envRT.texture;
  syncPuddleEnv();
}
// No Leve não há luz de ambiente do céu, mas as poças ainda refletem o céu: guardam o mapa só para elas.
function clearEnvironment() {
  scene.environment = null;
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(envScene, 0, 1, 2000);
  syncPuddleEnv();
}
function syncPuddleEnv() {
  for (const m of PUDDLE_ENV) { m.envMap = envRT.texture; m.envMapIntensity = scene.environmentIntensity * .55; m.needsUpdate = true; }
}
