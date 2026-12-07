'use strict';
function clickSound(v) {
  if (!AC || muted) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = 'square'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(120, t + .12);
  g.gain.setValueAtTime(v * .15, t); g.gain.exponentialRampToValueAtTime(.001, t + .15);
  o.connect(g); g.connect(au.master); o.start(t); o.stop(t + .16);
}
