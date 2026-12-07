'use strict';
/* ---------- Áudio ---------- */
let AC = null, muted = false;
const au = {};
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    au.master = AC.createGain(); au.master.gain.value = .55; au.master.connect(AC.destination);
    au.o1 = AC.createOscillator(); au.o1.type = 'sawtooth';
    au.o2 = AC.createOscillator(); au.o2.type = 'square';
    au.o3 = AC.createOscillator(); au.o3.type = 'triangle';
    au.lp = AC.createBiquadFilter(); au.lp.type = 'lowpass'; au.lp.Q.value = 3;
    au.eg = AC.createGain(); au.eg.gain.value = .22;
    const g2 = AC.createGain(); g2.gain.value = .35; const g3 = AC.createGain(); g3.gain.value = .6;
    au.o1.connect(au.lp); au.o2.connect(g2); g2.connect(au.lp); au.o3.connect(g3); g3.connect(au.lp);
    au.lp.connect(au.eg); au.eg.connect(au.master);
    const buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    au.noise = buf;
    const n1 = AC.createBufferSource(); n1.buffer = buf; n1.loop = true;
    au.bp = AC.createBiquadFilter(); au.bp.type = 'bandpass'; au.bp.frequency.value = 900; au.bp.Q.value = .8;
    au.gg = AC.createGain(); au.gg.gain.value = 0;
    n1.connect(au.bp); au.bp.connect(au.gg); au.gg.connect(au.master);
    const n2 = AC.createBufferSource(); n2.buffer = buf; n2.loop = true;
    au.lp2 = AC.createBiquadFilter(); au.lp2.type = 'lowpass'; au.lp2.frequency.value = 350;
    au.mg = AC.createGain(); au.mg.gain.value = 0;
    au.wo = AC.createOscillator(); au.wo.type = 'sawtooth'; au.wo.frequency.value = 160;
    au.wf = AC.createBiquadFilter(); au.wf.type = 'lowpass'; au.wf.frequency.value = 900;
    au.wg = AC.createGain(); au.wg.gain.value = 0;
    au.wo.connect(au.wf); au.wf.connect(au.wg); au.wg.connect(au.master); au.wo.start();
    n2.connect(au.lp2); au.lp2.connect(au.mg); au.mg.connect(au.master);
    for (const o of [au.o1, au.o2, au.o3, n1, n2]) o.start();
  } catch (e) { AC = null; }
}
function splashSound(strength) {
  if (!AC || muted) return;
  const s = AC.createBufferSource(); s.buffer = au.noise;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  const g = AC.createGain(); const t = AC.currentTime;
  g.gain.setValueAtTime(Math.min(.7, strength * .06), t); g.gain.exponentialRampToValueAtTime(.001, t + .6);
  s.connect(f); f.connect(g); g.connect(au.master); s.start(t, Math.random()); s.stop(t + .7);
}
let rpm = 900;
function updateAudio(speed, groundedN, mudAvg, wetAny, spinAny) {
  if (!AC) return;
  const t = AC.currentTime;
  au.master.gain.setTargetAtTime(muted ? 0 : .55, t, .05);
  const f = rpm / 60 * 2 * (VS.pitch || 1);
  au.o1.frequency.setTargetAtTime(f, t, .04); au.o2.frequency.setTargetAtTime(f * .5, t, .04); au.o3.frequency.setTargetAtTime(f * .25, t, .04);
  au.lp.frequency.setTargetAtTime(220 + rpm * .16 + (car.drive > 0 ? 250 : 0), t, .05);
  au.eg.gain.setTargetAtTime(.14 + (car.drive !== 0 ? .1 : 0), t, .08);
  const roll = Math.min(1, speed / 25) * groundedN / 4;
  au.gg.gain.setTargetAtTime(roll * .16 * (1 - mudAvg) + car.scrape * .05, t, .1);
  au.bp.frequency.setTargetAtTime(600 + speed * 30, t, .1);
  au.wg.gain.setTargetAtTime(winch.on && winch.pull ? .05 : 0, t, .05);
  au.wo.frequency.setTargetAtTime(150 + (1 - winch.tension) * 90, t, .1);
  au.mg.gain.setTargetAtTime((mudAvg * Math.min(1, speed / 10 + spinAny) * .35 + (wetAny ? Math.min(1, speed / 8) * .5 : 0)) * groundedN / 4, t, .1);
}
