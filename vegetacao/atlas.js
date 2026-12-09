'use strict';
/* ---------- Atlas de folhas desenhado em código ----------
   Uma só textura (4x4 células de 256 px) serve a todas as espécies, para que árvores e arbustos
   dividam um material. As folhas são brancas/cinzas: a cor vem dos vértices e de cada instância. */
const ATLAS = { n: 4, cells: {}, tex: null };
const ATLAS_CELLS = ['solido', 'folhosa', 'eucalipto', 'pinus', 'araucaria', 'palmeira', 'marica', 'chirca', 'gravata', 'taquara', 'annoni', 'caninha'];

function atlasRect(name) {
  const i = ATLAS_CELLS.indexOf(name), cx = i % ATLAS.n, cy = (i / ATLAS.n) | 0, e = .004;
  return [cx / ATLAS.n + e, 1 - (cy + 1) / ATLAS.n + e, (cx + 1) / ATLAS.n - e, 1 - cy / ATLAS.n - e];
}

function buildAtlas() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S * ATLAS.n;
  const g = c.getContext('2d');
  const grey = v => { v = Math.round(255 * clamp(v, 0, 1)); return `rgb(${v},${v},${v})`; };
  // ruído local: o atlas não pode consumir rand() do mundo, senão a ordem das árvores muda
  let sd = 90210; const r = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };
  const cell = (name, draw) => {
    const i = ATLAS_CELLS.indexOf(name);
    g.save(); g.translate((i % ATLAS.n) * S, ((i / ATLAS.n) | 0) * S);
    g.beginPath(); g.rect(0, 0, S, S); g.clip(); draw(); g.restore();
  };
  const leaf = (x, y, ang, len, wid, shade) => {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = grey(shade);
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .45, -wid, len, 0); g.quadraticCurveTo(len * .45, wid, 0, 0); g.fill();
    g.strokeStyle = grey(shade * .72); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * .92, 0); g.stroke();
    g.restore();
  };
  const stroke = (x0, y0, x1, y1, w, shade) => { g.strokeStyle = grey(shade); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };

  cell('solido', () => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); });
  cell('folhosa', () => {
    stroke(128, 250, 128, 120, 4, .55);
    for (let i = 0; i < 34; i++) { const a = -Math.PI / 2 + (r() - .5) * 2.6, d = 20 + r() * 90; leaf(128 + Math.cos(a) * d * .35, 235 - (r() * 190), a + (r() - .5) * .8, 40 + r() * 30, 11 + r() * 8, .62 + r() * .38); }
  });
  cell('eucalipto', () => {
    stroke(128, 6, 128, 40, 3, .55);
    for (let i = 0; i < 16; i++) {
      const x0 = 128 + (r() - .5) * 30, a = Math.PI / 2 + (r() - .5) * 1.5, len = 140 + r() * 100;
      g.save(); g.translate(x0, 10); g.rotate(a - Math.PI / 2); g.fillStyle = grey(.65 + r() * .35);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(10, len * .5, (r() - .3) * 22, len); g.quadraticCurveTo(-8, len * .5, 0, 0); g.fill(); g.restore();
    }
  });
  cell('pinus', () => {
    stroke(128, 250, 128, 6, 3, .5);
    for (let i = 0; i < 90; i++) {
      const y = 12 + r() * 232, side = r() < .5 ? -1 : 1, len = (30 + r() * 80) * (.4 + (y / 256) * .8);
      stroke(128, y, 128 + side * len, y - 10 - r() * 26, 1.3, .65 + r() * .35);
    }
  });
  cell('araucaria', () => {
    // galho grosso e curvo com folhas rígidas e pontudas em todas as direções
    g.strokeStyle = grey(.5); g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, 150); g.quadraticCurveTo(110, 120, 238, 92); g.stroke();
    for (let i = 0; i < 120; i++) {
      const t = r(), bx = 16 + t * 222, by = 150 - t * 58 - Math.sin(t * Math.PI) * 14;
      const a = (r() - .5) * 3.0 - Math.PI / 2 + (r() < .5 ? 0 : Math.PI), len = 20 + r() * 28;
      g.save(); g.translate(bx, by); g.rotate(a); g.fillStyle = grey(.62 + r() * .38);
      g.beginPath(); g.moveTo(-3.2, 0); g.lineTo(0, -len); g.lineTo(3.2, 0); g.fill(); g.restore();
    }
  });
  cell('palmeira', () => {
    // fronda pinada: nervura central arqueada, folíolos em V nos dois lados
    const pts = [];
    for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push([128 + Math.sin(t * 1.4) * 8 * 0, 250 - t * 240]); }
    stroke(128, 252, 128, 8, 4, .55);
    for (let i = 1; i < 30; i++) {
      const t = i / 30, y = 250 - t * 240, len = 62 * Math.sin(Math.min(1, t * 1.15 + .1) * Math.PI * .78) + 8;
      for (const s of [-1, 1]) { stroke(128, y, 128 + s * len, y - len * .62 - 3, 2.6, .62 + r() * .38); }
    }
  });
  cell('marica', () => {
    // folha bipinada: talos finos com folíolos minúsculos
    for (let k = 0; k < 7; k++) {
      const ang = -Math.PI / 2 + (k - 3) * .38, len = 150 + r() * 70, x0 = 128, y0 = 250;
      stroke(x0, y0, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len, 1.6, .55);
      for (let i = 2; i < 24; i++) {
        const t = i / 24, bx = x0 + Math.cos(ang) * len * t, by = y0 + Math.sin(ang) * len * t;
        for (const s of [-1, 1]) { const a2 = ang + s * 1.15; stroke(bx, by, bx + Math.cos(a2) * 15, by + Math.sin(a2) * 15, 2.2, .6 + r() * .4); }
      }
    }
  });
  cell('chirca', () => {
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + (k - 2.5) * .34, len = 140 + r() * 80;
      stroke(128, 252, 128 + Math.cos(a) * len, 252 + Math.sin(a) * len, 2.4, .5);
      for (let i = 0; i < 26; i++) { const t = .15 + i / 30, bx = 128 + Math.cos(a) * len * t, by = 252 + Math.sin(a) * len * t; leaf(bx, by, a + (r() - .5) * 2.4, 12 + r() * 12, 2.6, .6 + r() * .4); }
    }
  });
  cell('gravata', () => {
    // lâmina longa e rígida com dentes na borda
    g.fillStyle = grey(.85); g.beginPath(); g.moveTo(112, 254); g.quadraticCurveTo(120, 120, 128, 6); g.quadraticCurveTo(138, 120, 146, 254); g.fill();
    g.strokeStyle = grey(.45); g.lineWidth = 1.6; g.beginPath(); g.moveTo(129, 250); g.lineTo(128, 12); g.stroke();
    for (let i = 0; i < 22; i++) { const y = 250 - i * 10.5; stroke(112 + (250 - y) * .07, y, 108 + (250 - y) * .07, y - 5, 1.3, .35); stroke(146 - (250 - y) * .07, y, 150 - (250 - y) * .07, y - 5, 1.3, .35); }
  });
  cell('taquara', () => {
    // ramo de taquara: folhas estreitas e longas saindo de nós
    stroke(128, 254, 128, 20, 3.6, .55);
    for (let i = 0; i < 9; i++) {
      const y = 40 + i * 24;
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
        g.save(); g.translate(128, y); g.rotate(s * (.9 + k * .22) + (r() - .5) * .3); g.fillStyle = grey(.62 + r() * .38);
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(6, -40, 2, -(70 + r() * 30)); g.quadraticCurveTo(-5, -35, 0, 0); g.fill(); g.restore();
      }
    }
  });
  cell('annoni', () => {
    // capim-annoni: touceira densa e arqueada, lâminas finas e panículas claras
    for (let i = 0; i < 60; i++) {
      const bx = 128 + (r() - .5) * 90, lean = (r() - .5) * 150, top = 40 + r() * 120;
      g.strokeStyle = grey(.62 + r() * .34); g.lineWidth = 1.6 + r() * 2.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(bx, 256); g.quadraticCurveTo(bx + lean * .25, 256 - top * .8, bx + lean, 256 - top); g.stroke();
    }
    for (let i = 0; i < 9; i++) { const bx = 128 + (r() - .5) * 80, top = 24 + r() * 40; stroke(bx, 256, bx + (r() - .5) * 20, top, 1.5, .8); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(bx + (r() - .5) * 20, top + 8, 4.5, 15, 0, 0, 7); g.fill(); }
  });
  cell('caninha', () => {
    // capim-caninha: hastes eretas e altas, folhas estreitas, espigas na ponta
    for (let i = 0; i < 38; i++) {
      const bx = 128 + (r() - .5) * 50, lean = (r() - .5) * 46, top = 150 + r() * 100;
      g.strokeStyle = grey(.6 + r() * .36); g.lineWidth = 1.5 + r() * 1.6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(bx, 256); g.quadraticCurveTo(bx + lean * .2, 256 - top * .6, bx + lean, 256 - top); g.stroke();
    }
    for (let i = 0; i < 12; i++) { const bx = 128 + (r() - .5) * 46, lean = (r() - .5) * 26, top = 190 + r() * 60; stroke(bx, 256, bx + lean, 256 - top, 1.4, .75); g.fillStyle = '#ffe9b8'; g.beginPath(); g.ellipse(bx + lean, 256 - top - 6, 3.2, 14, 0, 0, 7); g.fill(); }
  });

  // Os pixels transparentes ficam com a cor clara das folhas: assim os mipmaps não escurecem as bordas de longe.
  // Por isso vira DataTexture (o canvas guardaria o RGB dos pixels transparentes como preto).
  const W = S * ATLAS.n, src = g.getImageData(0, 0, W, W).data, data = new Uint8Array(W * W * 4);
  for (let y = 0; y < W; y++) {
    const o = (W - 1 - y) * W * 4, d = y * W * 4;   // a textura começa pela linha de baixo
    for (let x = 0; x < W * 4; x += 4) {
      const a = src[o + x + 3], k = a / 255;
      data[d + x] = src[o + x] * k + 205 * (1 - k); data[d + x + 1] = src[o + x + 1] * k + 205 * (1 - k); data[d + x + 2] = src[o + x + 2] * k + 205 * (1 - k); data[d + x + 3] = a;
    }
  }
  const t = new THREE.DataTexture(data, W, W, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  ATLAS.tex = t;
  for (const n of ATLAS_CELLS) ATLAS.cells[n] = atlasRect(n);
  return t;
}
