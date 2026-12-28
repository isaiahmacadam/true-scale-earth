// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Road vehicles. The measures of each kind of car are in carkinds.js, the bus has its own here. Forward is +x, origin on the ground.
import { BufferGeometry, CircleGeometry, Color, CylinderGeometry, Float32BufferAttribute, LatheGeometry, RingGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rank } from './rank.js';
import { Kit, kitMaterial } from './kit.js';
import { Skin, along, arc, outline, tub, lerp, clamp } from './carbody.js';
import { KINDS } from './carkinds.js';

// Lamps carry a glow too faint to see. A parked car stays dark; drive.js knows the lamps of a moving car by these numbers.
export const LAMP = { front: .004, rear: .008, turn: .012, inside: .016, sign: .02 };
const paint = { c: '#ffffff', r: .28, m: .25, paint: 1 }, glass = { c: '#0c1114', r: .05, m: .3 }, black = { c: '#131416', r: .7 }, tyre = { c: '#161617', r: .92 }, rim = { c: '#a4a9ad', r: .3, m: .85 }, chrome = { c: '#c9cdd0', r: .2, m: .9 };
const gloss = { c: '#0b0d0f', r: .12, m: .2 }, lamp = { c: '#eef3ff', r: .1, glow: LAMP.front }, red = { c: '#c01212', r: .2, glow: LAMP.rear }, dull = { c: '#4a0c0e', r: .12 }, plate = { c: '#dfe3e6', r: .5 }, amber = { c: '#d8791a', r: .25, glow: LAMP.turn };

const N = 4, SIDE = 9;                                  // points along half a nose, and along the side of the glasshouse
const seam = { c: '#0a0b0c', r: .8 }, mesh = { c: '#08090a', r: .75 }, slat = { c: '#2b2f33', r: .3, m: .6 }, spoke = { c: '#8d9296', r: .32, m: .8 }, barrel = { c: '#141516', r: .7 }, frame = { c: '#0b0c0d', r: .42 }, shutter = { c: '#b9bdbf', r: .45, m: .2 }, groove = { c: '#7b8082', r: .6 }, ink = { c: '#26406f', r: .5 }, lens = { c: '#737c83', r: .12, m: .7 }, handle = { c: '#ffffff', r: .28, m: .25, paint: 1 }, GAP = .009;      // m: how wide a gap between two panels looks, its shade included

// what stands on a number plate, in strokes: from x, y to x, y. Too small to read as a real number
const STROKES = { L: [[0, 0, 0, 1], [0, 0, 1, 0]], H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, .5, 1, .5]], 4: [[0, .5, 0, 1], [1, 0, 1, 1], [0, .4, 1, .4]], E: [[0, 0, 0, 1], [0, 0, 1, 0], [0, 1, 1, 1]], 7: [[0, 1, 1, 1], [1, 0, 1, 1]], F: [[0, 0, 0, 1], [0, 1, 1, 1], [0, .5, 1, .5]] };

function wheel(k, r, x, z, d, low, spokes = 5) {        // d: the side it faces
  const lathe = (p, n) => { const g = new LatheGeometry(p.map(([a, b]) => new Vector2(a * r, b)), n); g.rotateX(Math.PI / 2 * d); return g; };
  if (low) {                                            // the same look with flat spokes
    const on = [0, d > 0 ? 0 : Math.PI], tread = new CylinderGeometry(r, r, .2, 12), list = [...tread.index.array]; list.splice(d > 0 ? 108 : 72, 36); tread.setIndex(list);      // the side toward the axle is never seen
    k.add(tread, tyre, x, r, z, Math.PI / 2).add(new CircleGeometry(r * .68, 10), barrel, x, r, z + d * .11, ...on).add(new RingGeometry(r * .66, r * .725, 12), spoke, x, r, z + d * .13, ...on);
    for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2 + .3, c = Math.cos(a), s = Math.sin(a), at = (q, w) => [-1, 1].map((e) => [x + c * q * r - s * w * r * e, r + s * q * r + c * w * r * e, z + d * .13]), p = [at(.06, .1), at(.69, .13)]; k.loft(d > 0 ? p.reverse() : p, spoke, { keep: true }); } return;
  }
  // a tyre with a round shoulder and a flat side, the edge of the rim, the dark inside with the brake disc, and spokes that fork toward the rim
  k.add(lathe([[.6, -.1], [1, -.07], [1, .055], [.97, .095], [.74, .102]], 24), tyre, x, r, z);
  k.add(lathe([[.745, .1], [.725, .11], [.67, .02]], 24), spoke, x, r, z).add(new CircleGeometry(r * .68, 14), barrel, x, r, z + d * .015, 0, d > 0 ? 0 : Math.PI).add(new RingGeometry(r * .2, r * .46, 16), { c: '#7c8083', r: .32, m: .85 }, x, r, z + d * .03, 0, d > 0 ? 0 : Math.PI);
  for (let i = 0; i < spokes; i++) for (const e of [-1, 1]) {
    const a = i / spokes * Math.PI * 2 + .3, at = (q, off, w, h) => { const b = a + e * off, c = Math.cos(b), s = Math.sin(b); return [-1, 1].map((o) => [x + c * q * r - s * w * r * o, r + s * q * r + c * w * r * o, z + d * h]); }, [p, q] = at(.12, .28, .045, .078), [u, v] = at(.7, .17, .036, .1), deep = (t) => [t[0], t[1], t[2] - d * .035]; k.loft([[deep(p), p, q, deep(q)], [deep(u), u, v, deep(v)]], spoke, { flat: true });
  }
  k.cyl(r * .13, r * .17, .03, 10, spoke, x, r, z + d * .075, Math.PI / 2 * d);
}

// One shape with the wheels at its end, so that a moving car can leave them out and turn its own: `body` counts the numbers before them.
// The body is always drawn whole. Keep its parts in construction order, so
// at a depth tie the bus windows are drawn over the paint, then the bars.
function joined(k, wheels) {
  rank(k.parts);
  const w = new Kit(); wheels(w);
  const body = k.parts.reduce((n, p) => n + p.index.count, 0);
  const g = mergeGeometries([...k.parts, w.build()], false);
  g.userData.steps = []; g.userData.body = body;
  g.userData.lamps = [LAMP.front, LAMP.rear].map((l) => lampAt(g, l));
  g.computeBoundingSphere();
  return g;
}
function lampAt(g, glow) { const p = g.attributes.position, q = g.attributes.kit; let x = 0, y = 0, z = 0, n = 0; for (let i = 0; i < p.count; i++) if (Math.abs(q.getZ(i) - glow) < 2e-4) { x = Math.abs(p.getX(i)) > Math.abs(x) ? p.getX(i) : x; y += p.getY(i); z += Math.abs(p.getZ(i)); n++; } return [x, z / n, y / n]; }      // how far to the front or back, to the side, and up

// an invented number on a plate that looks along +x, or along -x with d = -1
function letters(k, c, x, y, d) {
  [...'LH4E7F'].forEach((_, i, l) => { for (const [a, b, e, f] of STROKES[l[(i * 5 + Math.round(c.L * 10 + c.r * 100)) % 6]]) { const m = (i - 2.5) * .041 + (i > 2 ? .011 : -.011); k.loft([y - .032 + b * .058, y - .032 + b * .058 + (f - b) * .058 + .009].map((q) => [m + a * .02 - .012, m + e * .02 - .003].map((o) => [x, q, -d * o])), ink, { keep: true }); } });
}

// The surfaces that the list of kinds names
const FACE = { housing: gloss, lamp, lens, amber, red, dull, mesh, slat, line: seam, foot: black, trim: { c: '#8f9498', r: .35, m: .7 } }, OVER = { lamp: 2, amber: 2, lens: 2, red: 2, slat: 2, trim: 2 };
// A narrow window bar can be too small for automatic ranking. Give each
// whole strip a minimum rank in the same units as Kit (two per layer).
const layer = (s, n) => ({ ...s, r: s.r + 2 * n });
const surround = layer(gloss, 1), windowGlass = layer(glass, 2), post = layer(seam, 3);
function car(c, low) {
  const k = new Kit(), rim = !low, half = c.L / 2, [fa, ra] = c.ax, arch = c.r + .055, p = c.square || 2, N1 = low ? 2 : N, wide = along(c.wide || [[-half, c.w * .97], [ra, c.w], [0, c.w * .982], [fa, c.w], [half, c.w * .9]]), [g0, g1] = c.glass || [.1, .91];
  const side = [.9, .3, -.4].filter((x) => c.ax.every((a) => Math.abs(x - a) > arch + .15)), turn = p > 2 ? [1, .97, .8, .45, 0, -.45, -.8, -.97, -1] : Array.from({ length: 9 }, (_, i) => Math.cos(i / 8 * Math.PI)), bend = low ? [1, .7, -.7, -1] : turn; for (const a of c.ax) side.push(...bend.map((t) => a + arch * t), a - arch - .02, a + arch + .02); side.sort((a, b) => b - a);
  const pts = outline({ x: half, ...c.front }, { x: -half, ...c.back }, wide, side, N1), top = along(c.top), body = tub({ pts, low: along([[-half, c.sill + .05], [-half + .5, c.sill], [half - .5, c.sill], [half, c.sill + .02]]), top, side: along(c.flank), nose: along(c.nose), tail: along(c.tail), L: c.L, arches: c.ax.map((x) => [x, arch, c.r, p]) }), n = body.n;
  body.around(k, paint, low ? [0, .4, .78, 1] : [0, .1, .4, .74, .92, 1]); body.lid(k, paint, 1, .035, low ? [1, .6, 0] : [1, .93, .6, 0]);
  // the glasshouse: a straight foot, and a roof whose line falls towards both ends
  const { foot: [fx, bx, fw], roof: [rx, qx, rw], line, crown, bow, wall } = c.cab, roof = along(line), ring = (x0, x1, w, b, r) => { const a = outline({ x: x0, w, r, bow: b }, { x: x1, w, r, bow: b * .6 }, () => w, [], N1), i = N1 * 2 + 1, l = []; for (let q = 1; q < SIDE; q++) { const t = q / SIDE; l.push([wall ? lerp(wall, qx + .15, (q - 1) / (SIDE - 2)) : lerp(a[i - 1][0], a[i][0], t), w + Math.sin(t * Math.PI) * .03]); } return [...a.slice(0, i), ...l, ...a.slice(i)]; };
  const F = ring(fx, bx, fw, bow, .12), R = ring(rx, qx, rw, bow / 2, .1), cab = new Skin(F.length - 1, (i, v) => { const [x, z] = F[i], [X, Z] = R[i], b = Math.sin(v * Math.PI) * .025; return [lerp(x, X, v) + (i < 4 ? b : i > F.length - 5 ? -b : 0), lerp(top(x) - .02, roof(X), v ** .97), lerp(z, Z, v) + (i > 4 && i < F.length - 5 ? b : 0)]; }), m = cab.n, big = low ? .5 : 1, e = N1 * 2;
  cab.around(k, paint, low ? [0, 1] : [0, .5, 1]); cab.lid(k, c.cab.dark ? glass : paint, 1, crown, low ? [1, 0] : [1, .9, .5, 0]);
  cab.patch(k, surround, -e + .8 * big, e - .8 * big, Math.max(.01, g0 - .07), g1 + .04, .016, low ? 1 : 2, false, rim); cab.patch(k, windowGlass, -e + 1.1 * big, e - 1.1 * big, g0, g1, .031, low ? 1 : 2, false);
  if (c.gate === 'roll') { cab.back(k, shutter, m - 3.2 * big, .02, .84, .016, low ? 1 : 2, rim); if (!low) for (let i = 1; i < 7; i++) cab.back(k, groove, m - 3.2, .02 + i * .117, .029 + i * .117, .03, 1); }
  else if (c.gate === 'doors') { const [a, b] = [m - 3.3 * big, m - .5 * big]; for (const [s, d, x, l, h, f] of [[surround, .016, 0, .16, .84, rim], [windowGlass, .031, .25 * big, .21, .79, false]]) cab.patch(k, s, a + x, b - x, l, h, d, 1, true, f); for (const q of [cab, body]) q.back(k, seam, q.n - .02, q === cab ? .02 : .3, .97, .016, 1); }
  else { cab.back(k, surround, m - e + .85 * big, .1, .93, .018, low ? 1 : 2, rim); cab.back(k, windowGlass, m - e + 1.1 * big, .16, .88, low ? .036 : .033, low ? 1 : 2); }
  // The same x can land halfway across a sloping windshield. Stop the side
  // glass at the corners, before its surround runs over the front or back.
  const pane = c.pane.map(([x, a, b]) => [clamp(cab.find(x), e - .5 * big, m - e + .5 * big), a, b]);
  const grown = pane.map(([u, a, b], i) => [u + (i ? i === pane.length - 1 ? .12 : 0 : -.12) * big, Math.max(.01, a - .06), b + .035]);
  cab.shape(k, surround, grown, .016, low ? 1 : 3, rim); cab.shape(k, windowGlass, pane, .031, low ? 1 : 2); for (const x of c.posts) cab.post(k, post, x + .03, x - .02, .085, .07, .91, low ? .056 : .047, low ? 1 : 2);
  // both faces
  const V = (y, u) => { const a = body.at(u, 0)[1], b = body.at(u, 1)[1]; return Math.min(.985, Math.max(0, (y - a) / (b - a))); };
  for (const [list, tail] of [[c.face, false], [c.rear, true]]) for (const [what, places, { fine } = {}] of list) {
    if (low && (fine || what === 'line')) continue; const line = what === 'line', over = OVER[what] || 1; body.shape(k, FACE[what], places.map(([s, a, b = a + GAP]) => { const u = body.along(s, tail); return [u, V(a, u), V(b, u)]; }), line ? .014 : over === 2 ? .034 : .018, !low && what === 'foot' ? 2 : 1, rim && !line && over === 1);
  }
  const plates = [c.plate[0], c.plate2?.[0] ?? c.plate[1]].map((y, i) => body.out(i ? n : 0, V(y, i ? n : 0), .042)); plates.forEach(([x, y], i) => { const d = i ? -1 : 1; k.box(.012, .15, .3, plate, x + d * .004, y, 0); if (!low) letters(k, c, x + d * .0105, y, d); });
  // the foot: dark sills, and dark cladding around the wheels where a kind has it
  const skirt = c.sill + (c.clad || .045), wrap = (list, tail) => { const f = list.find(([what]) => what === 'foot'); return body.along(f ? f[1].at(-1)[0] : 0, tail); }; for (const [u0, u1] of [[wrap(c.face, false), body.find(fa + arch + .03)], [body.find(fa - arch - .02), body.find(ra + arch + .02)], [body.find(ra - arch - .03), wrap(c.rear, true)]]) { if (u1 - u0 < .1) continue; body.shape(k, black, [[u0, 0, V(skirt, u0)], ...(low ? [] : [u0 * .5 + u1 * .5].map((u) => [u, 0, V(skirt, u)])), [u1, 0, V(skirt, u1)]], .022, 1); } k.box(c.L * .8, .4, c.w * 1.2, black, 0, c.sill + .24, 0);
  // the gaps between the doors, the hood and the bed
  for (const x of c.doors) body.patch(k, seam, body.find(x + GAP / 2), body.find(x - GAP / 2), low ? .08 : .06, .985, .016, low ? 3 : 9);
  const q = cab.out((e + .7 * big), .12, .1), M = c.big || 1; if (low) for (const z of [1, -1]) k.box(.1, .15 * M, .19, paint, q[0], q[1] + .05 * M, z * (q[2] + .03)).loft([-.005, .105 * M].map((h) => [-.085, .085].map((w) => [q[0] - .065, q[1] + h, z * (q[2] + .03) + w])), gloss, { keep: true }); else {
    for (const x of c.doors.slice(1, 3)) body.shape(k, handle, [x + .26, x + .07].map((q) => [body.find(q), .862, .884]), .024, 1, true);
    { const [z0, x1] = c.hood; for (const s of [1, -1]) k.loft(Array.from({ length: 6 }, (_, i) => { const x = lerp(x1, half - .2, i / 5), w = s * lerp(z0, z0 - .1, (i / 5) ** 2), y = top(x) + .035 * (1 - (Math.abs(w) / (wide(x) * .93)) ** 4) + .012; return [[x, y, w - GAP / 2], [x, y, w + GAP / 2]]; }), seam); }
    for (const z of [1, -1]) k.loft([[.07, .02], [.03, .085], [-.05, .09], [-.06, .06]].map(([x, h]) => [[-1, -h * .3], [-.94, h * .55], [-.62, h], [.6, h * .92], [.95, h * .5], [1, -h * .35], [.7, -h * .75], [-.75, -h * .75]].map(([a, b]) => [q[0] + x, q[1] + (.05 + b) * M, z * (q[2] + .03 + a * .1)])), paint, { closed: true, caps: true }).box(.05, .03, .12, black, q[0], q[1] - .01, z * (q[2] - .06)).box(.012, .1 * M, .16, gloss, q[0] - .074, q[1] + .05 * M, z * (q[2] + .03));
    if (c.rails) for (const z of [1, -1]) k.tube([[rx - .15, roof(rx - .15) + .01, z * (rw - .05)], [rx - .4, roof(rx - .4) + .06, z * (rw - .045)], [qx + .4, roof(qx + .4) + .06, z * (rw - .045)], [qx + .1, roof(qx + .1) + .01, z * (rw - .05)]], .016, seam, 7, 4);
  }
  // the lip around each wheel, down to the sill where it is cladding, and the dark behind it
  if (!low || c.clad > .06) for (const a of c.ax) for (const z of [1, -1]) {
    const lip = c.lip || .022, foot = c.clad ? [c.sill + .004] : [], L = (o, r, f) => [...foot.map((y) => [bend[0], y]), ...bend.map((t) => [t]), ...foot.map((y) => [bend.at(-1), y])].map(([t, h]) => { const x = a + r * t, y = h || c.r + r * arc(t, p), u = body.find(x); return [x, y, z * (body.at(u, V(y, u))[2] * f + o)]; }), put = (a, b, s) => k.loft(z > 0 ? [a, b] : [b, a], s, { keep: true });
    put(L(c.clad ? .03 : .022, arch + lip, 1), L(c.clad ? .03 : .022, arch - .004, 1), c.clad ? black : paint); if (!low) put(L(.022, arch - .002, 1), L(0, arch - .002, .6), black);
  }
  if (c.bed) { const [a, b] = c.bed; k.box(a - b, .02, (c.w - .13) * 2, black, (a + b) / 2, top(a) + .045, 0); }
  return joined(k, (w) => { for (const x of c.ax) for (const z of [1, -1]) wheel(w, c.r, x, z * (wide(x) - (low ? .145 : .13)), z, low, c.spokes); });
}

// Letters of the sign above the driver, seven rows of five dots, each row a number.
const DOTS = { D: [30, 17, 17, 17, 17, 17, 30], O: [14, 17, 17, 17, 17, 17, 14], W: [17, 17, 17, 21, 21, 27, 17], N: [17, 25, 25, 21, 19, 19, 17], T: [31, 4, 4, 4, 4, 4, 4], A: [14, 17, 17, 31, 17, 17, 17], X: [17, 17, 10, 4, 10, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
  S: [15, 16, 16, 14, 1, 1, 30], L: [16, 16, 16, 16, 16, 16, 31], E: [31, 16, 16, 30, 16, 16, 31], Y: [17, 17, 10, 4, 4, 4, 4], P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17], K: [17, 18, 20, 24, 20, 18, 17], U: [17, 17, 17, 17, 17, 17, 14], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], H: [17, 17, 17, 31, 17, 17, 17], G: [14, 17, 16, 23, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], ' ': [0, 0, 0, 0, 0, 0, 0] };
// writes a word in the middle of a plate that looks along +x, or along -x with d = -1: each row of lit dots is made of bars
function write(k, word, s, x, y, h, d = 1) {
  const p = h / 7, long = word.length * 6 - 1;
  [...word].forEach((l, i) => DOTS[l].forEach((bits, r) => { for (let c = 0; c < 5; c++) { let n = 0; while (c + n < 5 && bits >> (4 - c - n) & 1) n++; if (!n) continue; const at = (i * 6 + c - long / 2) * p, m = y + (3 - r) * p, end = (q) => [-1, 1].map((e) => [x, m + e * p * .4, -d * q]); k.loft([end(at + n * p - p * .1), end(at + p * .1)], s, { keep: true }); c += n; } }));
}

function bus(low) {
  const white = { c: '#e6e9e8', r: .32, m: .05 }, teal = { c: '#0e5f63', r: .32, m: .05 }, sun = { c: '#e0a63a', r: .35 }, frame = { c: '#6b7073', r: .4, m: .5 }, L = 12.2, half = L / 2, ax = [3.7, -3.05], arch = .58, k = new Kit(), f = low ? 2 : 3, step = low ? 3 : 8, side = low ? [1.2, -1.2, -1.9, -4.3, -5.2] : [5.4, 4.9, 2.4, 1.2, 0, -1.2, -1.9, -4.2, -4.8, -5.4];
  for (const a of ax) { for (let i = 0; i <= step; i++) side.push(a + arch * Math.cos(i / step * Math.PI)); side.push(a - arch - .02, a + arch + .02); } side.sort((a, b) => b - a);
  const pts = outline({ x: half, w: 1.27, r: .24, bow: .16 }, { x: -half, w: 1.27, r: .16, bow: .04 }, () => 1.27, side, f), body = tub({ pts, low: () => .34, top: () => 3, side: along([[0, .975], [.12, 1], [.86, 1], [.95, .985], [1, .95]]), nose: along([[.34, .06], [.7, 0], [1.2, .02], [3, .26]]), tail: along([[.34, .06], [.8, 0], [3, .06]]), L, arches: ax.map((x) => [x, arch, .49]) }), n = body.n, u = (x) => body.find(x), c = f * 2;
  const V = (y) => (q) => { const a = body.at(Math.abs(q), 0)[1]; return Math.max(0, ((typeof y === 'function' ? y(q) : y) - a) / (3 - a)); };
  body.around(k, white, low ? [0, .2, .9, 1] : [0, .1, .25, .45, .75, .88, .95, 1]); body.lid(k, white, 1, .09, low ? [1, 0] : [1, .9, .5, 0]); k.box(L * .9, .4, 1.7, black, 0, .62, 0);
  // the colours: a band along the foot that sweeps up at the back
  const sweep = (q) => lerp(.94, 2.86, Math.min(1, Math.max(0, (-1.9 - body.at(q, .5)[0]) / 2.4)) ** 1.3), wave = [u(-1.9), n]; body.patch(k, teal, 0, wave[0], V(.42), V(.93), .02, 2); body.patch(k, teal, ...wave, V(.42), V(sweep), low ? .03 : .026, low ? 4 : 8); body.patch(k, sun, u(5.4), wave[0], V(.95), V(1.01), .036);
  // one dark band of windows, the windshield, the sign above it, and two doors on the right
  const room = layer({ ...glass, glow: LAMP.inside }, 2), door = layer({ ...gloss, glow: LAMP.inside }, 2);
  const bar = layer(black, 3), jamb = layer(frame, 3);
  body.patch(k, room, u(5.3), u(-5.2), V(1.42), V(2.42), .052, low ? 1 : 2); body.patch(k, glass, -c + .5, c - .5, V(1.02), V(2.4), .052, low ? 1 : 3, false); body.patch(k, gloss, -c + .7, c - .7, V(2.46), V(2.86), .052, 1, false); body.patch(k, room, n - c + 1.2, n, V(1.75), V(2.5), .052);
  const back = body.at(n, .2)[0];
  for (const [a, b] of [[5.5, 4.4], [.1, -1.3]]) { body.patch(k, door, u(a), u(b), V(.42), V(2.5), low ? .09 : .068, low ? 1 : 3, false); for (const x of [a - .03, (a + b) / 2, b + .03]) body.patch(k, jamb, u(x + .025), u(x - .025), V(.44), V(2.48), low ? .115 : .084, low ? 1 : 3, false); }
  { const b = low ? 2 / 3 : 1; body.patch(k, gloss, c - 3.1 * b, c - .2 * b, V((u) => .64 + .05 * (c - u) / b / 3), V((u) => .84 + .05 * Math.max(0, 1 - (c - u) / b / 3)), .052); body.patch(k, lamp, c - 2.9 * b, c - .4 * b, V((u) => .8 + .05 * Math.max(0, 1 - (c - u) / b / 3)), V((u) => .825 + .05 * Math.max(0, 1 - (c - u) / b / 3)), .068);
    for (const [a, b2] of [[2.7, 2.1], [1.95, 1.35]]) body.patch(k, lens, c - a * b, c - b2 * b, V(.7), V(.785), .068); body.patch(k, amber, c - 1.15 * b, c - .45 * b, V(.69), V(.79), .068); body.patch(k, black, -c, c, 0, V(.41), .024, 1, false); const [px] = body.out(0, V(.56)(0), .04); k.box(.012, .15, .3, plate, px, .56, 0); }
  for (const z of [1, -1]) k.box(.05, .56, .18, dull, back - .035, 1.15, z * .98).box(.03, .2, .13, red, back - .07, 1.27, z * .98).box(.03, .1, .13, amber, back - .07, 1.0, z * .98);
  for (const x of [2.75, 1.45, -2.3, -3.6]) body.patch(k, bar, u(x + .035), u(x - .035), V(1.42), V(2.42), .068, low ? 1 : 2);
  k.box(.03, .6, 1.5, black, back - .025, .95, 0); for (let i = 0; i < 5; i++) k.box(.02, .035, 1.36, frame, back - .055, .75 + i * .1, 0); k.box(.012, .15, .3, plate, back - .035, 1.4, 0);
  for (const [x, l, w, h] of [[2.6, 1.9, 1.5, .2], [-2.6, 2.6, 1.7, .26]]) k.box(l, h, w, white, x, 3.07 + h / 2, 0).box(l * .7, .02, w * .6, frame, x, 3.08 + h, 0);
  for (const z of [1, -1]) k.box(.07, .42, .2, black, half + .16, 2.2, z * 1.24);
  if (!low) {
    body.patch(k, bar, u(4.2), u(.3), V(2.1), V(2.135), .068); body.patch(k, bar, u(-1.5), u(-5.2), V(2.1), V(2.135), .068);
    for (const z of [1, -1]) { k.rod([half - .3, 2.6, z * 1.12], [half + .16, 2.42, z * 1.2], .018, black, 5).box(.012, .36, .16, chrome, half + .118, 2.2, z * 1.24); for (const a of ax) k.loft((z > 0 ? [0, 1] : [1, 0]).map((q) => Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI; return [a + arch * Math.cos(t), .49 + arch * Math.sin(t), z * (q ? .75 : 1.24)]; })), black, { keep: true }); }
    // the rack for two bicycles, folded up
    const steel = { c: '#25282a', r: .5, m: .5 }, X = half + .1; for (const y of [.62, .86]) k.tube([[X - .14, y, -.75], [X + .06, y, -.7], [X + .06, y, .7], [X - .14, y, .75]], .018, steel, 12, 5); for (const z of [-.5, 0, .5]) k.rod([X + .06, .5, z], [X + .06, .98, z], .014, steel, 5);
  }
  return joined(k, (w) => { for (const x of ax) for (const z of [1, -1]) wheel(w, .49, x, z * 1.13, z, low, 8); });
}

// The lit sign on the roof of a taxi, the word on both faces.
// Where buses say they go: parts of town, not the lines of any bus company. All words lie in one shape, each marked by its
// metal number, and the material in drive.js shows the one that belongs to the bus.
export const PLACES = ['DOWNTOWN', 'STANLEY PARK', 'UBC', 'HASTINGS', 'GRANVILLE'], LED = '#ffb52e', SIGN = [5.9263, 2.66];       // the middle of the plate above the windshield
export function busSigns() { const k = new Kit(); PLACES.forEach((w, i) => write(k, w, { c: LED, r: .5, m: (i + 1) / 10, glow: LAMP.sign }, SIGN[0], SIGN[1], w.length > 9 ? .15 : .2)); return k.build(); }
export function taxiSign() { const k = new Kit(), at = [-.5, 1.415]; k.box(.2, .05, .72, black, at[0], at[1] + .025, 0).loft([[.11, .05], [.09, .2], [-.09, .2], [-.11, .05]].map(([x, h]) => [[at[0] + x, at[1] + h, -.33], [at[0] + x, at[1] + h, .33]]), { c: '#f4e6b8', r: .4, glow: LAMP.sign }); for (const d of [1, -1]) write(k, 'TAXI', { c: '#15130c', r: .6 }, at[0] + d * .122, at[1] + .125, .11, d); return k.build(); }

// The two poles of a trolley bus: they start at the pivot on the roof and lie backward, 6.2 m long, a shoe on each end.
export const POLE = { x: -.9, y: 3.42, L: 6.2 };
export function poles() { const k = new Kit(), dark = { c: '#25282a', r: .5, m: .4 }; for (const z of [.3, -.3]) k.rod([0, 0, z], [-POLE.L, 0, z], .032, dark, 6).box(.22, .06, .07, dark, -POLE.L + .05, .01, z).box(.5, .07, .12, dark, .05, -.03, z); return k.build(); }

// A wheel that turns, of radius 1, for the moving cars.
export function turningWheel() { const k = new Kit(); wheel(k, 1, 0, 0, 1, false, 5); return k.build().translate(0, -1, 0); }

// The number of a kind is its place in this list. A taxi is a sedan with a sign on its roof.
export const CAR_KINDS = ['sedan', 'hatch', 'suv', 'van', 'bus', 'pickup', 'sport', 'delivery', 'taxi'], BUS = 4, TAXI = 8;
// m from the eye: closer than this a car has all its parts. The simple shape has the same colours in the same places, so nobody sees the change
export const allParts = (reach) => 34 * Math.max(.7, reach);
export const carShape = (kind) => kind === TAXI ? 0 : kind;
export const carModels = () => CAR_KINDS.slice(0, TAXI).map((n) => n === 'bus' ? [bus(false), bus(true)] : [car(KINDS[n], false), car(KINDS[n], true)]);
// A parked car seen from afar, one metre each way and stretched to size: a body with a dark foot, windows and a roof, 18 triangles.
// It makes room for the model closer than `near` and sinks into the ground at the end of its reach.
export function carBlock(near, reach) {
  const pos = [], col = [], kit = [], W = [1, 1, 1], G = [.02, .025, .03], B = [.02, .02, .022], ring = (y, a, b, w) => [[a, y, w], [b, y, w], [b, y, -w], [a, y, -w]], quad = (q, c) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i]); col.push(...c[i]); kit.push(c === GLASS ? .1 : .35, .1, 0, 0); } }, GLASS = [G, G, G, G];
  const skin = (lo, hi, c) => { for (let i = 0; i < 4; i++) quad([lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]], c); }, a = ring(.06, -.49, .49, .47), b = ring(.62, -.5, .5, .5), c = ring(.98, -.28, .1, .36), d = ring(.62, -.44, .27, .45); skin(a, b, [B, B, W, W]); quad(b, [W, W, W, W]); skin(d, c, GLASS); quad(c, [W, W, W, W]);
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setAttribute('kit', new Float32BufferAttribute(kit, 4)); g.computeVertexNormals(); const at = { value: near }, end = { value: reach };
  const mat = kitMaterial({ key: 'block', vPars: 'uniform float uNear, uEnd;', vMain: 'float far_ = distance(cameraPosition, instanceMatrix[3].xyz); transformed *= step(uNear, far_) * smoothstep(uEnd, uEnd * .8, far_);', patch: { uniforms: { uNear: at, uEnd: end } } }); return { geo: g, mat, near: at, end };
}
const each = (f) => CAR_KINDS.map((n) => { const k = n === 'taxi' ? 'sedan' : n; return f(KINDS[k]); });
export const CAR_SIZE = each((c) => c ? [c.L, c.H, c.w * 2] : [12.2, 3.1, 2.54]);               // length, height, width in metres
export const CAR_LENGTH = CAR_SIZE.map((s) => s[0]), CAR_TOP = CAR_SIZE.map((s) => s[1]);
export const CAR_AXLES = each((c) => c ? [...c.ax, c.r] : [3.7, -3.05, .49]);                                      // front, rear, and the radius of a wheel
// common Canadian car colours, most frequent first
const CAR_PAINT = ['#d9dbda', '#d9dbda', '#e8e8e6', '#1c1e20', '#1c1e20', '#24272b', '#6f7478', '#6f7478', '#94999c', '#a9adaf', '#1f3a5c', '#28486e', '#8a1c1c', '#7a1f22', '#3f4a3d', '#a89a7e'];
const OWN = { van: ['#e8e8e6', '#e8e8e6', '#e8e8e6', '#94999c', '#24272b', '#1f3a5c'], delivery: ['#e8e8e6', '#e8e8e6', '#5a3d2b', '#c9b27c', '#3c6e8f'], sport: ['#d8a013', '#b3201a', '#d9571b', '#e8e8e6', '#1c1e20', '#2f7d4f'], taxi: ['#e2a512'] };
const tones = CAR_KINDS.map((n) => (OWN[n] || CAR_PAINT).map((h) => { const c = new Color(h); return [c.r, c.g, c.b, 1]; }));
export const carTone = (kind, seed) => tones[kind][seed % tones[kind].length];
// which kinds there are at the curb and on the road, each with its share. Sports cars are rare.
const pick = (l) => (r) => { for (const [k, p] of l) if ((r -= p) < 0) return k; return 0; };
const parked = pick([[0, .29], [1, .2], [2, .36], [3, .05], [5, .09], [6, .01]]); export const drivenKind = pick([[0, .29], [1, .16], [2, .33], [5, .08], [3, .04], [7, .035], [8, .05], [6, .015]]);
export const carKind = (seed) => parked((seed * 7919 % 1000) / 1000);
// Whether a parked car is there when only a share of the places is taken. Always the same cars for the same share.
export const isParked = (seed, share) => share >= 1 || seed % 1009 / 1009 < share;
