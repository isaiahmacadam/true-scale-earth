// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ride: an electric city bike with a front carrier and wide fenders, inspired by Vancouver's share bikes.
// Our own design, with no company marks. 3D made with: Claude Opus 5.6 Forward is +x, origin on the ground under the pedals.
import * as THREE from 'three';
import { Kit, kitMaterial } from '../world/kit.js';
import { slim } from '../world/slim.js';
import { shadeSmall } from '../world/small.js';
import { AMBER, CLEAR, DARK, REAR, RUBBER, SHELL, STEEL, WHITE, Screen, bell, console_, grip, lever, oval, pod, stand, sweep, turned } from './parts.js';

const G = { c: '#3fa04a', r: .24, m: .18 }, SOFT = { c: '#26292c', r: .72 }, R = .345, lerp = (a, b, t) => a + (b - a) * t;

// 28 inch wheel: tyre with a light stripe that shines back, a deep rim, crossed spokes, a hub and a brake disc
function wheel(motor) {
  const k = new Kit(), hub = motor ? .075 : .032; k.torus(.324, .0215, RUBBER, 0, 0, 0, 0, 0, Math.PI * 2, 56); for (const z of [1, -1]) k.add(new THREE.RingGeometry(.316, .3205, 56, 1), WHITE, 0, 0, z * .0225, 0, z > 0 ? 0 : Math.PI);
  k.add(new THREE.LatheGeometry([[.305, -.0135], [.284, -.007], [.284, .007], [.305, .0135]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 56).rotateX(Math.PI / 2), DARK); k.add(new THREE.LatheGeometry([[.305, -.0135], [.284, -.007], [.284, .007], [.305, .0135]].map(([r, y]) => new THREE.Vector2(r, y)), 56).rotateX(Math.PI / 2), DARK);
  turned(k, [0, 0, -.05], [0, 0, .05], [[0, .012], [.12, hub * .8], [.2, hub], [.8, hub], [.88, hub * .8], [1, .012]], motor ? DARK : STEEL, 24); k.cyl(.07, .07, .002, 24, STEEL, 0, 0, -.052, Math.PI / 2);
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, z = (i % 2 - .5) * .062, b = a + (i % 4 < 2 ? 1 : -1) * (motor ? .16 : .32); k.rod([Math.cos(a) * hub * .95, Math.sin(a) * hub * .95, z], [Math.cos(b) * .286, Math.sin(b) * .286, 0], .0011, STEEL, 4); }
  for (const a of [.6, 3.74]) k.box(.05, .02, .008, AMBER, Math.cos(a) * .19, Math.sin(a) * .19, .012, 0, 0, a); return k.build();
}
// a mudguard with rolled edges, from the angle a0 on
const fender = (k, x, a0, arc) => { const rows = [], prof = [[-.036, .352], [-.0345, .362], [-.022, .3725], [0, .3765], [.022, .3725], [.0345, .362], [.036, .352], [.0325, .352], [.031, .36], [.02, .369], [0, .3725], [-.02, .369], [-.031, .36], [-.0325, .352]]; for (let i = 0; i <= 24; i++) { const a = a0 + arc * i / 24, f = Math.min(1, i * .5 + .5, (24 - i) * .5 + .5); rows.push(prof.map(([z, r]) => [x + Math.cos(a) * r, R + Math.sin(a) * r, z * f])); } k.loft(rows, G, { closed: true, caps: true }); };

function saddle(k, x, y) {                              // from the tip to the tail: half width, height of the middle, thickness
  const rows = [[.15, .008, -.02, .02], [.14, .02, -.004, .034], [.08, .026, .004, .04], [.01, .04, .002, .045], [-.05, .072, -.001, .055], [-.1, .096, .006, .062], [-.135, .096, .013, .06], [-.158, .07, .006, .045], [-.166, .03, -.01, .025]].map(([u, w, h, t]) => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), groove = s > 0 ? -.007 * Math.exp(-((c * w / .012) ** 2)) : 0; return [x + u, y + h + (s > 0 ? s ** .7 * .02 : -((-s) ** .6) * t) + groove - Math.abs(c) ** 3 * .008, c * w]; }));
  k.loft(rows, SOFT, { closed: true, caps: true }); for (const z of [1, -1]) { k.rod([x + .08, y - .045, z * .02], [x - .09, y - .055, z * .035], .004, STEEL, 6); turned(k, [x - .1, y - .1, z * .055], [x - .1, y - .045, z * .055], [[0, .012], [.1, .016], [.2, .012], [.3, .016], [.4, .012], [.5, .016], [.6, .012], [.7, .016], [.85, .012], [1, .012]], DARK, 10); k.rod([x - .1, y - .098, z * .055], [x + .0, y - .055, z * .025], .004, DARK, 5); } pod(k, .05, .035, .05, .01, DARK, x + .015, y - .06, 0);
}

// An open tray of moulded rubbery plastic: outside wall, rolled lip, inside wall and floor.
function tray(k, at) {
  const ring = (y, l, w, p = 5) => oval(w, l, p, 36).map(([z, x]) => at(.69 + x, y, z)); k.loft([ring(.868, .13, .13), ring(.875, .147, .15), ring(.93, .157, .168), ring(.995, .168, .186), ring(1.004, .172, .19), ring(1.008, .168, .186), ring(1.004, .161, .179), ring(.94, .15, .161), ring(.884, .14, .143), ring(.88, .11, .11)], SHELL, { closed: true }); k.loft([ring(.868, .13, .13), ring(.868, .001, .001)], SHELL, { closed: true }); k.loft([ring(.882, .115, .115), ring(.882, .001, .001)], RUBBER, { closed: true });
  k.loft([ring(1.004, .1735, .1915), ring(1.013, .175, .193), ring(1.0165, .167, .185), ring(1.012, .159, .177), ring(1.004, .16, .178)], G, { closed: true }); for (let i = -3; i <= 3; i++) pod(k, .2, .004, .012, .0018, SOFT, ...at(.69, .885, i * .03));
  for (const z of [-.05, .05]) k.tube([at(.527, .985, z), at(.6, .95, z * .9), at(.69, .94, z * .8), at(.78, .95, z * .9), at(.853, .985, z)], .0045, { c: '#d9852b', r: .7 }, 18, 6); for (const x of [.527, .853]) pod(k, .012, .022, .13, .004, SOFT, ...at(x, .984, 0));
}

export class Bike {
  constructor(scene) {
    this.g = new THREE.Group(); const mat = this.mat = kitMaterial({ key: 'bike', slim: true }), mesh = (g, p) => { const m = new THREE.Mesh(slim(g), mat); m.castShadow = true; m.receiveShadow = true; (p || this.g).add(m); return shadeSmall(m, 1.3); };
    // the frame: one low beam to step over, thick where the battery sits, a seat tube and a rear triangle
    let k = new Kit(); sweep(k, [[.462, .775], [.41, .66], [.31, .49], [.17, .385], [.02, .345], [-.12, .345]], (t) => [lerp(.029, .043, Math.min(1, t * 2.2)) - Math.max(0, t - .8) * .05, .036 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * .026, 2.8], G, 26); sweep(k, [[.345, .565], [.24, .45], [.1, .386], [.0, .374]], (t) => [.026, .033 * Math.sin(Math.PI * Math.min(.92, .16 + t * .8)) + .004, 3], SOFT, 14);
    turned(k, [-.1, .33, 0], [-.205, .84, 0], [[0, .034], [.1, .03], [.75, .0245], [.93, .0245], [.94, .029], [1, .029], [1, .016]], G, 16); k.rod([-.2, .82, 0], [-.236, .985, 0], .0135, STEEL, 14); pod(k, .03, .018, .055, .006, DARK, -.215, .835, .02); saddle(k, -.24, 1.03);
    for (const z of [1, -1]) { k.tube([[-.1, .335, z * .03], [-.25, .335, z * .056], [-.52, .345, z * .064]], .0125, G, 10, 8).tube([[-.165, .67, z * .022], [-.3, .56, z * .05], [-.52, .345, z * .064]], .0095, G, 10, 8); pod(k, .05, .045, .008, .003, DARK, -.52, .345, z * .068); k.rod([-.52, .345, z * .06], [-.835, .545, z * .036], .0028, STEEL, 5); }
    turned(k, [-.1, .33, -.05], [-.1, .33, .05], [[0, .03], [.1, .042], [.9, .042], [1, .03]], DARK, 18); turned(k, [-.1, .33, .052], [-.1, .33, .064], [[0, .098], [.5, .1], [.9, .094], [1, .02]], SHELL, 28); sweep(k, [[-.14, .355], [-.32, .362], [-.51, .372]], (t) => [.007, lerp(.055, .034, t), 3], SHELL, 10, .062);
    fender(k, -.52, .5, 2.55); pod(k, .028, .062, .05, .01, SHELL, -.905, .487, 0, 0, 0, -.35); pod(k, .012, .046, .038, .005, REAR, -.922, .482, 0, 0, 0, -.35); mesh(k.build()); this.stand = mesh(stand(-.36, .325, -.066, [.04, -.21]));
    this.rear = mesh(wheel(true)); this.rear.position.set(-.52, R, 0);
    this.crank = new THREE.Group(); this.crank.position.set(-.1, .33, 0); this.g.add(this.crank); k = new Kit(); for (const s of [1, -1]) { k.loft([[0, .015], [.5, .011], [1, .013]].map(([t, w]) => oval(w, .006, 4, 10).map(([a, b]) => [a, s * t * .17, s * (.074 + t * .008) + b])), STEEL, { closed: true, caps: true }); pod(k, .088, .018, .085, .006, SHELL, 0, s * .168, s * .132); for (const x of [.035, -.035]) k.box(.008, .021, .07, SOFT, x, s * .168, s * .132); for (const x of [.0445, -.0445]) k.box(.002, .01, .05, AMBER, x, s * .168, s * .132); } mesh(k.build(), this.crank);
    // everything that turns with the bars: the fork, the stem, the bars with all that is on them, the tray and the front lamp
    this.fork = new THREE.Group(); this.fork.position.set(.47, .8, 0); this.g.add(this.fork); k = new Kit(); const at = (x, y, z) => [x - .47, y - .8, z];
    turned(k, at(.492, .655, 0), at(.459, .82, 0), [[0, .024], [.02, .029], [.1, .029], [.11, .026], [.88, .026], [.89, .029], [.98, .029], [1, .024]], DARK, 18); pod(k, .05, .04, .15, .014, G, ...at(.496, .738, 0), 0, 0, -.2); for (const s of [1, -1]) { turned(k, at(.497, .74, s * .062), at(.6, R, s * .062), [[0, .0165], [.5, .0165], [.52, .0135], [.97, .0125], [1, .012]], G, 12); pod(k, .034, .045, .014, .005, DARK, ...at(.6, R, s * .06)); k.rod(at(.6, R, s * .066), at(.79, .872, s * .1), .0055, DARK, 7).rod(at(.6, R, s * .07), at(.922, .53, s * .036), .0028, STEEL, 5); }
    k.loft([[.458, .815, .021, .024], [.445, .88, .02, .023], [.428, .97, .021, .024], [.418, 1.02, .026, .026], [.414, 1.045, .024, .022]].map(([x, y, w, h]) => oval(w, h, 2.8).map(([a, b]) => at(x + b, y + b * .25, a))), G, { closed: true, caps: true });
    k.tube([at(.262, 1.078, -.325), at(.335, 1.077, -.235), at(.405, 1.048, -.11), at(.415, 1.04, 0), at(.405, 1.048, .11), at(.335, 1.077, .235), at(.262, 1.078, .325)], .0127, DARK, 36, 12);
    for (const s of [1, -1]) { grip(k, at(.283, 1.078, s * .3), at(.158, 1.07, s * .392)); lever(k, at, s, .318, 1.066, .262); k.tube([at(.34, 1.06, s * .26), at(.43, 1.06, s * .2), at(.505, .985, s * .07), at(.505, .84, s * .035), at(.51, .72, s * .05)], .0028, RUBBER, 18, 6); }
    // left: the bell and the lamp switch; right: a ring to pick the speed
    bell(k, ...at(.35, 1.092, -.205)); pod(k, .03, .026, .03, .007, SHELL, ...at(.305, 1.082, -.27)); k.cyl(.0065, .0065, .006, 12, AMBER, ...at(.298, 1.0965, -.27)); turned(k, at(.312, 1.078, .27), at(.292, 1.0785, .29), [[0, .017], [.02, .021], [.9, .021], [1, .017]], SOFT, 14); k.box(.004, .004, .008, WHITE, ...at(.303, 1.1, .28));
    const on = console_(k, at, .392, 1.0755, .15); tray(k, at); k.rod(at(.5, .79, 0), at(.62, .868, 0), .013, G, 10).rod(at(.44, .9, 0), at(.535, .92, 0), .012, DARK, 8);
    pod(k, .05, .062, .092, .016, SHELL, ...at(.868, .92, 0)); pod(k, .012, .042, .07, .005, CLEAR, ...at(.9002, .92, 0)); pod(k, .008, .014, .05, .003, WHITE, ...at(.893, .878, 0)); fender(k, .6, .35, 1.98 - .1); { const p = k.parts.at(-1); p.translate(-.47, -.8, 0); } mesh(k.build(), this.fork);
    this.front = mesh(wheel(false), this.fork); this.front.position.set(...at(.6, R, 0));
    this.screen = new Screen(); this.screen.mesh.position.set(...on(0, .0012, 0)); this.fork.add(this.screen.mesh);                // live speed on the handlebar display
    scene.add(this.g); this.roll = 0;
  }
  display(...a) { this.screen.show(...a); }
  pose(p, dt) {
    const g = this.g; this.stand.visible = !!p.parked; g.position.set(p.x, p.z + (p.sway?.up || 0), -p.y); g.rotation.set(p.lean, p.a - (p.slide || 0), p.pitch + (p.sway?.nod || 0), 'YZX'); this.fork.rotation.y = p.steer + (p.slide || 0) * 1.3 + (p.spin || 0) * .22; this.roll -= p.v * dt / .345; this.rear.rotation.z = this.front.rotation.z = this.roll; this.crank.rotation.z -= (p.drive > 0 ? Math.min(p.v, 7) * .9 : 0) * dt;
  }
}
