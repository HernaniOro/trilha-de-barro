'use strict';
const car = { pos: new V3(), vel: new V3(), q: new THREE.Quaternion(), w: new V3(), steer: 0, steerIn: 0, drive: 0, dirt: 0, wet: 0, upside: 0, scrape: 0,
  eng: { w: 90, rpm: 850, gear: 1, dir: 1, low: false, lock: false, shiftT: 0, since: 1, diffLock: false, thr: 0 } };
const keys = { winch: false, gas: false, brake: false, left: false, right: false, hand: false };
let DRIVEN = [], AXLES = [];

const _up = new V3(), _fw = new V3(), _rt = new V3(), _F = new V3(), _T = new V3(), _mp = new V3(), _r = new V3(), _r2 = new V3();
const _vp = new V3(), _f = new V3(), _tq = new V3(), _n = new V3(), _vt = new V3(), _tl = new V3(), _qi = new THREE.Quaternion();
const ar = new Array(16).fill(0);
