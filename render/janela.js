'use strict';
addEventListener('contextmenu', e => e.preventDefault());

function onResize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  pMat.uniforms.scale.value = innerHeight * renderer.getPixelRatio() * .9;
  if (composer) composer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', onResize); onResize();
