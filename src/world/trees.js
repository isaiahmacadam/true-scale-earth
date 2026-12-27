// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Trees: leafy models close by, lit picture cards of the same models further away.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { U, patch } from '../core/shared.js';
import { LIT, ONCE, PLAIN } from '../core/plain.js';
import { CLOSE, EARLY, counted, cover, covered } from '../core/cover.js';
import { APPLE } from '../core/order.js';
import { Pool } from './scatter.js';
import { Litter, AROUND, STEP } from './litter.js';
import { GUST } from './drift.js';
import { KINDS, ROWS, table } from '../life/season.js';
import { branches, pipe, shape } from './branches.js';
import { TreeShade } from './treeshade.js';

const NEAR = 62, rnd = (s) => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; let t = Math.imul(s ^ (s >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };

const EDGE = 64, WOODEN = [.5 + EDGE / 2048, EDGE / 2048], SPRAY = [.5 + EDGE / 1024, EDGE / 1024, .5 - EDGE / 1024];      // in the picture of the twigs: a patch that is all wood, and the spray beside it
// A twig with side shoots, and `put` called for each leaf or flower along it, from the first to the last. Their order is kept in a
// second picture and ends up in the alpha of the first: the higher, the earlier a leaf opens and the later it falls. So a spray
// fills leaf by leaf instead of appearing as a whole.
function spray(g, o, r, S, top, count, put) {
  const spots = []; for (const e of [g, o]) { e.save(); e.beginPath(); e.rect(0, top, S, S); e.clip(); e.lineCap = 'round'; }
  const shoot = (x, y, a, l, w, fine) => {
    const n = Math.max(3, Math.round(l / 24)); let side = r() < .5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const t = i / n, x0 = x, y0 = y; a += (r() - .5) * .2 - Math.sin(a + 1.5708) * .03; x += Math.cos(a) * l / n; y += Math.sin(a) * l / n; side = -side;
      g.strokeStyle = 'hsl(28,16%,24%)'; o.strokeStyle = 'rgb(255,0,0)'; for (const e of [g, o]) { e.lineWidth = Math.max(1.6, w * (1 - t * .7)); e.beginPath(); e.moveTo(x0, y0); e.lineTo(x, y); e.stroke(); }
      if (fine || t > .25) spots.push([x, y, a]); if (fine < 2 && i && r() < .95) shoot(x, y, a + side * (.7 + r() * .5), l * (fine ? .45 : .58) * (1 - t * .5) * (.75 + r() * .4), w * .55, fine + 1);
    }
    spots.push([x, y, a], [x, y, a]);
  };
  shoot(S / 2, top + S - 4, -Math.PI / 2, S * .74, 6, 0);
  for (let i = 0; i < count; i++) { const [x, y, a] = spots[r() * spots.length | 0], q = a + (r() < .5 ? 1 : -1) * (.3 + r() * .9), d = r() * 9, m = 22, in_ = (v, a) => Math.min(a + S - m, Math.max(a + m, v)); put(in_(x + Math.cos(q) * d, 0), in_(y + Math.sin(q) * d, top), q, i / count); }
  g.restore(); o.restore();
}
// Four pictures in a square. Above: a spray of leaves and one of needles. Below: a spray of blossom and one of bare twigs.
// A card moves down for blossom and down on the right for twigs.
function leafTexture() {
  // Both are read back below. So the page draws them itself: when Safari can't hand a picture back from the graphics card, the whole start stops here
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S * 2; const g = c.getContext('2d', { willReadFrequently: true }), r = rnd(5);
  const k = document.createElement('canvas'); k.width = S; k.height = S * 2; const o = k.getContext('2d', { willReadFrequently: true });
  spray(g, o, r, S, 0, 430, (x, y, a, v, i) => {
    const l = 12 + r() * 8, w = l * (.52 + r() * .14), h = 78 + r() * 24, q = 26 + r() * 16, t = 13 + v * 15 + r() * 9, x1 = x + Math.cos(a) * l * 2, y1 = y + Math.sin(a) * l * 2, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, cx = x + Math.cos(a) * l * .7, cy = y + Math.sin(a) * l * .7;
    for (const [e, f] of [[g, [`hsl(${h},${q}%,${t}%)`, `hsl(${h - 5},${q + 4}%,${t * 1.32}%)`]], [o, [v, v].map((v) => `rgb(${Math.round(v * 255)},0,0)`)]]) for (const d of [1, -1]) {      // the two halves of a leaf catch the light differently
      e.fillStyle = e.strokeStyle = f[+(d < 0)]; e.lineWidth = .8; e.beginPath(); e.moveTo(x, y); e.quadraticCurveTo(cx + nx * d * 1.7, cy + ny * d * 1.7, x1, y1); e.closePath(); e.fill(); e.stroke();
    }
  });
  g.save(); g.translate(S, 0); g.lineCap = 'round';
  // a bough of a conifer, hanging from the top of the picture: twigs of uneven length that sweep towards its tip, each with needles and finer twigs
  const bough = (x, y, a, l, fine) => {
    const n = Math.round(l / 7), tone = 100 + r() * 36, dim = 18 + r() * 9; let side = r() < .5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const t = i / n, x0 = x, y0 = y; a += (r() - .5) * .07; x += Math.cos(a) * l / n; y += Math.sin(a) * l / n; g.strokeStyle = '#3b2f1e'; g.lineWidth = fine ? 2 : 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
      for (const q of [-1, 1]) { const d = a + q * (.75 + r() * .3), L = (10 + r() * 6) * (1 - t * .35); g.strokeStyle = `hsl(${tone + r() * 12},${24 + r() * 16}%,${dim + r() * 9 + t * 9}%)`; g.lineWidth = 2.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(d) * L, y + Math.sin(d) * L); g.stroke(); }
      const every = fine ? 4 : 3; if (fine < 2 && i % every === 1 && t < .93) { side = -side; bough(x, y, a + side * (.72 + r() * .3), fine ? l * .3 * (1 - t * .6) * (.6 + r() * .7) : S * .44 * Math.pow(Math.sin(Math.PI * (.2 + t * .8)), .8) * (.55 + r() * .5), fine + 1); }
    }
  };
  bough(S / 2, 6, Math.PI / 2, S * .92, 0);
  g.restore();
  spray(g, o, r, S, S, 1000, (x, y, a, v) => {             // blossom: five petals each, white here and coloured by the kind of tree
    const l = 5.2 + r() * 3.8, u = r() * 6.283, t = 80 + v * 13 + r() * 6; o.fillStyle = `rgb(${Math.round(v * 255)},0,0)`; o.beginPath(); o.arc(x, y, l * 1.12, 0, 6.283); o.fill();
    for (let k = 0; k < 5; k++) { const q = u + k * 1.2566; g.fillStyle = `hsl(0,0%,${t - r() * 7}%)`; g.beginPath(); g.ellipse(x + Math.cos(q) * l * .62, y + Math.sin(q) * l * .62, l * .62, l * .46, q, 0, 6.283); g.fill(); }
    g.fillStyle = 'hsl(345,34%,74%)'; g.beginPath(); g.arc(x, y, l * .2, 0, 6.283); g.fill();
  });
  // a spray of bare twigs: a stem with shoots left and right in turn, each with finer ones and buds, all pointing on towards the light
  const shoot = (x, y, a, l, w, fine) => {
    const n = Math.max(4, Math.round(l / 26)); let side = r() < .5 ? 1 : -1; g.strokeStyle = `hsl(${22 + r() * 12},${10 + r() * 8}%,${36 + r() * 12}%)`; const tone = g.strokeStyle;
    for (let i = 0; i < n; i++) { const t = i / n, q = l / n; a += (r() - .5) * .16 - Math.sin(a + 1.5708) * .03; const x1 = x + Math.cos(a) * q, y1 = y + Math.sin(a) * q; g.strokeStyle = tone; g.lineWidth = Math.max(2.1, w * (1 - t * .7)); g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); x = x1; y = y1; side = -side;
      if (fine < 2 && i > (fine ? 0 : 1) && r() < (fine ? .66 : .94)) shoot(x, y, a + side * (.55 + r() * .35), l * (fine ? .42 : .5) * (1 - t * .62) * (.75 + r() * .5), w * .55, fine + 1); else if (fine === 2) { g.fillStyle = tone; g.beginPath(); g.arc(x, y, 1.3, 0, 6.283); g.fill(); } }
  };
  g.save(); g.beginPath(); g.rect(S + EDGE, S, S - EDGE, S - EDGE); g.clip(); g.lineCap = 'round'; shoot(S * 1.5 + EDGE / 2, S * 2 - EDGE, -Math.PI / 2, S * .72, 7, 0); g.restore(); g.fillStyle = 'hsl(27,13%,41%)'; g.fillRect(S + 6, S * 2 - EDGE + 6, EDGE - 12, EDGE - 12);
  // spread the colour of each picture into its transparent gaps, so that edges keep it
  const im = g.getImageData(0, 0, S * 2, S * 2), p = im.data, order = o.getImageData(0, 0, S, S * 2).data, gap = [[62, 84, 34], [38, 56, 34], [214, 208, 210], [74, 65, 57]];
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 40) { const q = i / 4, k = (q % (S * 2) >= S) + 2 * (q >= S * S * 2); [p[i], p[i + 1], p[i + 2]] = gap[k]; }
  for (let y = 0; y < S * 2; y++) for (let x = 0; x < S; x++) { const i = (y * S * 2 + x) * 4; p[i + 3] *= .5 + .5 * order[(y * S + x) * 4] / 255; } g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = false; return t;
}

// Shapes, matched to pipeline/species.py: 0 broad dome, 1 tall conifer, 2 upright column, 3 small spreading, 4 tall and open, 5 dense cone, 6 old conifer with a bare lower trunk, 7 weeping.
// pic: half the width of its picture for the distance, in crown radii; tall: height over crown radius; base: where the crown begins; wide: crown profile from its base (0) to its top (1).
// From above: depth of the picture in picture half-widths, and how far the centre of its leaves lies above
// the middle of the picture, as a share of its height. From the spread and centre of the sprays in tests/tree-swap.test.js.
export const SHAPES = [
  { pic: 1.42, tall: 3.3, depth: 1.89, offset: .16, base: .27, n: 30, q: .40, wide: (t) => Math.pow(Math.sin(Math.PI * Math.min(.96, .14 + t * .8)), .7) },
  { pic: 1.66, tall: 6.2, depth: 1.60, offset: -.20, base: .1, needles: true },
  { pic: 1.66, tall: 7, depth: 1.84, offset: .12, base: .2, n: 26, q: .62, wide: (t) => .62 + .38 * Math.sin(Math.PI * Math.min(.95, .1 + t * .82)) },
  { pic: 1.42, tall: 2.3, depth: 1.87, offset: .18, base: .3, n: 26, q: .36, wide: (t) => Math.pow(Math.sin(Math.PI * Math.min(.93, .3 + t * .62)), .8) },
  { pic: 1.42, tall: 3.5, depth: 2.23, offset: .20, base: .33, n: 28, q: .34, wide: (t) => Math.pow(Math.sin(Math.PI * Math.min(.95, .2 + t * .72)), .6), airy: true },
  { pic: 1.52, tall: 6, depth: 1.27, offset: -.19, base: .03, n: 60, q: .37, wide: (t) => 1.02 - .9 * t, needles: true, dense: true },
  { pic: 1.5, tall: 8, depth: 2.56, offset: .01, base: .42, needles: true, old: true },
  { pic: 1.42, tall: 2.7, depth: 1.64, offset: -.04, base: .42, skirt: .1, most: 900, slim: .17, wide: (t) => Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.6))) * .92 },      // weeping: skirt is how far up its curtains end, in tree heights
];
export const VARIANTS = [[0, 1], [0, 2], [1, 4], [1, 5], [2, 3], [3, 6], [4, 7], [5, 8], [6, 9], [6, 10], [7, 11]];
// Four corners close around the picture of each of them, counter-clockwise, 0 to 1 across the picture and up: a third to a half of a picture is empty, and the graphics card need not look there. Five would lie closer still,
// but 130,000 trees have to be worked out corner by corner, also those behind houses: in the streets that cost 1 ms (M5), and gained nothing from the air either. From tools/outline.mjs
export const CUT = [
  [[.95, .97], [0, .97], [.15, 0], [.95, .12]], [[.96, .97], [.04, .97], [.04, .06], [.96, .06]], [[.86, .47], [.49, .98], [.01, .04], [1, .04]], [[.63, 1], [.23, .7], [0, .01], [.96, .01]],
  [[.82, .94], [.02, .94], [.33, 0], [.93, .19]], [[.96, 1], [.04, 1], [.04, .06], [.96, .06]], [[.97, .97], [.02, .97], [.02, .06], [.97, .06]], [[.65, .91], [.34, .91], [.04, .01], [.94, .01]],
  [[.5, .98], [.02, .5], [.51, 0], [1, .49]], [[.28, 1], [0, .13], [.78, .01], [.99, .65]], [[.84, .9], [.18, .9], [.04, .05], [.98, .05]],
];
const NEEDLE = VARIANTS.map(([k]) => +!!SHAPES[k].needles), OPEN = VARIANTS.map(([k]) => +!!(SHAPES[k].needles && !SHAPES[k].dense)), DENSE = VARIANTS.map(([k]) => +!!SHAPES[k].dense), OLD = VARIANTS.map(([k]) => +!!SHAPES[k].old);      // OPEN: made of whorls with gaps between them, so it has a picture from above
// What all trees of one kind have in common, three lines of four numbers each (uKind): needles, open, dense, old / gaps in its crown, where the crown begins, narrow, its crown in the size of its picture / how often its bark goes around and up, depth and centre from above
// A corner and a dot look them up, so a corner need not hand them on: the fewer numbers it hands on, the less 130,000 trees cost
const ALIKE = () => VARIANTS.flatMap(([k], i) => [[NEEDLE[i], OPEN[i], DENSE[i], OLD[i]], [+!!SHAPES[k].airy, SHAPES[k].skirt ?? SHAPES[k].base, +(k === 2), 1 / WIDE[k]], [STEM[k] * LAID[0], SHAPES[k].tall * LAID[1], SHAPES[k].depth, SHAPES[k].offset]]).map((q) => new THREE.Vector4(...q));
const BARKS = ['#69625b', '#88847b', '#4d453e'], rgb = (hex) => `vec3(${new THREE.Color(hex).toArray().map((v) => v.toFixed(4))})`;      // leafy trees, tall and open ones, conifers
const LEAFY = 300;                                     // sprays of leaves on a tree close by
// The smaller the picture of a tree gets, the more the gaps between its leaves are mixed into them, until all of it is half see-through: a far forest looked like fog, and the graphics card coloured all the trees behind each other.
// So its cover grows with the distance, by FIRM in all, over these metres
const FIRM = 1.3, THIN = '120., 450.';
// Where their samples are counted a dot is a quarter, a half, three quarters or all of a tree. A picture half a step coarser keeps the edges of far crowns as calm as when they were blended
const CALM = '.5';
// The picture of a tree for the distance: how far it reaches below the root and in all, in tree heights.
const STEM = [.040, .052, .044, .038, .042, .042, .088, .065];      // how thick the trunk is where its bark is measured, see pipe() in branches.js, in crown radii
const WIDE = SHAPES.map((s) => s.pic), BELOW = .08, CAST = 48, FRAME = 1.22, SWAP = 14, AFTER = 3, MANY = 2 ** 20, FAR_OFF = 900, FIRST = 1500, WOODS = 200, OUT = .0044, FAST = 12, HOLD = 200, EASE = .05;      // SWAP: metres kept ready for a change at street speeds. MANY: more trees than any group holds. FAR_OFF: from there on nobody sees in which order they stand. AFTER: trees are blended, so they are drawn after whatever is solid, signs and shop windows, and the furthest first. OUT: how far the corners of a picture stand out, for each metre of the way to it. FAST: metres from the list from where on it was a jump. HOLD, EASE: pictures until the line of the models comes back, and by how many metres in each. FIRST, WOODS: that many of the nearest trees, and up to so many metres off, hide what is behind them before all others do

// unit tree: crown radius 1, height squeezed to 1; scaled per instance to its measured height and width
export function model(kind, seed, leafy = LEAFY) {
  const S = SHAPES[kind], H = S.tall, r = rnd(seed * 977 + 13), k = new Kit(), bark = { c: BARKS[S.needles ? 2 : S.airy ? 1 : 0], r: .95 }, pos = [], nor = [], uv = [], idx = [], shade = [], pick = [], V = new THREE.Vector3(), e = new THREE.Euler();
  const card = (x, y, z, w, h, yaw, pitch, roll, n, sh, hang) => {
    const b = pos.length / 3; e.set(pitch, yaw, roll, 'YXZ');
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { V.set((u - .5) * w, hang ? (v - 1) * h : (v - .5) * h, 0).applyEuler(e); pos.push(x + V.x, y + V.y, z + V.z); nor.push(...n); uv.push((S.needles ? .5 : 0) + u * .5, .5 + v * .5); pick.push(b * .15451 % 1 + !!S.needles); shade.push(sh * (hang ? 1.1 - v * .4 : 1)); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const yb = S.base * H, span = H - yb, bare = { groups: [], pos: [], nor: [], uv: [], shade: [], idx: [] }, stem = { pos: [], nor: [], grain: [], idx: [] }, up3 = (x, y, z) => new THREE.Vector3(x, y, z); let fine = null, trunk = null;
  // Leaves grow on the sprays of twigs: a card stands on the end of a branch and runs on the way it grows. How much light one gets
  // goes by how many others lie above it and further out, so a crown has bright pads of leaves and dark hollows between them.
  // Ultra keeps every spray that went into the picture. It adds the rest closer in, in the same mesh (negative pick).
  const foliage = (tips, rich = false) => {
    const step = Math.max(rich ? .4 : 1, tips.length / (S.most || (rich ? leafy : Math.min(LEAFY, leafy)))), grow = Math.min(2.1, 1.26 * Math.sqrt(step)), all = [], X = new THREE.Vector3(), Y = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const stride = rich ? tips.length / (Math.min(leafy, Math.floor(tips.length / .4)) - pick.length / 4) : step;
    for (let i = r() * stride; i < tips.length; i += stride) { const { p, way, long, roll } = tips[i | 0], l = Math.min(.66, long * grow) * (.85 + r() * .3), w = l * (S.slim || .52); Y.copy(way); if (step < 1) Y.add(V.set(r() - .5, r() - .5, r() - .5)); Y.y -= .12; Y.normalize(); X.crossVectors(Y, Math.abs(Y.y) > .9 ? V.set(1, 0, 0) : up).normalize().applyAxisAngle(Y, step < 1 ? r() * 6.3 : roll); all.push({ p: p.clone().addScaledVector(Y, -l * .16), X: X.clone().multiplyScalar(w), Y: Y.clone().multiplyScalar(l), mid: p.clone().addScaledVector(Y, l * .4), l }); }
    for (const c of all) {
      const e0 = Math.max(S.wide(Math.min(1, Math.max(0, (c.mid.y - yb) / span))), .25), t = (c.mid.y - yb) / span, out = new THREE.Vector3(c.mid.x / e0, (t - .35) * 1.2, c.mid.z / e0), far = Math.min(1, out.length()); out.normalize(); V.set(out.x * .7, .75, out.z * .7).normalize(); let cover = 0;
      for (const o of all) if (o !== c) { const dx = o.mid.x - c.mid.x, dy = o.mid.y - c.mid.y, dz = o.mid.z - c.mid.z, d = Math.hypot(dx, dy, dz) + .02, a = (dx * V.x + dy * V.y + dz * V.z) / d; if (a > .3 && d < 1.3) cover += (a - .3) * o.l * o.l / (.12 + d * d); }
      const light = Math.exp(-cover * (S.skirt ? .055 : .2)) * (.75 + .25 * far), b = pos.length / 3, seed = r(), n = out.multiplyScalar(.8).addScaledVector(c.Y, .5 / c.l); n.x += (r() - .5) * .5; n.z += (r() - .5) * .5; n.y += .3; n.normalize();
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = (u - .5) * 2; pos.push(c.p.x + c.X.x * q + c.Y.x * v, c.p.y + c.X.y * q + c.Y.y * v, c.p.z + c.X.z * q + c.Y.z * v); nor.push(n.x, n.y, n.z); uv.push(u * .5, .5 + v * .5); pick.push(seed * .999 - (rich ? 1 : 0)); shade.push(Math.min(1, light * (.8 + .3 * v))); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  };
  if (S.needles && !S.dense) {                         // whorls of boughs, each a spine with short drooping sprays on it
    pipe(stem, [up3(0, 0, 0), up3(0, H, 0)], (t) => (S.old ? .13 : .075) * (1 - t) + .01 * t, 7); const layers = S.old ? 15 : 27; if (S.old) for (let i = 0; i < 7; i++) { const a = r() * 6.283, y = H * (.16 + r() * .26), l = .15 + r() * .3; pipe(stem, [up3(0, y, 0), up3(Math.cos(a) * l, y - .05, Math.sin(a) * l)], (t) => .013 - .008 * t, 4); }
    for (let l = 0; l < layers; l++) {
      const t = (l + r() * .5) / layers, y = yb + t * span * .97, R = (S.old ? Math.pow(Math.sin(Math.PI * Math.min(1, .24 + t * .76)), .8) * (.6 + r() * .45) : Math.pow(1 - t, .72) * (.8 + r() * .28)) + .07, n = Math.max(3, Math.round(S.old ? 7 - t * 4 : 6.4 - t * 3)), o = l * 2.4 + r();
      for (let i = 0; i < n; i++) {
        const a = o + i / n * 6.283 + (r() - .5) * .6, L = R * (S.old ? .75 + r() * .35 : .62 + r() * .5), c = Math.cos(a), s = Math.sin(a), sag = .25 + r() * .3, m = L > .45 ? 3 : 2, high = S.old ? 0 : (r() - .5) * span / layers * 1.6;      // boughs don't stand in neat rings
        if (!S.old) for (const tilt of [0, 1.3]) {        // a larch drops its needles: what is left of each bough is a spray of twigs
          if (!tilt) bare.groups.push({ first: bare.pos.length / 3 });
          const b = bare.pos.length / 3, w = L * .4, cw = Math.cos(tilt) * w, up = Math.sin(tilt) * w; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { bare.pos.push(c * L * v * 1.05 - s * u * cw, (y - L * v * sag + high + u * up) / H, s * L * v * 1.05 + c * u * cw); bare.nor.push(c * .6, .7, s * .6); bare.uv.push(SPRAY[0] + (u * .5 + .5) * SPRAY[2], SPRAY[1] + v * SPRAY[2]); bare.shade.push(.6 + .4 * v); } bare.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
        }
        for (let j = 0; j < m; j++) { const f = (j + .35) / m, d = L * f, w = L * .55 * (1.25 - f * .55) + .1; card(c * d, y - d * sag + high, s * d, w, w * 1.15, Math.PI / 2 - a + Math.PI + (r() - .5) * 1.1, .75 + r() * .55, (r() - .5) * 1.5, [c * .75, .6, s * .75], (.42 + .58 * f) * (.7 + .3 * t), true); }
      }
    }
    for (let i = 0; i < 4; i++) card(0, H * .995, 0, .18, .5, i * 1.6, .25, 0, [Math.cos(i * 1.6), .5, Math.sin(i * 1.6)], .66, true);
  } else {
    if (S.dense) pipe(stem, [up3(0, 0, 0), up3(0, yb + span * .9, 0)], () => .042, 7); else { const b = branches(kind, S, rnd(seed * 311 + 7), WOODEN, SPRAY); trunk = b.wood; fine = b.fine; fine.scale(1, 1 / H, 1); foliage(b.tips); if (leafy > LEAFY && !S.most) foliage(b.tips, true); }
    for (let i = 0; S.dense && i < S.n; i++) {         // leaf clusters fill the crown, most of them near its surface
      const t = Math.pow((i + .5) / S.n, 1.25), a = i * 2.39996 + seed + (r() - .5) * .5, q = S.q * (.8 + r() * .4) * (1.1 - t * .7), out = Math.max(0, S.wide(t) - q * .55) * (i % 5 === 0 ? .25 : .78 + r() * .25), x = Math.cos(a) * out, z = Math.sin(a) * out, y = yb + q * .5 + t * (span - q * .95);
      for (let j = 0; j < 9; j++) {
        const u = r() * 2 - 1, b = r() * 6.283, h = Math.sqrt(1 - u * u), dx = Math.cos(b) * h, dz = Math.sin(b) * h, px = x + dx * q * .7, py = y + u * q * .7 * 1.5, pz = z + dz * q * .7, w = q * 1.6 * (.8 + r() * .4), e0 = Math.max(S.wide(t), .2), inn = Math.min(1, Math.hypot(px, pz) / e0), up = (py - yb) / span;
        V.set(px / e0 + dx * .5, (up - .4) * 1.3 + u * .5, pz / e0 + dz * .5); const L = V.length() || 1; card(px, py, pz, w, w * 1.3, r() * 6.283, .2 + r() * .5, (r() - .5) * .8, [V.x / L, V.y / L * .8 + .3, V.z / L], (.4 + .6 * Math.max(inn, up * up)) * (.72 + .28 * up) * (.9 + .2 * r()), false);
      }
    }
  }
  if (bare.idx.length) fine = shape(bare, true);
  for (let i = 1; i < pos.length; i += 3) pos[i] /= H; trunk ||= shape(stem); k.add(trunk, bark); const wood = k.build(); wood.scale(1, 1 / H, 1);
  wood.deleteAttribute('kit'); wood.setAttribute('turn', trunk.attributes.turn); wood.setAttribute('grain', trunk.attributes.grain);       // bark has one gloss all over, but it runs along each branch
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1)); g.setAttribute('pick', new THREE.Float32BufferAttribute(pick, 1)); g.setIndex(idx);
  return { leaf: g, wood, fine };
}

// One number carries what is special about a tree: its fraction is a seed, 2 stands for dark red leaves, and every 4 for the next
// kind of year (src/life/season.js). A seed near 0 runs early in the season, near 1 late.
// The picture of a tree takes 16 bytes instead of 28. Places and heights go in steps of 4 cm from the middle of their group, where the mesh lies: far less than a dot
// on the screen, as a picture is never nearer than the models reach. Widths go in steps of 5 mm; then the shape, with 16 more for each kind and colour; then what makes one tree different from the next.
const FINE = .04, ACROSS = .005, UNPACK = `vec4 at = vec4(at_.xyz * uTreeStep + modelMatrix[3].xyz, at_.w * uTreeStep); vec3 dim = vec3(dim_.x * ${ACROSS}, mod(dim_.y, 16.), dim_.z / 65535. + floor(dim_.y / 16.) * 2.);`;
const YEAR = `uniform sampler2D uSeason; float seed_(float s){ return fract(s); }
vec4 season(float s, int row){ int k = int((s + .005) / 4.); return mix(texelFetch(uSeason, ivec2(k, row), 0), texelFetch(uSeason, ivec2(k, row + ${ROWS}), 0), fract(s)); }`;
// Buds, catkins and small flowers on bare twigs. q: place on the picture of a spray, much: how thickly they sit. Small ones melt into a
// tone before they are finer than a dot of the screen, so that nothing sparkles.
const BUDS = `float buds(vec2 q, float much){ q *= 26.; vec2 c = floor(q), o = fract(sin(vec2(dot(c, vec2(12.99, 78.23)), dot(c, vec2(39.35, 11.14)))) * 4375.85), w = fwidth(q); float r = .30 + .16 * o.x, d = length(q - c - .3 - .4 * o), e = max(max(w.x, w.y), .04), on = step(fract(o.x * 7.7 + o.y * 3.1), much);
  return mix(on * smoothstep(r + e * .5, r - e * .5, d), much * .42, smoothstep(.45, 1., e)); }`;
const leafPars = 'varying float vShade, vSeed, vFill, vHue; varying vec4 vTurn; varying vec3 vPetal;';
// What a card shows today: blossom, leaves or nothing, and how many of the leaves on its picture (fill_). Every spray of a crown opens and
// thins out at about the same time, some a little ahead of others. 1 and up: a spray of needles, which already sits on the right
const CARD = `vec4 bl_ = season(sd_, 1); float lf_ = season(sd_, 2).x, pk_ = fract(pick), p2_ = fract(pk_ * 31.7 + .13), petals_ = bl_.w - pk_, fill_ = pick < 1. ? clamp(lf_ * 1.5 - .5 * p2_, 0., 1.) : step(p2_, lf_) * step(.08, lf_);
if (petals_ > 0.) { vMapUv.y -= .5; fill_ = max(smoothstep(0., .3, petals_), smoothstep(.8, 1., bl_.w)) * (1. - season(sd_, 2).w); } if (fill_ < .01) transformed = vec3(0.);`;
// up to which order of the picture its leaves are there
const THERE = 'mix(1.02, .34, vFill)';
// The choice belongs to a spray, never to a place on the screen. With four samples
// a spray can soften as it arrives. With one, the whole spray comes at its own turn.
// Wood always changes whole. In both passes the picture keeps the exact tie.
const DOT = `float treeDot(float f, float turn, float span) {
  if (span <= 0.) return f > turn ? 1. : 0.;
  return clamp(.5 + (f - turn) / span, 0., 1.);
}`;
const STEM_AT = .35, BOLE = .16;
// A half-strength picture under a half-covered spray still lets a quarter of the sky
// through. Add cover on both sides, less on bare boughs until the trunk changes.
// Only the conifers close up on their own when seen from above.
const EXTRA = `float treeExtra(float f, float con, float leaf, float up) {
  float bare = .3 * min(1., f / ${STEM_AT});
  float gain = mix(mix(bare, .4, leaf), .6 * (1. - smoothstep(.69, 1., up)), con);
  return f * (1. - f) * gain;
}`;
// Depth and Ultra use the original distance. Only the sprays get the extra cover.
const INCOMING = `float take_ = vFade;
#ifdef USE_INSTANCING
if (vFade > 0. && vFade < 1.) {
  float up_ = 0.;
  if (pick >= 1.) {
    vec3 eye_ = cameraPosition - tone.yzw - vec3(0., instanceMatrix[1].y * ${FRAME / 2 - BELOW}, 0.);
    up_ = max(0., eye_.y) / max(.01, length(eye_));
  }
  take_ += treeExtra(vFade, step(1., pick), lf_, up_);
}
#endif
`;
// Both forms decide once per corner. In motion x narrows the change about the middle of the
// prepared band. As we stop, y goes to zero and the nearer end wins, including at exactly halfway.
// Keep that choice at the old eye while setting off again, even if we cross the middle meanwhile.
const CHANGE = `uniform float uTreeNear, uTreeBand; uniform vec2 uTreeMove; uniform vec4 uTreeRest, uTreeShift;
float treeShare(float f, vec3 root) {
  if (f <= 0. || f >= 1.) return f;
  // Adding the tile origin can round the last digit differently. Both forms must
  // agree on the very frame on which the trunk changes.
  vec3 foot = floor(root * ${1 / FINE}. + .5) * ${FINE};
  float inside = uTreeNear + uTreeShift.w - distance(foot, cameraPosition + uTreeShift.xyz);
  float moving = clamp((inside / uTreeBand - .5) * uTreeMove.x + .5, 0., 1.);
  if (uTreeMove.y >= 1.) return moving;
  float still = uTreeRest.w > 0. ? step(distance(foot, uTreeRest.xyz), uTreeRest.w) : step(distance(foot, cameraPosition), uTreeNear - .5 * uTreeBand);
  return mix(still, moving, uTreeMove.y);
}`;
const MODEL = `
#ifdef USE_INSTANCING
vFade = treeShare((uTreeNear - distance(cameraPosition, tone.yzw)) / uTreeBand, tone.yzw); if (vFade <= 0.) transformed = vec3(0.);
#else
vFade = 1.;
#endif
`;
// While the two surfaces share a crown, the nearer one would shade the other. Start the model
// at the depth of its picture, keeping a little relief so leaves stay in order. Only move depth:
// along a ray, the change in clip z is the projection's constant times the ratio of the distances
// to the leaf and the plane, less one. The picture faces the eye and sits .18 of its half width
// towards it, about .27 crown radii. Leave space when the eye itself is among the boughs.
const RELIEF = `
#ifdef USE_INSTANCING
if (vFade > 0. && vFade < 1. && projectionMatrix[2][3] < 0.) {
  float radius = length(instanceMatrix[0].xyz);
  vec3 toEye = cameraPosition - tone.yzw - vec3(0., instanceMatrix[1].y * ${FRAME / 2 - BELOW}, 0.);
  toEye.y = max(0., toEye.y);
  float away = length(toEye), plane = max(1., away - .27 * radius);
  float flat_ = .99 * smoothstep(1., 2., plane / max(radius, 1.)) * (1. - smoothstep(.65, 1., vFade));
  gl_Position.z += projectionMatrix[3][2] * (dot(cameraPosition - vW, toEye) / max(1., away * plane) - 1.) * flat_;
}
#endif
`;
// Only the exposed trunk changes in one step. Keep the wood in the crown
// with the sprays, including the twigs directly above the trunk in winter.
const WOOD = `if (vFade < 1. && treeDot(vFade, vBranch, 0.) == 0.) discard;`;
const TAKE = `float fade_ = 1.;
          if (vFade != 0.) {
            float stem_ = step(vUp, base_) * step(abs(vSide) * vTall, 1.6 * ${BOLE} * wide_) * step(.02, max(trunk_, solid_ * (1. - full_)));
            fade_ = stem_ > .5 ? 1. - treeDot(-vFade, 0., 0.) : 1. - abs(vFade);
            if (fade_ == 0.) discard;
          }`;

// Soft edges: each pixel is covered in quarters, by how much of it the leaves fill. a: that share; a little noise hides the steps, and stays out of the inside of a leaf, where it drew a pattern of dots.
const SOFT = (a) => `if (${a} < .02) discard; diffuseColor.a = clamp(${a} * 1.12 + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .22, 0., 1.); if (diffuseColor.a < .1) discard;`;
// bark is grey on one tree and brown on the next
const BARK = 'vec3 barkTone(float s){ s = fract(fract(s) * 5.3); return mix(vec3(1.02, .98, .92), vec3(.78, .80, .82), smoothstep(.2, .8, s)) * (.85 + .4 * fract(s * 9.1)); }';
// The same bark on the model of a tree and on its picture further off. Furrows are dark, and the damp side to the north has moss on it.
// col: the wood below, bk: the bark at this spot, damp: the bark at BARK_MOSS, n: the way its face looks, far: how far off it is
const BARKED = `vec3 barked(vec3 col, vec3 bk, float damp, float s, vec3 n, float far){
  float deep = dot(bk, vec3(.4)); return mix(col * barkTone(s) * mix(vec3(deep), bk, .12) * mix(6.9, 52. * deep, .2 * (1. - smoothstep(10., 40., far))), vec3(.052, .068, .020) * (.6 + deep * 5.), smoothstep(.0, .9, -n.z) * smoothstep(.10, .17, damp) * .5);
}`, BARK_AT = 'vec3(at_, 14.)', BARK_MOSS = 'vec3(at_ * .23 + .4, 14.)', LAID = [.62, .55];      // LAID: pictures of bark to a metre around the branch and along it
// No two trees are quite as light as each other, and in fall no two of a kind have quite the same colour. Young green leaves stay as they are, or some would look like fall.
// Dark red leaves get a colour of their own: green ones with a red tint would be brown, and a brown tree looks dead.
const TONE = `vec3 leafTone(vec3 c, float s, float con, vec4 turn){
  float red = step(1.5, mod(s, 4.)); s = fract(s); vec3 t = mix(vec3(.70, .97, .74), vec3(1.33, 1.12, .78), s); c = mix(c, vec3(.84, .26, .315) * dot(c, vec3(.35, .55, .1)) * mix(.75, 1.05, fract(s * 5.1)), red * (1. - con)); t = mix(t, vec3(1.), red); c *= mix(t, mix(vec3(.80, .74, .54), vec3(1.40, 1.12, .62), s * s * .7 + s * .3), con) * mix(mix(.74, 1.26, fract(s * 17.3)), 1., red);
  return mix(c, turn.rgb * mix(vec3(1.), mix(vec3(.9, .7, .7), vec3(1.12, 1.5, 1.2), fract(s * 7.7)), smoothstep(.95, .7, turn.g / max(turn.r, .01))) * (dot(c, vec3(.35, .55, .1)) + .012) * 7., turn.a * (1. - red * (turn.g > turn.r ? 1. : .6))); }`;

// Thin leaves let light through: they shine when you look towards the sun, and the side of a crown that lies in its own shade is a
// warm green, not black. Petals are thinner still and let all colours through. thick: how much light gets to the leaves here
const GLOW = (thick, from, needles, bloom) => `emi = diffuseColor.rgb * uSunCol * mix(vec3(1., .92, .5), vec3(.94, .95, 1.), ${bloom}) * (pow(max(dot(normalize(vW - cameraPosition), uSun), 0.), 3.) * .09 + (.5 - .5 * dot(N, uSun)) * mix(.15, .34, ${bloom})) * ${thick} * (1. - .7 * ${needles}) * ${from};`;

// How much light from the sky reaches a crown. Leaves catch it from all sides and hand it on to each other, so a tree in the shade of a tower is dark green, never black.
const CROWN = (p) => `(.15 + .85 * wallOpen(${p}))`, VEILED = '(1. - .58 * veiled())';

// Dark red leaves show every bit of light that is not their own colour: the grey sky mirrored in them and too much sun make them pink, like blossom. Not for petals and bark.
const DARK = (leaves) => `float red_ = step(1.5, mod(vSeed, 4.)) * (1. - con) * ${leaves}; sunny *= 1. - .5 * red_; occS *= 1. - .7 * red_; gloss *= 1. - .7 * red_;`;

// What the corners of a far tree's picture hand on to its dots: the same numbers for the whole tree, or nearly. Some phones can hand on 60 of them at most, and these are 42 with the four of the shadow map.
// The height on the picture already travels in its texture coordinates. That leaves room for the share of the model.
const CARDS = `varying float vSide, vTall, vSeed, vKind, vFar, vWide; varying vec2 vNow; varying vec3 vTo, vPetal; varying vec4 vTurn; uniform vec4 uKind[${3 * VARIANTS.length}]; flat varying float vFade; ${LIT}`;      // vKind: twice its kind, and one more if its picture is turned around. vFar: how far away it is
const HIGH_CARDS = `varying float vSide, vUp, vTall, vSeed, vKind, vFar, vWide; varying vec2 vNow; varying vec3 vTo, vPetal; varying vec4 vTurn; uniform vec4 uKind[${3 * VARIANTS.length}]; uniform float uTreeNear; ${LIT}`;

// The trunk on the picture of a tree, lit and coloured like the model's. Its normals say which way round the bark runs: seen from another side another part of it shows, the same as on the model
const TRUNK = `vec3 round_ = normalize(rt_ * ln.x + vec3(0., ln.y, 0.) + vTo * sqrt(max(.02, 1. - dot(ln.xy, ln.xy)))); float turn_ = fract((atan(-round_.z, round_.x) / 6.28319 - fract(vSeed)) + .5) - .5; at_ = vec2(abs(turn_) * 6.28319 * wide_ * uKind[line_ + 2].x, vUp * wide_ * uKind[line_ + 2].y + fract(vSeed) * 7.);
      vec2 ax_ = dFdx(at_), ay_ = dFdy(at_); if (trunk_ > .01) {
        float past_ = max(base_ - vUp, 0.) * vTall * length(uSun.xz) / max(uSun.y, .05) / wide_, thin_ = max(more_.z, old_ * .4), own_ = 1. - mix(.26, .68, full_) * (1. - .45 * thin_) * (1. - smoothstep(.45, 1., past_));      // its own crown shades it, unless a low sun shines in below. Under clouds the light comes from above. Narrow crowns shade less
        diffuseColor.rgb = mix(diffuseColor.rgb, barked(mix(mix(${rgb(BARKS[0])}, ${rgb(BARKS[1])}, airy_), ${rgb(BARKS[2])}, con), textureGrad(uSurf, ${BARK_AT}, ax_, ay_).rgb, textureGrad(uSurf, ${BARK_MOSS}, ax_ * .23, ay_ * .23).g, vSeed, round_, distance(vW, cameraPosition)), trunk_);
        N = fN = normalize(mix(fN, round_, trunk_)); sunny = mix(sunny, own_, trunk_); occ = mix(occ, ${CROWN('vW + N * 3. + vec3(0., 3., 0.)')} * mix(.95, 1.2 - .25 * con, smoothstep(base_, base_ + .1, vUp)) * (1. - mix(.2, .42 + .08 * con, full_) * (1. - .5 * thin_) * veiled()), trunk_); bounce_ = mix(bounce_, .5, trunk_); occS = mix(occS, .3, trunk_); gloss = mix(gloss, 1., trunk_); rough_ = mix(rough_, .95, trunk_);
      }`;

export class Trees {
  // wide: dots across the picture of a tree further off. It stands in from 33 m on, where a phone gives a tall tree less than 300 dots of height. fine: finish.js draws the picture, with four samples to a dot
  constructor(renderer, scene, wide = 256, fine = false) {
    this.wide = wide; this.at = [1e9, 1e9]; this.version = -1; this.reach = 1; this.back = this.hold = 0; this.map = leafTexture();
    this.season = new THREE.DataTexture(table(196), KINDS.length, ROWS * 2, THREE.RGBAFormat, THREE.FloatType); this.season.needsUpdate = true; const year = { uSeason: { value: this.season } };
    const models = VARIANTS.map(([k, s]) => model(k, s));
    // the whole tree leans with the wind, its clusters of leaves shiver on their own. An instance is turned and stretched, so the way it is pushed is turned back into its own measure.
    const sway = `float sw_ = position.y * position.y; vec3 ip_ = vec3(0.); float sd_ = .5;
#ifdef USE_INSTANCING
ip_ = instanceMatrix[3].xyz; TONE_ vec2 push_ = lean(ip_.xz, length(instanceMatrix[1].xyz)) * sw_, own_ = position.xz * 7. + position.y * 11.; push_ += vec2(sin(uTime * 5.3 + own_.x + ip_.x), cos(uTime * 4.1 + own_.y + ip_.z)) * .05 * sw_ * uWind.z / 9. * (.35 + gust(ip_.xz));
transformed.x += dot(push_, instanceMatrix[0].xz) / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz); transformed.z += dot(push_, instanceMatrix[2].xz) / dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz);
#endif
`;
    const uni = `uniform float uTime, uRain;\n${GUST}\n`;
    // The lighter start on a phone has just one sample to a dot: there a dot has a leaf or it has none.
    const gl = renderer.getContext(), soft = fine || gl.getParameter(gl.SAMPLES) > 1; this.reachU = { value: NEAR }; this.counts = fine && APPLE;      // counts: whether the samples of far trees are counted instead of blending them, see core/cover.js
    this.high = this.wantHigh = false;
    const edge = { uTreeNear: this.reachU, uTreeBand: this.band, uTreeMove: this.motion, uTreeRest: this.rest, uTreeShift: this.shift };
    // High blends whole layers in two stages of 7 m each. Reuse the materials when changing
    // level so every tile and both sets of models switch together. Both programs need the same
    // uniform table when Three reuses a cached program.
    this.forms = [];
    const tree = (mat, form, count = false) => {
      const set = (high) => {
        const h = form(high);
        if (high) h.key += ' high';
        patch(mat, h);
        if (count) counted(mat);
        mat.needsUpdate = true;
      };
      this.forms.push(set); set(false); return mat;
    };
    const blend = `vFade = 1. - smoothstep(uTreeNear - ${SWAP * .5}., uTreeNear, distance(cameraPosition, ip_));${soft ? '' : ' if (vFade < .02 + .97 * fract(pk_ * 57.3 + .37)) transformed = vec3(0.);'}`;
    // Give each spray a different start from its own pick, independent of the order of
    // blossom. The 25 turns spread even the earliest tenth of the blossom over the change.
    // All four corners agree, so a spray that has yet to open costs no shading.
    // Keep the soft interval centred on the turn of each spray and inside the change.
    const spread = soft ? '.8 * min(vFade, 1. - vFade)' : '0.';
    const leaves = `${MODEL} if (pick < 0. && (vFade - 1.) * uTreeBand < 35. * vHue) transformed = vec3(0.);
    ${INCOMING}vPick = fract(fract(pick) * 25. + fract(sd_)); if (take_${soft ? ' * 1.4' : ''} <= vPick) transformed = vec3(0.);`;
    const spray = `float spray_ = treeDot(vFade, vPick, ${spread}); ${soft ?
      `diffuseColor.a = min(1., edge_ * 1.12) * spray_; if (diffuseColor.a < .1) discard; ${CLOSE}` :
      'if (edge_ < .5 || spray_ == 0.) discard; diffuseColor.a = 1.;'}`;
    const leafMat = this.leafMat = tree(new THREE.MeshStandardMaterial({ map: this.map, alphaTest: .42, alphaToCoverage: soft, side: THREE.DoubleSide, roughness: .8 }), (high) => ({
      key: 'leaf', vEnd: high ? '' : (fine ? RELIEF : '') + 'vFade = take_;', uniforms: { ...year, ...edge }, shadowAt: 'vW + vec3(0., 6., 0.)',
      vPars: `${uni}${high ? 'uniform float uTreeNear; varying float vFade;' : `${CHANGE} ${EXTRA} flat varying float vFade; flat varying float vPick;`} ${YEAR}\nattribute float shade, pick;\n#ifdef USE_INSTANCING\nattribute vec4 tone;\n#endif\n${leafPars}`,
      vMain: `${sway.replace('TONE_', 'sd_ = tone.x;')}\nvShade = shade; vSeed = sd_; vTurn = season(sd_, 0); ${CARD} vPetal = petals_ > 0. ? bl_.rgb : season(sd_, 4).rgb; vFill = fill_; vHue = fract(p2_ * 7.3); vTurn.a = clamp(vTurn.a * 1.5 - .5 * mix(vHue, 1. - shade, .5), 0., 1.); ${high ? blend : leaves}`,
      fPars: (high ? 'varying float vFade;' : DOT + 'flat varying float vFade; flat varying float vPick;') + leafPars + TONE,
      fColor: `float up_ = step(.5, vMapUv.y), con = step(.5, vMapUv.x); diffuseColor.rgb = up_ > .5 ? leafTone(diffuseColor.rgb * vPetal, vSeed, con, vTurn) * mix(1., .82 + .36 * vHue, 1. - con) : diffuseColor.rgb * vPetal; diffuseColor.rgb *= mix(mix(.82, .5, up_), 1.05, vShade) * (1. - .2 * con); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.35, .5, .15))) * vec3(1., 1., .8), .4 * uNight) * mix(1., 1.05, uNight); rough_ = mix(.78, .5, uWet); gloss = .3 * (1. - con); occ = mix(mix(1.2, .7, up_), 2., vShade) * mix(1., 1.6, con) * ${CROWN('vW + vec3(0., 4., 0.)')} * ${VEILED}; bounce_ = mix(.4, .9, vShade); occS = occ * mix(.28, .12, con); ${DARK('up_')} ${GLOW('mix(.4, 1., vShade) * (1. - .5 * red_)', 'cityShadow(vW + vec3(0., 7., 0.))', 'con', '(1. - up_)')}`,
      fNormal: 'normal = normalize((viewMatrix * vec4(normalize(vWN), 0.)).xyz); normal = normalize(normal + normalize(vViewPosition) * .35);',
      after: (q) => { q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat con_ = step(.5, vMapUv.x);'); q.fragmentShader = q.fragmentShader.replace('#include <alphatest_fragment>', `float there_ = con_ > .5 ? alphaTest : ${THERE}; float edge_ = smoothstep(there_ - .08, there_ + max(fwidth(diffuseColor.a), .08), diffuseColor.a);
          // further off a leaf is smaller than a dot of the picture: then the spray covers its share of each dot
          vec2 dx_ = dFdx(vMapUv), dy_ = dFdy(vMapUv), px_ = (abs(dx_) + abs(dy_)) * 1024.; edge_ = mix(edge_, min(1., diffuseColor.a * (con_ > .5 ? 1.6 : 2.2 * vFill)), smoothstep(6., 20., max(px_.x, px_.y)));
          // a spray seen from its edge is a flat picture squeezed into long streaks: it makes room for the others
          if (con_ < .5) edge_ *= smoothstep(.09, .19, abs(dx_.x * dy_.y - dx_.y * dy_.x) / (dot(dx_, dx_) + dot(dy_, dy_))); ${!high ? spray : soft ? `${SOFT('edge_ * vFade')} ${CLOSE}` : 'if (edge_ < .5) discard; diffuseColor.a = 1.;'}`); },
    }));
    // Bark lies along the branch it grows on, so it is laid out by the angle around the branch and the way along it. Both halves of a branch mirror
    // each other, which leaves no seam anywhere. The relief is the one worked out for the picture of the bark: taken from its brightness, dot by dot, it broke into squares.
    const woodMat = tree(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), (high) => ({
      key: 'wood', vEnd: fine && !high ? RELIEF : '', uniforms: edge, shadowAt: 'vW + vec3(0., 9., 0.)',
      vPars: `${uni}${high ? 'uniform float uTreeNear;' : CHANGE + ' attribute float turn;'} attribute vec4 grain;\n#ifdef USE_INSTANCING\nattribute vec4 tone;\n#endif\n${high ? 'varying float vSeed;' : 'varying float vSeed; flat varying float vBranch; flat varying float vFade;'} varying vec4 vGrain;`,
      vMain: `${sway.replace('TONE_', 'sd_ = tone.x;')} vSeed = sd_; vGrain = grain;${high ? '' : ` vBranch = turn == 0. ? ${STEM_AT} : turn; ${MODEL}`}
#ifdef USE_INSTANCING
vGrain.zw *= length(instanceMatrix[0].xyz);${high ? ' if (distance(cameraPosition, ip_) > uTreeNear) transformed = vec3(0.);      // from here on the picture of the tree shows its trunk, never both' : ''}
#endif
`,
      fPars: `${high ? 'varying float vSeed;' : `${DOT} varying float vSeed; flat varying float vBranch; flat varying float vFade;`} varying vec4 vGrain; ${BARK} ${BARKED}`,
      fColor: `float far_ = distance(vW, cameraPosition); vec2 at_ = vec2(abs(atan(vGrain.y, vGrain.x)) * vGrain.w * ${LAID[0]}, vGrain.z * ${LAID[1]} + vSeed * 7.); diffuseColor.rgb = barked(diffuseColor.rgb, texture(uSurf, ${BARK_AT}).rgb, texture(uSurf, ${BARK_MOSS}).g, vSeed, N, far_); occ = ${CROWN('vW + N * 3. + vec3(0., 3., 0.)')} * .95; bounce_ = .5; occS = .3;`,
      fNormal: `if (far_ < 30.) { vec3 sx_ = dFdx(vW), sy_ = dFdy(vW), r1_ = cross(sy_, N), r2_ = cross(N, sx_), way_ = (dFdx(vGrain.z) * r1_ + dFdy(vGrain.z) * r2_) * sign(dot(sx_, r1_)); way_ *= inversesqrt(max(dot(way_, way_), 1e-20)); vec2 cut_ = (texture(uSurfN, vec3(at_, 14.)).xy * 2. - 1.) * (.55 - .55 * smoothstep(8., 30., far_)); normal = normalize((viewMatrix * vec4(N + cross(way_, N) * cut_.x * sign(vGrain.y) + way_ * cut_.y, 0.)).xyz); }${high ? '' : ' ' + WOOD}` }));
    // Branches and twigs show where leaves are missing. Most are thinner than a pixel, so they are blended with what stands behind them: any test for "there or not" turns them into grains.
    // Let neighbouring boughs come through at different rates, keeping both ends fixed.
    const fineMat = tree(new THREE.MeshStandardMaterial({ map: this.map, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, roughness: .9 }), (high) => ({
      key: 'twigs', vEnd: high ? '' : (fine ? RELIEF : '') + `if (vFade > 0. && vFade < 1.) {
        vFade += treeExtra(vFade, 0., 0., 0.);
        vFade += (.5 - turn) * min(vFade, 1. - vFade);
      }`, uniforms: { ...year, ...edge }, shadowAt: 'vW + vec3(0., 8., 0.)',
      vPars: `${uni}${high ? 'uniform float uTreeNear; varying float vFade,' : `${CHANGE} ${EXTRA} attribute float turn; flat varying float vFade; varying float`} vShade, vSeed; attribute float shade;\n#ifdef USE_INSTANCING\nattribute vec4 tone;\n#endif`,
      vMain: `${sway.replace('TONE_', 'sd_ = tone.x;')} vShade = shade; vSeed = sd_; ${high ? `vFade = 1. - smoothstep(uTreeNear - ${SWAP}., uTreeNear - ${SWAP * .5}., distance(cameraPosition, ip_));` : MODEL}`,
      fPars: `${high ? 'varying float vFade,' : `${DOT} flat varying float vFade; varying float`} vShade, vSeed; ${YEAR} ${BARK} ${BUDS}`,
      fColor: `diffuseColor.a = min(1., diffuseColor.a * 1.25); diffuseColor.rgb *= barkTone(vSeed) * 1.25; vec4 bud_ = season(vSeed, 3);
      if (bud_.a > .01) { vec2 q_ = (vMapUv - vec2(${SPRAY[0]}, ${SPRAY[1]})) / ${SPRAY[2]}; float near_ = smoothstep(.03, .3, textureLod(map, vMapUv, 3.5).a) * step(.01, q_.x) * step(q_.x, .99) * step(.01, q_.y), b_ = near_ * buds(q_ + fract(vSeed * 7.), bud_.a * .8), a_ = b_ + diffuseColor.a * (1. - b_); diffuseColor.rgb = mix(diffuseColor.rgb, bud_.rgb * mix(.75, 1.2, fract(vSeed * 13.)), b_ / max(a_, .01)); diffuseColor.a = a_; }
      diffuseColor.a *= ${high ? 'vFade' : 'treeDot(vFade, .5, 1.)'}; if (diffuseColor.a < .01) discard; occ = mix(.7, 1., vShade) * ${CROWN('vW')}; occS = .2; gloss = .3;`,
      fNormal: 'normal = normalize((viewMatrix * vec4(normalize(vWN), 0.)).xyz); normal = normalize(normal + normalize(vViewPosition) * .4);',
    }));
    this.near = models.map((m) => [new Pool(scene, m.leaf, leafMat, 260, { covers: true }), new Pool(scene, m.wood, woodMat, 260, { stays: true }), ...(m.fine ? [new Pool(scene, m.fine, fineMat, 260)] : [])]);
    // the shadow follows the season too
    const dark = new THREE.MeshDepthMaterial({ map: this.map, alphaTest: .42, side: THREE.DoubleSide }); dark.customProgramCacheKey = () => 'leafshade';
    dark.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFill;').replace('#include <alphatest_fragment>', `if (diffuseColor.a < (vMapUv.x > .5 ? alphaTest : ${THERE})) discard;`); Object.assign(q.uniforms, year, { uTime: U.uTime, uWind: U.uWind }); q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime;\n${GUST}\n${YEAR}\nattribute float pick; attribute vec4 tone; varying float vFill;`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${sway.replace('TONE_', 'sd_ = tone.x;')} ${CARD} vFill = fill_;`); }; const thin = new THREE.MeshDepthMaterial({ map: this.map, side: THREE.DoubleSide }); thin.customProgramCacheKey = () => 'twigshade';
    thin.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <alphatest_fragment>', 'if (diffuseColor.a < .4) discard;');      // said here, because three.js gives a shadow the alphaTest of the material that is seen, and twigs are blended
      Object.assign(q.uniforms, { uTime: U.uTime, uWind: U.uWind }); q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime;\n${GUST}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${sway.replace('TONE_', '')}`); };
    for (const [l, , f] of this.near) { l.m.customDepthMaterial = dark; if (f) { f.m.customDepthMaterial = thin; f.m.renderOrder = AFTER + .9; } }
    this.bake(renderer, models);
    // one card per tree, turned to the viewer in the vertex shader
    this.card = new THREE.BufferGeometry(); this.card.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0], 3)); this.card.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); this.card.setIndex([0, 1, 2, 0, 2, 3]);      // which of its corners
    // `cover` has already written down how far away its closed dots are. The faint ones must not do so too: two groups that meet have no right order, and a faint edge would leave a black hole.
    const picture = { ...year, uTreeN: { value: this.atlasN }, ...edge, uTreeStep: { value: FINE }, uCut: { value: CUT.flat().map((p) => new THREE.Vector2(...p)) }, uKind: { value: ALIKE() }, uToSun: U.uSun };
    this.farMat = tree(new THREE.MeshStandardMaterial({ map: this.atlas, transparent: true, depthWrite: false, roughness: .85 }), (high) => ({
      key: 'treecard', uniforms: picture, vBegin: true, light: PLAIN('(trunk_ > .01 ? mix(vLit.z, cityShadow(vW + vec3(0., 9., 0.)), trunk_) : vLit.z)', '.25 * (1. - trunk_)'),
      vPars: `attribute vec4 at_, dim_; uniform float uTreeStep; ${high ? HIGH_CARDS : CHANGE + EXTRA + CARDS} ${GUST}\n${YEAR} uniform vec2 uCut[${4 * CUT.length}];`,
      // the card faces the viewer from above as well, as tall as the tree looks from there. Seen from below it stands upright, or a tall tree close by would lift its foot off the ground; clusters lie behind each other, so half of them fill more than half the crown
      vMain: `${UNPACK} int i_ = int(dim.y + .5); vec4 is_ = uKind[i_ * 3]; vTall = at.w; vSeed = dim.z; vWide = dim.x; vec3 mid_ = at.xyz + vec3(0., at.w * ${(FRAME / 2 - BELOW).toFixed(3)}, 0.), to_ = cameraPosition - mid_; to_.y = max(to_.y, 0.); float dn_ = length(to_); to_ /= max(dn_, .01); vec3 rt_ = normalize(vec3(to_.z, 0., -to_.x) + vec3(1e-5, 0., 0.)), ut_ = cross(to_, rt_); vTo = to_;
        dn_ = distance(cameraPosition, at.xyz); vFar = dn_; ${high ? `float show_ = step(uTreeNear - ${SWAP}., dn_), tall_ = at.w * length(vec2(length(to_.xz), to_.y * min(1., (is_.y > .5 ? 3. : 1.5) * dim.x / at.w)));` : `vFade = treeShare((uTreeNear - dn_) / uTreeBand, at.xyz); float show_ = 1. - step(1., vFade), flat_ = at.w * length(to_.xz), depth_ = min(at.w, (is_.y > .5 ? 3. : 1.5) * dim.x);
        // Turn the crown about its own centre. Looking straight down, the stem is below that centre even on a tree with all its boughs low down.
        vec2 crownSize_ = uKind[i_ * 3 + 2].zw; float steep_ = smoothstep(.5, 1., to_.y), tall_ = length(vec2(flat_, to_.y * mix(depth_, dim.x * crownSize_.x, steep_)));
        mid_ += ut_ * (flat_ - tall_) * crownSize_.y * steep_;
        // The magnitude is how much of the crown has gone. A minus means the model has the trunk.
        float lf_ = season(vSeed, 2).x; vFade = clamp(vFade, 0., 1.);
        if (vFade > 0.) {
          float gone_ = vFade - treeExtra(vFade, is_.x, lf_, to_.y);
          vFade = vFade > ${STEM_AT} ? -gone_ : gone_;
        }`}
        // Its corner, and how far that has to move so that both its sides lie a dot and a half further out: at that size a dot takes in what lies around it. A tree the other way round has its corners in the other order
        float flip_ = step(.5, fract(vSeed * 17.3)); int c_ = int(position.x + .5), all_ = i_ * 4; if (flip_ > .5) c_ = 3 - c_; vKind = float(i_ * 2) + flip_; vec2 size_ = vec2(2. * dim.x, ${FRAME} * tall_), cut_ = uCut[all_ + c_], in_ = normalize((cut_ - uCut[all_ + (c_ + 3) % 4]) * size_), on_ = normalize((uCut[all_ + (c_ + 1) % 4] - cut_) * size_), a_ = vec2(in_.y, -in_.x), b_ = vec2(on_.y, -on_.x);
        cut_ = clamp(cut_ + (a_ + b_) / (1. + dot(a_, b_)) * dn_ * ${OUT} / projectionMatrix[1][1] / size_, 0., 1.);${high ? ` vUp = cut_.y * ${FRAME} - ${BELOW};` : ''}
        transformed = mid_ + (rt_ * (cut_.x * 2. - 1.) * (1. - 2. * flip_) * dim.x + ut_ * (cut_.y - .5) * size_.y + to_ * dim.x * .18) * show_; transformed.xz += lean(at.xz, at.w) * cut_.y * cut_.y * show_; objectNormal = to_;
        vMapUv = vec2((float(i_) + cut_.x) / ${VARIANTS.length}., cut_.y); vTurn = season(vSeed, 0); vec4 bl_ = season(vSeed, 1); vPetal = bl_.w > .005 ? bl_.rgb : season(vSeed, 4).rgb; vNow = (1. - pow(1. - vec2(${high ? 'season(vSeed, 2).x' : 'lf_'}, bl_.w), vec2(mix(1.18, .65, is_.x), 1.6))) * vec2(1., .9 * (1. - season(vSeed, 2).w)); transformed -= modelMatrix[3].xyz;`,
      vEnd: `if (show_ > 0.) { vSide = dot(vW - at.xyz, rt_) / vTall * 1.6; float open_ = ${CROWN('at.xyz + vec3(0., vTall * .6 + 4., 0.)')}; ${ONCE('at.xyz + vec3(0., vTall * 1.05, 0.)')} }`,
      fPars: (high ? HIGH_CARDS : DOT + CARDS) + 'uniform sampler2D uTreeN; float trunk_ = 0.;' + YEAR + TONE + BARK + BARKED,
      // The pictures hold colour times cover, so that every size of them has the right average. Leaves, bare branches and blossom lie above each other;
      // the second picture says when each cluster of leaves turns, as on the model close by. Far off, where a cluster is smaller than a pixel, the three are mixed.
      // Conifers have no blossom: their third picture is the tree from above, where its whorls close the gaps between them.
      after: (q) => {
        // A crown is round, and the part of it that the sun reaches lies towards the sun and the viewer. Asked on the flat picture, through the middle of the tree, a forest lay deep in its own shade
        // High samples towards the sun. On the other levels, when clouds cover the sun, look
        // straight up so the sample stays in the crown instead of a gap between trees.
        if (high) q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uToSun;');
        q.vertexShader = q.vertexShader.replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
          #if defined(USE_SHADOWMAP) && NUM_SUN_LIGHT_SHADOWS > 0
          vSunShadowWorldPosition.xyz += (${high ? 'uToSun * mix(1.1, 1.9, is_.x) * step(.02, uToSun.y)' : 'uSun * mix(1.1, 1.9, is_.x) * step(.02, uSun.y) * (1. - veiled())'} + to_ * .2) * dim.x;
          #endif`);
        const S = this.counts ? ', soft_' : '';
        const keep = this.counts ? '' : high ? 'if (pic_.a * fade_ < .03) discard;' : 'if (pic_.a < .03) discard;';
        const fade = high ? ` * mix(fade_, smoothstep(uTreeNear - ${SWAP * .4}, uTreeNear, vFar), trunk_)` : ' * fade_';
        q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', `vec2 at_ = vec2(vMapUv.x, vMapUv.y / 3.); ${this.counts ? `float soft_ = ${CALM} * smoothstep(${THIN}, vFar);` : ''} vec4 tn = texture(uTreeN, vMapUv${S}), pic_ = vec4(0.); float ${high ? 'solid_ = 0.; float' : `vUp = vMapUv.y * ${FRAME} - ${BELOW}, solid_ = 0.,`} trunk_ = 0.;
          int kind_ = int(vKind + .5), line_ = kind_ / 2 * 3; vec4 is_ = uKind[line_], more_ = uKind[line_ + 1]; float flip_ = 1. - 2. * float(kind_ % 2), above_ = smoothstep(.2, .55, abs(vTo.y)), ${high ? `fade_ = smoothstep(uTreeNear - ${SWAP}., uTreeNear - ${SWAP * .5}., vFar), ` : ''}wide_ = vWide * more_.w;
          float con = is_.x, high_ = is_.y * above_, full_ = 1., petal_ = 0., dense_ = is_.z, old_ = is_.w, airy_ = more_.x; vec3 kinds_ = mix(mix(vec3(1.3, .98, 1.), vec3(1.3, .86, .83), dense_), vec3(1.3, 1.1, 1.08), old_);      // how much light comes through the needles, and how much of the sun and of the sky stays on them
          bool leaves_ = vNow.x > .004, blooms_ = vNow.y > .005, bare_ = vNow.x < .995;      // the same for the whole card, so the card's pictures are looked up only where they show
          if (leaves_) {
            vec4 turn_ = vTurn; float hue_ = fract(tn.a * 7.3); turn_.a = clamp(turn_.a * 1.5 - .5 * mix(hue_, 1. - tn.b, .5), 0., 1.); if (con > .5) { turn_ = vec4(vTurn.rgb, clamp(vTurn.a * 1.5 - .25, 0., 1.)); hue_ = .5; }
            if (high_ < 1.) pic_ = texture(map, at_${S}); trunk_ = smoothstep(.72, 1.02, pic_.r / max(pic_.g, .0005)) * step(.02, pic_.a); if (high_ > 0.) pic_ = mix(pic_, texture(map, at_ + vec2(0., 2. / 3.)${S}), high_);
            pic_.rgb = mix(leafTone(pic_.rgb / max(pic_.a, .004) * (blooms_ ? vec3(1.) : vPetal), vSeed, con, turn_) * (.73 + .33 * hue_) * mix(vec3(1.), vec3(.97, 1., .93) * (.97 - .10 * old_ - .06 * above_), con) * pic_.a, pic_.rgb * barkTone(vSeed) * mix(.75, .95, con), smoothstep(.92, .99, tn.b));
          }
          if (bare_ || blooms_) {
            vec2 gx_ = dFdx(at_) * ${this.wide * VARIANTS.length}., gy_ = dFdy(at_) * ${this.wide * 6}.; float blur_ = mix(.06, 1., smoothstep(2.5, 5., .5 * log2(max(dot(gx_, gx_), dot(gy_, gy_)) + 1e-9)));
            vec2 on_ = vec2(con > .5 ? clamp((vNow.x - tn.a) / blur_ + .5, 0., 1.) : clamp(vNow.x * 1.5 - .5 * tn.a, 0., 1.), clamp((vNow.y - tn.a) / blur_ + .5, 0., 1.)) * vec2(leaves_, blooms_); on_ = mix(on_, vec2(1.), step(.995, vNow));
            if (blooms_) { vec4 b_ = texture(map, at_ + vec2(0., 2. / 3.)${S}); b_.rgb *= vPetal; petal_ = on_.y; pic_ = mix(pic_ * on_.x, b_, on_.y); on_.x = max(on_.x, on_.y); } else pic_ *= on_.x;
            if (bare_) {
              vec4 w_ = texture(map, at_ + vec2(0., 1. / 3.)${S}) * vec4(barkTone(vSeed) * mix(.49, .64, con) * mix(1., mix(1.7, 1.30, con), above_), 1.), bud_ = season(vSeed, 3);
              if (bud_.a > .01) { float h_ = min(.8, texture(map, at_ + vec2(0., 1. / 3.), 1.5).a * 1.1) * bud_.a * smoothstep(.2, .42, vUp) * .8; w_ = vec4(bud_.rgb * mix(.75, 1.2, fract(vSeed * 13.)) * .36 * h_, h_) + w_ * (1. - h_); }
              solid_ = w_.a; pic_ += w_ * (1. - on_.x);
            }
            full_ = on_.x;
          }
          // Seen steeply from above, the trunk of a tree is hidden below its crown. On the picture it would lie flat over the street and turn with the viewer, and so would the bare parts of its branches
          float steep_ = smoothstep(.5, .8, vTo.y), base_ = more_.y;
          pic_ *= 1. - steep_ * max(1. - smoothstep(base_, base_ + mix(.2, .08, con), vUp), smoothstep(.9, .96, tn.b) * vNow.x * (1. - con));
          // The trunk, and where leaves are out the limbs between them: here the card shows the same bark as the model, and comes only as the model goes. In leaf wood is told by its colour,
          // more red than green, with soft edges. A bare tree has no such picture, only the mark of wood, and at its edge a dot is half wood, half nothing (.5)
          trunk_ = max(trunk_ * full_, smoothstep(.9, .99, (tn.b - .5 * (1. - solid_)) / max(solid_, .1)) * step(.1, solid_) * (1. - smoothstep(base_, base_ + .12, vUp))) * (1. - high_);
          ${keep}${high ? '' : ' ' + TAKE}
          diffuseColor = vec4(pic_.rgb / max(pic_.a, .004), min(1., pic_.a * mix(1., ${FIRM}, smoothstep(${THIN}, vFar)) * mix(1.08, 1., con * full_))${fade}); ${high ? (this.counts ? ' ' : 'if (diffuseColor.a < .01) discard; ') : ''}${CLOSE}`);
      },
      // The numbers from here on are measured, not chosen. Each part of the light has to be as strong as on the model by itself: the sun, the sky, what shines through the leaves, and what
      // they mirror of both. Only their sum was right once, for a tree alone in the open: 1.7 times too much sky made up for the sun, and hardly anything was mirrored. So in a forest, and against
      // the sun, far trees were a bright, flat green, and turned grey and dark on the way to you. tools/check-trees.mjs compares them over the year one by one, tools/check-far-trees.mjs where they stand.
      // leaf_: in leaf, against_: 1 where you look into the sun, face_: how far the crown turns to the sun here. Each leaf faces its own way, so some of them catch the sun on every side of the crown (fN), and the higher ones shade the lower (N). Bare twigs are round and glint: half of all their light when you look into the sun (emi)
      fColor: `vec3 rt_ = normalize(vec3(vTo.z + 1e-5, 0., -vTo.x)), ln = tn.rgb * 2. - 1.; ln.x *= flip_; vec2 side_ = mix(vec2(vSide, vUp - .45), ln.xy, max(full_, con) * .999); vec3 fN = normalize(rt_ * side_.x + cross(vTo, rt_) * side_.y + vTo * sqrt(max(.05, 1. - dot(side_, side_)))); fN = normalize(mix(rt_ * side_.x * .77 + vec3(uSun.x, 1.42, uSun.z) * vec3(.8, 1., .8) + vTo * .15, fN, max(full_, con * step(.5, full_)))); float up_ = clamp(vUp, 0., 1.), wood_ = smoothstep(.92, .99, tn.b), in_ = mix(1., mix(pow(min(1., tn.b / .9), mix(1., 1.56, con)), mix(.55, 1.2, con), wood_), full_); in_ = mix(in_, 1., .6 * petal_);
      float leaf_ = full_ * (1. - petal_), against_ = .5 + .5 * dot(normalize(vW - cameraPosition), uSun), face_ = dot(fN, uSun), weeps_ = (1. - con) * step(base_, .15), slim_ = more_.z, noon_ = smoothstep(.2, .6, uSun.y);
      N = normalize(fN + vec3(0., mix(1.2 - 1.2 * weeps_, .3, con) * leaf_, 0.)); fN = normalize(fN + uSun * mix(.5 + .6 * slim_, 1.4 - .8 * dense_, con) * leaf_ * (1. - wood_) * smoothstep(-.02, .06, uSun.y));
      sunny *= mix(1., mix(smoothstep(mix(.45 - .25 * above_, -.1, con), mix(.95, 1.4, con), in_ * .85 + mix(.45, .3, con) * face_), mix(.3, .7, con), wood_), full_ * .95) * mix((.80 - .22 * above_) * (1. - step(.02, uSun.y) * (mix(.05 + .7 * against_, against_ * against_ - .07, noon_))), (1. + mix(.25, .9 + .9 * old_, con) * veiled()) * mix(.76 * (1. + above_ * (.5 - 1.2 * against_)) * (1. - .1 * airy_) * (1. - .35 * weeps_), mix(kinds_.y, 2.3, high_), con), full_);      // a card casts no shadow on itself, so the hollows of the crown are dark by what the picture knows of them
      float crown_ = vLit.x; deep_ = vLit.y; occ = mix(mix(.9, mix(.66, 1., con), full_), 1., up_) * mix(mix(mix(.44, .3, full_), mix(.85, .1, full_), con), 1., in_) * mix((1.4 + .11 * airy_) * (1. - .28 * con) * (1. - .3 * above_), mix((1.68 + .084 * airy_) * (1. + .1 * above_) * (1. + .05 * veiled()), mix(3.34, 4.6, high_) * kinds_.z * (1. + (.3 - .2 * dense_ + .2 * old_) * veiled()), con), full_) * mix(crown_, crown_ * ${VEILED}, full_); bounce_ = mix(1., .65, full_);
      occS = mix(mix(.18 - .15 * against_, .08, con), mix(.6, .5, con) * crown_ * ${VEILED} * (1. - mix(.45, .6 + .2 * dense_, con) * against_ * against_) * (1. - .2 * weeps_) * (1. - .55 * con * above_), full_); rough_ = .8; gloss = .3 * mix(1., .1 * against_ * against_, con) * full_; ${DARK('full_ * (1. - petal_) * (1. - wood_)')} occ *= 1. + .18 * red_; ${GLOW('(1. - .5 * red_) * mix(1. + .45 * weeps_, .75 * kinds_.x * (.5 + .5 * full_), con) * mix(.5, .85, up_) * mix(.4, 1., in_) * sqrt(full_) * (1. + .3 * airy_) * (1. - max(wood_, trunk_ * trunk_ * trunk_))', 'vLit.z', 'con', 'petal_')}
      emi += uSunCol * (.001 + .009 * against_ * against_ * against_ * against_) * mix(.35, 1., noon_) * (1. - full_) * (1. - con) * (1. - petal_) * step(trunk_, .01) * vLit.z;
      ${TRUNK}`,
      fNormal: 'normal = normalize((viewMatrix * vec4(fN, 0.)).xyz); normal = normalize(normal + normalize(vViewPosition) * .25 * (1. - trunk_));',
    }), this.counts);
    this.shade = new TreeShade(scene, { map: this.atlas, clusters: this.atlasN, columns: VARIANTS.length, year: YEAR, season: year, base: VARIANTS.map(([k]) => SHAPES[k].skirt ?? SHAPES[k].base), cone: NEEDLE, open: OPEN, below: BELOW, frame: FRAME });
    // The groups of pictures are drawn from the furthest tree to the nearest, and so is what covers them (core/cover.js). But the nearest trees hide the most: so these, of all groups together, come once more before them, the nearest first
    const g = this.first = new THREE.InstancedBufferGeometry(); g.index = this.card.index; for (const k in this.card.attributes) g.setAttribute(k, this.card.attributes[k]); g.setAttribute('at_', new THREE.InstancedBufferAttribute(new Int16Array(FIRST * 4), 4)); g.setAttribute('dim_', new THREE.InstancedBufferAttribute(new Uint16Array(FIRST * 4), 4)); g.instanceCount = 0;
    const m = new THREE.Mesh(g, cover(this.farMat)); m.name = 'cover'; m.frustumCulled = false; m.renderOrder = EARLY - AFTER - 1; this.middle = m.position; Object.defineProperty(m, 'visible', { get: () => { for (const l of this.lots) return g.instanceCount > 0 && l.m.layers.mask !== 0; return false; }, set() {} }); scene.add(m);      // never without the pictures themselves, or there would be holes
    this.scene = scene; this.lots = new Set(); this.litter = new Litter();
  }

  // Photograph each model for the distance cards. Every picture is taken twice as large, four samples to a dot, and then made
  // smaller: a twig thinner than a dot leaves its share of colour there. Three pictures of the colour below each other (in leaf,
  // bare, in blossom or from above), and one of the way a leaf faces (red, green) and when its spray comes into leaf or blossom (alpha), and how much light gets to it (blue, full for wood).
  bake(renderer, models) {
    const W = this.wide, H = 2 * W, n = models.length, mk = (rows) => new THREE.WebGLRenderTarget(W * n, H * rows, { minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4, depthBuffer: false }), A = mk(3), B = mk(1), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 40); A.texture.colorSpace = THREE.SRGBColorSpace;
    const mat = (nrm, thin) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: !thin, ...(thin ? { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : {}), uniforms: { map: { value: this.map }, wood: { value: 0 }, row: { value: 0 }, shady: { value: 1 } }, vertexShader: `${thin ? 'const vec3 color = vec3(1.); const float pick = 0.;' : 'attribute float pick;'} attribute float shade; uniform float row, wood; varying vec2 u, k; varying vec3 n, c; varying float s; void main(){ u = uv; n = normal; s = shade; c = color; k = vec2(fract(fract(pick) * 31.7 + .13), fract(pick)); if (wood < .5 && row > 1.5) u.y -= .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform sampler2D map; uniform float wood, shady; varying vec2 u, k; varying vec3 n, c; varying float s; void main(){ ${thin ? 'vec4 c_ = texture2D(map, u); c_.a = min(1., c_.a * 1.25); gl_FragColor = vec4(c_.rgb * mix(.7, 1., s) * c_.a, c_.a);' : `vec4 c_ = wood > .5 ? vec4(c * shady, 1.) : texture2D(map, u); if (wood < .5 && c_.a < (u.x > .5 ? .42 : .34)) discard; gl_FragColor = ${nrm ? 'wood > .5 ? vec4(normalize(n).xy * .5 + .5, 1., .5) : vec4(normalize(n).xy * .5 + .5, clamp(s, 0., 1.) * .9, k.x)' : 'vec4(c_.rgb * (wood > .5 ? 1. : mix(.5, 1.05, s)), 1.)'};`} }` });
    const old = renderer.getRenderTarget(), auto = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled; renderer.autoClear = false; renderer.shadowMap.enabled = false;
    const sheet = new THREE.Scene(), small = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { big: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D big; varying vec2 u; void main(){ gl_FragColor = texture2D(big, u); }' }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), small); quad.frustumCulled = false; sheet.add(quad);
    for (const [rt, nrm, rows] of [[A, false, [0, 1, 2]], [B, true, [0]]]) {
      const big = new THREE.WebGLRenderTarget(W * 2, H * 2, { samples: 4 }); big.texture.colorSpace = rt.texture.colorSpace; small.uniforms.big.value = big.texture;
      const lm = mat(nrm), wm = mat(nrm), fm = mat(nrm, true); wm.uniforms.wood.value = 1; renderer.setRenderTarget(rt); renderer.setClearColor(nrm ? 0x808080 : 0, nrm ? .5 : 0); renderer.clear(); let left = rows.length * n;
      for (const row of rows) models.forEach((m, i) => { const k = VARIANTS[i][0], H1 = SHAPES[k].tall, up = OPEN[i] && row === 2 ? .7 : 0, high = H1 * FRAME / 2 * Math.hypot(Math.cos(up), Math.min(1, 3 * WIDE[k] / H1) * Math.sin(up)), mid = H1 * (FRAME / 2 - BELOW); lm.uniforms.row.value = up ? 0 : row; wm.uniforms.shady.value = up ? .3 : 1;      // from above the trunks stand in the shade of the treetops
        cam.left = -(cam.right = WIDE[k]); cam.bottom = -(cam.top = high); cam.position.set(0, mid + 20 * Math.sin(up), 20 * Math.cos(up)); cam.lookAt(0, mid, 0); cam.updateProjectionMatrix(); sc.clear(); for (const q of [...(row === 1 && m.fine ? [new THREE.Mesh(m.fine, fm)] : [new THREE.Mesh(m.leaf, lm)]), new THREE.Mesh(m.wood, wm)]) { q.scale.y = H1; sc.add(q); } renderer.setRenderTarget(big); renderer.clear(); renderer.render(sc, cam);
        rt.viewport.set(i * W, row * H, W, H); rt.scissor.set(i * W, row * H, W, H); rt.scissorTest = true; rt.texture.generateMipmaps = !--left; renderer.setRenderTarget(rt); renderer.render(sheet, cam); });
      rt.viewport.set(0, 0, W * n, H * rows.length); rt.scissorTest = false; renderer.setRenderTarget(rt); big.dispose(); for (const q of [lm, wm, fm]) q.dispose();
    }
    small.dispose(); quad.geometry.dispose();
    renderer.setRenderTarget(old); renderer.setClearColor(cc, ca); renderer.autoClear = auto; renderer.shadowMap.enabled = sh; this.atlas = A.texture; this.atlasN = B.texture;
  }

  variant(x, y, k, slim) {                             // k: shape, +8 red leaves, +16 species on record, +64 left out where trees crowd the street
    let q = k & 7; if (slim > 6.2 && (q === 0 || q === 4)) q = 2; const h = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1; return q === 0 ? h * 2 | 0 : q === 1 ? 2 + (h * 2 | 0) : q === 6 ? 8 + (h * 2 | 0) : q === 7 ? 10 : q + 2;
  }
  shown(all) { if (this.every) return all; const o = []; for (let i = 0; i < all.length; i += 6) if (!(all[i + 5] & 64)) o.push(...all.subarray(i, i + 6)); return new Float32Array(o); }
  seed(x, y) { return Math.abs(Math.sin(x * 39.346 + y * 11.135) * 24634.6345) % 1 * .98; }

  // what a picture of a tree needs to know: tree o of the list `trees` as number i of the lists `at` and `dim`
  entry(trees, o, at, dim, i) {
    const x = trees[o], y = trees[o + 1], h = trees[o + 3], r = trees[o + 4], k = trees[o + 5], v = this.variant(x, y, k, h / r); at[i * 4] = x; at[i * 4 + 1] = trees[o + 2]; at[i * 4 + 2] = -y; at[i * 4 + 3] = h; dim[i * 3] = r * WIDE[VARIANTS[v][0]]; dim[i * 3 + 1] = v; dim[i * 3 + 2] = this.seed(x, y) + (k & 8 ? 2 : 0) + (k >> 8) * 4;
  }

  tileMesh(all, step = FINE) {                         // distance cards for one tile, places in steps of so many metres; `every` also shows the ones left out
    const trees = this.shown(all), n = trees.length / 6, at = new Int16Array(n * 4), dim = new Uint16Array(n * 4), one = [], as = [], g = new THREE.InstancedBufferGeometry(); g.index = this.card.index; for (const k in this.card.attributes) g.setAttribute(k, this.card.attributes[k]);
    const bb = new THREE.Box3(), { min, max } = bb; for (let o = 0; o < trees.length; o += 6) { const x = trees[o], y = trees[o + 1], z = trees[o + 2], h = trees[o + 3]; if (x < min.x) min.x = x; if (x > max.x) max.x = x; if (z < min.y) min.y = z; if (z + h > max.y) max.y = z + h; if (-y < min.z) min.z = -y; if (-y > max.z) max.z = -y; }
    const X = Math.round((min.x + max.x) / 2) || 0, Z = Math.round((min.z + max.z) / 2) || 0; for (let i = 0, o = 0, q = 0; i < n; i++, o += 6, q += 4) {
      this.entry(trees, o, one, as, 0); at[q] = Math.round((one[0] - X) / step); at[q + 1] = Math.round(one[1] / step); at[q + 2] = Math.round((one[2] - Z) / step); at[q + 3] = Math.round(one[3] / step);
      const v = as[1], s = as[2] % 2; dim[q] = Math.round(as[0] / ACROSS); dim[q + 1] = Math.round(v + (as[2] - s) * 8); dim[q + 2] = Math.round(s * 65535);
    }
    g.setAttribute('at_', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('dim_', new THREE.InstancedBufferAttribute(dim, 4)); g.instanceCount = n; g.boundingSphere = bb.clone().expandByScalar(8).getBoundingSphere(new THREE.Sphere()); const c = g.boundingSphere.center.clone(); g.boundingSphere.center.sub({ x: X, y: 0, z: Z });      // the box itself stays as it is: groups are ranked by it, and two that overlap have no right order
    const m = covered(new THREE.Mesh(g, this.farMat)); m.position.set(X, 0, Z); m.receiveShadow = true; m.renderOrder = AFTER; const lot = { m, n, at, dim, step, X, Z, c, box: bb, from: null }; this.lots.add(lot); if (this.eye) { this.rank(lot, ...this.eye); this.sort(lot, ...this.eye); } g.addEventListener('dispose', () => { this.lots.delete(lot); this.first.instanceCount = 0; this.next = true; }); return m;
  }

  // Blended trees are drawn from the furthest to the nearest, or a near one would cut a hole into those behind it. Whole groups go by how far
  // off they begin, so the one you stand in comes last; inside a group the trees are put in order again once the viewer has moved by a tenth of the way to them,
  // one group in a picture. Where samples are counted the order makes no difference to the picture, and the nearest tree comes first: what stands behind it is then left out. A new group nearby is put in order before anybody sees it: until then its faint cards cut black holes into the trees behind them.
  arrange(x, y) {
    this.eye = [x, y]; let worst = null, most = 1; for (const l of this.lots) { const d = this.rank(l, x, y), late = !l.from ? 1e9 - d : d > FAR_OFF ? 0 : Math.hypot(x - l.from[0], y - l.from[1]) / Math.max(5, d * .1); if (!l.from && d < FAR_OFF) this.sort(l, x, y); else if (late > most) { most = late; worst = l; } }
    if (worst) this.sort(worst, x, y);
  }

  // when a group is drawn among the others, and how far off it begins
  rank(l, x, y) { const { min, max } = l.box, d = Math.hypot(Math.max(min.x - x, 0, x - max.x), Math.max(min.z + y, 0, -y - max.z)); l.m.renderOrder = AFTER + .8 / (1 + (d + Math.hypot(l.c.x - x, l.c.z + y) / 1e6) / 400); return d; }

  sort(lot, x, y) {
    // Thousands of them, in one go: how far away and which one go into one number each, and numbers are sorted fast
    const { n, at, dim, m, step, X, Z } = lot, u = (x - X) / step, w = (-y - Z) / step, a = at.slice(), b = dim.slice(), keys = new Float64Array(n), away = new Float32Array(1), bits = new Uint32Array(away.buffer); for (let i = 0; i < n; i++) { away[0] = (a[i * 4] - u) ** 2 + (a[i * 4 + 2] - w) ** 2; keys[i] = bits[0] * MANY + n - 1 - i; } keys.sort(); lot.from = [x, y];
    for (let k = 0; k < n; k++) { const i = n - 1 - keys[this.counts ? k : n - 1 - k] % MANY; for (let q = 0; q < 4; q++) { at[k * 4 + q] = a[i * 4 + q]; dim[k * 4 + q] = b[i * 4 + q]; } } m.geometry.attributes.at_.needsUpdate = m.geometry.attributes.dim_.needsUpdate = true;
  }

  // the nearest trees of the groups, those that are pictures. A group is in order from where it was put in order, so its end is enough
  nearest(x, y, up, R) {
    if (this.counts) return; const start = R - (this.high ? SWAP : this.band.value), l = [], { at_: A, dim_: D } = this.first.attributes, mx = Math.round(x), mz = Math.round(-y); for (const lot of this.lots) {
      const { n, at, from, step, X, Z } = lot; if (!from) continue; const far = WOODS + Math.hypot(x - from[0], y - from[1]); for (let i = n - 1; i >= 0; i--) { const u = at[i * 4] * step + X, w = at[i * 4 + 2] * step + Z; if (Math.hypot(u - from[0], w + from[1]) >= far) break; const d = Math.hypot(u - x, w + y, at[i * 4 + 1] * step - up); if (d > start && d < WOODS) l.push([d, i, lot]); }
    }
    l.sort((a, b) => a[0] - b[0]); if (l.length > FIRST) l.length = FIRST; this.middle.set(mx, 0, mz); l.forEach(([, i, { at, dim, step, X, Z }], k) => { for (let q = 0; q < 4; q++) { A.array[k * 4 + q] = at[i * 4 + q]; D.array[k * 4 + q] = dim[i * 4 + q]; } A.array[k * 4] += Math.round((X - mx) / step); A.array[k * 4 + 2] += Math.round((Z - mz) / step); });
    this.first.instanceCount = l.length; for (const a of [A, D]) { a.clearUpdateRanges(); a.addUpdateRange(0, l.length * a.itemSize); a.needsUpdate = true; }
  }

  // Puts one tree among the models. How bare it is today decides what is drawn of it: leaves, twigs or both.
  plant([x, y, z, h, r, k], turn = 0, close = true, near = this.near) {
    const [leaf, wood, fine] = near[this.variant(x, y, k, h / r)], s = this.seed(x, y), red = (k & 8 ? 2 : 0) + (k >> 8) * 4, t = this.season.image.data, share = (row, q) => { const i = ((row * KINDS.length) + (k >> 8)) * 4 + q, late = i + ROWS * KINDS.length * 4; return t[i] + (t[late] - t[i]) * s; }, a = s * 6.283 + turn;
    let tone, bark;
    if (this.high) { tone = [s + red, 0, 0, 1]; bark = [s, 0, 0, 1]; }
    else {
      // Time the change from the same rounded root as the picture. The model itself stays at its exact place.
      const X = Math.round(x / FINE) * FINE, Y = Math.round(z / FINE) * FINE, Z = Math.round(-y / FINE) * FINE;
      // Round twice as in UNPACK. Across a wrap in leafTone the smallest difference can change .74 to 1.26.
      const colour = Math.fround(Math.fround(Math.round(s * 65535) / 65535) + red);
      tone = [colour, X, Y, Z]; bark = [colour - red, X, Y, Z];
    }
    if (!fine || share(2, 0) > .08 || share(1, 3) > .01) leaf.put(x, y, z, a, r, h, r, tone, 0, close);
    wood.put(x, y, z, a, r, h, r, bark, 0, close);
    if (fine && share(2, 0) < .97) fine.put(x, y, z, a, r, h, r, tone, 0, close);
  }

  // the day of the year, 1 to 366
  on(day) { day = Math.floor(day); if (day === this.day) return false; this.day = day; table(day, 0, this.season.image.data); this.season.needsUpdate = true; this.litter.on(day); this.version = -1; this.fell = null; return true; }

  // what lies on the ground reaches further than the trees that are modelled, so it goes by steps of its own
  fall(x, y) {
    const f = this.fell, late = f && f[2] !== this.city.version; if (f && Math.hypot(x - f[0], y - f[1]) < STEP && !(late && ++this.wait > 40)) return; this.fell = [x, y, this.city.version]; this.wait = 0; const L = this.litter; L.begin(x, y);
    if (L.any) for (const t of this.city.near(x, y, AROUND)) for (let i = 0, o = t.trees; i < o.length; i += 6) if (Math.abs(o[i] - x) < AROUND + 12 && Math.abs(o[i + 1] - y) < AROUND + 12 && (this.every || !(o[i + 5] & 64))) L.tree(o[i], o[i + 1], o[i + 4], o[i + 5] >> 8, this.seed(o[i], o[i + 1])); L.end();
  }

  get band() { return this.widthU ??= { value: SWAP }; }
  get motion() { return this.moveU ??= { value: new THREE.Vector2(1, 0) }; }
  get shift() { return this.shiftU ??= { value: new THREE.Vector4(0, 0, 0, 0) }; }
  get rest() { return this.restU ??= { value: new THREE.Vector4(0, 0, 0, 0) }; }

  // Right before every picture is drawn, for the list itself may be renewed after it. The models never reach further than they are ready around where the camera is by now:
  // between them and that line the pictures stand in, so nothing thins out, however fast somebody goes. The line gives way at once and comes back slowly, only after
  // it had room for a while. Otherwise it would go to and fro with every list, and the trees there with it. Other models, as Ultra brings them, can't wait, nor can a jump.
  within(x, y, up) {
    const way = () => Math.hypot(x - this.at[0], y - this.at[1], up - this.up); if (this.wantHigh !== this.high || this.stocked !== this.near || way() > FAST) this.update(x, y, up);
    const line = this.full?.shown ?? this.edge, need = Math.max(0, line - this.ready + way());
    if (need >= this.back) { this.back = need; this.hold = HOLD; } else if (this.hold > 0) this.hold--; else this.back = Math.max(need, this.back - EASE);
    const reach = this.reachU.value = Math.max(0, line - this.back);
    if (this.high) return;
    // Keep half a second of room in flight, inside the models we already have. The edge can move too.
    // Ease changes of speed or an entire row could change at once. Keep the closest trees fully modelled.
    const now = U.uTime.value, dt = now - this.when, width = this.band.value;
    const moved = Math.hypot(x - this.x, y - this.y, up - this.z) + Math.abs(reach - this.lastReach);
    if (moved > 50 || this.when === undefined) this.band.value = SWAP;      // a jump, or the first view
    else if (dt > 0 && (moved > .05 * dt || !this.motion.value.y)) {      // while settling, hold the band still
      const want = Math.max(SWAP, moved * .5 / dt), by = width * 1.5 * dt;
      this.band.value = Math.max(width - by, Math.min(width + by, want));
    }
    // Only widen beyond 14 m with 13 m to spare. In dense woods keep at least the inner 30% clear.
    this.band.value = Math.min(this.band.value, 64, Math.max(SWAP, reach - 13), Math.max(1, reach * .7));
    // Hold the line over small reversals. Move the eye that decides the change only
    // when it lags by more than 6 cm, including movement of the edge in flight.
    const shift = this.shift.value;
    if (dt > 0 && moved <= 50) {
      shift.x += this.x - x; shift.y += this.z - up; shift.z += y - this.y; shift.w += this.lastReach - reach;
      const gap = Math.hypot(shift.x, shift.y, shift.z) + Math.abs(shift.w);
      if (gap > .06) shift.multiplyScalar(.06 / gap);
    } else shift.set(0, 0, 0, 0);
    // Use a fifth of a second of travel inside that band. Finish starting before
    // stopping again even on a short tap. At rest keep one complete tree.
    const motion = this.motion.value, rest = this.rest.value, band = this.band.value, middle = reach - Math.min(SWAP, band) / 2;
    const moving = motion.y === 1 ? moved > .05 * dt : Math.hypot(x - rest.x, up - rest.y, y + rest.z) + Math.abs(middle - rest.w) > .06;
    if (!(dt > 0) || moved > 50) { motion.set(1, 0); rest.set(x, up, -y, middle); this.starting = false; }
    else if (this.starting || moving) {
      const span = Math.max(1 / 3, Math.min(band, .2 * moved / dt));
      this.span = motion.y ? this.span + Math.min(1, dt * 6) * (span - this.span) : span;
      motion.x = Math.max(1, band / this.span);
      motion.y = Math.min(1, motion.y + Math.max(4 * dt, 2 * moved / band));
      this.starting = motion.y < 1;
    } else {
      if (motion.y === 1) rest.set(x, up, -y, middle);
      motion.y = Math.max(0, motion.y - 5 * dt);
    }
    this.when = now; this.x = x; this.y = y; this.z = up; this.lastReach = reach;
  }

  update(x, y, up = 0) {
    // Switch only when the new list is made. Until then even a paused view uses the
    // previous tree positions, colours, depth passes and program as a set.
    if (this.wantHigh !== this.high) {
      this.high = this.wantHigh;
      for (const set of this.forms) set(this.high);
      cover(this.leafMat).needsUpdate = cover(this.farMat).needsUpdate = true;
      if (this.acrossMat) this.acrossMat.needsUpdate = cover(this.acrossMat).needsUpdate = true;
      this.band.value = SWAP; this.when = undefined; this.motion.value.set(1, 0); this.rest.value.set(0, 0, 0, 0); this.shift.value.set(0, 0, 0, 0);
      this.version = -1;
    }
    this.fall(x, y); this.arrange(x, y);
    if (Math.hypot(x - this.at[0], y - this.at[1], up - this.up) < 4 && this.version === this.city.version) { if (this.next) { this.next = false; return this.nearest(x, y, up, this.reachU.value); } return this.shade.look(this, x, y); }      // one of them in a picture, so that no picture has all the work
    if (this.stocked !== this.near || this.level !== this.reach || !(Math.hypot(x - this.at[0], y - this.at[1], up - this.up) <= FAST)) this.back = this.hold = 0; this.level = this.reach;      // after a jump, a setting or other models everything is new, so the line stands where it belongs
    if (this.version !== this.city.version) this.first.instanceCount = 0; this.next = true; this.at = [x, y]; this.up = up; this.version = this.city.version; const { full } = this, most = full ? full.far : NEAR * this.reach;      // full: the trees of Ultra, see ultra.js, or those under the drone, see play/aloft.js
    VARIANTS.forEach(([k], i) => { if (SHAPES[k].skirt) this.near[i][1].m.castShadow = this.reach > .6; });      // the shadow of a curtain hides that of the trunk: Low and phones save the order
    for (const p of this.near.flat()) p.begin();
    const list = []; for (const t of this.city.near(x, y, most + 8)) for (let i = 0, o = t.trees; i < o.length; i += 6) {
      const d = Math.hypot(o[i] - x, o[i + 1] - y, o[i + 2] - up); if (d > most + 5 || (!this.every && o[i + 5] & 64)) continue; list.push([d, o.subarray(i, i + 6)]);
    }
    list.sort((a, b) => a[0] - b[0]); const R = full ? full.fit(list, x, y) : most; this.edge = full?.shown ?? R; this.reachU.value = Math.max(0, this.edge - this.back); if (full) this.ready = full.plant(list, R + 5) ?? R + 5; else { this.ready = R + 5; for (const [d, tree] of list) this.plant(tree, 0, d < CAST); } this.stocked = this.near;      // the nearest first: what they hide is not worked out
    for (const p of this.near.flat()) p.end(); this.shade.update(this, x, y, up, full ? full.cast ?? R + 5 : Math.min(CAST, most + 5));
  }
}
