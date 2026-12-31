// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: Claude Opus 5.6, GPT Astra 6.3. Loaded by the tile worker as a part of its own.
//
// The outlines of a lawn and of the path beside it were rounded to centimetres each on its own, so that hair-thin cracks are left
// between them, with the sea or the sky shining through. A strip of 5 cm runs on from the lawn to just below its neighbour and closes
// them, up or down a small step too. Paving slabs laid beside a path get one as well. Where there is no crack, no neighbour, or a wall between the two, there is no strip.
// Two edges that touch from above can still lie one over the other, where only one of them has a corner: seen from low down that is a crack as well. Higher
// steps are left to the risers below, which know where a curb stands: a strip there would hang over the road in front of the curb.
//
// Where two pieces meet at different heights and no curb or wall stands between them, the same view opens below the upper one: a riser
// closes it there. Ground ought to meet level, see tools/check-paving.mjs, but nobody may ever look through it.
import { lawn, paved } from './foot.js';
import { FINE } from './tuck.js';

const HEM = .05, SLIM = .012, TUCKED = .008, STEPS = .15, CRACK = .0015, LIP = .01;      // m: how wide the strip is, and where only a low step is to be closed, how far below the neighbour it ends, over which step it goes, and from which width and which height on a crack counts
export { depths, edges } from './bridge.js';
export { bends, dip, fold, ramps } from './ramps.js'; export { tops } from './tops.js';      // come along, so that the worker itself stays a small file
const RISE = [.045, 1.5], CAP = .3, ASIDE = .02, HAIR = .003, CURB = 12, GRANITE = 13, EARTH = 9, SLAB = 24, BARE = new Set([CURB, 16, 31, 32]);      // m: from which step on and up to which one a riser is drawn, how far down a face closes the gap below the cap of a seawall, always by that much, because boulders are uneven, how far beside the edge the neighbour is looked for, and below which width a triangle gets none; materials as in tile.worker.js: curbs, rails and rocks have sides of their own
export function seams(P, N, A, I, lawns) {
  const end = I.n, pos = P.a, own = new Map(), rest = new Map(), faces = new Map(), flat = new Uint8Array(end / 3), grid = new Int32Array(160000), inTile = (v) => Math.min(399.999, Math.max(0, v));
  const at = (v) => Math.round(pos[v * 3] * 200) * 131072 + Math.round(-pos[v * 3 + 2] * 200), name = (a, b) => { const p = at(a), q = at(b); return (Math.min(p, q) % 67108859) * 134217689 + Math.max(p, q) % 134217689; };
  // the edges of lawns that no other piece shares
  for (const lawn of [true, false]) for (let q = 0; q < end; q += 3) {
    if (Math.abs(N.a[I.a[q] * 4 + 1]) < 40 || lawns.has(A.a[I.a[q] * 4]) !== lawn) continue; flat[q / 3] = 1;      // not on walls
    for (let e = 0; e < 3; e++) { const a = I.a[q + e], b = I.a[q + (e + 1) % 3], k = name(a, b); if (own.has(k)) own.set(k, null); else if (lawn) own.set(k, [a, b]); }
  }
  // the edges of everything else, and how far up the curbs and walls reach that stand already
  const cell = (x, y) => (y * 4 | 0) * 1601 + (x * 4 | 0);
  // a splinter of ground too narrow to be seen: with a riser on each side it would stand there as a thin board. Its wide neighbour gets the riser
  const hair = (t) => { const [a, b, c] = t.map((v) => v * 3), ux = pos[b] - pos[a], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vz = pos[c + 2] - pos[a + 2]; return Math.abs(ux * vz - vx * uz) < HAIR * Math.max(Math.hypot(ux, uz), Math.hypot(vx, vz), Math.hypot(vx - ux, vz - uz)); };
  for (let q = 0; q < end; q += 3) {
    const t = [I.a[q], I.a[q + 1], I.a[q + 2]], up = N.a[t[0] * 4 + 1]; if (up > 40) { if (!BARE.has(A.a[t[0] * 4]) && (lawns.has(A.a[t[0] * 4]) || !hair(t))) for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], k = name(a, b) + Math.round((pos[a * 3 + 1] + pos[b * 3 + 1]) * 12) * 65537; rest.set(k, rest.has(k) ? null : [a, b]); } continue; }
    if (up < -40) continue; const [a, b, c] = t.map((v) => v * 3), lo = Math.min(pos[a + 1], pos[b + 1], pos[c + 1]), hi = Math.max(pos[a + 1], pos[b + 1], pos[c + 1]);
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { const dx = pos[v] - pos[u], dz = pos[v + 2] - pos[u + 2], n = Math.ceil(Math.hypot(dx, dz) * 5); for (let i = 0; i <= n; i++) { const k = cell(pos[u] + dx * i / (n || 1), -pos[u + 2] - dz * i / (n || 1)), f = faces.get(k); if (!f) faces.set(k, [lo, hi]); else { if (lo < f[0]) f[0] = lo; if (hi > f[1]) f[1] = hi; } } }
  }
  // how much higher or lower the ground lies at each of these spots
  const look = (spots) => {
    grid.fill(0); const cells = [[]]; for (const s of spots) { const k = (-s.z | 0) * 400 + (s.x | 0); if (!grid[k]) { grid[k] = cells.length; cells.push([]); } cells[grid[k]].push(s); }
    for (let q = 0; q < end; q += 3) {
      if (!flat[q / 3]) continue; const a = I.a[q] * 3, b = I.a[q + 1] * 3, c = I.a[q + 2] * 3, ax = pos[a], az = pos[a + 2], bx = pos[b] - ax, bz = pos[b + 2] - az, cx = pos[c] - ax, cz = pos[c + 2] - az, w = bx * cz - cx * bz; if (Math.abs(w) < 1e-6) continue;
      const i0 = ax + Math.min(0, bx, cx) | 0, i1 = Math.min(399, ax + Math.max(0, bx, cx)), j1 = Math.min(399, -az - Math.min(0, bz, cz));
      for (let j = -az - Math.max(0, bz, cz) | 0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const g = grid[j * 400 + i]; if (g) for (const s of cells[g]) {
        const x = s.x - ax, z = s.z - az, u = (x * cz - cx * z) / w, v = (bx * z - x * bz) / w; if (u < 0 || v < 0 || u + v > 1) continue;
        const d = pos[a + 1] * (1 - u - v) + pos[b + 1] * u + pos[c + 1] * v - s.y; if (s.d === null || Math.abs(d) < Math.abs(s.d)) {
          const m = A.a[I.a[q] * 4]; s.d = d; s.shore = m === 31 || m === 32;
        }
      } }
    }
  };
  let hems = []; for (const h of own.values()) if (h) {      // the triangle lies to the left of a to b, seen from above
    const a = h[0] * 3, b = h[1] * 3, ax = pos[a], ay = pos[a + 1], az = pos[a + 2], dx = pos[b] - ax, dy = pos[b + 1] - ay, dz = pos[b + 2] - az, l = Math.hypot(dx, dz), n = Math.ceil(l / .9) * 2;
    if (l < .02 || [2 * ax + dx, -2 * az - dz].some((v) => v < .1 || v > 799.9)) continue;      // not along the border of the tile
    const spot = (t, off) => ({ x: inTile(ax + dx * t - dz / l * off), y: ay + dy * t, z: -inTile(-az - dz * t - dx / l * off), d: null }), row = (off) => Array.from({ length: n + 1 }, (_, i) => spot(off === CRACK ? (i + .5) / (n + 1) : i / n, off)); hems.push({ h, row, beside: row(CRACK) });
  }
  look(hems.flatMap((o) => o.beside)); const low = (l) => l.every((s) => Math.abs(s.d) < RISE[0]); hems = hems.filter((o) => (o.open = o.beside.some((s) => s.d === null)) || (o.beside.some((s) => Math.abs(s.d) > LIP) && low(o.beside))); for (const o of hems) o.all = o.row(o.open ? HEM : SLIM); look(hems.flatMap((o) => o.all)); hems = hems.filter((o) => o.open || low(o.all));
  const even = (l) => { const n = l.length - 1, p = l[0].d, r = l[n].d; return l.every((s, i) => s.d !== null && Math.abs(s.d - p - (r - p) * i / n) < TUCKED); };      // the step changes evenly along these spots
  for (const { h: [a, b], all } of hems) {      // the strip bends every 90 cm where the neighbour doesn't run as straight as the lawn
    const n = all.length - 1, step = even(all) ? n : 2; let last = 0;
    for (let i = 0; i < n; i += step) {
      const three = [all[i], all[i + step / 2], all[i + step]], near = three.find((s) => s.d !== null), bent = last; last = 0; if (!near || three.some((s) => Math.abs(s.d) > STEPS)) continue; last = P.n / 3 + (bent ? 0 : 1);
      for (const [v, s] of bent ? [[b, three[2]]] : [[a, three[0]], [b, three[2]]]) { P.push(s.x, s.y + (s.d ?? near.d) - TUCKED, s.z); N.push(N.a[v * 4], N.a[v * 4 + 1], N.a[v * 4 + 2], 0); A.push(A.a[v * 4], A.a[v * 4 + 1], 0, 0); } I.push(a, bent || last - 1, last);
    }
    if (last) I.push(a, last, b);
  }
  // the risers
  const steps = []; for (const e of rest.values()) if (e) {
    const a = e[0] * 3, b = e[1] * 3, ax = pos[a], ay = pos[a + 1], az = pos[a + 2], dx = pos[b] - ax, dy = pos[b + 1] - ay, dz = pos[b + 2] - az, l = Math.hypot(dx, dz), n = Math.ceil(l / .9); if (l < .05 || [2 * ax + dx, -2 * az - dz].some((v) => v < .1 || v > 799.9)) continue;
    steps.push({ e, n, nx: -dz / l, nz: dx / l, at: Array.from({ length: n + 1 }, (_, i) => { const t = Math.min(1 - .01 / l, Math.max(.01 / l, i / n)); return { x: inTile(ax + dx * t - dz / l * ASIDE), y: ay + dy * t, z: -inTile(-az - dz * t - dx / l * ASIDE), d: null, t: i / n }; }) });
  }
  look(steps.flatMap((o) => o.at));
  const shut = (s) => { let lo = 99, hi = -99; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const f = faces.get(cell(s.x + i * .25, -s.z + j * .25)); if (f) { lo = Math.min(lo, f[0]); hi = Math.max(hi, f[1]); } } return Math.min(hi, s.y) - Math.max(lo, s.y + s.d) > -s.d * .6; };
  for (const { e: [a, b], at, nx, nz } of steps) {
    const cap = I.shoreCaps?.get(a) === b, low = (l) => Math.min(...l.map((s) => s.d ?? 0));
    // what the side between two spots is made of, 0 where there is none
    const made = at.map((s, i) => {
      const two = [at[i - 1], s]; if (!i || !two.some((s) => s.d !== null && s.d < -RISE[0] && s.d > -RISE[1] && !shut(s)) || two.some((s) => s.d === null ? cap : s.d < -(cap ? CAP : RISE[1]))) return 0;      // where the drop below a cap is deeper, the wall behind it closes it
      // A tall riser from paving to the foreshore continues the wall down to
      // the water. A bright strip of curb here would cut across the rockweed.
      const masonry = A.a[a * 4] === 3 && two.some((s) => s.shore && s.d < -CAP);
      return cap || masonry ? GRANITE : lawns.has(A.a[a * 4]) && A.a[a * 4] !== SLAB ? EARTH : CURB;
    });
    // one side goes on for as long as it is made of the same and its lower edge runs straight: that lies ASIDE in the ground, more than it can be off
    for (let i = 1, j; i < at.length; i = j) {
      const m = made[i]; j = i + 1; if (!m) continue; while (made[j] === m && (cap || even(at.slice(i - 1, j + 1)))) j++;
      const k = P.n / 3, two = [at[i - 1], at[j - 1]]; for (const up of [0, 1]) for (const s of two) { P.push(pos[a * 3] + (pos[b * 3] - pos[a * 3]) * s.t, s.y + (up ? 0 : (cap ? -CAP : s.d ?? low(two)) - ASIDE), pos[a * 3 + 2] + (pos[b * 3 + 2] - pos[a * 3 + 2]) * s.t); N.push(nx * 127, 0, nz * 127, 0); A.push(m, 0, 0, 0); } I.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
  }
}

// What lies underfoot, one number for each square metre of a tile and 255 where there is nothing: for the sounds, so that the page
// need not keep the shapes themselves. And how far the drawn lawn lies above the land's own height there, in steps of 2 mm (-128: no
// lawn): its triangles are up to some metres long and cut corners by a few centimetres, as much as a blade of grass is long.
export function underfoot(P, A, I, level) {
  const o = new Uint8Array(160000).fill(255), rise = new Int8Array(160000).fill(-128); for (let q = 0; q < I.n; q += 3) {
    const a = I.a[q] * 3, b = I.a[q + 1] * 3, c = I.a[q + 2] * 3, X = [P.a[a], P.a[b], P.a[c]], Y = [-P.a[a + 2], -P.a[b + 2], -P.a[c + 2]], w = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(w) < 1e-6) continue;
    const m = A.a[I.a[q] * 4], i0 = Math.max(0, Math.ceil(Math.min(...X) - .5)), i1 = Math.min(399, Math.floor(Math.max(...X) - .5)), j1 = Math.min(399, Math.floor(Math.max(...Y) - .5));
    for (let j = Math.max(0, Math.ceil(Math.min(...Y) - .5)); j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * 400 + i; if (o[k] !== 255) continue; const x = i + .5, y = j + .5, u = ((X[1] - x) * (Y[2] - y) - (X[2] - x) * (Y[1] - y)) / w, v = ((X[2] - x) * (Y[0] - y) - (X[0] - x) * (Y[2] - y)) / w; if (u >= 0 && v >= 0 && u + v <= 1) { o[k] = m; if (lawn(m)) rise[k] = Math.max(-127, Math.min(127, (P.a[a + 1] * u + P.a[b + 1] * v + P.a[c + 1] * (1 - u - v) - level(x, y)) * 500)); }
    }
  } return [o, rise];
}

// Where the edge of a lawn runs through a square metre: its number times 32, plus how many of its 16 parts are paved, or water or a house. For the worn
// edges of paths, see lawn.js. Only squares on a border are listed, a few thousand in a tile.
export function rims(o, P, A, I) {
  const on = new Map(); for (let k = 0; k < 160000; k++) { const g = lawn(o[k]); if (k % 400 < 399 && lawn(o[k + 1]) !== g) { on.set(k, 0); on.set(k + 1, 0); } if (k < 159600 && lawn(o[k + 400]) !== g) { on.set(k, 0); on.set(k + 400, 0); } }
  if (!on.size) return null; for (const curb of [true, false]) for (let q = 0; q < I.n; q += 3) {      // the low 16 bits say which parts are known, the high ones which of them are paved. Curbs first: they lie on top of the lawn that goes on below them
    if ((A.a[I.a[q] * 4] === CURB) !== curb) continue;
    const a = I.a[q] * 3, b = I.a[q + 1] * 3, c = I.a[q + 2] * 3, x0 = P.a[a], y0 = -P.a[a + 2], x1 = P.a[b], y1 = -P.a[b + 2], x2 = P.a[c], y2 = -P.a[c + 2], w = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(w) < 1e-6) continue; const m = A.a[I.a[q] * 4], hard = m === 32 || paved(m);      // shore sand at the water stays bare
    const i0 = Math.max(0, Math.floor(Math.min(x0, x1, x2))), i1 = Math.min(399, Math.floor(Math.max(x0, x1, x2))), j1 = Math.min(399, Math.floor(Math.max(y0, y1, y2)));
    for (let j = Math.max(0, Math.floor(Math.min(y0, y1, y2))); j <= j1; j++) for (let i = i0; i <= i1; i++) {
      let v = on.get(j * 400 + i); if (v === undefined || (v & 65535) === 65535) continue;
      for (let s = 0; s < 16; s++) { if (v >>> s & 1) continue; const x = i + ((s & 3) + .5) / 4, y = j + ((s >> 2) + .5) / 4, e = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / w, f = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / w; if (e >= 0 && f >= 0 && e + f <= 1) v |= (hard ? 65537 : 1) << s; }
      on.set(j * 400 + i, v);
    }
  } return Uint32Array.from(on, ([k, v]) => { let n = 0; for (v = v >>> 16 | ~v & 65535; v; v &= v - 1) n++; return k * 32 + n; });
}

// Keep each lawn sample, including grass between two rows of metre centres. Take the horizontal span
// of a triangle at each sample row. The highest surface wins, with paving first at equal heights.
// The whole curb keeps roots back from its lip, including the gutter drawn below the lawn.
// Work on 25 m at a time so the heights need only 640 kB per worker.
export function lawnMasks(o, P, A, I, bands = []) {
  const grass = new Uint16Array(o.length), rows = 100, high = new Float32Array(1600 * rows), p = P.a;
  const cell = (i, j) => (j >> 2) * 400 + (i >> 2), bit = (i, j) => 1 << ((j & 3) * 4 + (i & 3));
  const on = (i, j) => grass[cell(i, j)] & bit(i, j);
  // A curb can pass between all four samples around a root. Only cut back a lawn where
  // the root would otherwise be allowed and the centre itself is paved.
  const around = (i, j) => i && j && on(i, j) && on(i - 1, j) && on(i, j - 1) && on(i - 1, j - 1);
  function block(i, j) { if (around(i, j)) for (let y = j - 1; y <= j; y++) for (let x = i - 1; x <= i; x++) grass[cell(x, y)] &= ~bit(x, y); }
  // The samples of a triangle row by row: row(j, first, last)
  function spans(ax, ay, bx, by, cx, cy, offset, lo, hi, row) {
    if (Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) < 1e-6) return;
    const end = Math.min(hi - 1, Math.floor(Math.max(ay, by, cy) * 4 - offset));
    for (let j = Math.max(lo, Math.ceil(Math.min(ay, by, cy) * 4 - offset)); j <= end; j++) {
      const y = (j + offset) * .25;
      let l = 400, r = 0;
      if (ay !== by && (y - ay) * (y - by) <= 0) l = r = ax + (bx - ax) * (y - ay) / (by - ay);
      if (by !== cy && (y - by) * (y - cy) <= 0) { const x = bx + (cx - bx) * (y - by) / (cy - by); l = Math.min(l, x); r = Math.max(r, x); }
      if (cy !== ay && (y - cy) * (y - ay) <= 0) { const x = cx + (ax - cx) * (y - cy) / (ay - cy); l = Math.min(l, x); r = Math.max(r, x); }
      const first = Math.max(0, Math.ceil(l * 4 - offset)), last = Math.min(1599, Math.floor(r * 4 - offset));
      if (first <= last) row(j, first, last);
    }
  }
  const fill = (j, first, last) => {
    const from = (j >> 2) * 400, up = (j & 3) * 4, a = first >> 2, b = last >> 2;
    for (let k = a; k <= b; k++) grass[from + k] |= (15 & (k === a ? 15 << (first & 3) : 15) & (k === b ? 15 >> 3 - (last & 3) : 15)) << up;
  };
  // A triangle that reaches no metre with grass, such as most of a street, is passed over, and so is a lawn where no height is asked for
  const sought = new Uint8Array(o.length), step = (v) => Math.max(0, Math.min(399, v | 0));
  const meets = (map, q) => {
    const a = I.a[q] * 3, b = I.a[q + 1] * 3, c = I.a[q + 2] * 3, i0 = step(Math.min(p[a], p[b], p[c])), i1 = step(Math.max(p[a], p[b], p[c])), j1 = step(-Math.min(p[a + 2], p[b + 2], p[c + 2]));
    for (let j = step(-Math.max(p[a + 2], p[b + 2], p[c + 2])); j <= j1; j++) for (let i = i0; i <= i1; i++) if (map[j * 400 + i]) return true; return false;
  };
  // Every sample in this row where grass could still give way. Most of the paving has none below it, so four at a time are passed over.
  const over = (j, first, last, each) => {
    const from = (j >> 2) * 400, up = (j & 3) * 4;
    for (let i = first; i <= last; i++) { const w = grass[from + (i >> 2)] >> up & 15; if (!w) i |= 3; else if (w >> (i & 3) & 1) each(i, j); }
  };
  // Collect triangles by strip, lawns first so that every other surface can compare its height.
  const strips = Array.from({ length: 1600 / rows }, () => []);
  for (const add of [true, false]) for (let q = 0; q < I.n; q += 3) {
    if (lawn(A.a[I.a[q] * 4]) !== add) continue;
    const a = -p[I.a[q] * 3 + 2], b = -p[I.a[q + 1] * 3 + 2], c = -p[I.a[q + 2] * 3 + 2];
    const last = Math.min(strips.length - 1, Math.floor(Math.max(a, b, c) * 4 / rows));
    for (let j = Math.max(0, Math.floor(Math.min(a, b, c) * 4 / rows)); j <= last; j++) if (add || strips[j].length) strips[j].push(q);
  }
  // Sample each quarter metre, then the centres between samples. The height of the lawn is only asked for where something else lies on it or below it.
  const asked = new Uint8Array(1600 * rows), wants = new Uint8Array(rows);
  for (const offset of [.5, 0]) for (let s = 0; s < strips.length; s++) {
    const strip = strips[s], lo = s * rows, hi = lo + rows, at = [], heights = []; if (!strip.length) continue;
    const each = (q, row) => { const a = I.a[q] * 3, b = I.a[q + 1] * 3, c = I.a[q + 2] * 3; spans(p[a], -p[a + 2], p[b], -p[b + 2], p[c], -p[c + 2], offset, lo, hi, row); };
    let n = 0, ax, ay, az, dx, dy; const height = (i, j) => Math.fround(az + dx * ((i + offset) * .25 - ax) + dy * ((j + offset) * .25 - ay));
    const plane = (q) => {
      const a = I.a[q] * 3, b = I.a[q + 1] * 3, c = I.a[q + 2] * 3; ax = p[a]; ay = -p[a + 2]; az = p[a + 1];
      const bx = p[b], by = -p[b + 2], bz = p[b + 1], cx = p[c], cy = -p[c + 2], cz = p[c + 1], w = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      dx = ((bz - az) * (cy - ay) - (cz - az) * (by - ay)) / w; dy = ((cz - az) * (bx - ax) - (bz - az) * (cx - ax)) / w;
    };
    while (n < strip.length && lawn(A.a[I.a[strip[n]] * 4])) n++;
    if (offset) for (let q = 0; q < n; q++) each(strip[q], fill);
    let curb = false; const ask = (i, j) => { if (!offset && !around(i, j)) return; at.push(j * 1600 + i); if (curb) { heights.push(Infinity); return; } heights.push(height(i, j)); asked[(j - lo) * 1600 + i] = wants[j - lo] = sought[cell(i, j)] = 1; };
    const lay = (j, first, last) => over(j, first, last, ask);
    for (let q = n; q < strip.length; q++) { if (!meets(grass, strip[q])) continue; curb = A.a[I.a[strip[q]] * 4] === CURB; if (!curb) plane(strip[q]); each(strip[q], lay); }
    if (!at.length) continue; high.fill(-Infinity);
    const raise = (j, first, last) => { if (!wants[j - lo]) return; const from = (j - lo) * 1600; for (let i = first; i <= last; i++) if (asked[from + i]) { const z = height(i, j); if (z > high[from + i]) high[from + i] = z; } };
    for (let q = 0; q < n; q++) if (meets(sought, strip[q])) { plane(strip[q]); each(strip[q], raise); }
    at.forEach((k, e) => { if (heights[e] < high[k - lo * 1600]) return; const i = k % 1600, j = (k - i) / 1600; if (offset) grass[cell(i, j)] &= ~bit(i, j); else block(i, j); });
    asked.fill(0); wants.fill(0); sought.fill(0);
  }
  // The panels are laid on top of the ground.
  for (const offset of [.5, 0]) { const cut = offset ? (i, j) => { grass[cell(i, j)] &= ~bit(i, j); } : block, lay = (j, first, last) => over(j, first, last, cut); for (const [a, b, c, d] of bands) { spans(...a, ...b, ...c, offset, 0, 1600, lay); spans(...a, ...c, ...d, offset, 0, 1600, lay); } }
  // Sorted pairs of metre and mask. Most metres are all grass or none, as the centre already says.
  const out = [];
  for (let k = 0; k < o.length; k++) if (grass[k] !== (lawn(o[k]) ? 65535 : 0)) out.push(k, grass[k]);
  return Uint32Array.from(out);
}

// the straight stretches of dock edge: [east, north of the middle, direction, length ...], with the water on the right
export function dockEdges(d, ox, oy, pier) {
  const out = [], on = (x, y) => { const k = Math.floor(y * 2) * 800 + Math.floor(x * 2); return x >= 0 && y >= 0 && x < 400 && y < 400 && pier[k >> 3] >> (k & 7) & 1; }; let o = 0;
  for (const n of d.pedgen) {
    for (let i = 1; i < n; i++) { const [a, b, x, y] = d.pedge.subarray((o + i - 1) * 2, (o + i) * 2 + 2), L = Math.hypot(x - a, y - b) / 50; if (L < .15) continue; let t = Math.atan2(y - b, x - a); const X = (a + x) / 100, Y = (b + y) / 100, u = -Math.sin(t) * .6, v = Math.cos(t) * .6; if (on(X - u, Y - v) && !on(X + u, Y + v)) t += Math.PI; out.push(X + ox, Y + oy, t, L); }
    o += n;
  }
  return new Float32Array(out);
}

// From the paving above a sloping face of fitted stones down to these: a narrow shoulder that leaves the paving at its own height, falls SLANT m for each metre and runs in under the
// stones as soon as it has met them. A face itself falls about half as steeply, so that is soon. Stones are drawn up to half a metre beside their places: it goes DEEP below them.
// p: the edge of the paving, a point at every metre, with the water on its left. top: the paving there, stones: the shore. Returns pieces with four corners, counter-clockwise from above, and the way each one faces
const SLANT = 2, SHOULDER = .3, MOST = 1.2, DEEP = .6, UNDER = .08;      // m; SHOULDER is how wide it is at least, MOST at most; UNDER: so far it begins below the paving
export function shoulder(p, top, stones) {
  const rows = p.map(([x, y], i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = -(b[1] - a[1]) / l, v = (b[0] - a[0]) / l, z = top(x, y) - .01, at = (r, h) => [x + u * r, y + v * r, h], low = (r) => stones(x + u * r, y + v * r);
    let r = SHOULDER; while (r < MOST && z - SLANT * r > low(r) + .05) r += .1; const end = r + SHOULDER; return [at(-UNDER, z), at(0, z), at(r, z - SLANT * r), at(end, Math.min(z - SLANT * end, low(end) - DEEP))];
  }), out = [];
  for (let i = 1; i < rows.length; i++) for (let k = 0; k < 3; k++) {
    const c = [rows[i - 1][k], rows[i][k], rows[i][k + 1], rows[i - 1][k + 1]], e = [0, 1, 2].map((m) => c[2][m] - c[0][m]), f = [0, 1, 2].map((m) => c[3][m] - c[1][m]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1; out.push([c, n.map((m) => m / l)]);
  }
  return out;
}

// The corners of a metre of rock shift by up to 35 cm on each axis. That can leave a fall of
// half a metre squeezed into 5 cm beside the chosen diagonal a-c, stretching the pebbles into
// stripes. Take b-d only if both new faces spread out and face up. Keep the waterline.
export function rockDrop(p, a, b, c, d, sea) {
  a *= 3; b *= 3; c *= 3; d *= 3;
  const low = p[b + 1] < p[d + 1] ? b : d;
  if (p[low + 1] <= sea || Math.min(p[a + 1], p[c + 1]) - p[low + 1] <= .5) return false;
  const area = (i, j, k) => (p[j + 2] - p[i + 2]) * (p[k] - p[i]) - (p[j] - p[i]) * (p[k + 2] - p[i + 2]);
  if (Math.abs(area(a, c, low)) >= .05 * Math.hypot(p[a] - p[c], p[a + 2] - p[c + 2])) return false;
  const wide = .05 * Math.hypot(p[b] - p[d], p[b + 2] - p[d + 2]);
  return area(b, d, a) > wide && area(d, b, c) > wide;
}

// The shore continues under the land so that no slit opens at the water's edge. Only omit a face if
// one land triangle covers it completely. Heights on both triangles are linear, so it suffices to check
// the three corners. Check also on the grid used by the graphics card. Do this after the ground lookups.
export function buried(pos, I, land, shore, end) {
  const idx = I.a, cells = new Map(), cell = (v) => Math.floor(v / 4), key = (x, y) => x * 1024 + y;
  for (let t = shore; t < end; t += 3) {
    const a = idx[t] * 3, k = key(cell(pos[a]), cell(pos[a + 2]));
    if (!cells.has(k)) cells.set(k, []);
  }
  for (let t = 0; t < land; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const lo = (i) => cell(Math.min(pos[a + i], pos[b + i], pos[c + i])), hi = (i) => cell(Math.max(pos[a + i], pos[b + i], pos[c + i]));
    for (let x = lo(0); x <= hi(0); x++) for (let y = lo(2); y <= hi(2); y++) cells.get(key(x, y))?.push(t);
  }
  const covers = (t, q, p) => {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, x = p(a), z = p(a + 2), h = p(a + 1);
    const bx = p(b) - x, bz = p(b + 2) - z, cx = p(c) - x, cz = p(c + 2) - z, w = bz * cx - bx * cz;
    if (w <= 0) return false;
    for (let i = q; i < q + 3; i++) {
      const v = idx[i] * 3, dx = p(v) - x, dz = p(v + 2) - z, u = (dz * cx - dx * cz) / w, r = (dx * bz - dz * bx) / w;
      if (u <= 0 || r <= 0 || u + r >= 1 || p(v + 1) >= h + u * (p(b + 1) - h) + r * (p(c + 1) - h)) return false;
    }
    return true;
  };
  const raw = (i) => pos[i], packed = (i) => Math.round(pos[i] / FINE);
  let n = shore;
  for (let q = shore; q < end; q += 3) {
    const a = idx[q] * 3, list = cells.get(key(cell(pos[a]), cell(pos[a + 2])));
    if (list.some((t) => covers(t, q, raw) && covers(t, q, packed))) continue;
    idx[n++] = idx[q]; idx[n++] = idx[q + 1]; idx[n++] = idx[q + 2];
  }
  idx.copyWithin(n, end, I.n); I.n -= end - n;
}
