'use strict';
addEventListener('contextmenu', e => e.preventDefault());

function onResize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  pMat.uniforms.scale.value = innerHeight * renderer.getPixelRatio() * .9;
  if (rtMain) postSize();
}
addEventListener('resize', onResize); onResize();
