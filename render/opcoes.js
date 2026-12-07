'use strict';
function renderGfxOpts() {
  document.querySelectorAll('.segb[data-tod]').forEach(b => b.setAttribute('aria-checked', b.dataset.tod === GFX.tod ? 'true' : 'false'));
  document.querySelectorAll('.segb[data-q]').forEach(b => b.setAttribute('aria-checked', (b.dataset.q === '1') === !!GFX.hi ? 'true' : 'false'));
}
document.querySelectorAll('.segb[data-tod]').forEach(b => b.addEventListener('click', () => { GFX.tod = b.dataset.tod; applyTime(); saveGfx(); renderGfxOpts(); }));
document.querySelectorAll('.segb[data-q]').forEach(b => b.addEventListener('click', () => { GFX.hi = b.dataset.q === '1'; saveGfx(); renderGfxOpts(); applyQuality(); }));
renderGfxOpts();
applyQuality();
