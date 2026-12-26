// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What people and time have put beside a forest trail: plank bridges, lookouts over a lake, posts with the names of the trails, boards that tell
// a story, and the huge old stumps and fallen trunks that young trees grow on. `things` of trails.bin says what stands where.
// Source: own design, after photos of Stanley Park from 2008 to 2021. Names are those of the map, the leaf on the signs is our own.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { Kit, kitMaterial } from './kit.js';
import { slim } from './slim.js';
import { blades } from './undergrowth.js';

const CELL = 160, NEAR = 230, FAR = 300, UP = .15;     // m: things are joined by squares of the map, made and dropped at these distances; ground beside a road lies higher
const WOOD = ['#7a7466', '#6d675a', '#85806f', '#625c50', '#767060'], DARK = '#4a4338', GREEN = '#1f4a33', GOLD = '#e4bf4a';
const rnd = (s) => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; const t = Math.imul(s ^ (s >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };

// A cedar stump as the loggers of the 1880s left it: flared roots, notches for their springboards, a hollow at its foot. One metre in radius at
// breast height and two and a half high when its size is 1; the hollow looks along +x.
export function stump(seed = 5, n = 26) {
  const r = rnd(seed), wave = Array.from({ length: 5 }, () => [r() * 6.283, .5 + r()]), rows = [], H = [-.25, 0, .3, .7, 1.2, 1.8, 2.3, 2.5], W = [2.05, 1.72, 1.36, 1.14, 1.02, .95, .90, .80];
  H.forEach((h, k) => rows.push(Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; let d = W[k]; for (const [q, [p, s]] of wave.entries()) d += Math.sin(a * (3 + q) + p) * s * .07 * (W[k] - .55); if (h < 1.1) d -= (Math.abs(Math.sin(a / 2)) < .24 ? .85 * (1 - h / 1.1) : 0); return [Math.cos(a) * d, h + (k > 5 ? Math.sin(a * 2 + wave[0][0]) * .16 + r() * .10 : 0), Math.sin(a) * d]; })));
  const top = rows.at(-1); rows.push(top.map(([x, y, z]) => [x * .55, y - .28, z * .55]), top.map(([x, y, z]) => [x * .05, 2.05, z * .05])); const k = new Kit(); k.loft(rows, { c: '#4f4538', r: .97 }, { closed: true }); for (const a of [1.9, 4.2]) k.box(.20, .15, .34, { c: '#17110c', r: 1 }, Math.cos(a) * .97, 1.25, Math.sin(a) * .97, 0, -a); return k.build();
}
// a fallen trunk lying along x: 1 m in radius and 1 m long when its size is 1, thinner towards one end, with the stubs of old branches
export function trunk() {
  const r = rnd(13), n = 14, rows = Array.from({ length: 9 }, (_, k) => { const t = k / 8, w = (1.04 - .24 * t) * (k === 8 ? .9 : 1); return Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, d = w * (1 + Math.sin(a * 3 + t * 2) * .05 + Math.sin(a * 5 + 1 + t * 5) * .035 + (r() - .5) * .05); return [t - .5 + (k % 8 ? 0 : (r() - .5) * .02), Math.cos(a) * d, Math.sin(a) * d]; }); }), k = new Kit(); k.loft(rows, { c: '#4b3c2d', r: .97 }, { closed: true, caps: true }); return k.build();
}
// a young hemlock with drooping boughs, a metre high when its size is 1
export function sapling() {
  const r = rnd(29), l = [{ a: 0, len: .05, wide: .012, rise: 1, sag: 0, segs: 3, k: 1 }]; for (let i = 0; i < 30; i++) { const h = .10 + .86 * i / 29, long = .42 * (1 - h * .86) * (.8 + r() * .4); l.push({ a: i * 2.39996 + r() * .5, len: long, wide: .055 + .05 * (1 - h), rise: long * .30, sag: long * (.55 + r() * .3), segs: 3, k: 0, from: [.04 * h, h, 0] }); } return blades(l);
}

// the plate with a trail's name, or a board with a story, drawn on a strip of a canvas
function plate(g, y, text) {
  const W = 512, H = 128; g.save(); g.translate(0, y); g.fillStyle = '#143524'; g.fillRect(0, 0, W, H); const edge = (o) => { g.beginPath(); g.moveTo(o, H - o); g.lineTo(o, 34 + o * .6); g.quadraticCurveTo(o + 34, 30 + o, o + 40, 14 + o * .8); g.quadraticCurveTo(W / 2, -8 + o * 1.6, W - o - 40, 14 + o * .8); g.quadraticCurveTo(W - o - 34, 30 + o, W - o, 34 + o * .6); g.lineTo(W - o, H - o); g.closePath(); };
  edge(0); g.fillStyle = GREEN; g.fill(); edge(9); g.strokeStyle = GOLD; g.lineWidth = 4; g.stroke(); g.fillStyle = GOLD; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = 46; do g.font = `600 ${size}px Georgia, "Times New Roman", serif`; while (g.measureText(text.toUpperCase()).width > W - 64 && --size > 18); g.fillText(text.toUpperCase(), W / 2, 84);
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + s * 8, 37, 5, 12, s * .6, 0, 7); g.fill(); } g.fillRect(W / 2 - 1.5, 36, 3, 18); g.restore();
}
function board(g, y, { title, text }) {
  const W = 512, H = 320; g.save(); g.translate(0, y); g.fillStyle = '#ece6d3'; g.fillRect(0, 0, W, H); g.fillStyle = GREEN; g.fillRect(0, 0, W, 62); g.fillStyle = '#f4eeda'; g.textBaseline = 'middle'; g.font = '600 30px Georgia, "Times New Roman", serif'; g.fillText(title, 20, 33);
  // a drawing of the lake: forest, water, lily pads
  g.fillStyle = '#c3d6d2'; g.fillRect(20, 80, 200, 220); g.fillStyle = '#31533b'; for (let i = 0; i < 13; i++) { const x = 20 + i * 15.6, h = 46 + (i * 37 % 34); g.beginPath(); g.moveTo(x, 190); g.lineTo(x + 8, 190 - h); g.lineTo(x + 16, 190); g.fill(); } g.fillStyle = '#4d6f74'; g.fillRect(20, 190, 200, 110); g.fillStyle = '#7d9a49'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(34 + (i * 61 % 172), 206 + (i * 43 % 84), 11, 5, 0, .4, 6.2); g.lineTo(34 + (i * 61 % 172), 206 + (i * 43 % 84)); g.fill(); }
  g.fillStyle = '#2b2a24'; g.font = '19px Georgia, "Times New Roman", serif'; let line = '', v = 96; for (const w of text.split(' ')) { if (g.measureText(line + w).width > 258) { g.fillText(line, 240, v); line = ''; v += 26; } line += w + ' '; } g.fillText(line, 240, v); g.restore();
}

// everything of one square of the map as two shapes: what is built of wood, and what carries writing. bare: only what stops a rider and what one stands on, without
// making a single board, for the whole city is asked for that before anybody sees a bridge
class Square {
  constructor(x, y, bare) { Object.assign(this, { x, y, k: bare ? null : new Kit(), faces: [], solid: [], grow: [], stumps: [], trunks: [], shrubs: [] }); }
  p(x, y, z) { return [x - this.x, z, this.y - y]; }
  beam(a, b, w, h, c) {      // a timber from a to b, w wide and h high; places in city metres
    if (!this.k) return; const A = this.p(...a), B = this.p(...b), L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), run = Math.atan2(-(B[2] - A[2]), B[0] - A[0]), tilt = Math.asin((B[1] - A[1]) / (L || 1)); const g = new THREE.BoxGeometry(L, h, w).rotateZ(tilt).rotateY(run); g.userData.thick = Math.max(w, h); this.k.add(g, { c, r: .93 }, ...A.map((v, i) => (v + B[i]) / 2));
  }
  post(x, y, z0, z1, w, c = DARK) { if (!this.k) return; const [u, , v] = this.p(x, y, 0); this.k.box(w, z1 - z0, w, { c, r: .94 }, u, (z0 + z1) / 2, v); }
  // boards across a way: at(s) gives the middle, the direction and the height
  planks(L, half, at, r) { if (this.k) for (let s = .08; s < L; s += .165) { const [x, y, ux, uy, z] = at(s), w = half + (r() - .5) * .05; this.beam([x - uy * w, y + ux * w, z], [x + uy * w, y - ux * w, z], .15, .045, WOOD[r() * 5 | 0]); } }
  bridge({ line, half }, T) {
    const run = [0]; for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const L = run.at(-1), r = rnd(Math.round(line[0][0]) ^ 77); half += .12;
    const flat = (s) => { s = Math.min(L, Math.max(0, s)); let i = 1; while (i < run.length - 1 && (run[i] < s || run[i] === run[i - 1])) i++; const t = (s - run[i - 1]) / (run[i] - run[i - 1] || 1), [ax, ay] = line[i - 1], [bx, by] = line[i], l = Math.hypot(bx - ax, by - ay) || 1; return [ax + (bx - ax) * t, ay + (by - ay) * t, (bx - ax) / l, (by - ay) / l]; }, at = (s) => { const q = flat(s); return [...q, T.ground(q[0], q[1]) + UP + .035]; };
    this.planks(L, half, at, r); const n = Math.max(1, Math.round(L / 2)); for (const e of [-1, 1]) { let was = null; for (let i = 0; i <= n; i++) { const [x, y, ux, uy, z] = at(L * i / n), px = x - uy * half * e, py = y + ux * half * e, now = [px, py, z]; this.post(px, py, z - .3, z + 1.02, .11); if (was) { for (const [h, w, t] of [[1.04, .15, .05], [.62, .04, .11], [.11, .12, .12]]) this.beam([was[0], was[1], was[2] + h], [px, py, z + h], w, t, WOOD[(i + 2) % 5]); this.solid.push(was[0], was[1], px, py, Math.max(z, was[2]) + 1.05, Math.min(z, was[2]) - .4); } was = now; } }
  }
  deck({ at: [x, y], a, long, wide }, T, water) {
    const r = rnd(Math.round(x) ^ 31), nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx, from = -wide / 2; let to = wide / 2; for (let s = to; s < 9; s += .5) if (water(x + nx * s, y + ny * s)) { to = s + 1.6; break; }
    const P = (u, v) => [x + nx * u + tx * v, y + ny * u + ty * v], z = T.ground(...P(from, 0)) + UP + .06, W = long / 2; for (let v = -W + .08; v < W; v += .165) { const p = P(from, v), q = P(to + (r() - .5) * .06, v); this.beam([...p, z - .023], [...q, z - .023], .15, .045, WOOD[r() * 5 | 0]); }
    for (const u of [from + .1, (from + to) / 2, to - .1]) this.beam([...P(u, -W), z - .14], [...P(u, W), z - .14], .12, .18, DARK); for (const u of [(from + to) / 2, to - .15]) for (const v of [-W + .2, 0, W - .2]) this.post(...P(u, v), z - 2.2, z - .1, .16);
    // a low wide rail all round the water's side: something to lean on, and to sit on
    const c = [P(from + 1, -W), P(to, -W), P(to, W), P(from + 1, W)]; for (let i = 0; i < 3; i++) { const [p, q] = [c[i], c[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.7)); for (let j = 0; j <= n; j++) this.post(p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n, z - .2, z + .92, .11); this.beam([...p, z + .95], [...q, z + .95], .20, .055, WOOD[i]); this.beam([...p, z + .55], [...q, z + .55], .045, .13, WOOD[i + 1]); this.solid.push(...p, ...q, z + .98, z - 1); }
    this.floor = { poly: [P(from, -W), P(to, -W), P(to, W), P(from, W)], z };
  }
  // a rectangle with writing: middle, direction in which one reads, width, height, how far it leans back
  face([x, y, z], run, w, h, lean, what) { this.faces.push({ x, y, z, run, w, h, lean, what }); }
  sign({ at: [x, y], plates }, T) {
    const z = T.ground(x, y) + UP, top = z + 1.75 + plates.length * .23; this.post(x, y, z - .3, top, .10); const [u, , v] = this.p(x, y, 0); this.k?.cyl(.10, .02, .07, 4, { c: DARK, r: .94 }, u, top + .03, v, 0, Math.PI / 4);
    plates.forEach(([name, run], i) => { const h = top - .15 - i * .23, c = Math.cos(run), s = Math.sin(run), m = [x + c * .42, y + s * .42, h]; this.beam([x + c * .03, y + s * .03, h], [x + c * .82, y + s * .82, h], .018, .19, GREEN); for (const e of [-1, 1]) this.face([m[0] + s * .0105 * e, m[1] - c * .0105 * e, h], run + (e < 0 ? Math.PI : 0), .78, .195, 0, name); });
  }
  panel({ at: [x, y], a, stop }, T) {
    const z = T.ground(x, y) + UP, tx = Math.sin(a), ty = -Math.cos(a), nx = -Math.cos(a), ny = -Math.sin(a); for (const e of [-1, 1]) { const u = x + tx * .42 * e, v = y + ty * .42 * e; this.post(u, v, z - .3, z + .98, .09); } const lean = .75, w = 1.02, h = .64;
    if (this.k) { const g = new THREE.BoxGeometry(w + .06, h + .06, .035).rotateX(-lean).rotateY(Math.atan2(ty, tx)), [u, , v] = this.p(x, y, 0); this.k.add(g, { c: DARK, r: .9 }, u, z + 1.02, v); } const n = [nx * Math.cos(lean), ny * Math.cos(lean), Math.sin(lean)]; this.face([x + n[0] * .021, y + n[1] * .021, z + 1.02 + n[2] * .021], Math.atan2(ty, tx), w, h, lean, stop); this.solid.push(x - tx * .45, y - ty * .45, x + tx * .45, y + ty * .45, z + 1.2, z - 1);
  }
  old({ at: [x, y], a = 0, size, saplings = 2 }, T) {      // a stump with young trees on it
    const z = T.ground(x, y) + UP - .1, r = rnd(Math.round(x * 3)); this.stumps.push([x, y, z, a + Math.PI, size, .5]); for (let i = 0; i < saplings; i++) { const b = i * 2.4 + r(), d = size * .55; this.grow.push([x + Math.cos(b) * d, y + Math.sin(b) * d, z + 2.25 * size, b, 1.3 + r() * 1.7, r()]); } for (let i = 0; i < 4; i++) { const b = i * 1.7 + r(); this.shrubs.push([x + Math.cos(b) * size * .5, y + Math.sin(b) * size * .5, z + 2.2 * size, .35, .55]); }
    const n = 8, R = size * 1.15; for (let i = 0; i < n; i++) { const p = i / n * 6.283, q = (i + 1) / n * 6.283; this.solid.push(x + Math.cos(p) * R, y + Math.sin(p) * R, x + Math.cos(q) * R, y + Math.sin(q) * R, z + 2.4 * size, z - 1); }
  }
  nurselog({ at: [x, y], a, size, long }, T) {
    const r = rnd(Math.round(y * 3)), b = a + Math.PI / 2, c = Math.cos(b), s = Math.sin(b), h = (t) => T.ground(x + c * t, y + s * t) + UP + size * .75, n = 9; this.trunks.push([x, y, (h(long / 2) + h(-long / 2)) / 2, b, size, .5, long, Math.asin((h(long / 2) - h(-long / 2)) / long)]);
    for (let i = 0; i < n; i++) { const t = (i + .3 + r() * .5) / n * long - long / 2; this.grow.push([x + c * t, y + s * t, h(t) + size * .86, r() * 6, .35 + r() * r() * 2.1, r()]); if (i % 2) this.shrubs.push([x + c * (t + .4), y + s * (t + .4), h(t) + size * .8, .3, .4]); } const e = [x - c * long / 2, y - s * long / 2, x + c * long / 2, y + s * long / 2]; for (const k of [-1, 1]) this.solid.push(e[0] - s * size * k, e[1] + c * size * k, e[2] - s * size * k, e[3] + c * size * k, h(0) + size * .8, h(0) - 2);
  }
  // the faces as one shape with a canvas of their own
  written(mat) {
    const rows = new Map(); let y = 0; for (const f of this.faces) { const k = f.what.title || f.what; if (!rows.has(k)) { const h = f.what.title ? 320 : 128; rows.set(k, [y, h, f.what]); y += h + 2; } } const c = document.createElement('canvas'); c.width = 512; c.height = y; const g = c.getContext('2d'); for (const [at, , w] of rows.values()) w.title ? board(g, at, w) : plate(g, at, w);
    const pos = [], nor = [], uv = [], idx = []; for (const f of this.faces) { const [at, h] = rows.get(f.what.title || f.what), cr = Math.cos(f.run), sr = Math.sin(f.run), n = [sr * Math.cos(f.lean), -cr * Math.cos(f.lean), Math.sin(f.lean)], o = [-sr * Math.sin(f.lean), cr * Math.sin(f.lean), Math.cos(f.lean)], b = pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(...this.p(f.x + cr * f.w / 2 * u + o[0] * f.h / 2 * v, f.y + sr * f.w / 2 * u + o[1] * f.h / 2 * v, f.z + o[2] * f.h / 2 * v)); nor.push(n[0], n[2], -n[1]); uv.push((u + 1) / 2, 1 - (at + (v < 0 ? h : 0)) / y); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); const m = mat(), t = m.map = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(G, m);
  }
}

const square = (q, { terrain, water }, bare = false) => { const s = new Square(q.x, q.y, bare); s.floors = []; for (const t of q.things) { s[t.kind === 'stump' ? 'old' : t.kind](t, terrain, water); if (s.floor) { s.floors.push(s.floor); s.floor = null; } } return s; };

// What stops a rider and what one stands on, for the whole city at once: a list for each square. The shapes come later, when somebody is near. In little steps, and none of them changes anything for the player
export function* lay({ things, walks }, { terrain, water }) {
  const squares = new Map(), stops = walks.flatMap((w) => w.stops), all = { squares, floors: [], walls: [], grow: [], stumps: [], trunks: [], shrubs: [] };
  for (const t of things) {
    if (!['bridge', 'deck', 'sign', 'panel', 'stump', 'nurselog'].includes(t.kind)) continue; const [x, y] = t.at || t.line[0]; if (t.kind === 'bridge' && terrain.deck(x, y) !== null) continue;      // a bridge high over a road is built with the roads
    if (t.kind === 'panel') { const s = stops.reduce((b, q) => Math.hypot(q.at[0] - x, q.at[1] - y) < Math.hypot(b.at[0] - x, b.at[1] - y) ? q : b); t.stop = { title: s.name, text: s.text }; }
    const i = Math.floor(x / CELL), j = Math.floor(y / CELL), k = `${i},${j}`; let q = squares.get(k); if (!q) squares.set(k, q = { id: `trailside ${k}`, x: (i + .5) * CELL, y: (j + .5) * CELL, things: [], mesh: null }); q.things.push(t);
  }
  for (const q of squares.values()) { const s = square(q, { terrain, water }, true); q.walls = new Float32Array(s.solid); if (s.solid.length) all.walls.push(q.walls); q.floors = s.floors; all.floors.push(...s.floors); for (const k of ['grow', 'stumps', 'trunks', 'shrubs']) all[k].push(...s[k]); yield; }
  return all;
}
// the walls and floors of the whole city, for a check that doesn't look at anything. In the game each square brings its own, see Trailside
export function stand({ walls, floors }, { terrain, city }) { for (const w of walls) city.addWalls(w, 'trailside', 2); for (const f of floors) terrain.addFloor(f); }

export const plateMaterial = () => patch(new THREE.MeshStandardMaterial({ roughness: .55 }), { key: 'plates', fColor: 'rough_ = .5; occ = ambient(skyOpen(vW)); occS = occ * .6;' });

export class Trailside {
  // lifted(floors): called with floors that have just come, for somebody who stands where one of them is. crowd(shape, material, list): copies of one shape, see marsh.js. here(): where somebody is, so that the shapes around that place are made in steps too, also when somebody jumps meanwhile. Nothing is there before stand()
  *growing(scene, d, { terrain, city, leaf, wood, crowd, water, here, lifted }) {
    const all = this.all = yield* lay(d, { terrain, water }); this.scene = scene; this.at = [1e9, 1e9]; this.squares = all.squares; this.wood = kitMaterial({ key: 'small', slim: true });
    const old = crowd(stump(), wood, all.stumps); yield; const young = crowd(sapling(), leaf, all.grow); yield; const down = crowd(trunk(), wood, all.trunks); old.castShadow = down.castShadow = true; this.stumps = all.stumps; young.geometry.attributes.tone.array.forEach((_, i, a) => { if (i % 4 === 0) a.set([.030, .075, .020, 1], i); }); this.plants = [old, young, down]; this.own = { terrain, water, city, lifted }; yield;
    for (let q; (q = this.next(...here()));) { this.make(q); yield; } return this;
  }
  // now it is there. What is still missing around somebody comes with update(), a square in each picture
  stand() { this.scene.add(...this.plants); this.all = null; for (const q of this.squares.values()) if (q.mesh) this.show(q); }
  // The walls and floors of a square come and go with what one sees of it: one that is there before its boards would stop or lift somebody for no reason
  show(q) { const { city, terrain } = this.own; this.scene.add(q.mesh); q.keys = city.addWalls(q.walls, q.id, 2); if (q.on) terrain.floors.push(...q.on); else q.on = q.floors.map((f) => { terrain.addFloor(f); return terrain.floors.at(-1); }); if (q.on.length) this.own.lifted?.(q.on); }
  hide(q) {
    const { city, terrain } = this.own; this.scene.remove(q.mesh); city.dropWalls(q.keys, q.id); if (q.on.length) terrain.floors = terrain.floors.filter((f) => !q.on.includes(f));
    q.mesh.traverse((o) => { o.geometry?.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); q.mesh = q.keys = null;
  }
  // the nearest square around x, y that isn't made yet
  next(x, y, up = 0, reach = 1) { let best = null, least = NEAR * Math.min(1, reach); for (const q of this.squares.values()) { if (q.mesh) continue; const d = this.away(q, x, y); if (d < least) { least = d; best = q; } } return best; }
  away(q, x, y) { return Math.hypot(Math.max(0, Math.abs(q.x - x) - CELL / 2), Math.max(0, Math.abs(q.y - y) - CELL / 2)); }
  make(q) { const s = square(q, this.own), g = q.mesh = new THREE.Group(); if (s.k.parts.length) { const m = new THREE.Mesh(slim(s.k.build()), this.wood); m.castShadow = m.receiveShadow = true; g.add(m); } if (s.faces.length) { const m = s.written(plateMaterial); m.receiveShadow = true; g.add(m); } g.position.set(q.x, 0, -q.y); g.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); }); return g; }
  update(x, y, up = 0, reach = 1) {
    if (Math.hypot(x - this.at[0], y - this.at[1]) < 12) return; this.at = [x, y]; for (const q of this.squares.values()) if (q.keys && this.away(q, x, y) > FAR) this.hide(q);
    for (let q; (q = this.next(x, y, up, reach));) { this.make(q); this.show(q); if (this.rush) continue; if (this.next(x, y, up, reach)) this.at = [1e9, 1e9]; break; }      // one in each picture, the nearest first
  }
}
