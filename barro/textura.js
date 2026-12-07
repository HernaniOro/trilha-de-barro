'use strict';
function makeGroundTex() {
  const size = 256, c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), img = x.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const v = .5 * pnoise(i / 16, j / 16, 16) + .3 * pnoise(i / 4, j / 4, 64) + .2 * hash(i, j);
    const g = (0.78 + v * .3) * 255, o = (j * size + i) * 4;
    img.data[o] = g; img.data[o + 1] = g; img.data[o + 2] = g; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; // só modula o brilho dos vértices: dado, não cor
}
const groundTex = makeGroundTex();
