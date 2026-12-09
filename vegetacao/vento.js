'use strict';
/* ---------- Vento e materiais da vegetação ----------
   Um só material (atlas + cor de vértice) serve a todas as árvores e arbustos; o capim tem outro por causa do encolher
   com a distância. A sombra usa um material de profundidade com o MESMO vento, senão a sombra ficaria parada. */
const VEG = {
  far: { value: 140 },        // distância da malha completa das árvores (metros)
  grassFar: { value: 70 },    // distância do capim
  fill: { value: .12 },       // luz que atravessa as folhas (fração do albedo), segue a hora do dia
  tree: null, treeDepth: null, bill: null, grass: null, grassDepth: null
};

const VEG_VERT_HEAD = `
attribute vec3 aWind;   // x: balanço (m) na rajada máxima, y: tremular das folhas, z: fração da distância de corte
varying float vFadeK;
uniform float uWind;
`;

// Chamada no lugar de <begin_vertex>: aplica o vento em espaço do objeto, com a direção do vento fixa no mundo.
const VEG_WIND = `
#include <begin_vertex>
vFadeK = aWind.z;
{
  #if defined( USE_BATCHING )
    mat4 vbm = batchingMatrix;
  #elif defined( USE_INSTANCING )
    mat4 vbm = instanceMatrix;
  #else
    mat4 vbm = mat4( 1.0 );
  #endif
  vec3 bp = vbm[ 3 ].xyz;
  float gust = .55 + .45 * sin( uWind * .55 - ( bp.x * .045 + bp.z * .031 ) * 1.3 );
  float t = uWind * 1.9 + bp.x * .37 + bp.z * .23;
  float sw = ( sin( t ) * .5 + sin( t * 2.3 + 1.7 ) * .3 + .45 ) * gust;
  mat3 m3 = mat3( vbm );
  vec3 od = ( vec3( .82, 0., .57 ) * m3 ) / max( dot( m3[ 0 ], m3[ 0 ] ), 1e-4 );
  float fl = aWind.y * .06;
  float fp = uWind * 6.0 + position.x * 3.1 + position.z * 2.7 + position.y * 2.3;
  transformed += od * ( aWind.x * sw ) + vec3( sin( fp ), sin( fp * 1.3 ) * .4, cos( fp * .9 ) ) * fl;
  #ifdef VEG_SHRINK
    vec3 ip = ( modelMatrix * vec4( vbm[ 3 ].xyz, 1.0 ) ).xyz;
    transformed *= 1.0 - smoothstep( uFar * .8, uFar, distance( cameraPosition, ip ) );
  #endif
}`;

function vegPatch(mat, key, opts) {
  const o = opts || {};
  mat.defines = Object.assign(mat.defines || {}, o.shrink ? { VEG_SHRINK: '' } : {});
  mat.onBeforeCompile = sh => {
    sh.uniforms.uWind = WIND;
    sh.uniforms.uFar = o.far; sh.uniforms.uFill = VEG.fill;
    sh.fragmentShader = 'uniform float uFill;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFill;');
    sh.vertexShader = (o.shrink ? 'uniform float uFar;\n' : '') + VEG_VERT_HEAD + '\n' + sh.vertexShader.replace('#include <begin_vertex>', VEG_WIND);
    if (o.dither) {
      // o recorte pontilhado funde a malha completa com os cartões de longe, sem estalo
      sh.fragmentShader = 'uniform float uFar;\nvarying float vFadeK;\n' + sh.fragmentShader
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          {
            float fk = uFar * vFadeK;
            float fade = 1.0 - smoothstep( fk * .9, fk * 1.08, vFogDepth );
            float dn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) );
            if ( ${o.dither === 'bill' ? 'dn <= fade' : 'dn > fade'} ) discard;
          }`)
        // as normais dos cartões apontam para fora da copa: não inverter nas costas
        .replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;');
    }
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

function makeVegMaterials() {
  if (VEG.tree) return;
  const map = ATLAS.tex;
  VEG.tree = vegPatch(new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: .42, roughness: .92, side: THREE.DoubleSide }), 'veg-tree', { far: VEG.far, dither: 'full' });
  VEG.treeDepth = vegPatch(new THREE.MeshDepthMaterial({ map, alphaTest: .42, side: THREE.DoubleSide }), 'veg-tree-depth', { far: VEG.far });
  VEG.grass = vegPatch(new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: .4, roughness: 1, side: THREE.DoubleSide }), 'veg-grass', { far: VEG.grassFar, shrink: true });
  VEG.grass.onBeforeCompile = (fn => sh => { fn(sh); sh.fragmentShader = sh.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'); })(VEG.grass.onBeforeCompile);
}

// Cartões de longe: um quadrilátero que olha para a câmera só na horizontal, com a árvore pintada no atlas de bilhetes.
function makeBillboardMaterial(tex) {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .45, roughness: 1, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    sh.uniforms.uFar = VEG.far;
    sh.vertexShader = 'attribute vec4 iCell;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_MAP
          vMapUv = iCell.xy + uv * ( iCell.zw - iCell.xy );
        #endif`)
      .replace('#include <project_vertex>', `
        vec3 ip = ( modelMatrix * vec4( instanceMatrix[ 3 ].xyz, 1.0 ) ).xyz;
        float bw = length( instanceMatrix[ 0 ].xyz ), bh = length( instanceMatrix[ 1 ].xyz );
        vec3 brt = normalize( vec3( viewMatrix[ 0 ][ 0 ], 0.0, viewMatrix[ 2 ][ 0 ] ) );
        vec4 mvPosition = viewMatrix * vec4( ip + brt * position.x * bw + vec3( 0.0, ( position.y - .04 ) * bh, 0.0 ), 1.0 );
        gl_Position = projectionMatrix * mvPosition;`)
      // luz como de uma copa: normal para cima e um pouco para o lado do sol
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vNormal = normalize( ( viewMatrix * vec4( .25, .95, .15, 0.0 ) ).xyz );`);
    sh.fragmentShader = 'uniform float uFar;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      {
        float fade = 1.0 - smoothstep( uFar * .9, uFar * 1.08, vFogDepth );
        float dn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) );
        if ( dn <= fade ) discard;
      }`);
  };
  m.customProgramCacheKey = () => 'veg-bill';
  return m;
}
