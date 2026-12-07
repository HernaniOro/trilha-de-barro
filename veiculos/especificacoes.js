'use strict';
const SPECS = [
  {
    id: 'jipe', name: 'Jipe 4x4',
    anchors: { front: [2.06, -.28, .72], rear: [-1.69, -.28, .7], roof: [1.36, -.22, .72, .55], side: [.83, -.2, -1.45, .45], wing: [1.36, -.85, .72], hood: [.29, 1.12, 1.2] },
    rad: .42, tireW: 1, rest: .5, maxc: .42, k: 31000, cd: 3100, kar: 11000, mass: 1450, inertia: new V3(1980, 2160, 860),
    force: 12500, power: 70000, top: 118, steer: .62, aero: 1.4,
    mounts: [[.8, -.12, 1.22], [-.8, -.12, 1.22], [.8, -.12, -1.18], [-.8, -.12, -1.18]],
    corners: cornersOf([-.85, .85], [-.4, 1.35], [-1.9, 2.0], [new V3(0, 1.35, -.7), new V3(.85, .5, 0), new V3(-.85, .5, 0)]),
    cockpit: new V3(.38, 1.03, -.26), hood: new V3(0, .75, .6), camTilt: -.13,
    wheelPos: new V3(.38, .69, .2), wheelTilt: .62, dialPos: new V3(.38, .83, .33), dialTilt: .45,
    color: 0x5b6a3c, rough: .72, metal: .15, shirt: 0x7b2f2a,
    build(v) {
      const { box, cyl, bar, M, group, driverParts } = v, B = M.body;
      box(1.05, .16, 3.7, M.dark, 0, -.32, .05);
      box(1.62, .6, 2.0, B, 0, .08, -.55);
      box(1.5, .5, 1.35, B, 0, .03, 1.12);
      box(1.36, .56, .08, M.dark, 0, .03, 1.82);
      for (let i = -3; i <= 3; i++) box(.07, .44, .03, B, i * .17, .04, 1.87);
      for (const s of [1, -1]) {
        cyl(.12, .07, M.lamp, s * .5, .13, 1.88, Math.PI / 2);
        box(.34, .06, 1.28, B, s * .87, .08, 1.12);
        box(.06, .2, 1.28, M.dark, s * .885, -.02, 1.12);
        box(.32, .06, 1.2, B, s * .87, .08, -1.18);
        box(.06, .2, 1.2, M.dark, s * .885, -.02, -1.18);
        box(.1, .14, .03, M.red, s * .7, .16, -1.57);
        bar(M.dark, .02, s * .7, .62, .38, s * .84, .62, .35);
        box(.05, .12, .16, M.dark, s * .87, .62, .34);
        bar(M.metal, .04, s * .72, .38, -.75, s * .72, 1.32, -.75);
        bar(M.metal, .04, s * .72, 1.32, -.75, s * .72, 1.14, .31);
        box(.5, .12, .5, M.seat, s * .38, .45, -.2);
        box(.5, .6, .1, M.seat, s * .38, .75, -.48);
      }
      bar(M.metal, .04, -.72, 1.32, -.75, .72, 1.32, -.75);
      box(1.3, .12, .5, M.seat, 0, .45, -1.05);
      box(1.5, .3, .2, M.dark, 0, .5, .38);
      box(.3, .2, .12, M.dark, .38, .76, .44);
      const ws = new THREE.Group(); ws.position.set(0, .38, .45); ws.rotation.x = -.18; group.add(ws);
      box(1.5, .07, .07, B, 0, 0, 0, ws); box(1.5, .07, .07, B, 0, .78, 0, ws);
      box(.07, .78, .07, B, .72, .39, 0, ws); box(.07, .78, .07, B, -.72, .39, 0, ws);
      box(1.38, .7, .02, M.glass, 0, .39, 0, ws, false);
      cyl(.06, 1.0, M.dark, -.84, .62, .62);
      box(.16, .1, .2, M.dark, -.84, 1.13, .66);
      driverParts.push(box(.42, .55, .26, M.shirt, .38, .8, -.34));
      const head = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), M.skin); head.position.set(.38, 1.2, -.3); head.castShadow = true; group.add(head); driverParts.push(head);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .02, 16), M.hat); brim.position.set(.38, 1.29, -.3); group.add(brim); driverParts.push(brim);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(.12, .14, .12, 12), M.hat); crown.position.set(.38, 1.35, -.3); group.add(crown); driverParts.push(crown);
      for (const s of [1, -1]) driverParts.push(bar(M.shirt, .045, .38 + s * .2, 1.0, -.32, .38 + s * .19, .82, .12));
      const spare = makeWheel(1); spare.rotation.y = Math.PI / 2; spare.position.set(0, .28, -1.78); group.add(spare);
    }
  },
  {
    id: 'camionete', name: 'Camionete 4x4',
    anchors: { front: [2.88, -.12, .8], rear: [-2.79, -.18, .8], roof: [1.39, -.34, .75, .6], side: [.96, -.15, -1.0, 1.0], wing: [.52, -2.45, .85], hood: [.585, 1.74, 1.4] },
    rad: .41, tireW: 1.1, rest: .48, maxc: .38, k: 40000, cd: 4200, kar: 16000, mass: 2050, inertia: new V3(5100, 5360, 1450),
    force: 15500, power: 115000, top: 140, steer: .56, aero: 1.6, camD: 1.4, camH: .3,
    mounts: [[.86, -.15, 1.72], [-.86, -.15, 1.72], [.86, -.15, -1.48], [-.86, -.15, -1.48]],
    corners: cornersOf([-.93, .93], [-.45, 1.38], [-2.65, 2.85], [new V3(0, 1.38, -.35), new V3(.93, .5, 0), new V3(-.93, .5, 0), new V3(0, .5, 2.85)]),
    cockpit: new V3(.42, 1.1, -.26), hood: new V3(0, .92, 1.0), camTilt: -.12,
    wheelPos: new V3(.42, .81, .24), wheelTilt: .6, dialPos: new V3(.42, .86, .44), dialTilt: .3,
    color: 0x7a1e1b, rough: .38, metal: .45, shirt: 0x2f4f6b,
    build(v) {
      const { box, cyl, bar, M, group, driverParts } = v, B = M.body;
      // chassi e carroceria
      box(1.0, .18, 5.0, M.dark, 0, -.38, .1);
      box(1.86, .62, 1.8, B, 0, .18, 1.78);
      const hood = box(1.78, .1, 1.74, B, 0, .52, 1.74); hood.rotation.x = .035;
      box(.5, .02, 1.2, M.trim, 0, .58, 1.6);
      box(1.86, .66, 1.9, B, 0, .2, -.08);
      // cabine (colunas, teto, vidros)
      box(1.68, .07, 1.28, B, 0, 1.345, -.34);
      for (const s of [1, -1]) {
        bar(B, .04, s * .86, .54, .86, s * .8, 1.33, .28);
        box(.07, .8, .07, B, s * .84, .93, -.12);
        box(.08, .8, .2, B, s * .84, .93, -.92);
        box(.02, .68, 1.12, M.glass, s * .85, .92, -.36, group, false);
        box(.05, .16, .24, M.dark, s * 1.0, .74, .78);
        box(.12, .1, 1.06, M.dark, s * .95, .03, 1.72);
        box(.12, .1, 1.06, M.dark, s * .95, .03, -1.48);
        box(.2, .05, 1.5, M.dark, s * .95, -.2, .08);
        box(.012, .52, .012, M.dark, s * .935, .2, -.12);
        box(.03, .03, .12, M.metal, s * .94, .38, .2);
        box(.03, .03, .12, M.metal, s * .94, .38, -.5);
        // carroceria (caçamba)
        box(.08, .62, 1.55, B, s * .89, .18, -1.83);
        box(.12, .04, 1.55, M.trim, s * .89, .51, -1.83);
        box(.34, .14, .05, M.lamp, s * .68, .36, 2.69);
        box(.2, .06, .05, M.amber, s * .68, .25, 2.69);
        cyl(.06, .05, M.lamp, s * .66, -.12, 2.87, Math.PI / 2);
        box(.08, .36, .06, M.red, s * .9, .3, -2.6);
        // santantônio
        bar(M.metal, .035, s * .8, .5, -1.22, s * .8, 1.2, -1.22);
      }
      bar(M.metal, .035, -.8, 1.2, -1.22, .8, 1.2, -1.22);
      bar(M.metal, .03, -.8, 1.0, -1.22, .8, 1.0, -1.22);
      const wsg = box(1.64, 1.0, .02, M.glass, 0, .94, .57, group, false); wsg.rotation.x = -.646;
      box(1.58, .56, .02, M.glass, 0, 1.0, -1.02, group, false);
      box(1.72, .08, 1.55, M.dark, 0, -.05, -1.83);
      box(1.72, .12, 1.55, M.dark, 0, -.16, -1.83);
      box(1.86, .62, .07, B, 0, .18, -2.62);
      box(.3, .06, .02, M.trim, 0, .38, -2.66);
      // frente
      box(1.5, .36, .06, M.dark, 0, .26, 2.69);
      for (const y of [.18, .28, .38]) box(1.5, .03, .03, M.metal, 0, y, 2.72);
      box(1.96, .24, .22, M.trim, 0, -.12, 2.77);
      box(1.9, .18, .18, M.trim, 0, -.18, -2.7);
      // interior
      box(1.7, .22, .42, M.dark, 0, .64, .62);
      box(.36, .12, .16, M.dark, .42, .8, .6);
      const pod = box(.4, .03, .2, M.dark, .42, .93, .56); pod.rotation.x = -.15;
      box(.25, .15, .02, M.trim, 0, .66, .41);
      for (const s of [1, -1]) {
        box(.52, .12, .5, M.seat, s * .42, .48, -.3);
        const back = box(.52, .66, .1, M.seat, s * .42, .8, -.6); back.rotation.x = -.12;
        box(.18, .12, .1, M.seat, s * .42, 1.2, -.62);
      }
      box(1.5, .12, .44, M.seat, 0, .48, -.88);
      box(.2, .3, .6, M.trim, 0, .45, .1);
      // motorista
      driverParts.push(box(.44, .5, .26, M.shirt, .42, .82, -.46));
      const head = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), M.skin); head.position.set(.42, 1.16, -.42); head.castShadow = true; group.add(head); driverParts.push(head);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(.125, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.trim); cap.position.set(.42, 1.19, -.42); group.add(cap); driverParts.push(cap);
      for (const s of [1, -1]) driverParts.push(bar(M.shirt, .045, .42 + s * .21, 1.0, -.42, .42 + s * .19, .9, .14));
      // estepe na caçamba
      const spare = makeWheel(1, .41, 1.1); spare.rotation.z = Math.PI / 2; spare.position.set(0, .12, -1.55); group.add(spare);
    }
  },
  {
    id: 'moto', name: 'Moto trail',
    anchors: { bikeBars: true },
    rad: .34, tireW: .55, rest: .4, maxc: .34, k: 7000, cd: 1250, kar: 3000, mass: 260, inertia: new V3(190, 150, 60),
    force: 1850, power: 28000, top: 125, steer: .5, aero: .45, pitch: 2.3, grip: 1.25, tc: true, yawAssist: .8, steerRate: 5, camD: -1.6, camH: -.5,
    steerKind: 'bar', bike: true, lean: true, rwd: true, stab: 8600,
    mounts: [[.12, .06, .72], [-.12, .06, .72], [.12, .06, -.72], [-.12, .06, -.72]],
    corners: cornersOf([-.32, .32], [-.3, 1.2], [-1.05, 1.05], []),
    cockpit: new V3(0, 1.1, -.12), hood: new V3(0, .82, .38), camTilt: -.32,
    wheelPos: new V3(0, .62, .42), wheelTilt: -.33, dialPos: new V3(0, .07, .03), dialTilt: .95,
    color: 0x2a5da8, rough: .35, metal: .3, shirt: 0x1f2a36,
    build(v) {
      const { box, cyl, bar, M, driverParts } = v, B = M.body;
      bar(M.trim, .035, 0, .5, .42, 0, 0, -.15); bar(M.trim, .03, 0, .5, .42, 0, .3, -.55); bar(M.trim, .03, 0, 0, -.15, 0, .3, -.55);
      box(.3, .22, .46, B, 0, .44, .14);
      box(.24, .1, .62, M.seat, 0, .38, -.34);
      box(.26, .14, .42, B, 0, .32, -.62); box(.12, .04, .5, B, 0, .36, -.95);
      box(.08, .06, .03, M.red, 0, .37, -1.2);
      box(.26, .3, .36, M.trim, 0, .02, .02); cyl(.07, .3, M.metal, 0, .12, .14, .6);
      for (const s of [1, -1]) {
        bar(M.metal, .025, s * .09, -.02, -.15, s * .09, -.27, -.72);
        box(.06, .2, .3, B, s * .15, .28, .2);
        bar(M.metal, .012, s * .1, -.1, .1, s * .22, -.1, .1);
      }
      bar(M.metal, .035, .12, -.12, .1, .16, .12, -.8);
      box(.14, .03, .5, B, 0, .12, -.85);
      const torso = box(.34, .5, .24, M.shirt, 0, .72, -.3); torso.rotation.x = .45; driverParts.push(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), M.helmet); head.position.set(0, 1.08, -.1); head.castShadow = true; v.group.add(head); driverParts.push(head);
      driverParts.push(box(.2, .08, .04, M.dark, 0, 1.08, .04));
      for (const s of [1, -1]) {
        driverParts.push(bar(M.shirt, .045, s * .19, .9, -.18, s * .33, .72, .42));
        driverParts.push(bar(M.trim, .06, s * .13, .42, -.35, s * .2, .47, .05));
        driverParts.push(bar(M.trim, .05, s * .2, .47, .05, s * .2, -.02, -.12));
      }
    },
    buildBar(v, spin) {
      const { M } = v;
      handlebar(v, spin, .38, .08);
      for (const s of [1, -1]) {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .94, 8), M.metal); f.position.set(s * .07, -.45, 0); f.castShadow = true; spin.add(f);
      }
      const hl = new THREE.Mesh(new THREE.BoxGeometry(.14, .1, .06), M.lamp); hl.position.set(0, -.08, .13); spin.add(hl);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(.24, .22, .03), M.body); plate.position.set(0, -.1, .1); spin.add(plate);
      const fender = new THREE.Mesh(new THREE.BoxGeometry(.13, .03, .4), M.body); fender.position.set(0, -.58, .06); fender.castShadow = true; spin.add(fender);
    }
  },
  {
    id: 'quadri', name: 'Quadriciclo 4x4',
    anchors: { front: [1.18, -.25, .3, ], rear: [-1.1, -.1, .35], side: [.46, -.14, -.3, .3], sc: .6 },
    rad: .3, tireW: .8, rest: .34, maxc: .27, k: 11000, cd: 1150, kar: 9000, mass: 380, inertia: new V3(220, 230, 130),
    force: 3000, power: 30000, top: 95, steer: .6, aero: .6, pitch: 1.8, camD: -1.3, camH: -.4,
    steerKind: 'bar',
    mounts: [[.52, .06, .62], [-.52, .06, .62], [.52, .06, -.6], [-.52, .06, -.6]],
    corners: cornersOf([-.55, .55], [-.3, 1.25], [-1.0, 1.0], [new V3(0, 1.25, -.2)]),
    cockpit: new V3(0, 1.04, -.12), hood: new V3(0, .6, .7), camTilt: -.3,
    wheelPos: new V3(0, .42, .4), wheelTilt: -.35, dialPos: new V3(0, .2, .04), dialTilt: .85,
    color: 0xc4561d, rough: .45, metal: .2, shirt: 0x3b4a2b,
    build(v) {
      const { box, bar, M, driverParts } = v, B = M.body;
      box(.46, .12, 1.4, M.dark, 0, -.2, 0);
      box(.36, .3, .4, M.trim, 0, -.06, .05);
      box(1.04, .08, .56, B, 0, .1, .64); box(.62, .24, .34, B, 0, 0, .95); box(.34, .14, .36, B, 0, .2, .35);
      box(1.04, .08, .58, B, 0, .1, -.62); box(.5, .16, .3, B, 0, .02, -.92);
      box(.86, .03, .34, M.dark, 0, .2, .72); box(.86, .03, .4, M.dark, 0, .2, -.7);
      for (const s of [1, -1]) {
        box(.22, .035, .46, M.dark, s * .34, -.17, 0);
        box(.13, .06, .03, M.lamp, s * .16, .05, 1.12);
        box(.08, .05, .03, M.red, s * .18, .04, -1.07);
        bar(M.metal, .015, s * .43, .2, .55, s * .43, .2, .9);
        bar(M.metal, .015, s * .43, .2, -.52, s * .43, .2, -.9);
        bar(M.metal, .02, s * .12, -.2, .95, s * .3, -.25, 1.1);
      }
      bar(M.metal, .02, -.3, -.25, 1.1, .3, -.25, 1.1);
      box(.34, .12, .7, M.seat, 0, .24, -.26);
      bar(M.metal, .035, .18, -.05, -.3, .24, .05, -1.0);
      const torso = box(.36, .48, .24, M.shirt, 0, .62, -.3); torso.rotation.x = .3; driverParts.push(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), M.helmet); head.position.set(0, 1.0, -.18); head.castShadow = true; v.group.add(head); driverParts.push(head);
      driverParts.push(box(.2, .08, .04, M.dark, 0, 1.0, -.04));
      for (const s of [1, -1]) {
        driverParts.push(bar(M.shirt, .045, s * .2, .8, -.2, s * .31, .58, .44));
        driverParts.push(bar(M.trim, .06, s * .14, .36, -.32, s * .24, .5, .02));
        driverParts.push(bar(M.trim, .05, s * .24, .5, .02, s * .32, -.1, -.02));
      }
    },
    buildBar(v, spin) { handlebar(v, spin, .36, .16); }
  },
  {
    id: 'rally', name: 'Carro de rally',
    anchors: { front: [2.18, -.33, .75], rear: [-2.17, -.25, .75], roof: [.77, -.3, .55, .55], side: [.9, -.38, -1.2, 1.2], wing: [.72, -1.95, .8], hood: [.16, 1.35, 1.0] },
    rad: .33, tireW: .95, rest: .42, maxc: .36, k: 32000, cd: 3600, kar: 14000, mass: 1250, inertia: new V3(1870, 2000, 810),
    force: 11500, power: 200000, top: 175, steer: .6, aero: 1.1, pitch: 1.5, grip: 1.1, camD: -.4, camH: -.3,
    mounts: [[.78, -.05, 1.28], [-.78, -.05, 1.28], [.78, -.05, -1.28], [-.78, -.05, -1.28]],
    corners: cornersOf([-.9, .9], [-.6, .75], [-2.1, 2.1], [new V3(0, .75, -.3)]),
    cockpit: new V3(.38, .44, -.42), hood: new V3(0, .36, 1.1), camTilt: -.08,
    wheelPos: new V3(.38, .2, 0), wheelTilt: .8, dialPos: new V3(.38, .14, .42), dialTilt: .5,
    color: 0xe9e9e4, rough: .3, metal: .35, shirt: 0x1e4e8c,
    build(v) {
      const { box, bar, M, driverParts } = v, B = M.body;
      const blue = new THREE.MeshStandardMaterial({ color: 0x1e4e8c, roughness: .35, metalness: .3 });
      const yel = new THREE.MeshStandardMaterial({ color: 0xf2b928, roughness: .4 });
      box(1.78, .5, 4.0, B, 0, -.2, 0);
      box(1.8, .08, 4.02, blue, 0, -.14, 0);
      box(1.8, .03, 4.02, yel, 0, -.07, 0);
      const hood = box(1.7, .12, 1.25, B, 0, .07, 1.35); hood.rotation.x = .12;
      box(.34, .01, 1.2, blue, 0, .14, 1.35).rotation.x = .12;
      box(1.84, .3, .22, B, 0, -.3, 2.05); box(1.8, .4, .2, B, 0, -.2, -2.05);
      box(1.6, .3, .62, B, 0, .2, -1.65);
      box(1.36, .08, 1.5, B, 0, .72, -.3); box(.3, .1, .35, B, 0, .8, .1);
      const wg = box(1.36, .7, .02, M.glass, 0, .4, .53, v.group, false); wg.rotation.x = -.553;
      const rg = box(1.3, .7, .02, M.glass, 0, .4, -1.175, v.group, false); rg.rotation.x = .528;
      box(1.6, .04, .36, M.dark, 0, .7, -1.95);
      for (const s of [1, -1]) {
        bar(B, .035, s * .72, .1, .72, s * .64, .7, .35);
        bar(B, .035, s * .72, .1, -1.35, s * .64, .7, -1.0);
        box(.06, .62, .08, B, s * .7, .4, -.2);
        box(.02, .5, 1.25, M.glass, s * .7, .38, -.32, v.group, false);
        box(.14, .14, .95, B, s * .92, -.02, 1.28); box(.14, .14, .95, B, s * .92, -.02, -1.28);
        box(.04, .34, .1, M.dark, s * .6, .5, -1.95);
        box(.3, .35, .03, M.dark, s * .75, -.55, -1.62); box(.3, .3, .03, M.dark, s * .75, -.55, .94);
        box(.26, .1, .03, M.lamp, s * .62, -.08, 2.02); box(.2, .1, .03, M.red, s * .62, .12, -2.16);
        box(.1, .06, .16, M.dark, s * .82, .32, .5);
        for (const x of [.2, .55]) { const l = box(.16, .16, .05, M.lamp, s * x, .22, 1.96); }
        const num = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshStandardMaterial({ map: numTex('27', '#ffffff', '#111111'), roughness: .5 }));
        num.position.set(s * .9, -.2, -.15); num.rotation.y = s * Math.PI / 2; v.group.add(num);
        box(.46, .22, .6, M.seat, s * .38, -.3, -.5); box(.46, .6, .12, M.seat, s * .38, .05, -.82);
        bar(M.metal, .025, s * .6, -.3, -.95, s * .6, .66, -.95);
      }
      bar(M.metal, .025, -.6, .66, -.95, .6, .66, -.95);
      box(1.5, .2, .42, M.dark, 0, -.05, .35);
      box(.34, .12, .1, M.dark, .38, .08, .5);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.14, 14, 10), M.helmet); head.position.set(.38, .42, -.58); v.group.add(head); driverParts.push(head);
      const co = new THREE.Mesh(new THREE.SphereGeometry(.14, 14, 10), M.helmet); co.position.set(-.38, .4, -.6); v.group.add(co);
      driverParts.push(box(.42, .5, .26, M.shirt, .38, .02, -.62));
      box(.42, .5, .26, M.shirt, -.38, .0, -.64);
      for (const s of [1, -1]) driverParts.push(bar(M.shirt, .04, .38 + s * .2, .2, -.58, .38 + s * .19, .2, -.02));
    }
  },
  {
    id: 'caminhao', name: 'Caminhão de rally',
    anchors: { front: [3.62, -.2, 1.1], rear: [-2.82, -.3, 1.0], side: [1.22, -.35, -2.3, 1.3], deflector: [2.3, 2.1, 1.1], sc: 1.7 },
    rad: .7, tireW: 1.6, rest: .6, maxc: .5, k: 120000, cd: 16000, kar: 60000, mass: 8000, inertia: new V3(40400, 36800, 18000),
    force: 47000, power: 700000, top: 150, steer: .5, aero: 4, pitch: .6, grip: 1.05, camD: 5, camH: 2, wheelScale: 1.25,
    mounts: [[1.05, -.2, 2.1], [-1.05, -.2, 2.1], [1.05, -.2, -1.6], [-1.05, -.2, -1.6]],
    corners: cornersOf([-1.25, 1.25], [-.6, 2.3], [-2.6, 3.5], [new V3(0, 2.3, .5)]),
    cockpit: new V3(.55, 1.55, 2.3), hood: new V3(0, 2.3, 3.2), camTilt: -.2,
    wheelPos: new V3(.55, 1.25, 2.75), wheelTilt: 1.0, dialPos: new V3(.55, 1.23, 3.0), dialTilt: .45,
    color: 0xd9d4c4, rough: .5, metal: .2, shirt: 0x7b2f2a,
    build(v) {
      const { box, cyl, bar, M, driverParts } = v, B = M.body;
      const red = new THREE.MeshStandardMaterial({ color: 0xb02a1e, roughness: .45, metalness: .2 });
      box(1.0, .3, 7.0, M.dark, 0, -.45, 0);
      box(2.4, .85, 1.8, B, 0, .625, 2.45);
      box(2.42, .2, 1.82, red, 0, .45, 2.45);
      box(2.4, .18, 1.85, B, 0, 1.94, 2.45);
      box(2.1, .75, .03, M.glass, 0, 1.45, 3.33, v.group, false);
      box(2.2, .05, .3, M.dark, 0, 1.87, 3.45);
      for (const s of [1, -1]) {
        box(.03, .7, 1.3, M.glass, s * 1.2, 1.45, 2.4, v.group, false);
        box(.1, .8, .1, B, s * 1.17, 1.45, 3.3); box(.1, .8, .1, B, s * 1.17, 1.45, 1.6);
        box(.36, .2, .04, M.lamp, s * .9, .35, 3.37);
        box(.5, .06, 1.6, M.dark, s * 1.05, .12, -1.6);
        box(.5, .06, 1.0, M.dark, s * 1.05, .2, 2.1);
        box(.4, .5, .04, M.dark, s * 1.05, -.4, -2.45);
        box(.2, .3, .06, M.red, s * 1.0, .6, -2.46);
        cyl(.08, 1.6, M.metal, s * 1.05, 1.8, 1.4);
        cyl(.28, 1.4, M.metal, s * .85, -.25, .2, Math.PI / 2);
        const num = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshStandardMaterial({ map: numTex('507', '#f2b928', '#111111'), roughness: .5 }));
        num.position.set(s * 1.215, .65, 2.45); num.rotation.y = s * Math.PI / 2; v.group.add(num);
        const sp = makeWheel(1, .7, 1.6); sp.rotation.y = Math.PI / 2; sp.position.set(s * .65, 1.0, -2.72); v.group.add(sp);
        box(.6, .25, .6, M.seat, s * .55, 1.05, 2.1); box(.6, .7, .12, M.seat, s * .55, 1.4, 1.8);
      }
      for (let i = 0; i < 4; i++) box(.3, .18, .08, M.lamp, -.75 + i * .5, 2.1, 3.2);
      box(2.5, .35, .3, M.dark, 0, -.2, 3.45);
      box(1.6, .5, .05, M.dark, 0, .55, 3.37);
      box(2.4, 1.8, 3.6, red, 0, 1.0, -.6);
      box(2.42, .15, 3.62, B, 0, 1.3, -.6);
      box(2.3, .3, .35, M.dark, 0, 1.0, 3.05);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), M.helmet); head.position.set(.55, 1.62, 2.12); v.group.add(head); driverParts.push(head);
      driverParts.push(box(.44, .55, .3, M.shirt, .55, 1.25, 2.12));
      const co = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), M.helmet); co.position.set(-.55, 1.62, 2.12); v.group.add(co);
      box(.44, .55, .3, M.shirt, -.55, 1.25, 2.12);
      for (const s of [1, -1]) driverParts.push(bar(M.shirt, .05, .55 + s * .22, 1.4, 2.15, .55 + s * .24, 1.3, 2.7));
    }
  }
  ,{
    id: 'montana', name: 'Montana 2007 4x4',
    rad: .32, tireW: .95, rest: .42, maxc: .34, k: 28000, cd: 3200, kar: 12000, mass: 1180, inertia: new V3(2190, 2250, 780),
    force: 7000, power: 73000, top: 158, steer: .58, aero: 1.15, pitch: 1.2, camD: -.2, camH: -.2,
    mounts: [[.76, -.05, 1.25], [-.76, -.05, 1.25], [.76, -.05, -1.25], [-.76, -.05, -1.25]],
    corners: cornersOf([-.9, .9], [-.5, .72], [-2.15, 2.15], [new V3(0, .72, .3)]),
    cockpit: new V3(0.36, 0.52, 0.12), hood: new V3(0, .42, 1.5), camTilt: -.1,
    wheelPos: new V3(0.36, 0.3, 0.62), wheelTilt: .62, dialPos: new V3(0.36, 0.35, 0.67), dialTilt: .3,
    anchors: { front: [2.08, -.2, .66], rear: [-2.06, -.2, .66], roof: [.66, .29, .62, .49], side: [.88, -.18, -1.6, 1.4], wing: [.2, -2.0, .7], hood: [.24, 1.5, 1.0] },
    color: 0xb9bcc0, rough: .35, metal: .5, shirt: 0x3c4a2e,
    build(v) {
      carBody(v, { w: .86, y0: -.32, y1: .18, roofY: .62, roof: [-.2, .78], wsz: 1.08, rgz: -.28, zf: 2.06, zr: -.42, hood: [.98, 2.0, .19], axF: 1.25, axR: -1.25, seatZ: .12, driverX: .36 , dashZ: 0.87 });
      pickupBed(v, { w: .84, y0: -.3, top: .14, z0: -2.02, z1: -.44 });
      v.box(1.3, .12, .04, v.M.dark, 0, -.02, 2.07);
    }
  },
  {
    id: 'corolla', name: 'Corolla 2005 4x4',
    rad: .31, tireW: .92, rest: .4, maxc: .32, k: 30000, cd: 3300, kar: 13000, mass: 1250, inertia: new V3(2300, 2380, 820),
    force: 7500, power: 100000, top: 175, steer: .56, aero: 1.05, pitch: 1.3, grip: 1.03, camD: -.2, camH: -.2,
    mounts: [[.76, -.05, 1.3], [-.76, -.05, 1.3], [.76, -.05, -1.3], [-.76, -.05, -1.3]],
    corners: cornersOf([-.88, .88], [-.5, .78], [-2.2, 2.2], [new V3(0, .78, -.1)]),
    cockpit: new V3(0.36, 0.54, -0.05), hood: new V3(0, .44, 1.6), camTilt: -.1,
    wheelPos: new V3(0.36, 0.32, 0.45), wheelTilt: .62, dialPos: new V3(0.36, 0.37, 0.5), dialTilt: .3,
    anchors: { front: [2.16, -.2, .66], rear: [-2.16, -.2, .66], roof: [.72, -.1, .6, .55], side: [.88, -.16, -1.7, 1.7], wing: [.24, -2.05, .7], hood: [.26, 1.55, 1.0] },
    color: 0xd8d6cf, rough: .3, metal: .55, shirt: 0x6b3a2a,
    build(v) {
      carBody(v, { w: .86, y0: -.3, y1: .2, roofY: .68, roof: [-.75, .55], wsz: .95, rgz: -1.15, zf: 2.15, zr: -2.15, hood: [1.0, 2.1, .21], axF: 1.3, axR: -1.3, seatZ: -.05, driverX: .36 , dashZ: 0.7 });
      v.box(1.5, .1, .8, v.M.body, 0, .22, -1.6);
      v.box(1.3, .1, .04, v.M.dark, 0, .0, 2.16);
    }
  },
  {
    id: 'uno', name: 'Uno 2013 quadrado 4x4',
    rad: .29, tireW: .85, rest: .4, maxc: .32, k: 22000, cd: 2500, kar: 9000, mass: 860, inertia: new V3(1150, 1200, 520),
    force: 5200, power: 48000, top: 145, steer: .62, aero: .95, pitch: 1.5, camD: -.6, camH: -.3,
    mounts: [[.7, -.05, 1.05], [-.7, -.05, 1.05], [.7, -.05, -1.05], [-.7, -.05, -1.05]],
    corners: cornersOf([-.82, .82], [-.45, .86], [-1.78, 1.74], [new V3(0, .86, -.15)]),
    cockpit: new V3(0.33, 0.56, -0.1), hood: new V3(0, .46, 1.2), camTilt: -.1,
    wheelPos: new V3(0.33, 0.34, 0.4), wheelTilt: .62, dialPos: new V3(0.33, 0.39, 0.45), dialTilt: .3,
    anchors: { front: [1.7, -.18, .6], rear: [-1.72, -.18, .6], roof: [.82, -.28, .55, .72], side: [.8, -.14, -1.35, 1.35], wing: [.34, -1.7, .62], hood: [.28, 1.25, .7] },
    color: 0xe8e7e2, rough: .35, metal: .4, shirt: 0x2f4f6b,
    build(v) {
      carBody(v, { w: .78, y0: -.28, y1: .22, roofY: .78, roof: [-1.02, .45], wsz: .82, rgz: -1.6, zf: 1.68, zr: -1.7, hood: [.85, 1.62, .23], axF: 1.05, axR: -1.05, seatZ: -.12, driverX: .33, boxy: 1 , dashZ: 0.65 });
      v.box(1.2, .1, .04, v.M.dark, 0, .02, 1.69);
      v.box(1.4, .5, .1, v.M.body, 0, .0, -1.72);
      v.box(1.2, .06, .05, v.M.trim, 0, .2, -1.73);
    }
  },
  {
    id: 'f1000', name: 'F-1000 1988',
    rad: .38, tireW: 1.15, rest: .55, maxc: .44, k: 44000, cd: 4600, kar: 18000, mass: 2200, inertia: new V3(6100, 6400, 1900),
    force: 16000, power: 85000, top: 128, steer: .5, aero: 2.0, pitch: .7, camD: 1.2, camH: .3,
    mounts: [[.98, -.05, 1.55], [-.98, -.05, 1.55], [.98, -.05, -1.6], [-.98, -.05, -1.6]],
    corners: cornersOf([-1.05, 1.05], [-.6, 1.1], [-3.05, 2.7], [new V3(0, 1.1, .2)]),
    cockpit: new V3(0.42, 0.64, 0.18), hood: new V3(0, .6, 1.9), camTilt: -.12,
    wheelPos: new V3(0.42, 0.42, 0.68), wheelTilt: .7, dialPos: new V3(0.42, 0.47, 0.73), dialTilt: .35,
    anchors: { front: [2.62, -.24, .8], rear: [-2.95, -.24, .8], roof: [1.04, .2, .8, .55], side: [1.02, -.2, -2.2, 1.4], wing: [.32, -2.85, .9], hood: [.36, 1.8, 1.3] },
    color: 0x2f5c8a, rough: .45, metal: .35, shirt: 0x7b6b3a,
    build(v) {
      carBody(v, { w: 1.0, y0: -.35, y1: .3, roofY: 1.0, roof: [-.35, .75], wsz: 1.12, rgz: -.42, zf: 2.6, zr: -.5, hood: [1.15, 2.5, .32], axF: 1.55, axR: -1.6, seatZ: .18, driverX: .42, boxy: 1 , dashZ: 0.93 });
      pickupBed(v, { w: .98, y0: -.32, top: .3, z0: -2.9, z1: -.52 });
      const M = v.M;
      for (const y of [.02, .16]) v.box(1.7, .06, .05, M.metal, 0, y, 2.62);
      for (const s of [1, -1]) {
        v.box(.24, .06, 1.9, M.dark, s * 1.02, -.32, .2);
        v.cyl(.09, 1.2, M.metal, s * .84, -.4, -.9, Math.PI / 2, 0, 0);
      }
    }
  },
  {
    id: 's10', name: 'S10 2013',
    rad: .37, tireW: 1.1, rest: .5, maxc: .4, k: 40000, cd: 4200, kar: 16000, mass: 1950, inertia: new V3(5000, 5200, 1600),
    force: 14000, power: 147000, top: 168, steer: .54, aero: 1.7, pitch: .8, grip: 1.02, camD: 1.0, camH: .25,
    mounts: [[.92, -.05, 1.5], [-.92, -.05, 1.5], [.92, -.05, -1.5], [-.92, -.05, -1.5]],
    corners: cornersOf([-.98, .98], [-.55, 1.05], [-2.95, 2.6], [new V3(0, 1.05, .1)]),
    cockpit: new V3(0.42, 0.62, 0.05), hood: new V3(0, .56, 1.8), camTilt: -.12,
    wheelPos: new V3(0.42, 0.4, 0.55), wheelTilt: .64, dialPos: new V3(0.42, 0.45, 0.6), dialTilt: .32,
    anchors: { front: [2.52, -.22, .75], rear: [-2.82, -.22, .75], roof: [1.0, .05, .72, .55], side: [.96, -.18, -2.1, 1.4], wing: [.3, -2.75, .85], hood: [.34, 1.75, 1.25] },
    color: 0x2e3236, rough: .3, metal: .55, shirt: 0x333b44,
    build(v) {
      carBody(v, { w: .92, y0: -.32, y1: .28, roofY: .95, roof: [-.5, .62], wsz: 1.0, rgz: -.58, zf: 2.5, zr: -.62, hood: [1.05, 2.42, .3], axF: 1.5, axR: -1.5, seatZ: .05, driverX: .42 , dashZ: 0.8 });
      pickupBed(v, { w: .9, y0: -.3, top: .28, z0: -2.78, z1: -.64 });
      const M = v.M;
      v.box(1.7, .16, .06, M.metal, 0, .06, 2.52);
      for (const s of [1, -1]) {
        v.box(.26, .07, 1.9, M.dark, s * .95, -.28, .15);
        v.bar(M.metal, .035, s * .72, .34, -1.2, s * .72, .95, -1.2);
      }
      v.bar(M.metal, .035, -.72, .95, -1.2, .72, .95, -1.2);
    }
  }
  ,{
    id: 'd40', name: 'Camionete 6 rodas',
    rad: .45, tireW: 1.2, rest: .6, maxc: .48, k: 62000, cd: 7000, kar: 26000, mass: 3400, inertia: new V3(12300, 12100, 4000),
    force: 24000, power: 110000, top: 120, steer: .48, aero: 2.6, pitch: .65, tandem: .62, camD: 1.6, camH: .5,
    mounts: [[1.0, -.1, 1.9], [-1.0, -.1, 1.9], [1.0, -.1, -1.45], [-1.0, -.1, -1.45]],
    corners: cornersOf([-1.2, 1.2], [-.6, 1.35], [-3.3, 3.0], [new V3(0, 1.35, .2)]),
    cockpit: new V3(.46, .7, .22), hood: new V3(0, .68, 2.2), camTilt: -.12,
    wheelPos: new V3(.46, .48, .72), wheelTilt: .7, dialPos: new V3(.46, .53, .77), dialTilt: .35,
    anchors: { front: [3.02, -.28, .85], rear: [-3.3, -.28, .85], roof: [1.29, .22, .85, .6], side: [1.12, -.24, -2.5, 1.6], wing: [.36, -3.2, .95], hood: [.42, 2.1, 1.5] },
    color: 0xc9c2a8, rough: .45, metal: .3, shirt: 0x6b3a2a,
    build(v) {
      carBody(v, { w: 1.1, y0: -.4, y1: .36, roofY: 1.25, roof: [-.45, .9], wsz: 1.3, rgz: -.52, zf: 3.0, zr: -.6, hood: [1.35, 2.9, .38], axF: 1.9, axR: -1.75, seatZ: .22, driverX: .46, dashZ: 1.1, boxy: 1 });
      pickupBed(v, { w: 1.08, y0: -.36, top: .34, z0: -3.25, z1: -.62 });
      const M = v.M;
      for (const y of [.02, .2]) v.box(1.9, .07, .05, M.metal, 0, y, 3.02);
      for (const s of [1, -1]) {
        v.box(.3, .08, 2.0, M.dark, s * 1.12, -.34, .3);
        v.box(.5, .07, 2.5, M.dark, s * 1.12, .04, -1.8);
        v.cyl(.1, 1.6, M.metal, s * .95, -.5, -.2, Math.PI / 2);
        v.bar(M.metal, .04, s * .8, .4, -1.3, s * .8, 1.15, -1.3);
      }
      v.bar(M.metal, .04, -.8, 1.15, -1.3, .8, 1.15, -1.3);
    }
  },
  {
    id: 'gaiola1600', name: 'Gaiola 1600',
    rad: .36, tireW: 1.0, rest: .45, maxc: .38, k: 16000, cd: 1900, kar: 6000, mass: 620, inertia: new V3(630, 680, 380),
    force: 2700, power: 52000, top: 130, steer: .62, aero: .7, pitch: 1.6, rwd: true, grip: 1.12, camD: -.8, camH: -.3,
    mounts: [[.78, -.05, 1.32], [-.78, -.05, 1.32], [.78, -.05, -.93], [-.78, -.05, -.93]],
    corners: cornersOf([-.95, .95], [-.5, .85], [-1.65, 1.65], []),
    cockpit: new V3(0.36, 0.54, -0.1), hood: new V3(0, .5, .9), camTilt: -.16,
    wheelPos: new V3(0.36, 0.32, 0.35), wheelTilt: .58, dialPos: new V3(0.36, 0.37, 0.4), dialTilt: .3,
    anchors: { front: [1.57, -.22, .6], rear: [-1.57, -.22, .6], side: [.84, -.2, -1.2, 1.2], wing: [.74, -1.5, .7] },
    color: 0xe0552b, rough: .4, metal: .5, shirt: 0x1f3a52,
    build(v) { cageBody(v, { w: .82, y0: -.3, hoop: .72, zf: 1.55, zr: -1.55, seatZ: -.15, engineZ: -1.05, driverX: .36, roof: false }); }
  },
  {
    id: 'gaiolaturbo', name: 'Gaiola turbo',
    rad: .38, tireW: 1.05, rest: .45, maxc: .4, k: 19000, cd: 2100, kar: 7000, mass: 720, inertia: new V3(820, 880, 470),
    force: 3900, power: 110000, top: 165, steer: .6, aero: .72, pitch: 1.9, rwd: true, grip: 1.18, camD: -.7, camH: -.3,
    mounts: [[.84, -.05, 1.5], [-.84, -.05, 1.5], [.84, -.05, -1.05], [-.84, -.05, -1.05]],
    corners: cornersOf([-1.0, 1.0], [-.5, .95], [-1.9, 1.85], []),
    cockpit: new V3(0.38, 0.56, -0.15), hood: new V3(0, .52, 1.0), camTilt: -.16,
    wheelPos: new V3(0.38, 0.34, 0.3), wheelTilt: .58, dialPos: new V3(0.38, 0.39, 0.35), dialTilt: .3,
    anchors: { front: [1.77, -.22, .62], rear: [-1.8, -.22, .62], side: [.88, -.2, -1.4, 1.4], wing: [.86, -1.7, .78] },
    color: 0xf2b928, rough: .35, metal: .55, shirt: 0x2a2a2e,
    build(v) {
      cageBody(v, { w: .86, y0: -.3, hoop: .8, zf: 1.75, zr: -1.8, seatZ: -.2, engineZ: -1.2, driverX: .38, roof: false });
      const M = v.M;
      v.box(1.5, .05, .34, M.dark, 0, 1.06, -1.6);
      for (const s of [1, -1]) v.box(.04, .3, .38, M.dark, s * .74, .92, -1.6);
      for (const s of [1, -1]) v.cyl(.07, .7, M.metal, s * .3, .05, -1.75, Math.PI / 2.2);
    }
  },
  {
    id: 'gaiola4x4', name: 'Gaiola 4x4 cross',
    rad: .42, tireW: 1.15, rest: .55, maxc: .46, k: 20000, cd: 2300, kar: 7000, mass: 800, inertia: new V3(980, 1040, 560),
    force: 6000, power: 95000, top: 145, steer: .6, aero: .78, pitch: 1.6, grip: 1.15, camD: -.6, camH: -.2,
    mounts: [[.88, -.05, 1.35], [-.88, -.05, 1.35], [.88, -.05, -1.3], [-.88, -.05, -1.3]],
    corners: cornersOf([-1.05, 1.05], [-.5, 1.0], [-1.95, 1.95], []),
    cockpit: new V3(0.38, 0.6, -0.1), hood: new V3(0, .56, 1.1), camTilt: -.16,
    wheelPos: new V3(0.38, 0.38, 0.35), wheelTilt: .58, dialPos: new V3(0.38, 0.43, 0.4), dialTilt: .3,
    anchors: { front: [1.87, -.18, .64], rear: [-1.87, -.18, .64], roof: [.88, -.05, .7, .55], side: [.92, -.16, -1.45, 1.45], wing: [.9, -1.8, .8] },
    color: 0x3f7d4a, rough: .4, metal: .45, shirt: 0x7b2f2a,
    build(v) {
      cageBody(v, { w: .9, y0: -.26, hoop: .85, zf: 1.85, zr: -1.85, seatZ: -.15, engineZ: -1.25, driverX: .38, roof: true });
      const M = v.M;
      for (let k = 0; k < 4; k++) v.cyl(.09, .08, M.lamp, -.45 + k * .3, .92, .55, Math.PI / 2);
      v.box(.9, .06, .5, M.dark, 0, .9, -1.3);
    }
  }
  ,{
    id: 'exped', name: 'Camionete 6x6 expedição',
    rad: .5, tireW: 1.25, rest: .62, maxc: .5, k: 74000, cd: 8200, kar: 30000, mass: 4200, inertia: new V3(18800, 17950, 6400),
    force: 30000, power: 140000, top: 112, steer: .46, aero: 3.0, pitch: .6, tandem: .78, camD: 2.2, camH: .8,
    mounts: [[1.05, -.1, 2.3], [-1.05, -.1, 2.3], [1.05, -.1, -1.5], [-1.05, -.1, -1.5]],
    corners: cornersOf([-1.25, 1.25], [-.65, 1.9], [-3.5, 3.4], [new V3(0, 1.9, .4)]),
    cockpit: new V3(.48, .82, .5), hood: new V3(0, .8, 2.5), camTilt: -.12,
    wheelPos: new V3(.48, .6, 1.0), wheelTilt: .72, dialPos: new V3(.48, .65, 1.05), dialTilt: .35,
    anchors: { front: [3.42, -.3, .9], rear: [-3.5, -.3, .9], roof: [1.42, .5, .9, .62], side: [1.18, -.26, -3.0, 2.0], wing: [.4, -3.4, 1.0], hood: [.5, 2.6, 1.6] },
    color: 0x6a6f4e, rough: .55, metal: .25, shirt: 0x4a4a3a,
    build(v) {
      carBody(v, { w: 1.15, y0: -.45, y1: .45, roofY: 1.38, roof: [-.15, 1.25], wsz: 1.7, rgz: -.22, zf: 3.4, zr: -.3, hood: [1.8, 3.3, .48], axF: 2.3, axR: -1.5, seatZ: .5, driverX: .48, dashZ: 1.45, boxy: 1 });
      const M = v.M, B = M.body;
      // módulo de expedição atrás da cabine
      v.box(2.3, 1.55, 2.9, B, 0, .55, -1.8);
      v.box(2.34, .12, 2.94, M.trim, 0, 1.3, -1.8);
      v.box(1.0, .9, .06, M.dark, 0, .35, -3.27);
      for (const s of [1, -1]) {
        v.box(.04, .55, 1.0, M.glass, s * 1.16, .75, -1.5, v.group, false);
        v.box(.3, .09, 2.4, M.dark, s * 1.16, -.38, -1.0);
        v.cyl(.11, 1.9, M.metal, s * 1.0, -.55, .3, Math.PI / 2);
        v.box(.24, .3, .3, M.dark, s * .9, 1.5, -2.9);
        v.bar(M.metal, .04, s * .95, 1.42, -3.15, s * .95, 1.42, -.5);
        v.bar(M.metal, .04, s * .95, 1.42, -3.15, s * .5, 1.42, -3.2);
      }
      v.cyl(.09, 1.5, M.dark, -1.18, 1.0, 1.6);
      for (let k = 0; k < 4; k++) v.box(.3, .18, .08, M.lamp, -.75 + k * .5, 1.5, 1.3);
      v.box(2.5, .35, .3, M.trim, 0, -.25, 3.45);
      for (const y of [-.05, .15]) v.box(1.9, .07, .05, M.metal, 0, y, 3.42);
    }
  }
  ,{
    id: 'hill450', name: 'Moto de morro 450',
    rad: .35, radRear: .44, tireW: .6, tireWRear: .95, rest: .42, maxc: .36, k: 6200, cd: 1050, kar: 2600, mass: 175, inertia: new V3(140, 140, 42),
    force: 2400, power: 78000, top: 140, steer: .48, aero: .4, pitch: 2.4, grip: 1.5,
    bike: true, lean: true, rwd: true, tc: true, steerKind: 'bar', mudGrip: 1.2, stab: 6200, yawAssist: .85, steerRate: 5, camD: -1.4, camH: -.4,
    mounts: [[.11, .04, 1.32], [-.11, .04, 1.32], [.11, .04, -1.0], [-.11, .04, -1.0]],
    corners: cornersOf([-.3, .3], [-.35, 1.15], [-1.3, 1.5], []),
    cockpit: new V3(0, 1.08, .3), hood: new V3(0, .82, .72), camTilt: -.3,
    wheelPos: new V3(0, .62, .76), wheelTilt: -.32, dialPos: new V3(0, .07, .03), dialTilt: .95,
    anchors: { bikeBars: true },
    color: 0xe8e8e4, rough: .35, metal: .4, shirt: 0xb02a1e,
    build(v) { hillBike(v, { rearZ: -1.32, zo: .32 }); },
    buildBar(v, spin) {
      const { M } = v;
      handlebar(v, spin, .4, .09);
      for (const s of [1, -1]) {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .95, 8), M.metal);
        f.position.set(s * .075, -.46, 0); f.castShadow = true; spin.add(f);
      }
      const plate = new THREE.Mesh(new THREE.BoxGeometry(.28, .26, .03), M.body);
      plate.position.set(0, -.12, .1); spin.add(plate);
      const fend = new THREE.Mesh(new THREE.BoxGeometry(.14, .03, .44), M.body);
      fend.position.set(0, -.5, .1); fend.castShadow = true; spin.add(fend);
    }
  },
  {
    id: 'hill1000', name: 'Moto de morro 1000cc',
    rad: .35, radRear: .54, tireW: .6, tireWRear: 1.2, rest: .44, maxc: .38, k: 7200, cd: 1200, kar: 3000, mass: 215, inertia: new V3(190, 190, 50),
    force: 3400, power: 130000, top: 160, steer: .44, aero: .42, pitch: 2.6, grip: 1.68,
    bike: true, lean: true, rwd: true, tc: true, steerKind: 'bar', mudGrip: 1.35, stab: 7000, yawAssist: .8, steerRate: 5, camD: -1.6, camH: -.4,
    mounts: [[.11, .06, 1.42], [-.11, .06, 1.42], [.11, .06, -1.05], [-.11, .06, -1.05]],
    corners: cornersOf([-.32, .32], [-.35, 1.2], [-1.45, 1.6], []),
    cockpit: new V3(0, 1.12, .3), hood: new V3(0, .86, .74), camTilt: -.3,
    wheelPos: new V3(0, .66, .78), wheelTilt: -.3, dialPos: new V3(0, .07, .03), dialTilt: .95,
    anchors: { bikeBars: true },
    color: 0xe0661c, rough: .35, metal: .45, shirt: 0x23262b,
    build(v) {
      hillBike(v, { rearZ: -1.37, zo: .32 });
      const M = v.M;
      v.box(.3, .12, .26, M.metal, 0, .1, .62);
      for (const s of [1, -1]) v.cyl(.05, .55, M.metal, s * .13, -.02, -.18, Math.PI / 2.6);
    },
    buildBar(v, spin) {
      const { M } = v;
      handlebar(v, spin, .42, .1);
      for (const s of [1, -1]) {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, 1.0, 8), M.metal);
        f.position.set(s * .08, -.48, 0); f.castShadow = true; spin.add(f);
      }
      const plate = new THREE.Mesh(new THREE.BoxGeometry(.3, .28, .03), M.body);
      plate.position.set(0, -.12, .1); spin.add(plate);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(.16, .12, .06), M.lamp);
      hl.position.set(0, .0, .14); spin.add(hl);
      const fend = new THREE.Mesh(new THREE.BoxGeometry(.15, .03, .48), M.body);
      fend.position.set(0, -.52, .1); fend.castShadow = true; spin.add(fend);
    }
  }
];
