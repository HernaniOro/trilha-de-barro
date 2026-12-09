'use strict';
/* ---------- Texturas do chão ---------- */
// Quatro camadas em duas texturas em matriz (cor e normal), na ordem de GROUND_LAYERS. Os JPEG em base64 de
// texturas.js são decodificados na carga; enquanto isso as camadas ficam em cor neutra e o chão já aparece.
const GROUND_LAYERS = ['mud', 'earth', 'grass', 'gravel'];
const GROUND_PX = 512;
function makeGroundArray(key, srgb, neutral) {
  const px = GROUND_PX * GROUND_PX * 4, data = new Uint8Array(px * GROUND_LAYERS.length);
  for (let i = 0; i < data.length; i += 4) { data[i] = neutral[0]; data[i + 1] = neutral[1]; data[i + 2] = neutral[2]; data[i + 3] = 255; }
  const t = new THREE.DataArrayTexture(data, GROUND_PX, GROUND_PX, GROUND_LAYERS.length);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
  const cv = document.createElement('canvas'); cv.width = cv.height = GROUND_PX;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  GROUND_LAYERS.forEach((name, i) => {
    const img = new Image();
    img.onload = () => {
      cx.drawImage(img, 0, 0, GROUND_PX, GROUND_PX);
      data.set(cx.getImageData(0, 0, GROUND_PX, GROUND_PX).data, i * px);
      t.needsUpdate = true;
    };
    img.src = 'data:image/jpeg;base64,' + GROUND_B64[name][key];
  });
  return t;
}
const groundColorTex = makeGroundArray('d', true, [110, 80, 60]);
const groundNormalTex = makeGroundArray('n', false, [128, 128, 255]);
