'use strict';
/* ---------- Render ---------- */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.25 : 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
let world = new THREE.Group(); scene.add(world);
const FOGC = new THREE.Color(.78, .83, .84);
scene.fog = new THREE.FogExp2(FOGC.getHex(), .0019);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 2600);
const SUN = new V3(.55, .72, .38).normalize();

const sky = new THREE.Mesh(new THREE.SphereGeometry(2200, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { sunDir: { value: SUN }, horizon: { value: FOGC } },
  vertexShader: 'varying vec3 vd;void main(){vd=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `uniform vec3 sunDir;uniform vec3 horizon;varying vec3 vd;
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 d=normalize(vd);float h=clamp(d.y,0.,1.);
  vec3 zen=horizon*vec3(.52,.72,1.05);
  vec3 c=mix(horizon,clamp(zen,0.,1.),pow(h,.55));
  if(d.y>0.){vec2 uv=d.xz/(d.y+.12)*2.;float cl=n2(uv)*.55+n2(uv*2.3)*.3+n2(uv*5.)*.15;cl=smoothstep(.52,.86,cl)*smoothstep(0.,.25,d.y);c=mix(c,mix(horizon,vec3(.99,.98,.96),.75),cl*.9);}
  c=mix(c,horizon,pow(1.-clamp(d.y*1.6,0.,1.),4.));
  float s=max(dot(d,sunDir),0.);c+=vec3(1.,.86,.62)*pow(s,400.)*2.+vec3(1.,.82,.55)*pow(s,10.)*.18;
  float low=1.-clamp(sunDir.y*2.5,0.,1.);c+=vec3(1.,.48,.2)*pow(s,3.)*(1.-h)*.45*low;c*=1.-low*.35*h;
  gl_FragColor=vec4(c,1.);}`
}));
scene.add(sky);

const hemi = new THREE.HemisphereLight(0xc4d8ea, 0x6a5238, .62); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d6, 1.02);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 3072, isTouch ? 1024 : 3072);
const sc = sun.shadow.camera; sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 260;
sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
scene.add(sun, sun.target);
