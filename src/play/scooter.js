// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The other ride: a stand-up electric scooter like the ones on the city's docks. Our own design, with no company marks. 3D made with: Claude Opus 5.6
// Forward is +x, origin on the ground under the middle of the deck.
import * as THREE from 'three';
import { Kit, kitMaterial } from '../world/kit.js';
import { slim } from '../world/slim.js';
import { shadeSmall } from '../world/small.js';
import { AMBER, CLEAR, DARK, REAR as RED, RUBBER, SHELL, STEEL, WHITE, Screen, bell, console_, grip, lever, oval, pod, stand, sweep, turned } from './parts.js';

const T = { c: '#188f8b', r: .24, m: .18 }, MAT = { c: '#232629', r: .95 }, D = .127, REAR = -.46, FRONT = .52, lerp = (a, b, t) => a + (b - a) * t;

// a small wheel with a full tyre, a five-spoke casting and a brake disc; the hub of the front one is the motor
function wheel(motor) {
  const k = new Kit(), hub = motor ? .046 : .026; k.torus(.099, .028, RUBBER, 0, 0, 0, 0, 0, Math.PI * 2, 40); for (const z of [1, -1]) k.add(new THREE.LatheGeometry([[.074, .012], [.08, .021], [.086, .022]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 32).rotateX(z * Math.PI / 2), STEEL);
  k.cyl(.078, .078, .02, 28, DARK, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; for (const z of [1, -1]) pod(k, .05, .016, .01, .004, STEEL, Math.cos(a) * .056, Math.sin(a) * .056, z * .012, 0, 0, a); }
  turned(k, [0, 0, -.036], [0, 0, .036], [[0, .012], [.1, hub], [.9, hub], [1, .012]], DARK, 20); k.cyl(.052, .052, .002, 24, STEEL, 0, 0, -.031, Math.PI / 2); return k.build();
}
const guard = (k, x, a0, arc, s) => { const rows = [], prof = [[-.044, .136], [-.042, .15], [-.028, .159], [0, .162], [.028, .159], [.042, .15], [.044, .136], [.04, .136], [.037, .148], [.024, .154], [0, .157], [-.024, .154], [-.037, .148], [-.04, .136]]; for (let i = 0; i <= 14; i++) { const a = a0 + arc * i / 14; rows.push(prof.map(([z, r]) => [x + Math.cos(a) * r, D + Math.sin(a) * r, z])); } k.loft(rows, s, { closed: true, caps: true }); };

export class Scooter {
  constructor(scene) {
    this.g = new THREE.Group(); const mat = kitMaterial({ key: 'bike', slim: true }), mesh = (g, p) => { const m = new THREE.Mesh(slim(g), mat); m.castShadow = m.receiveShadow = true; (p || this.g).add(m); return shadeSmall(m, 1.3); };
    // the deck: a flat hull with round edges that narrows to both ends and runs up into the neck
    let k = new Kit(); sweep(k, [[-.4, .152], [-.33, .15], [-.05, .147], [.18, .147], [.29, .158], [.365, .2], [.405, .28], [.42, .375]], (t) => { const u = Math.min(1, t * 1.55); return [t < .64 ? .055 + .038 * Math.sin(Math.min(1, u * 1.6 + .12) * Math.PI / 2) * (t > .52 ? 1 - (t - .52) * 2.2 : 1) : lerp(.067, .034, Math.min(1, (t - .64) / .3)), lerp(.031, .034, t), 4.2 - t * 1.6]; }, T, 34);
    for (let i = 0; i < 9; i++) pod(k, .5 - Math.abs(i - 4) ** 2 * .006, .016, .0125, .0024, MAT, -.08, .184, -.062 + i * .0155); for (const s of [1, -1]) { pod(k, .34, .012, .006, .002, SHELL, -.07, .145, s * .0945); pod(k, .05, .012, .004, .0015, AMBER, .08, .146, s * .0985); k.loft([[-.31, .16, .012], [-.4, .15, .011], [REAR, D, .012]].map(([x, y, h]) => oval(.006, h, 4, 10).map(([a, b]) => [x, y + b, s * .056 + a])), DARK, { closed: true, caps: true }); turned(k, [REAR, D, s * .058], [REAR, D, s * .072], [[0, .014], [.8, .012], [1, .001]], STEEL, 10); }
    guard(k, REAR, .35, 2.35, SHELL); pod(k, .024, .034, .06, .008, SHELL, -.607, .2, 0, 0, 0, .5); pod(k, .012, .024, .048, .004, RED, -.619, .205, 0, 0, 0, .5); mesh(k.build()); this.stand = mesh(stand(-.12, .135, -.085, [.05, -.165])); this.rear = mesh(wheel(false)); this.rear.position.set(REAR, D, 0);
    // the stem, bars and front wheel turn together
    this.fork = new THREE.Group(); this.fork.position.set(.43, .4, 0); this.g.add(this.fork); k = new Kit(); const at = (x, y, z) => [x - .43, y - .4, z];
    k.loft([[.44, .36, .034, .036], [.432, .43, .03, .034], [.415, .56, .026, .032], [.39, .75, .0245, .03], [.358, 1.0, .024, .028], [.341, 1.125, .029, .03], [.337, 1.155, .028, .028]].map(([x, y, w, h]) => oval(w, h, 2.7).map(([a, b]) => at(x + b, y + b * .14, a))), T, { closed: true, caps: true });
    turned(k, at(.452, .3, 0), at(.44, .385, 0), [[0, .036], [.1, .046], [.8, .046], [1, .038]], SHELL, 20); pod(k, .03, .075, .05, .008, SHELL, ...at(.394, .47, 0), 0, 0, .13); pod(k, .008, .05, .02, .003, AMBER, ...at(.3765, .468, 0), 0, 0, .13); pod(k, .012, .13, .032, .004, SHELL, ...at(.42, .73, 0), 0, 0, .13);
    for (const s of [1, -1]) { k.loft([[.456, .325, .013, .022], [.485, .24, .0105, .018], [FRONT, D, .009, .016]].map(([x, y, w, h]) => oval(w, h, 3, 12).map(([a, b]) => at(x + b, y + b * .3, s * (y > .3 ? .036 : .054) + a))), SHELL, { closed: true, caps: true }); turned(k, at(FRONT, D, s * .054), at(FRONT, D, s * .07), [[0, .015], [.8, .013], [1, .001]], STEEL, 10); }
    k.tube([at(.243, 1.172, -.295), at(.302, 1.178, -.18), at(.333, 1.166, -.07), at(.336, 1.16, 0), at(.333, 1.166, .07), at(.302, 1.178, .18), at(.243, 1.172, .295)], .0145, DARK, 30, 12);
    for (const s of [1, -1]) { grip(k, at(.284, 1.178, s * .215), at(.228, 1.169, s * .325), .0185); lever(k, at, s, .312, 1.165, .182); k.tube([at(.33, 1.158, s * .18), at(.4, 1.13, s * .1), at(.405, 1.0, s * .03), at(.43, .75, s * .02), at(.465, .42, s * .03)], .003, RUBBER, 18, 6); }
    // left: the bell; right: the thumb paddle for the motor
    bell(k, ...at(.312, 1.192, -.145)); turned(k, at(.301, 1.178, .182), at(.29, 1.178, .204), [[0, .018], [.05, .023], [.95, .023], [1, .018]], SHELL, 16); k.loft([[.285, 1.16, .012], [.262, 1.15, .014], [.246, 1.152, .012]].map(([x, y, w]) => oval(w, .004, 3, 10).map(([a, b]) => at(x, y + b, .19 + a))), { c: '#d9852b', r: .5 }, { closed: true, caps: true });
    const on = console_(k, at, .322, 1.192, .142); pod(k, .04, .066, .062, .014, SHELL, ...at(.392, 1.02, 0), 0, 0, .13); pod(k, .01, .04, .044, .0045, CLEAR, ...at(.4125, 1.023, 0), 0, 0, .13); pod(k, .006, .014, .04, .002, WHITE, ...at(.442, .62, 0), 0, 0, .13); guard(k, FRONT, .5, 2.15, SHELL); k.parts.at(-1).translate(-.43, -.4, 0); mesh(k.build(), this.fork);
    this.front = mesh(wheel(true), this.fork); this.front.position.set(...at(FRONT, D, 0)); this.screen = new Screen(); this.screen.mesh.position.set(...on(0, .0012, 0)); this.fork.add(this.screen.mesh); this.roll = 0; scene.add(this.g);
  }
  display(...a) { this.screen.show(...a); }
  pose(p, dt) { const g = this.g; this.stand.visible = !!p.parked; g.position.set(p.x, p.z + (p.sway?.up || 0), -p.y); g.rotation.set(p.lean, p.a - (p.slide || 0), p.pitch + (p.sway?.nod || 0), 'YZX'); this.fork.rotation.y = p.steer + (p.slide || 0) * 1.3 + (p.spin || 0) * .22; this.roll -= p.v * dt / D; this.rear.rotation.z = this.front.rotation.z = this.roll; }
}
