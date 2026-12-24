// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The inside of the public market on Granville Island: the long north hall, about 61 by 26 m, with stalls, posts and hanging lamps.
// Size, roof and outer walls are the building's own (laser scan of 2016 and OpenStreetMap, see granville-island-market.js). Everything in
// it is our own design: where the stalls stand, what they sell and what they are called. No real stall, name or picture is copied.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { frame, rnd } from '../../../src/world/front.js';
import { FINISH } from '../../../src/world/site.js';
import { doorway, ground, st, STEEL, DARK } from '../../../src/world/sheds.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { BULB, DAY, Fit, hallFloor, hallMaterial, hallMesh, hallRoof, hallStrips, hallWalls, place } from '../../../src/world/hall.js';

export const HALL = { x: -1058.2, y: -1348.6, a: .6922, W: 61.2, D: 25.7, z: 3.95 }, at = place(HALL);
const LAMPS = { u0: 4, du: 5.9, nu: 10, v: [2.6, 9.4, 16.2, 23], h: 3.7, power: .95 };

const WHITE = st('#dcd8cc', { r: .9, finish: FINISH.boards }), TIMBER = st('#8a6a48', { r: .85, finish: FINISH.boards }), POST = st('#7a5c3f', { r: .85 }), FLOOR = st('#8d8a83', { r: .42, finish: FINISH.concrete }), TRIM = st('#d9a92c', { r: .6 }), PANES = [st('#ffffff', { r: .3, glow: DAY }), st('#eef4f6', { r: .3, glow: DAY }), st('#e4ecee', { r: .3, glow: DAY })];
const LAMP = st('#ffe0ac', { r: .4, glow: BULB }), SHADE = [st('#2f6a50', { r: .4 }), st('#a93a2e', { r: .4 }), st('#2b4f7a', { r: .4 })], CRATE = st('#b98f5c', { r: .9 }), BASE = st('#4a3a2c', { r: .8, finish: FINISH.slats }), TOP = st('#b48a5a', { r: .5 }), ICE = st('#dfe9ee', { r: .25 }), GLASS = st('#cfdcdc', { r: .08, m: .1 }), CREAM = st('#f1ead8', { r: .8 }), SLATE = st('#25282b', { r: .8 }), CHALK = st('#e9e4d4', { r: .9 }), MAT = st('#6f6c66', { r: .95, finish: FINISH.concrete }), PIPE = st('#a9adae', { r: .35, m: .6 });

// --- goods ------------------------------------------------------------------------------------------------------------
// half a fruit is enough: what lies in a crate shows only its upper side
const half = () => {
  const p = [0, 1, 0], i = []; for (const [r, h] of [[.78, .62], [1, -.05]]) for (let k = 0; k < 5; k++) { const a = (k + (h > 0 ? .5 : 0)) * Math.PI * .4; p.push(Math.cos(a) * r, h, Math.sin(a) * r); }
  for (let k = 0; k < 5; k++) { const a = 1 + k, b = 1 + (k + 1) % 5, c = 6 + k, d = 6 + (k + 1) % 5; i.push(0, b, a, a, b, d, a, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.flatMap((_, n) => n % 3 ? [] : new THREE.Vector3(p[n], p[n + 1] + .1, p[n + 2]).normalize().toArray()), 3)); g.setIndex(i); return g;
};
const tin = (n) => { const g = new THREE.CylinderGeometry(1, 1, 1, n, 1).translate(0, .5, 0); g.setIndex([...g.index.array].slice(0, n * 9)); return g; };      // without a bottom
const loaf = () => new THREE.SphereGeometry(1, 6, 4), jar = () => tin(7), wheel = () => tin(13), glow = () => new THREE.IcosahedronGeometry(1, 0), shade = () => new THREE.CylinderGeometry(.25, 1, 1, 10, 1, true).translate(0, .5, 0), bloom = () => new THREE.IcosahedronGeometry(1, 0);
const FRUIT = [['#c8352c', .042], ['#e8872a', .045], ['#d9c22f', .046], ['#6f9a35', .042], ['#7a2a4a', .034], ['#f0b43a', .05], ['#3f7a3a', .055], ['#b8462f', .038], ['#8a4f9a', .05], ['#e6d9a8', .05], ['#e2574c', .036], ['#a4c04a', .045]].map(([c, r]) => [st(c, { r: .45 }), r * 1.12]);
const LOAF = [st('#a8662e', { r: .8 }), st('#c08a48', { r: .85 }), st('#7a4a26', { r: .85 })], FISH = [st('#9fb0b8', { r: .25, m: .35 }), st('#d98a72', { r: .35 }), st('#7f8f98', { r: .25, m: .35 })], CHEESE = [st('#e8c662', { r: .6 }), st('#f1e3b4', { r: .65 }), st('#c9632e', { r: .5 }), st('#d9b04a', { r: .6 })], JAR = [st('#9a2438', { r: .15 }), st('#c9842a', { r: .15 }), st('#6a7a2f', { r: .15 }), st('#e0b23c', { r: .15 }), st('#5a2a4f', { r: .15 })], LEAF = [st('#4a7d3a', { r: .8 }), st('#6b9448', { r: .8 })], BLOOM = ['#e24f6f', '#f3c63b', '#f4efe4', '#a663c4', '#ee8b3a', '#d8302f'].map((c) => st(c, { r: .8 }));

// Each fills one side of a stall: from u0 to u1, its outer edge at v, `way` 1 or -1 towards the middle of the stall. `id` keeps it the same on every visit.
const GOODS = {
  fruit(m, u0, u1, v, way, id) {
    const n = Math.floor((u1 - u0) / .62), w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
      const u = u0 + (i + .5) * w, q = v + way * (.24 + k * .43), h = .86 + k * .19, [style, r] = FRUIT[Math.floor(rnd(id, i, k) * FRUIT.length)];
      m.box(u - w / 2 + .02, q - .2, h, u + w / 2 - .02, q + .2, h + .1, CRATE); const a = Math.max(3, Math.floor((w - .08) / (r * 2.2))), b = Math.max(2, Math.floor(.37 / (r * 2.2)));
      for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) m.many('fruit', half, style, u + ((x + .5) / a - .5) * (w - .07) + (rnd(id, i, k, x, y) - .5) * .012, q + ((y + .5) / b - .5) * .37, h + .1 + rnd(id, x, y, i) * .018, [r, r, r], rnd(x, y, i) * 6);
      if (rnd(id, i, k, 9) < .5) { m.box(u - .07, q - way * .19, h + .12, u + .07, q - way * .185, h + .22, CHALK); }
    }
  },
  fish(m, u0, u1, v, way, id) {
    m.box(u0, v + way * .03, .86, u1, v + way * .9, .95, ICE); for (let i = 0; i < (u1 - u0) * 9; i++) { const r = .05 + rnd(id, i) * .05; m.many('fruit', half, ICE, u0 + .1 + rnd(id, i, 1) * (u1 - u0 - .2), v + way * (.1 + rnd(id, i, 2) * .72), .945, [r, r * .6, r], i); }
    for (let i = 0, n = Math.floor((u1 - u0) / .3); i < n; i++) { const u = u0 + (i + .5) * (u1 - u0) / n, s = FISH[Math.floor(rnd(id, i >> 2, 5) * 3)], g = new THREE.SphereGeometry(1, 7, 5); g.scale(.062, .05, .27); const lean = (rnd(id, i) - .5) * .3; m.put(g, s, u, v + way * .46, .985, lean); const t = new THREE.ConeGeometry(.075, .13, 4); t.scale(1, 1, .3); t.rotateX(-Math.PI / 2 * way); m.put(t, s, u - Math.sin(lean) * .3 * way, v + way * .77, .985, lean); }
  },
  bread(m, u0, u1, v, way, id) {
    const n = Math.floor((u1 - u0) / .7), w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const u = u0 + (i + .5) * w, q = v + way * (.24 + k * .44), h = .86 + k * .22, s = LOAF[Math.floor(rnd(id, i, k) * 3)], long = rnd(id, i, k, 4) < .45; m.box(u - w / 2 + .03, q - .2, h, u + w / 2 - .03, q + .2, h + .09, CRATE); for (let x = 0; x < (long ? 5 : 3); x++) { m.many('loaf', loaf, s, u + ((x + .5) / (long ? 5 : 3) - .5) * (w - .1), q, h + (long ? .12 : .14), long ? [.04, .04, .24] : [.085, .07, .16], (rnd(id, i, x) - .5) * .25); } }
  },
  cheese(m, u0, u1, v, way, id) {
    m.box(u0, v + way * .03, .86, u1, v + way * .8, .9, CREAM); for (let i = 0, n = Math.floor((u1 - u0) / .42); i < n; i++) for (let k = 0; k < 2; k++) { const u = u0 + (i + .5) * (u1 - u0) / n, q = v + way * (.24 + k * .38), s = CHEESE[Math.floor(rnd(id, i, k) * 4)]; let h = .9; for (let x = 0, t = 1 + Math.floor(rnd(id, i, k, 2) * 2 + k * 1.2); x < t; x++, h += .1) { const r = .15 - x * .012; m.many('wheel', wheel, s, u, q, h, [r, .095, r]); } }
    m.box(u0, v + way * .01, .86, u1, v + way * .03, .97, GLASS);
  },
  jars(m, u0, u1, v, way, id) {
    for (let k = 0; k < 3; k++) { const q = v + way * (.16 + k * .25), h = .86 + k * .2; m.box(u0, q - .12, h - .001 - k * .2, u1, q + .12, h, TOP); for (let i = 0, n = Math.floor((u1 - u0) / .13); i < n; i++) { const u = u0 + (i + .5) * (u1 - u0) / n, s = JAR[Math.floor(rnd(id, i >> 2, k) * 5)]; m.many('jar', jar, s, u, q, h, [.045, .12, .045]).many('jar', jar, CREAM, u, q, h + .12, [.047, .022, .047]); } }
  },
  flowers(m, u0, u1, v, way, id) {
    for (let i = 0, n = Math.floor((u1 - u0) / .5); i < n; i++) for (let k = 0; k < 2; k++) { const u = u0 + (i + .5) * (u1 - u0) / n, q = v + way * (.2 + k * .42), h = .38 + k * .36, s = BLOOM[Math.floor(rnd(id, i, k) * 6)], o = BLOOM[Math.floor(rnd(id, i, k, 7) * 6)]; m.drum(u, q, h, h + .3, .11, .14, STEEL, 9).drum(u, q, h + .28, h + .5, .1, .2, LEAF[i % 2], 7); for (let x = 0; x < 11; x++) { const t = x * 2.4, r = .2 * Math.sqrt(x / 11); { const a = .055 + rnd(id, x) * .02; m.many('bloom', bloom, x % 4 ? s : o, u + Math.cos(t) * r, q + Math.sin(t) * r, h + .58 - r * .5 + rnd(id, i, x) * .05, [a, a, a], x); } } }
  },
};

// A name on a board from a to b, written on the side that is on the right of that way, h the lower edge
function sign(m, a, b, h, text, back, ink) {
  if (m.bare) return;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), high = Math.min(.3, (l - .5) / textWidth(text, 1)), wide = textWidth(text, high);
  const f = m.frame(a, b); for (const d of [.03, -.03]) m.F.rect(f, 0, HALL.z + h, l, HALL.z + h + .52, d, back); letters(m.F, f, text, (l - wide) / 2, HALL.z + h + (.52 - high) / 2, high, .045, ink, 1.6);
  m.F.quad(f(0, HALL.z + h + .52, .03), f(l, HALL.z + h + .52, .03), f(l, HALL.z + h + .52, -.03), f(0, HALL.z + h + .52, -.03), back).quad(f(0, HALL.z + h, -.03), f(l, HALL.z + h, -.03), f(l, HALL.z + h, .03), f(0, HALL.z + h, .03), back);
}
// a striped edge of cloth
function cloth(m, u0, u1, v, h0, h1, back) { if (m.bare) return; const f = m.frame([u0, v], [u1, v]), n = Math.round(f.l / .36), w = f.l / n; for (let i = 0; i < n; i++) m.F.rect(f, i * w, HALL.z + h0, i * w + w, HALL.z + h1, 0, i % 2 ? CREAM : back); }
const lamp = (m, u, v, h, top, k) => { m.many('jar', jar, DARK, u, v, h + .2, [.008, top - h - .2, .008]).many('shade', shade, SHADE[k % 3], u, v, h, [.2, .2, .2]).many('bulb', glow, LAMP, u, v, h + .02, [.07, .05, .07]); };

// A stall you can walk round: counters on both long sides, room to work in the middle, a board and lamps above
function island(m, u0, u1, v0, v1, [name, kind, other, colour], id) {
  const back = st(colour, { r: .7 }), mid = (v0 + v1) / 2;
  for (const [v, way, what] of [[v0, 1, kind], [v1, -1, other]]) { m.box(u0, v + way * .06, 0, u1, v + way * .92, .82, what === 'flowers' ? DARK : BASE); if (what === 'flowers') m.box(u0 + .02, v + way * .4, .5, u1 - .02, v + way * .9, .74, BASE); else m.box(u0 - .04, v, .8, u1 + .04, v + way * .96, .86, TOP); if (!m.bare) GOODS[what](m, u0 + .05, u1 - .05, v, way, id * 2 + (way > 0 ? 0 : 1)); }
  for (const u of [u0, u1]) for (const v of [v0 + .5, v1 - .5]) m.box(u - .045, v - .045, 0, u + .045, v + .045, 2.95, POST);
  for (const v of [v0 + .5, v1 - .5]) m.box(u0 - .1, v - .04, 2.85, u1 + .1, v + .04, 2.95, POST); for (const u of [u0, u1]) m.box(u - .04, v0 + .5, 2.86, u + .04, v1 - .5, 2.94, POST);
  // a striped edge of cloth under the beam, and the board on it
  for (const [v, e] of [[v0 + .42, -1], [v1 - .42, 1]]) cloth(m, u0, u1, v, 2.55, 2.86, back);
  sign(m, [u0 + .5, v0 + .5], [u1 - .5, v0 + .5], 2.98, name, back, CREAM); sign(m, [u1 - .5, v1 - .5], [u0 + .5, v1 - .5], 2.98, name, back, CREAM);
  for (let k = 0, n = 3; k < n; k++) for (const v of [v0 + .75, v1 - .75]) lamp(m, u0 + (k + .5) * (u1 - u0) / n, v, 2.05, 2.9, id);
  m.box(mid ? u0 + 1.2 : u0, mid - .25, 0, u0 + 2.1, mid + .25, .95, DARK).box(u0 + 1.25, mid - .2, .95, u0 + 1.6, mid + .2, 1.2, STEEL);      // the till
  m.solid(u0 - .04, v0, u1 + .04, v1, 1.1);
}
// A stall along the closed wall: a counter to the hall, shelves and a slate behind it
function booth(m, u0, u1, v0, v1, [name, kind, colour], id) {
  const back = st(colour, { r: .7 }); m.box(u0, v1 - .92, 0, u1, v1 - .06, .82, kind === 'flowers' ? DARK : BASE); if (kind !== 'flowers') m.box(u0 - .02, v1 - .96, .8, u1 + .02, v1, .86, TOP); if (!m.bare) GOODS[kind](m, u0 + .05, u1 - .05, v1, -1, id);
  for (const u of [u0, u1]) m.box(u - .05, v0, 0, u + .05, v1 - .9, 2.6, WHITE).box(u - .05, v1 - .25, 0, u + .05, v1 - .15, 3.1, POST); m.box(u0, v1 - .28, 2.9, u1, v1 - .12, 3.1, POST);
  for (const h of [1.1, 1.5, 1.9]) { m.box(u0 + .1, v0 + .02, h, u1 - 1.6, v0 + .3, h + .03, TOP); for (let i = 0, n = Math.floor((u1 - u0 - 1.8) / .24); i < n; i++) if (rnd(id, i, h * 10) < .8) { const s = rnd(id, i, h * 10, 1) < .5 ? JAR[i % 5] : CHEESE[i % 4]; m.many('jar', jar, s, u0 + .24 + i * .24, v0 + .16, h + .03, [.065, .08 + rnd(id, i, h) * .16, .065]); } }
  m.box(u1 - 1.4, v0 + .02, 1.2, u1 - .2, v0 + .05, 2.2, SLATE); for (let i = 0; i < 6; i++) m.box(u1 - 1.3, v0 + .05, 2.05 - i * .14, u1 - 1.3 + .5 + rnd(id, i, 3) * .5, v0 + .056, 2.08 - i * .14, CHALK);
  cloth(m, u0, u1, v1 - .09, 2.6, 2.9, back); sign(m, [u1 - .3, v1 - .2], [u0 + .3, v1 - .2], 3.12, name, back, CREAM);
  for (let k = 0; k < 2; k++) lamp(m, u0 + (k + .5) * (u1 - u0) / 2, v1 - .55, 2.05, 2.95, id + 1);
  m.solid(u0 - .05, v0, u1 + .05, v1, 1.1);
}

// Names are our own. [name, what lies on each side, colour]
const ISLANDS = [['PLUM & PROPER', 'fruit', 'fruit', '#2f6a50'], ['CRUST FALLEN', 'bread', 'bread', '#8a4a2a'], ['LETTUCE BEGIN', 'fruit', 'fruit', '#4d7d34'], ['STEMS & CONDITIONS', 'flowers', 'flowers', '#7a3f6a'], ['PEACH OF MIND', 'fruit', 'jars', '#b8562f'], ['BRIE HAPPY', 'cheese', 'cheese', '#b98a1e'], ['ROOT CAUSE', 'fruit', 'fruit', '#6a4a7a'], ['JAR AND FEATHER', 'jars', 'bread', '#2b4f7a'], ['OH KALE YES', 'fruit', 'flowers', '#35705a'], ['BERRY MUCH SO', 'fruit', 'jars', '#a03048']];
const BOOTHS = [['THE DAILY GILL', 'fish', '#24567a'], ['SOUR DOUGHNUT CARE', 'bread', '#a8482e'], ['THE BIG CHEESE', 'cheese', '#c08a1e'], ['SOLE MATES', 'fish', '#2f6f7a'], ['IN A PICKLE', 'jars', '#4d7d34'], ['KNEAD TO KNOW', 'bread', '#6d4a34'], ['ANY FIN GOES', 'fish', '#3b4f86']];

// Everything that stands in the hall, in four parts, so that no single frame has to put all of it together.
const STEP = 5.9, ROW = (m, side) => { for (let i = 0; i < 9; i++) if (i !== 4 && i !== (side ? 0 : 8)) { const u = 4.7 + i * STEP, v = side ? 14.6 : 7.6; island(m, u, u + 4.1, v, v + 3.6, ISLANDS[(i + side * 5) % 10], i + side * 20); } };
const PARTS = [(m) => ROW(m, 0), (m) => ROW(m, 1), (m) => BOOTHS.forEach((b, i) => booth(m, 1 + i * STEP, 6.3 + i * STEP, .12, 3.7, b, i + 40)), (m) => {
  // posts under the edges of the high roof, with braces, and the frames that carry it
  for (let i = 0; i < 10; i++) {
    const u = 1.2 + i * 6.52; for (const v of [4.6, 22.55]) { m.box(u - .13, v - .13, 0, u + .13, v + .13, 4.45, POST).box(u - .2, v - .2, 0, u + .2, v + .2, .5, DARK); m.solid(u - .16, v - .16, u + .16, v + .16, 4); }
    const V = [4.6, 9.15, 13.5, 17.85, 22.55], up = [5.75, 6.95, 9.3, 6.85, 5.65], low = 5.45; m.box(u - .1, 4.6, low - .24, u + .1, 22.55, low, POST); for (let k = 0; k < 4; k++) m.rod([u, V[k], up[k]], [u, V[k + 1], up[k + 1]], .09, POST, 5); for (let k = 1; k < 4; k++) m.rod([u, V[k], low - .1], [u, V[k], up[k]], .05, STEEL, 5); m.rod([u, V[1], low], [u, V[2], up[2]], .035, STEEL, 4).rod([u, V[3], low], [u, V[2], up[2]], .035, STEEL, 4);
    for (const [v, e] of [[4.6, 1], [22.55, -1]]) m.rod([u, v, 3.4], [u, v + e * 1.5, low - .2], .06, POST, 5);
  }
  for (const v of [4.6, 22.55]) m.box(.35, v - .1, 4.35, 60.9, v + .1, 4.62, POST);
  // an air pipe under the north side, lamps in rows above the aisles
  m.rod([1, 19.9, 5.9], [60.2, 19.9, 5.9], .32, PIPE, 12); for (let u = 4; u < 60; u += 5.9) m.box(u - .03, 19.55, 5.7, u + .03, 20.25, 6.3, DARK);
  for (let i = 0; i < LAMPS.nu; i++) for (const [k, v] of [[1, 5.8], [2, 12.9], [1, 20.6]]) lamp(m, LAMPS.u0 + i * LAMPS.du, v, 3.7, v < 8 ? 5.3 : 5.25, 0);
  // tables by the windows to the water
  for (let i = 0; i < 9; i++) { const u = 4 + i * 6.52, v = 24; if ([1, 4, 7].includes(i)) continue; for (const e of [-1, 1]) { const t = u + e * 1.05; m.drum(t, v, .72, .76, .42, .42, TOP, 16).drum(t, v, .03, .72, .035, .035, DARK, 6).drum(t, v, 0, .03, .24, .24, DARK, 12); for (const a of [.6, 2.5, 4.4]) { const x = t + Math.cos(a) * .66, y = v + Math.sin(a) * .66; m.many('wheel', wheel, SHADE[i % 3], x, y, .43, [.17, .04, .17]).many('jar', jar, DARK, x, y, 0, [.04, .43, .04]).many('jar', jar, DARK, x, y, 0, [.15, .02, .15]); } m.solid(t - .4, v - .4, t + .4, v + .4, .76); } }
}];

const across = [[[0, .06], [44.2, .06], 3.7], [[HALL.W, 0], [HALL.W, HALL.D], 7]];      // the two walls without an outside: to the middle halls, and in front of the rooms at the east end
// What has to be there from the start: the floor, everything you bump into, a low ramp at every door, and the glow in the doors after dark.
export function outlines(s, b, k, g) {
  const m = new Fit(HALL, { bare: true }), { W, D, z } = HALL; for (const part of PARTS) part(m); for (const [poly, top] of m.solids) s.solid(poly, top);
  for (const [a, c, high] of across) s.walls.push(...at(...a), ...at(...c), z + high); s.floor([[-.3, -.4], [W, -.4], [W, D + .3], [-.3, D + .3]].map((p) => at(...p)), z);
  s.halls.push({ f: { x: HALL.x, y: HALL.y, t: [Math.cos(HALL.a), Math.sin(HALL.a)] }, W, D, z, open: [9, 18] });      // voices are heard here while it is open
  for (const [i, list] of Object.entries(b.l.open)) { const w = b.w[i], q = ground(w, b.l, g, [k, +i]), f = frame([w[0], w[1]], [w[2], w[3]]); for (const j of list) {
    const [u0, , u1] = doorway(j * q.c, j * q.c + q.c, q.z, q.top), low = (u) => { const [x, y] = f(u, 0, 1.3); return [x, y, s.terrain.ground(x, y) + .005]; }, high = (u) => f(u, z, .02);
    s.tri(low(u0 - .2), low(u1 + .2), high(u1), MAT); s.tri(low(u0 - .2), high(u1), high(u0), MAT); s.lamp(...f((u0 + u1) / 2, 0, 1.4).slice(0, 2), z + 2.6, 2.6, { reach: 8, power: .9, glow: false }); } }
}
let looks = null;
// The hall itself, for those who are near, as steps for visited(). `b` and `k`: the building in the model file and its place in the list; g: the ground there
export function inside(b, k, g) {
  let m; const z = HALL.z, shell = () => {
    for (const [a, c, high] of across) { const f = m.frame(a, c); m.F.rect(f, 0, z - .1, f.l, z + high, 0, WHITE); if (high > 5) m.F.quad(f(4.6, z + 6), f(22.6, z + 6), f(17.8, z + 7), f(9.2, z + 7), WHITE).tri(f(9.2, z + 7), f(17.8, z + 7), f(13.5, z + 9.5), WHITE); }
    // the rooms at the east end and the annex on the south side lie behind those walls
    hallWalls(m.F, b, k, g, { wall: WHITE, trim: TRIM, panes: PANES, skip: (w, i) => [0, 2, 3, 5, 8, 9, 10, 12, 13, 15, 18, 19, 21].includes(i) }); hallStrips(m.F, b, [7, 16], { wall: WHITE, trim: TRIM, panes: PANES }); hallRoof(m.F, b, TIMBER); m.F.done(); hallFloor(m.kit, HALL, m.on, FLOOR);
  };
  return [() => { m = new Fit(HALL); PARTS[0](m); }, ...PARTS.slice(1).map((part) => () => part(m)), shell, (d) => { looks ||= hallMaterial(HALL, LAMPS); d.extra.push(hallMesh(m.kit, looks)); }, (d) => d.extra.push(...m.crowds(looks))];
}
