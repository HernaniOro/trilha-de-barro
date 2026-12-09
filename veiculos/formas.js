'use strict';
/* Formas e materiais dos modelos: caixas de quina arredondada, painéis de lataria com
   caimento, arcos de roda, lanternas com lente, tubos e pneus detalhados. Os modelos
   dos veículos e das peças só montam com isto; nada aqui conhece a física. */

// Caixa de quinas e arestas arredondadas, com normais suaves nas quinas (o brilho do verniz corre pela curva).
const _rbCache = new Map();
function roundedBoxGeo(w, h, d, r = .03, seg = 2) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const key = [w, h, d, r, seg].map(n => n.toFixed(4)).join('|');
  let g = _rbCache.get(key); if (g) return g;
  g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2);
  const p = g.attributes.position, n = g.attributes.normal, hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r, c = new V3(), nn = new V3();
  for (let i = 0; i < p.count; i++) {
    c.set(Math.max(-hw, Math.min(hw, p.getX(i))), Math.max(-hh, Math.min(hh, p.getY(i))), Math.max(-hd, Math.min(hd, p.getZ(i))));
    nn.set(p.getX(i), p.getY(i), p.getZ(i)).sub(c);
    if (nn.lengthSq() < 1e-12) nn.set(n.getX(i), n.getY(i), n.getZ(i)); else nn.normalize();
    p.setXYZ(i, c.x + nn.x * r, c.y + nn.y * r, c.z + nn.z * r); n.setXYZ(i, nn.x, nn.y, nn.z);
  }
  _rbCache.set(key, g); return g;
}

// Arco de roda: meia-lua vazada num painel lateral (ShapeGeometry extrudada), usada nos para-lamas e nas caçambas.
function archPanelGeo(len, h, thick, archR, archX) {
  const s = new THREE.Shape(), hl = len / 2, r = Math.min(archR, h * .95);
  s.moveTo(-hl, 0); s.lineTo(archX - r, 0);
  s.absarc(archX, 0, r, Math.PI, 0, true);
  s.lineTo(hl, 0); s.lineTo(hl, h); s.lineTo(-hl, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 1, curveSegments: 14 });
  g.translate(0, -h / 2, -thick / 2); g.rotateY(Math.PI / 2); return g;
}

// Tubo entre dois pontos, com tampas arredondadas opcionais (para-choques tubulares, gaiolas).
const _tubeUp = new V3(0, 1, 0), _tubeD = new V3();
function tubeMesh(m, r, a, b, seg = 10) {
  _tubeD.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _tubeD.length();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m);
  c.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  c.quaternion.setFromUnitVectors(_tubeUp, _tubeD.divideScalar(len || 1)); c.castShadow = true; return c;
}

// Materiais compartilhados dos modelos. O verniz (clearcoat) só entra na pintura: bodyMat é um MeshPhysicalMaterial,
// com a mesma cor de lataria que a sujeira (car.dirt) mistura em nucleo/loop.js.
function paintMat(color, rough, metal) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: Math.max(.22, rough), metalness: Math.min(metal, .65), clearcoat: .85, clearcoatRoughness: .08, side: THREE.DoubleSide });
}
const GLASS = new THREE.MeshPhysicalMaterial({ color: 0x6f8794, roughness: .04, metalness: 0, transparent: true, opacity: .32, depthWrite: false, clearcoat: 1, clearcoatRoughness: .02 });
const RUBBER = new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: .96 });
const CHROME = new THREE.MeshStandardMaterial({ color: 0xcfd2d4, roughness: .14, metalness: 1 });
const LENS = new THREE.MeshPhysicalMaterial({ color: 0xfff6d8, emissive: 0x8a7a44, roughness: .08, clearcoat: 1, clearcoatRoughness: .03 });
const TAIL = new THREE.MeshPhysicalMaterial({ color: 0xb01c14, emissive: 0x4a0804, roughness: .15, clearcoat: 1, clearcoatRoughness: .05 });
const GRILL = new THREE.MeshStandardMaterial({ color: 0x101112, roughness: .55, metalness: .5 });

// Painel lateral de lataria com arcos de roda recortados na borda de baixo. Fica no plano x=0 (espessura em x), z e y absolutos.
// arches: [{ z, cy, R }], com cy o centro da roda em y; o arco só aparece se a roda invade o painel.
function sidePanelGeo(z0, z1, y0, y1, arches, thick) {
  const pts = [[z0, y0]];
  for (const a of arches.slice().sort((p, q) => p.z - q.z)) {
    const dy = y0 - a.cy; if (dy >= a.R) continue;
    const hc = Math.sqrt(a.R * a.R - dy * dy), phi = Math.atan2(dy, hc), n = 18;
    pts.push([a.z - hc, y0]);
    // do ponto de trás, por cima, até o da frente: sentido horário, de (pi - phi) até phi
    for (let i = 0; i <= n; i++) { const t = (Math.PI - phi) + (phi - (Math.PI - phi)) * (i / n); pts.push([a.z + a.R * Math.cos(t), a.cy + a.R * Math.sin(t)]); }
    pts.push([a.z + hc, y0]);
  }
  pts.push([z1, y0], [z1, y1], [z0, y1]);
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -thick / 2); g.rotateY(-Math.PI / 2); return g;
}
