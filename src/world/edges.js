// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stands along the water and in the old streets: railings, stone edges, and the lamps, benches and bollards that
// belong to one place. Origin is on the ground; +x points to the water or the street, and edge pieces run 2 m along z.
// Heights are judged by eye from photos until somebody measures them.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit } from './kit.js';

const black = { c: '#1b1e20', r: .45, m: .35 }, iron = { c: '#1c2220', r: .5, m: .3 }, white = { c: '#dfe2e0', r: .4, m: .1 }, grey = { c: '#8c9296', r: .4, m: .6 }, silver = { c: '#b4b9bb', r: .3, m: .8 }, teak = { c: '#8a6f54', r: .8 }, pale = { c: '#b39a78', r: .8 };
const milk = { c: '#ffe7c0', r: .5, glow: 1.1 }, bulb = { c: '#fff1d8', r: .4, glow: 1 }, stone = ['#92908b', '#9d9b96', '#858481', '#a6a49e'];
const along = (k, y, x, r, s, sides = 6) => k.cyl(r, r, 2.02, sides, s, x, y, 0, Math.PI / 2);
const rnd = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

// a rough block: a box with its corners pushed about
function rock(k, w, h, d, x, z, seed, c, slab = 0) {
  const p = (i, a, b, e) => [x + a * w / 2 * (.86 + rnd(seed + i) * .2), Math.max(-.05, b * h * (.9 + rnd(seed + i + 20) * .14)), z + e * d / 2 * (.93 + rnd(seed + i + 40) * .07)];
  k.loft([[p(1, -1, 0, -1), p(2, 1, 0, -1), p(3, 1, 0, 1), p(4, -1, 0, 1)], [p(5, -1, slab || .55, -1), p(6, 1.04, slab || .55, -1), p(7, 1.04, slab || .55, 1), p(8, -1, slab || .55, 1)], [p(9, slab ? -.93 : -.8, 1, slab ? -.98 : -.94), p(10, slab ? .95 : .82, 1, slab ? -.98 : -.94), p(11, slab ? .95 : .82, 1, slab ? .98 : .94), p(12, slab ? -.93 : -.8, 1, slab ? .98 : .94)]], { c, r: .975 }, { closed: true, caps: true, flat: true });      // this roughness gives it the grain of the boulders, without their moss
}

// `w` long, `h` high above a foot that is `sink` deep in the ground: a block with round corners, cut flat from eight sides. What lies on one cut has one grey
function boulder(k, w, h, sink, seed) {
  const ball = new THREE.IcosahedronGeometry(1, 1).attributes.position, tones = {}, cuts = Array.from({ length: 8 }, (_, i) => { const y = .95 - i * .16, a = i * 2.4 + rnd(seed + i) * 1.5, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q, .58 + rnd(seed * 7 + i) * .3]; });
  const p = (i) => {
    let v = [ball.getX(i), ball.getY(i), ball.getZ(i)], t = 1 / Math.hypot(...v.map((q) => q * q)) ** .5, on = 8; v = v.map((q) => q * t);
    cuts.forEach(([a, b, c, d], j) => { const q = d / Math.max(.01, v[0] * a + v[1] * b + v[2] * c); if (q < 1) { v = v.map((e) => e * q); on = j; } });
    const n = seed + Math.round(ball.getX(i) * 9) * 3 + Math.round(ball.getY(i) * 9) * 7 + Math.round(ball.getZ(i) * 9) * 11, push = .95 + rnd(n) * .1; return [v[0] * push * w * .56, v[1] * push * (h + sink) * .66 + h * .36, v[2] * push * w * .42, on];
  };
  for (let i = 0; i < ball.count; i += 3) {
    const t = [p(i), p(i + 1), p(i + 2)]; if (Math.max(...t.map((q) => q[1])) < -sink) continue;
    (tones[STONES[Math.max(...t.map((q) => q[3])) % STONES.length]] ||= []).push(...t.map((q) => q.slice(0, 3)));
  }
  for (const [c, l] of Object.entries(tones)) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(l.flat(), 3)); q.computeVertexNormals(); k.add(q, { c, r: .97, paint: 1 }); }      // this roughness gives it its grain, see grain.js
}
// a ball of triangles that share their corners, so that it looks smooth
export function ballOf(fine) {
  const p = new THREE.IcosahedronGeometry(1, fine).attributes.position, seen = new Map(), at = [], idx = []; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], k = v.map((q) => Math.round(q * 1e4)).join(); if (!seen.has(k)) { seen.set(k, at.length / 3); at.push(...v); } idx.push(seen.get(k)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); return g;
}
// The same block for looking at up close: the sea has worn down the edges between its cuts, and its faces are a little uneven
const EDGE = 48;      // how sharp the edges still are
function worn(k, w, h, sink, seed, fine = 3, crisp = 0) {
  const ball = ballOf(fine), at = ball.attributes.position, cuts = Array.from({ length: 8 }, (_, i) => { const y = .95 - i * .16, a = i * 2.4 + rnd(seed + i) * 1.5, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q, .58 + rnd(seed * 7 + i) * .3]; });
  for (let i = 0; i < at.count; i++) {
    const v = [at.getX(i), at.getY(i), at.getZ(i)], t = 1 / Math.hypot(...v.map((q) => q * q)) ** .5; let sum = t ** -EDGE; for (const [a, b, c, d] of cuts) { const q = v[0] * a + v[1] * b + v[2] * c; if (q > .05) sum += (q / d) ** EDGE; }
    const [x, y, z] = v, r = sum ** (-1 / EDGE) * (1 + .035 * Math.sin(x * 4.1 + seed) * Math.cos(z * 3.7 + seed * 2) + .025 * Math.sin(y * 7.3 + x * 5.9 + seed * 3)); at.setXYZ(i, x * r * w * .56, Math.max(y * r * (h + sink) * .66 + h * .36, -sink), z * r * w * .42);
  }
  ball.computeVertexNormals(); k.add(crisp ? toCreasedNormals(ball, crisp) : ball, { c: '#757470', r: .97, paint: 1 });      // this roughness gives it its grain, see grain.js, and its place its colour
}
// one metre long and with crisp broken edges, for the stones that a hand-made model lays on a shore, see shorerocks.js
export const shoreStone = (seed, fine) => { const k = new Kit(); worn(k, 1, .62, .25, seed, fine, .5); return k.build(); };
const STONES = ['#706f6c', '#5f5f5d', '#7a7975', '#545453', '#696865'];

// A final panel can draw its first post again at the other end, with the very same parts and material.
function panel(k) {
  for (const p of k.parts) {
    p.computeBoundingBox();
    p.setAttribute('post', new THREE.BufferAttribute(new Uint8Array(p.attributes.position.count).fill(p.boundingBox.max.z < -.8 ? 1 : 0), 1));
  }
  return k.build();
}

// railing of the walks at Yaletown: a thick pale blue tube on posts that bend over to the walk, below it four flat bars and a thin rod
export function mistRail() {
  const k = new Kit(), mist = { c: '#8fa3b4', r: .42, m: .35 }; for (const z of [-1, 0]) k.tube([[.03, 0, z], [.03, .5, z], [.028, .78, z], [-.01, .95, z], [-.09, 1.04, z]], .034, mist, 6, 6).box(.13, .02, .13, mist, .03, .01, z);
  along(k, 1.05, -.1, .055, mist, 8); for (const y of [.17, .36, .57, .76]) k.box(.014, .042, 2.02, mist, -.012, y, 0); return panel(along(k, .9, 0, .011, mist, 4));
}

export function edgeModels() {
  const g = {}; let k = new Kit();
  // marina railing: heavy posts that curve out at the top, thin rails, a round hand rail
  for (const z of [-1, 0]) k.tube([[-.02, 0, z], [.02, .35, z], [.09, .75, z], [.02, 1.08, z]], .034, black, 7, 6).cyl(.07, .06, .05, 8, black, -.02, .025, z);
  along(k, 1.09, .015, .032, black, 8); for (const [y, x] of [[.2, .005], [.37, .025], [.54, .05], [.71, .075], [.88, .07]]) along(k, y, x, .011, black, 5); g.railBlack = panel(k);
  // thick white tubes with four thin bars
  k = new Kit(); for (const z of [-1]) k.cyl(.045, .045, 1.05, 10, white, 0, .525, z).cyl(.08, .08, .03, 10, white, 0, .015, z); k.cyl(.03, .03, 1.0, 8, white, 0, .52, 0);
  along(k, 1.06, 0, .045, white, 10); along(k, .14, 0, .03, white, 8); for (const y of [.32, .5, .68, .86]) along(k, y, 0, .012, white, 5); g.railWhite = panel(k);
  g.railGrey = mistRail();
  // steel posts, thin cables, a round timber hand rail
  k = new Kit(); for (const z of [-1, 0]) k.box(.09, 1.0, .02, grey, 0, .5, z).box(.12, .02, .1, grey, 0, .01, z); along(k, 1.07, -.02, .045, teak, 10); for (let i = 0; i < 8; i++) along(k, .13 + i * .11, .02, .005, silver, 4); g.railCable = panel(k);
  // one row of rough granite blocks
  k = new Kit(); for (let i = 0; i < 3; i++) { const d = [.72, .56, .7][i]; rock(k, .46 + rnd(i) * .08, .36 + rnd(i + 5) * .08, d, 0, [-.64, .02, .65][i], i * 9 + 1, stone[i]); } g.blocks = k.build();
  // a bench of thin blue-grey steel wires, bent in one sweep from the back to the front of the seat
  k = new Kit(); { const wire = { c: '#465061', r: .42, m: .45 }, bend = [[-.33, .84], [-.31, .74], [-.28, .64], [-.25, .55], [-.2, .47], [-.12, .43], [-.03, .42], [.07, .43], [.16, .44], [.24, .425], [.27, .37]]; for (const [x, y] of bend) k.cyl(.009, .009, 1.7, 5, wire, x, y, 0, Math.PI / 2);
    for (const z of [-.7, 0, .7]) k.tube(bend.map(([x, y]) => [x - .012, y - .016, z]), .014, wire, 12, 5); for (const z of [-.7, .7]) k.cyl(.03, .03, .42, 8, wire, -.03, .2, z).box(.4, .025, .07, wire, -.02, .012, z); } g.benchSteel = k.build();
  // tall ornamental grass, dry for most of the year: a tuft of narrow leaves that bend over, some still green at the foot, and above it slim stalks with feathery ears
  k = new Kit(); { const blade = (a, r, h, out, w, s) => { const c = Math.cos(a), t = Math.sin(a), P = []; for (let q = 0; q < 4; q++) { const u = q / 3, d = r + (out - r) * u * u, y = h * (1.35 * u - .35 * u * u * u), b = q < 3 ? w * (1 - u * .55) : 0; P.push([c * d - t * b, y, t * d + c * b], [c * d + t * b, y, t * d - c * b]); }
      const f = []; for (let q = 0; q < 3; q++) for (const [a, b, e] of q < 2 ? [[0, 1, 2], [1, 3, 2]] : [[0, 1, 2]]) f.push(P[q * 2 + a], P[q * 2 + b], P[q * 2 + e], P[q * 2 + b], P[q * 2 + a], P[q * 2 + e]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(f.flat()), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(f.flatMap(() => [c * .45, .89, t * .45])), 3)); k.add(g, s); };      // lit from above on both sides, as something so thin is
    for (let i = 0; i < 26; i++) blade(i * 2.4, .03 + rnd(i) * .12, .55 + rnd(i + 80) * .45, .3 + rnd(i + 40) * .4, .007 + rnd(i + 60) * .004, { c: ['#a89a5e', '#8f9455', '#b8a56c', '#7f8b4c', '#c0ab76'][i % 5], r: .95 });
    for (let i = 0; i < 11; i++) { const a = i * 2.4 + 1, r = .03 + rnd(i + 7) * .1, out = r + .08 + rnd(i + 47) * .26, h = 1.05 + rnd(i + 87) * .4, c = Math.cos(a), t = Math.sin(a), e = [c * out, h, t * out], tip = [c * (out + .07), h + .26, t * (out + .07)], mid = [c * (out + .02), h + .09, t * (out + .02)];
      k.rod([c * r, 0, t * r], e, .0045, { c: '#b59f6c', r: .95 }, 3, true); const ear = { c: i % 3 ? '#c4b08a' : '#b39a72', r: 1 }; for (const [p, q, a0, a1] of [[e, mid, .004, .017], [mid, tip, .017, .001]]) { const g = new THREE.CylinderGeometry(a1, a0, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), 4, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize())); k.add(g, ear, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); } } } g.tallGrass = k.build();
  // the top of the old seawall: long granite slabs end to end, about knee high, rough on the water side
  k = new Kit(); { const d = [1.18, .8]; let z = -1.0; for (let i = 0; i < 2; i++) { rock(k, .56 + rnd(i + 90) * .03, .34 + rnd(i + 95) * .03, d[i] + .02, 0, z + d[i] / 2 + .01, i * 9 + 91, ['#9a9994', '#8b8a87'][i], .84); z += d[i] + .02; } } g.coping = k.build();
  // boulders on the shore: broken granite, cut flat from many sides, in several greys. The sea darkens their foot, see grain.js
  for (const [name, w, h, s, sink] of [['rockSmall', 1.15, .7, 3, .2], ['rock', 2, 1.15, 12, .25], ['rockBig', 3.1, 2.0, 21, .25], ['riprap', 1.85, 1.15, 33, .4]]) { k = new Kit(); boulder(k, w, h, sink * h, s); g[name] = k.build(); g[name].userData.near = () => { const q = new Kit(); worn(q, w, h, sink * h, s); return q.build(); }; g[name].userData.mid = () => { const q = new Kit(); worn(q, w, h, sink * h, s, 2); return q.build(); }; }
  // knee-high concrete wall with a pale cap. The boulders below it are those of the slope, see pipeline/shore.py
  k = new Kit(); k.box(.34, .44, 2.02, { c: '#9b9890', r: .93 }, 0, .22, 0).box(.42, .07, 2.02, { c: '#b5b1a8', r: .85 }, 0, .475, 0); g.lowWall = k.build();

  // fluted black post on a wide base, one frosted lantern under a black cap
  const post = (h, r = .055) => { const q = new Kit(); q.cyl(.21, .19, .12, 12, black, 0, .06, 0).cyl(.17, .1, .5, 12, black, 0, .37, 0).cyl(.115, .115, .05, 12, black, 0, .64, 0); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; q.cyl(.022, .016, h - .75, 5, black, Math.cos(a) * r, .66 + (h - .75) / 2, Math.sin(a) * r); } q.cyl(r, r * .8, h - .75, 8, black, 0, .66 + (h - .75) / 2, 0).cyl(.05, .11, .12, 12, black, 0, h - .04, 0); return q; };
  k = post(3.3); k.cyl(.13, .19, .42, 12, milk, 0, 3.49, 0).cyl(.23, .09, .14, 12, black, 0, 3.77, 0).cyl(.05, .02, .12, 8, black, 0, 3.9, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; k.rod([Math.cos(a) * .135, 3.28, Math.sin(a) * .135], [Math.cos(a) * .2, 3.71, Math.sin(a) * .2], .009, black, 4); } g.lantern = k.build();
  // black post, one globe
  k = new Kit(); k.cyl(.13, .12, .3, 12, black, 0, .15, 0).cyl(.055, .045, 3.4, 10, black, 0, 1.95, 0).cyl(.05, .12, .1, 12, black, 0, 3.67, 0).ball(.21, bulb, 0, 3.9, 0, 16); g.globe = k.build();
  // slim pale blue post that bends over the walk like a shepherd's crook, with a bell of enamel at its end
  k = new Kit(); const blue = { c: '#6f8ea8', r: .45, m: .25 }; k.cyl(.15, .13, .05, 12, blue, 0, .025, 0).cyl(.12, .06, .32, 12, blue, 0, .2, 0).cyl(.055, .042, 3.75, 10, blue, 0, 2.2, 0).tube([[0, 4.05, 0], [.03, 4.4, 0], [.17, 4.68, 0], [.42, 4.8, 0], [.67, 4.68, 0], [.78, 4.42, 0]], .03, blue, 12, 7);
  k.cyl(.06, .035, .1, 10, blue, .78, 4.37, 0).cyl(.25, .07, .14, 16, blue, .78, 4.26, 0).cyl(.25, .25, .015, 16, blue, .78, 4.185, 0).cyl(.14, .17, .05, 12, bulb, .78, 4.155, 0); g.hook = k.build();
  // waist-high dark post with a band of light under its cap, for the edge of a plaza
  k = new Kit(); k.cyl(.12, .12, .02, 16, black, 0, .01, 0).cyl(.085, .085, .8, 16, black, 0, .41, 0).cyl(.07, .07, .1, 16, bulb, 0, .86, 0).cyl(.085, .085, .1, 16, black, 0, .96, 0); for (let i = 0; i < 3; i++) k.cyl(.084, .084, .008, 16, black, 0, .835 + i * .025, 0); g.lightPost = k.build();
  // a bundle of grey tubes with a flat disc on top
  k = new Kit(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; k.cyl(.028, .028, 5, 6, grey, Math.cos(a) * .06, 2.5, Math.sin(a) * .06); } for (const y of [.05, 1.6, 3.2, 4.9]) k.cyl(.1, .1, .04, 12, grey, 0, y, 0); k.cyl(.42, .46, .06, 24, grey, 0, 5.06, 0).cyl(.36, .36, .02, 24, bulb, 0, 5.02, 0); g.disc = k.build();
  // slim dark post, square box lantern
  k = new Kit(); k.box(.2, .04, .2, black, 0, .02, 0).box(.09, 3.6, .09, black, 0, 1.8, 0).box(.26, .34, .26, bulb, 0, 3.8, 0).box(.32, .05, .32, black, 0, 4, 0).box(.3, .04, .3, black, 0, 3.61, 0); g.boxlamp = k.build();
  // old-town lamp: stepped base, fluted iron post, white globes in two rings and one on top
  k = new Kit(); k.box(.46, .14, .46, iron, 0, .07, 0).box(.38, .14, .38, iron, 0, .21, 0).cyl(.17, .11, .6, 12, iron, 0, .58, 0).cyl(.14, .14, .06, 12, iron, 0, .9, 0).cyl(.075, .058, 2.3, 10, iron, 0, 2.05, 0).ball(.1, iron, 0, 3.2, 0, 10).cyl(.045, .035, .75, 8, iron, 0, 3.55, 0);
  for (const [n, y, r, t] of [[4, 3.22, .4, 0], [4, 3.62, .25, .785]]) for (let i = 0; i < n; i++) { const a = i * Math.PI / 2 + t, c = Math.cos(a), s = Math.sin(a); k.tube([[c * .04, y - .1, s * .04], [c * r * .6, y - .2, s * r * .6], [c * r, y - .04, s * r]], .018, iron, 6, 5).cyl(.05, .07, .05, 8, iron, c * r, y - .01, s * r).ball(.125, bulb, c * r, y + .13, s * r, 12); }
  k.cyl(.05, .08, .05, 8, iron, 0, 3.94, 0).ball(.15, bulb, 0, 4.09, 0, 14); g.gastown = k.build();
  // red street lamp of an old Chinese quarter: a curved arm over the road, two curled horns on top, three small lanterns over the sidewalk, a plain red banner
  const red = { c: '#b01f24', r: .45, m: .2 }, gilt = { c: '#c79a45', r: .35, m: .6 };
  k = new Kit(); k.cyl(.2, .17, .7, 12, red, 0, .35, 0).cyl(.19, .19, .06, 12, gilt, 0, .73, 0).cyl(.095, .07, 7.1, 10, red, 0, 4.2, 0).tube([[0, 7.2, 0], [.35, 7.6, 0], [1.1, 7.85, 0], [2, 7.72, 0]], .045, red, 8, 6).box(.62, .1, .24, grey, 2.2, 7.7, 0).box(.5, .03, .18, bulb, 2.2, 7.64, 0);
  for (const e of [-1, 1]) k.tube([[0, 7.6, 0], [e * .2, 7.85, 0], [e * .26, 8.15, 0], [e * .12, 8.42, 0]], .03, red, 8, 5).ball(.05, gilt, e * .12, 8.46, 0, 6);
  k.rod([0, 4.1, 0], [-.75, 4.1, 0], .03, red, 6); for (const x of [-.3, -.55, -.8]) k.cyl(.085, .085, .26, 8, bulb, x, 3.82, 0).cyl(.03, .1, .07, 8, red, x, 3.98, 0).cyl(.1, .06, .05, 8, red, x, 3.67, 0);
  for (const y of [4.65, 6.05]) k.rod([0, y, 0], [-.72, y, 0], .018, red, 5); k.box(.62, 1.36, .012, { c: '#a8161c', r: .9 }, -.38, 5.35, 0).box(.3, .3, .02, gilt, -.38, 5.35, 0, 0, 0, Math.PI / 4); g.redLamp = k.build();
  // a long planter of concrete between a bike track and the cars: a foot that stands back, a rim, low evergreen shrubs
  k = new Kit(); k.box(.44, .07, 2.06, { c: '#3b3b39', r: .95 }, 0, .035, 0).box(.56, .46, 2.2, { c: '#a8a59d', r: .9 }, 0, .3, 0).box(.46, .02, 2.1, { c: '#2b2118', r: 1 }, 0, .535, 0);
  for (let i = 0; i < 9; i++) {
    const z = -.92 + i * .23, x = Math.sin(i * 2.2) * .08;
    if (i % 3 === 1) for (let b = 0; b < 13; b++) { const a = b * 2.4, lean = .1 + b % 4 * .14, h = .5 - b % 3 * .07; k.rod([x, .54, z], [x + Math.cos(a) * lean * h, .54 + h, z + Math.sin(a) * lean * h * 1.3], .008, { c: ['#8f8656', '#7a7a4c', '#a39868'][b % 3], r: 1 }, 3, true); }
    else for (const [dx, y, dz, r] of [[-.03, .6, 0, .145], [.06, .67, .06, .11]]) k.ball(r, { c: ['#46603c', '#506a3c', '#3b5235'][(i + (dx > 0)) % 3], r: 1 }, x + dx, y, z + dz, 6);
  }
  g.trough = k.build();
  // Granville Street: a slim dark mast that holds two long white tubes of light, one above the other
  k = new Kit(); k.cyl(.15, .15, .05, 12, black, 0, .03, 0).cyl(.075, .05, 7.9, 10, black, 0, 3.95, 0); for (const y of [2.75, 5.35]) { k.cyl(.085, .085, 2.3, 12, bulb, .27, y + 1.2, 0); for (const h of [.02, 2.38]) k.cyl(.095, .095, .06, 12, black, .27, y + h, 0).rod([0, y + h, 0], [.27, y + h, 0], .025, black, 6); } g.lightTubes = k.build();
  // iron bollard with a cone body and a ball, and one that carries a chain to the next, 2.2 m on
  const stub = (q, z) => q.cyl(.12, .11, .08, 12, iron, 0, .04, z).cyl(.095, .055, .55, 12, iron, 0, .35, z).cyl(.075, .075, .04, 12, iron, 0, .64, z).ball(.07, iron, 0, .72, z, 10);
  g.stub = stub(new Kit(), 0).build(); k = stub(new Kit(), -1.1); { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([0, .6 - Math.sin(t * Math.PI) * .2, -1.1 + t * 2.2]); } k.tube(p, .014, iron, 12, 5); } g.chain = k.build();
  // The bench of the harbour walk: pale slats, ends of concrete that go up behind the back and carry it, and arms of black iron that curl in at the front. Built like the one in "Time to relax (11916061615).jpg" (Don Toofee, 2013,
  // CC BY 2.0, Wikimedia Commons, looked at on 2026-12-27). Its size is an estimate, close to that of the bench of the parks (props.js)
  k = new Kit(); { const LEAN = .22, up = (t, out) => [-.185 - t * Math.sin(LEAN) + out * Math.cos(LEAN), .5 + t * Math.cos(LEAN) + out * Math.sin(LEAN)], stone = { c: '#a7a39a', r: .9 }; for (let i = 0; i < 6; i++) k.box(.065, .035, 1.8, pale, -.17 + i * .074, .4225, 0); for (let i = 0; i < 4; i++) k.box(.035, .08, 1.8, pale, ...up(.04 + i * .09, -.0175), 0, 0, 0, LEAN);
    for (const z of [-.72, .72]) k.box(.4, .09, .1, stone, 0, .36, z).box(.1, .32, .1, stone, .13, .16, z).box(.1, .32, .1, stone, -.15, .16, z).box(.36, .06, .1, stone, -.01, .03, z).box(.07, .5, .1, stone, ...up(.09, -.069), z, 0, 0, LEAN)
      .tube([[-.255, .82, z], [-.215, .66, z], [-.13, .61, z], [0, .65, z], [.11, .69, z], [.2, .64, z], [.225, .54, z], [.17, .46, z], [.1, .49, z], [.1, .55, z], [.14, .565, z]], .013, black, 16, 5); } g.benchIron = k.build();
  return g;
}
