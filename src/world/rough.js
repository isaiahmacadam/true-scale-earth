// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The rough side of a city: streets and alleys where dirt lies on the ground (drawn by the ground itself, grime.js), what is painted on the walls there (graffiti.js), and the
// bins, bags, cardboard and pallets of its alleys. All of it stands in cities/<city>/rough.json, words in docs/OLD-STREETS.md. A place is shown as it is: never prettier, never
// worse, and nobody who lives there is a joke. An alley is only drawn for somebody who can see into it.
// Source: own design. The bins are the usual ones for shops in Vancouver, 1.5 to 3 m³ with two lids; sizes by eye.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit, kitMaterial } from './kit.js';
import { AROUND } from './litter.js';
import { slimming } from './slim.js'; import { little, soon } from '../core/bits.js';
import { lighten } from './small.js';
import { spray } from './graffiti.js';
export { sprayMaterial } from './graffiti.js';      // for soon.js

export const THINGS = ['dumpsters', 'wheeled bins', 'heaps of bags', 'cardboard', 'pallets', 'mattresses', 'armchairs', 'carts', 'torn bags'];
const PIECE = 48, FAR = 130;      // m: the things of an alley are built and drawn in pieces this long, and from how far away on they are left out
const pairs = (l, f) => { for (let i = 1; i < l.length; i++) f(l[i - 1], l[i]); }, reach = (l, r) => { const x = l.map((p) => p[0]), y = l.map((p) => p[1]); return [Math.min(...x) - r, Math.min(...y) - r, Math.max(...x) + r, Math.max(...y) + r]; };
const SOFT = ['#8f8674', '#85837c', '#9a907c'].map((c) => ({ c, r: .95 })), SEAT = ['#5a4636', '#4b5560', '#6b3f38', '#5d5a4a'].map((c) => ({ c, r: .92 })), WIRE = { c: '#8d9296', r: .4, m: .6 }, JUNK = ['#d5d1c6', '#c9c2b0', '#a98a62', '#8e3b34', '#35506b', '#e2e0da', '#6f7a55', '#1c1d1f'].map((c) => ({ c, r: .8 }));
const STEEL = ['#2c4a63', '#31533f', '#4b5052', '#28405c', '#5a4a3a', '#2f5a5c'].map((c) => ({ c, r: .62, m: .2 })), LID = { c: '#1d1f20', r: .55 }, DARK = { c: '#232526', r: .7 }, RUST = { c: '#5b3a26', r: .9 }, CART = ['#2f3335', '#29455f', '#2f4a38'].map((c) => ({ c, r: .5 })), BAG = ['#17181a', '#17181a', '#1c1e22', '#c9cbca', '#25313c'].map((c) => ({ c, r: .34 })), CARD = ['#a98a62', '#96774f', '#b59a74'].map((c) => ({ c, r: .95 })), WOOD = ['#a59278', '#8b7a64'].map((c) => ({ c, r: .95 }));

// Each thing is drawn around its middle, x along the wall, z away from it towards the alley (a figure of -y in the game's frame), and then turned and set down
const at = (k, q) => (v) => { const x = Math.sin(v * 12.9898 + q * 78.233 + k * 3.17) * 43758.5453; return x - Math.floor(x); };
// a full plastic bag: a soft heap, tied on top
function bag(k, x, y, z, s, look, r) { const rows = [[.62, 0], [1, .22], [.96, .5], [.6, .78], [.14, .95], [.17, 1.08]].map(([w, h], i) => Array.from({ length: 7 }, (_, j) => { const a = j / 7 * 6.283 + i * .3, d = s * .5 * w * (.86 + .28 * r(i * 7 + j)); return [x + Math.cos(a) * d, y + h * s * .82, z + Math.sin(a) * d]; })); k.loft(rows, look, { closed: true, caps: true, flat: true }); }
const DRAW = [
  (k, r) => {      // two lids that slope to the front, often not shut
    const c = STEEL[Math.floor(r(1) * STEEL.length)], w = 1.83, full = r(2), hb = 1.32, hf = 1.02, y0 = .16; const side = (x) => [[x, y0, -.48], [x, hb, -.48], [x, hf, .46], [x, y0, .46]]; k.loft([side(-w / 2), side(w / 2)], c, { closed: true, caps: true, flat: true });
    k.box(w + .07, .07, .07, c, 0, hf - .01, .455); for (const x of [-1, 1]) { k.box(.13, .16, .72, c, x * (w / 2 + .06), .74, 0); k.box(.02, .1, .66, DARK, x * (w / 2 + .127), .74, 0); }
    for (const x of [-.78, .78]) for (const z of [-.36, .28]) k.cyl(.075, .075, .05, 8, DARK, x, .08, z, 0, 0, Math.PI / 2); k.box(w * .86, .012, .012, RUST, 0, y0 + .02, .462); const slope = Math.atan2(hb - hf, .94);
    for (const s of [-1, 1]) { const up = full > .55 && (s > 0 || full > .85) ? .35 + r(s + 5) * .35 : r(s + 9) < .2 ? 1.9 : 0, a = slope - up, L = .98; k.box(w / 2 - .02, .035, L, LID, s * w / 4, hb + .03 - Math.sin(a) * L / 2, -.49 + Math.cos(a) * L / 2, a); }
    if (full > .55) { for (let i = 0; i < 4; i++) bag(k, -.62 + i * .42, hf - .02 + r(i) * .1, -.05 + r(i + 4) * .25, .48 + r(i + 8) * .14, BAG[Math.floor(r(i + 12) * 5)], r); k.box(.5, .02, .7, CARD[0], .55, hf + .22, .2, .5, .3, .2); }
  },
  (k, r) => { const c = CART[Math.floor(r(1) * 3)]; k.loft([[.23, .06], [.29, .92], [.3, .96]].map(([h, y]) => [[-h, y, -h * 1.15], [h, y, -h * 1.15], [h, y, h * 1.2], [-h, y, h * 1.2]]), c, { closed: true, caps: true, flat: true }); const up = r(2) < .3 ? -.5 : -.06; k.box(.63, .05, .74, c, 0, 1 - Math.sin(up) * .3, 0, up); k.box(.5, .035, .04, DARK, 0, .98, -.42); for (const x of [-.27, .27]) k.cyl(.1, .1, .05, 10, DARK, x, .1, -.27, 0, 0, Math.PI / 2); if (r(2) < .3) bag(k, 0, .84, .05, .46, BAG[0], r); },
  (k, r) => { const n = 3 + Math.floor(r(1) * 4); for (let i = 0; i < n; i++) bag(k, (r(i + 20) - .5) * .95, i > 3 ? .3 : 0, -.12 + (r(i + 30) - .5) * .5, .44 + r(i + 40) * .22, BAG[Math.floor(r(i + 50) * 5)], r); },
  (k, r) => { let y = .02; for (let i = 0; i < 5; i++) { const t = .03 + r(i) * .03; k.box(.8 + r(i + 5) * .5, t, .5 + r(i + 9) * .25, CARD[i % 3], (r(i + 13) - .5) * .12, y + t / 2, (r(i + 17) - .5) * .1, 0, (r(i + 21) - .5) * .4); y += t; } if (r(3) < .7) k.box(.46, .36, .38, CARD[1], -.15, y + .18, -.05, 0, .3); k.box(.9, .95, .03, CARD[2], .1, .46, -.33, -.2, .08); },
  (k, r) => { const n = 1 + Math.floor(r(1) * 3), up = r(2) < .5; for (let i = 0; i < n; i++) { const o = i * .15, P = (x, y, z, w, h, d) => up ? k.box(w, d, h, WOOD[i % 2], x, .61 + z, -.34 + o + y * .97, -.11) : k.box(w, h, d, WOOD[i % 2], x, y + o, z); for (let j = 0; j < 7; j++) P(0, .13, -.45 + j * .15, 1.2, .018, .1); for (const x of [-.56, 0, .56]) P(x, .065, 0, .045, .11, 1); for (const z of [-.42, 0, .42]) P(0, .009, z, 1.2, .018, .1); } },
  (k, r) => {      // leaning against the wall, bent, with stains
    const c = SOFT[Math.floor(r(1) * 3)], L = 1.8, lie = r(2) < .35, bend = .1 + r(3) * .12, side = (s) => Array.from({ length: 7 }, (_, i) => { const t = i / 6, e = Math.sin(t * Math.PI) * bend; return lie ? [(t - .5) * L, .1 + s * .1 + e * .4, 0] : [(t - .5) * L, 0, .0 + s * .1 + e]; }); const A = side(-1), B = side(1);
    k.loft([...A.keys()].map((i) => (lie ? [[A[i][0], A[i][1], -.42], [B[i][0], B[i][1], -.42], [B[i][0], B[i][1], .5], [A[i][0], A[i][1], .5]] : [[A[i][0], .04, .05 + A[i][2]], [A[i][0], 1.32, -.3 + A[i][2]], [B[i][0], 1.32, -.3 + B[i][2]], [B[i][0], .04, .05 + B[i][2]]])), c, { closed: true, caps: true, flat: true });
  },
  (k, r) => {      // an armchair or a short sofa that somebody left
    const c = SEAT[Math.floor(r(1) * 4)], w = r(2) < .5 ? .5 : .9, t = (r(3) - .5) * .12; k.box(w * 2 - .1, .26, .72, c, 0, .27, .02); for (const x of [-1, 1]) k.box(.17, .5, .8, c, x * (w - .02), .32, 0); k.box(w * 2 - .1, .62, .2, c, 0, .62, -.36, -.14, 0, t * .3); k.box(w * .95, .15, .62, c, -w * .4, .46 + r(4) * .05, .08, .05, .1, t); if (r(5) < .5) bag(k, w * .35, .4, .05, .42, BAG[0], r); for (const x of [-1, 1]) for (const z of [-.28, .3]) k.box(.06, .14, .06, DARK, x * (w - .08), .07, z);
  },
  (k, r) => {      // a shopping cart with somebody's or nobody's things
    const W = .27, y0 = .52, y1 = .95; for (const [y, z0, z1, w] of [[y0, -.34, .3, W - .05], [y1, -.42, .46, W]]) { for (const x of [-w, w]) k.rod([x, y, z0], [x, y, z1], .011, WIRE, 5); for (const z of [z0, z1]) k.rod([-w, y, z], [w, y, z], .011, WIRE, 5); }
    for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) k.rod([s * (W - .05), y0, -.34 + i * .128], [s * W, y1, -.42 + i * .176], .005, WIRE, 3); for (let i = 1; i < 4; i++) { const x = (i / 2 - 1) * W; k.rod([x * .82, y0, -.34], [x, y1, -.42], .005, WIRE, 3); k.rod([x * .82, y0, .3], [x, y1, .46], .005, WIRE, 3); k.rod([x * .82, y0, -.34], [x * .82, y0, .3], .005, WIRE, 3); }
    for (const s of [-1, 1]) { k.rod([s * .22, y0, -.34], [s * .24, .16, -.36], .012, WIRE, 5); k.rod([s * .24, .16, -.36], [s * .2, .16, .4], .012, WIRE, 5); for (const z of [-.36, .4]) k.cyl(.055, .055, .03, 8, DARK, s * .22, .055, z, 0, 0, Math.PI / 2); } k.rod([-.27, 1.02, -.5], [.27, 1.02, -.5], .015, CART[1], 6); if (r(1) < .75) { bag(k, -.03, y0 + .01, -.08, .44, BAG[Math.floor(r(2) * 5)], r); if (r(3) < .5) k.box(.34, .3, .3, CARD[1], .02, .78, .2, 0, .3); }
  },
  (k, r) => {      // a bag that burst or was gone through, and what fell out of it
    bag(k, -.2, -.08, -.1, .5, BAG[Math.floor(r(1) * 5)], r); for (let i = 0; i < 22; i++) { const a = r(i + 60) * 6.283, d = .25 + r(i + 90) * .75, x = -.05 + Math.cos(a) * d * 1.1, z = Math.sin(a) * d * .55 + .05, q = r(i + 120), c = JUNK[Math.floor(r(i + 150) * JUNK.length)]; if (q < .3) k.cyl(.036, .03, .1, 7, c, x, .036, z, Math.PI / 2, 0, r(i + 180) * 3); else if (q < .5) k.box(.2, .06, .15, c, x, .03, z, 0, a); else k.box(.12 + q * .14, .012, .1 + r(i + 200) * .1, c, x, .008 + (i % 4) * .004, z, 0, a * 3); }
  },
];
// the four sides of each thing, for whoever rides against it: numbers as in addWalls of world/solid.js
export const sidesOf = (list, ground) => list.filter((t) => SOLID[t[3]]).flatMap(([x, y, a, kind]) => { const [hw, hd, h] = SOLID[kind], t = a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), P = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [x - s * u + c * v, y + c * u + s * v]), z = ground(x, y) + h; return P.flatMap((p, i) => [...p, ...P[(i + 1) % 4], z]); });
const SOLID = [[.95, .52, 1.3], [.32, .4, 1], [.55, .4, .6], [.55, .35, .6], [.6, .5, .5], [.92, .34, .8], [.7, .42, .7], [.3, .5, .9], null];      // half the width, half the depth and the height that stop a rider, null: ride over it

export class Rough {
  constructor(scene, { city, terrain, trees, phone }, d, walls) {
    this.scene = scene; this.city = city; this.more = walls; this.t = terrain; this.phone = phone; this.d = d; this.ways = [...d.streets, ...d.alleys.map((a) => ({ ...a, alley: true }))].map((w) => ({ ...w, box: reach(w.line, w.half) })); trees.litter.rough = (l) => this.ground(l); trees.fell = null;
    this.material = kitMaterial({ key: 'small', slim: true }); this.pieces = new Map(); this.all = reach(this.ways.flatMap((w) => w.line), 60);
  }
  // what is painted and what stands there, about 100 KB: a file of its own, only fetched for somebody who comes near
  fill() {
    return this.filled ||= this.more?.().then((url) => fetch(url)).then((r) => r.json()).then((d) => { this.d = { ...this.d, ...d };
    for (const t of d.things) { const k = `${Math.floor(t[0] / PIECE)},${Math.floor(t[1] / PIECE)}`, p = this.pieces.get(k) || { things: [], id: `rough ${k}` }; p.things.push(t); this.pieces.set(k, p); } for (const p of this.pieces.values()) p.box = reach(p.things, 2); }).catch((e) => { console.warn('rough', e); this.filled = null; });
  }
  // the fifth part of the leaf map, drawn anew whenever the map moves. Returns whether there is any dirt on it
  ground(l) {
    const near = this.ways.filter(({ box: [a, b, c, e] }) => a < l.x + AROUND && c > l.x - AROUND && b < l.y + AROUND && e > l.y - AROUND); if (!near.length) return false;
    for (const w of near) pairs(w.line, (p, q) => l.soil(p[0], p[1], q[0], q[1], w.half, w.much, w.alley));
    const seen = new Set(); for (const list of this.city.walls.values()) for (const s of list) { if (seen.has(s) || s.kind !== 0 || Math.max(s.ax, s.bx) < l.x - AROUND || Math.min(s.ax, s.bx) > l.x + AROUND || Math.max(s.ay, s.by) < l.y - AROUND || Math.min(s.ay, s.by) > l.y + AROUND) continue; seen.add(s); if (s.top - s.bot > 1.5) l.foot(s.ax, s.ay, s.bx, s.by); }
    return true;
  }
  // with pauses, for somebody rides by meanwhile (see core/bits.js)
  *build(p) {
    const k = new Kit(), T = this.t, on = (x, y) => T.surface(x, y, T.ground(x, y) + 1); for (const [x, y, a, kind, seed] of p.things) {
      const t = a * Math.PI / 180, own = new Kit(); DRAW[kind](own, at(kind, seed)); for (const g of own.parts) { g.rotateY(t + Math.PI / 2); g.translate(x, on(x, y), -y); k.parts.push(g); } yield;
    }
    const g = yield* slimming(yield* k.building()); yield; p.mesh = lighten(new THREE.Mesh(g, this.material)); p.mesh.castShadow = !this.phone; p.mesh.receiveShadow = true; p.mesh.matrixAutoUpdate = false; this.scene.add(p.mesh); p.keys = this.city.addWalls(Float32Array.from(sidesOf(p.things, on)), p.id, 0);
  }
  drop(p) { this.scene.remove(p.mesh); p.mesh.geometry.dispose(); this.city.dropWalls(p.keys, p.id); p.mesh = p.keys = null; }
  // Can somebody at x, y see into the alley at this piece? Along it, or right beside it, or from above the roofs
  seen(p, x, y, high) { const [a, b, c, e] = p.box, dx = Math.max(a - x, 0, x - c), dy = Math.max(b - y, 0, y - e), d = Math.hypot(dx, dy); return d < FAR && (d < 34 || high || Math.min(dx, dy) < 9); }
  away({ box: [a, b, c, e] }, x, y) { return Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - e)); }
  update(x, y, up) {
    const [a, b, c, e] = this.all, near = x > a - 200 && x < c + 200 && y > b - 200 && y < e + 200; if (!near && !this.here) return; this.here = near; const high = up - this.t.ground(x, y) > 9; let next = null, least = 1e9; if (this.job && little(this.job, this.rush)) this.job = null;
    if (near) this.fill(); if (near && !this.paint && this.d.paint?.length) this.paint = spray(this.scene, this.d.paint); if (this.paint) this.paint.visible = near;
    for (const p of this.pieces.values()) if (near && !p.mesh && this.away(p, x, y) < soon.m) { const own = this.job && this.of === p; little(own ? this.job : this.build(p), true); if (own) this.job = null; }      // whoever is nearly there would ride through the bins
    for (const p of this.pieces.values()) { const see = near && this.seen(p, x, y, high); if (see && !p.mesh) { if (this.rush) little(this.build(p), true); else if (this.away(p, x, y) < least) { least = this.away(p, x, y); next = p; } } else if (p.mesh && !see && !this.seen(p, x + 25, y, high) && !this.seen(p, x - 25, y, high) && Math.hypot(p.box[0] - x, p.box[1] - y) > FAR + 70) this.drop(p); if (p.mesh) p.mesh.visible = see; }
    if (next && !this.job) { const job = this.build(next); if (!little(job)) { this.job = job; this.of = next; } }      // the nearest first, and one at a time
  }
}
