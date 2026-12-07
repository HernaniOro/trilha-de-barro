'use strict';
let shopCat = 'susp';
function renderShop() {
  const cats = Object.keys(MODS).filter(c => !(MODS[c].noBike && VS.bike));
  if (!cats.includes(shopCat)) shopCat = cats[0];
  $('sName').textContent = VS.name;
  $('sCats').innerHTML = cats.map(c => '<button class="cat" role="tab" data-c="' + c + '" aria-selected="' + (c === shopCat) + '">' + MODS[c].name + '</button>').join('');
  const cur = modOpt(VS.id, shopCat), base = VS.base.mass;
  $('sOpts').innerHTML = MODS[shopCat].opts.map(o => {
    const kg = Math.round((o.p || 0) * base);
    const w = shopCat === 'paint' ? '' : '<em class="' + (kg > 0 ? 'neg' : kg < 0 ? 'pos' : '') + '">' + (kg ? (kg > 0 ? '+' : '−') + nf(Math.abs(kg)) + ' kg' : 'sem peso extra') + '</em>';
    const sw = o.color !== undefined ? '<i class="sw" style="background:#' + o.color.toString(16).padStart(6, '0') + '"></i>' : (shopCat === 'paint' ? '<i class="sw" style="background:#' + VS.base.color.toString(16).padStart(6, '0') + '"></i>' : '');
    return '<button class="opt' + (shopCat === 'paint' ? ' paint' : '') + '" role="radio" data-o="' + o.id + '" aria-checked="' + (o === cur) + '">' + sw + '<b>' + o.name + '</b>' + (o.desc ? '<span>' + o.desc + '</span>' : '') + w + '</button>';
  }).join('');
  const st = statsHTML(VS);
  $('sStats').innerHTML = st.bars; $('sNums').innerHTML = st.nums;
}
function openShop() { showScreen('shop'); renderShop(); const b = $('sOpts').querySelector('[aria-checked="true"]'); if (b) b.focus(); }
$('sCats').addEventListener('click', e => { const b = e.target.closest('.cat'); if (!b) return; shopCat = b.dataset.c; renderShop(); });
$('sOpts').addEventListener('click', e => {
  const b = e.target.closest('.opt'); if (!b) return;
  const m = getMods(VS.id);
  if (b.dataset.o === 'orig') delete m[shopCat]; else m[shopCat] = b.dataset.o;
  saveMods(); rebuildVehicle(vIdx); renderShop();
  const nb = $('sOpts').querySelector('[data-o="' + b.dataset.o + '"]'); if (nb) nb.focus();
});
$('sReset').addEventListener('click', () => { modStore[VS.id] = {}; saveMods(); rebuildVehicle(vIdx); renderShop(); });
$('sDone').addEventListener('click', () => { openGarage(); });
$('toShop').addEventListener('click', openShop);
