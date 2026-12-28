// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What people and time have put beside a forest trail: plank bridges, lookouts over a lake, posts with the names of the trails, boards that tell
// a story, and the huge old stumps and fallen trunks that young trees grow on. `things` of trails.bin says what stands where.
// Source: own design, after photos of Stanley Park from 2008 to 2021. Names are those of the map, the leaf on the signs is our own.
// 3D made with: Claude Opus 5.6, GPT Astra 6.3
import * as THREE from 'three';
import { Line } from '../life/network.js';
import { patch } from '../core/shared.js';
import { Kit, kitMaterial } from './kit.js';
import { slimming } from './slim.js';
import { after, little, soon } from '../core/bits.js';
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

// Older maps have no deck outlines in the trail file. Bracket each change within
// one plank, then find the edge of the rideable deck, including between vertices.
function oldDecks(path, T) {
  const p = {}, on = (s) => { path.at(s, 0, p); return (!T.rideable || T.rideable(p.x, p.y)) && T.deck(p.x, p.y) !== null; };
  const spans = [], n = Math.ceil(path.L / .15); let from = on(0) ? 0 : null;
  for (let i = 1; i <= n; i++) {
    let a = path.L * (i - 1) / n, b = path.L * i / n;
    if (on(b) === (from !== null)) continue;
    while (b - a > .0005) { const m = (a + b) / 2; if (on(m) === (from !== null)) a = m; else b = m; }
    if (from === null) from = b;
    else { spans.push([from, a]); from = null; }
  }
  if (from !== null) spans.push([from, path.L]);
  return spans;
}

// Before openings were packed, a newly exposed stretch can still have a paved
// fork. Only a branch ending at a boardwalk vertex counts, not a road underneath.
function oldGaps(t, path, paved) {
  const gaps = [];
  for (const { p, half } of paved) for (const [a, b] of [[p[0], p[1]], [p.at(-1), p.at(-2)]]) {
    const i = t.line.findIndex(([x, y]) => Math.hypot(x - a[0], y - a[1]) < .5);
    if (i < 0) continue;
    const s = path.c[i], angle = Math.atan2(b[1] - a[1], b[0] - a[0]) - path.at(s, 0, {}).a, cross = Math.sin(angle);
    if (Math.abs(cross) < .25) continue;
    const centre = s + (t.half + .12) * Math.cos(angle) / Math.abs(cross), room = (half + .08) / Math.abs(cross);
    gaps.push([Math.sign(cross), centre - room, centre + room]);
  }
  return gaps.sort((a, b) => a[1] - b[1]);
}

// A bridge high over a road is built with the roads. Keep only the timber in
// between. Measure every cut and rail opening on the same original centreline.
function* timber(t, T, paved) {
  if (t.decks?.length === 0) { yield t; return; }
  const path = new Line(t.line.flat()), spans = t.decks ?? oldDecks(path, T);
  if (!spans.length) { yield t; return; }
  const openings = t.gaps ?? (t.decks ? [] : oldGaps(t, path, paved));
  const point = (s) => { const { x, y } = path.at(s, 0, {}); return [x, y]; };
  for (let i = 0; i <= spans.length; i++) {
    const a = i ? spans[i - 1][1] : 0, b = i < spans.length ? spans[i][0] : path.L;
    if (b - a < (t.decks ? .01 : .1)) continue;
    const line = [point(a), ...t.line.filter((_, k) => path.c[k] > a + .001 && path.c[k] < b - .001), point(b)];
    const gaps = [];
    for (const [side, u, v] of openings) if (v > a && u < b) gaps.push([side, Math.max(a, u) - a, Math.min(b, v) - a]);
    // A high road can cross above the path. Only at a mapped bridge end
    // can the boards reach across a deeper hollow, and only on a rideable grade.
    const meets = (s, dir) => {
      const [x, y] = point(s), deck = T.deck(x, y);
      if (deck === null) return false;
      if (deck - T.ground(x, y) - UP <= 1) return true;
      if (Math.min(s, path.L - s) > .015) return false;
      const run = Math.min(10, b - a), far = point(s + dir * run);
      return Math.abs(deck - T.ground(...far) - UP) <= .2 * Math.max(0, run - 1);
    };
    yield { kind: 'bridge', line, half: t.half, gaps, join: [i > 0 && meets(a, 1), i < spans.length && meets(b, -1)] };
  }
}

const SAMPLE = .06;      // m across the deck, for both the boards and their floor

// Join the first board to the actual cross slope. A narrow hollow in the bank can
// lie between two samples of the deck. Keep only the bends needed to within 5 mm.
function cuts(a, b) {
  const out = [0];
  function split(i, j) {
    let error = .005, k = -1;
    for (const r of [a, b]) for (let m = i + 1; m < j; m++) {
      const e = Math.abs(r[m] - r[i] - (r[j] - r[i]) * (m - i) / (j - i));
      if (e > error) { error = e; k = m; }
    }
    if (k < 0) out.push(j);
    else { split(i, k); split(k, j); }
  }
  split(0, a.length - 1);
  return out;
}

// The profile runs from the last part of the concrete to the bank. The first
// metre of boards can still carry the deck in the one-metre riding grid.
function landings(join, run, flat, half, T, floors) {
  const L = run.at(-1), ramps = [], ends = [], n = Math.ceil(half / SAMPLE), side = (i) => half * (i - n) / n;
  for (const k of [0, 1]) {
    if (!join[k]) continue;
    const at = (s) => flat(k ? L - s : s), [x, y, ux, uy] = at(0), deck = T.deck(x, y);
    if (deck === null) continue;
    const lip = Math.min(1, L / (join[1 - k] ? 4 : 2));
    const row = (s, top) => {
      const [a, b, dx, dy] = at(s);
      return Array.from({ length: 2 * n + 1 }, (_, i) => top(a - dy * side(i), b + dx * side(i), i));
    };
    const ground = (a, b) => T.ground(a, b) + UP;
    const surface = (a, b) => T.rideable?.(a, b) ? Math.max(ground(a, b), T.deck(a, b) ?? -Infinity) : ground(a, b);
    const seam = row(0, (a, b) => Math.max(ground(a, b), T.deck(a, b) ?? deck) + .01);
    const reach = Math.min(L, lip + Math.max(1, (seam[n] - ground(x, y)) * 10, ...seam.map((z) => Math.abs(z - seam[n]) * 10)));
    const node = (s, profile) => [k ? L - s : s, profile];
    const points = [node(0, seam)];
    // Ease the riding grid into the join on the concrete side too.
    const back = k ? 1 : -1;
    if (T.rideable?.(x + ux * back, y + uy * back)) points.unshift(node(-1, row(0, (a, b) => surface(a + ux * back, b + uy * back))));
    for (const s of [lip / 2, lip]) points.push(node(s, row(s, (a, b, j) => Math.max(surface(a, b), seam[j]) + .01)));
    // Follow a rising bank between the lip and the end, without sinking
    // into it or leaving a step where the floor hands back to the ground.
    const held = points.length, from = points.at(-1)[1], to = row(reach, ground), count = Math.ceil((reach - lip) / .75);
    for (let i = 1; i < count; i++) {
      const t = i / count, s = lip + t * (reach - lip);
      points.push(node(s, row(s, (a, b, j) => Math.max(ground(a, b) + .01, from[j] + t * (to[j] - from[j])))));
    }
    if (count) points.push(node(reach, to));
    const first = k ? points.at(-1)[0] : points[0][0], last = k ? points[0][0] : points.at(-1)[0];
    // Beyond the floor the bank carries the rider. Follow it with the
    // timbers until the cross slope eases, so the next board meets them.
    if (!join[1 - k]) {
      const limit = Math.min(L, reach + 10);
      for (let s = reach; s < limit;) {
        const r = points.at(-1)[1];
        if (r.every((z) => Math.abs(z - r[n]) <= .05)) break;
        s = Math.min(limit, s + .5);
        points.push(node(s, row(s, (a, b) => ground(a, b) + .003)));
      }
    }
    ramps.push({ points: k ? points.reverse() : points, held, first, last });
  }
  // If the approaches meet, span the hollow from lip to lip.
  if (ramps.length === 2 && ramps[0].last >= ramps[1].first) {
    const right = ramps.pop(), left = ramps[0];
    left.last = right.last; left.points.length = left.held; left.points.push(...right.points.slice(-right.held));
  }
  // A single floor across the width has no internal polygon boundaries. Use
  // the same interpolation at a wheel and at the corners of a board.
  const across = (row, d) => {
    const u = n + n * d / half, i = Math.min(2 * n - 1, Math.max(0, Math.floor(u)));
    return row[i] + (u - i) * (row[i + 1] - row[i]);
  };
  for (const { points, first, last } of ramps) {
    const start = points[0][0], end = points.at(-1)[0];
    const height = (s, d) => {
      let j = 1;
      while (j < points.length - 1 && s > points[j][0]) j++;
      const [a, left] = points[j - 1], [b, right] = points[j], z = across(left, d);
      return z + (across(right, d) - z) * (s - a) / (b - a);
    };
    const stops = [first, ...run.filter((s) => s > 0 && s < L && s > first && s < last), last];
    for (let j = 1; j < stops.length; j++) {
      const a = stops[j - 1], b = stops[j], mid = (Math.max(0, a) + Math.min(L, b)) / 2, [x, y, dx, dy] = flat(mid);
      const edge = (s, d) => [x + dx * (s - mid) - dy * d, y + dy * (s - mid) + dx * d];
      const poly = [edge(a, -half), edge(b, -half), edge(b, half), edge(a, half)];
      floors.push({ poly, z: height(a, 0), profile: (u, v) => height(mid + dx * (u - x) + dy * (v - y), dx * (v - y) - dy * (u - x)) });
    }
    ends.push({ start, end, height });
  }
  return (s) => {
    for (const { start, end, height } of ends) if (s >= start && s <= end) {
      const z = height(s, 0);
      return [z, (d, off = 0) => height(Math.min(end, Math.max(start, s + off)), d) - z];
    }
    return null;
  };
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
  *planks(L, half, at, r, join) {
    // Divide a cut run into whole boards so neither end stops short of the deck.
    const n = join ? Math.max(1, Math.round(L / .165)) : Math.ceil((L - .08) / .165), pitch = join ? L / n : .165;
    if (!this.k) {
      // Step 23 asks where a board really reaches the deck before opening a guard.
      if (join) for (const k of [0, 1]) if (join[k]) {
        const [x, y] = at(k ? L : 0), [, , , , centre, rise] = at(k ? L - pitch / 2 : pitch / 2);
        const z = centre + .0225;
        this.joints.push({ x, y, z, height: (d) => z + rise(k ? -d : d) });
      }
      return;
    }
    for (let i = 0; i < n; i++) {
      if (i % 24 === 0) yield;
      const [x, y, ux, uy, z, rise] = at(i * pitch + (join ? pitch / 2 : .08)), w = half + (r() - .5) * .05;
      const edge = (d) => [x - uy * d, y + ux * d, z + (rise?.(d) ?? 0)], colour = WOOD[r() * 5 | 0], wide = pitch - Math.min(.015, pitch / 10);
      if (!rise) this.beam(edge(w), edge(-w), wide, .045, colour);
      else {
        // One continuous plank. Its two long edges follow the same surface
        // as the wheels, even where the slope twists on the way to the bank.
        const end = wide / 2, steps = Math.ceil(w / SAMPLE), side = (i) => w * (i - steps) / steps;
        const row = (s) => Array.from({ length: 2 * steps + 1 }, (_, j) => z + rise(side(j), s) + .0225);
        const a = row(-end), b = row(end);
        this.k.loft(cuts(a, b).map((j) => {
          const d = side(j), p = (s, h) => this.p(x + ux * s - uy * d, y + uy * s + ux * d, h);
          return [p(-end, a[j]), p(end, b[j]), p(end, b[j] - .045), p(-end, a[j] - .045)];
        }), { c: colour, r: .93 }, { closed: true, caps: true, flat: true });
      }
    }
  }
  *bridge({ line, half, gaps = [], join }, T) {
    const run = [0]; for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const L = run.at(-1), r = rnd(Math.round(line[0][0]) ^ 77); half += .12;
    const flat = (s) => { s = Math.min(L, Math.max(0, s)); let i = 1; while (i < run.length - 1 && (run[i] < s || run[i] === run[i - 1])) i++; const t = (s - run[i - 1]) / (run[i] - run[i - 1] || 1), [ax, ay] = line[i - 1], [bx, by] = line[i], l = Math.hypot(bx - ax, by - ay) || 1; return [ax + (bx - ax) * t, ay + (by - ay) * t, (bx - ax) / l, (by - ay) / l]; };
    const floor = join && landings(join, run, flat, half, T, this.floors);
    const at = (s) => {
      const q = flat(s), ramp = floor?.(s);
      if (!ramp) return [...q, T.ground(q[0], q[1]) + UP + .035];
      return [...q, ramp[0] - .0225, ramp[1]];
    };
    yield* this.planks(L, half, at, r, join);
    const guard = function* (e, start, end) {
      if (end - start < .1) return;
      const n = Math.max(1, Math.round((end - start) / 2)); let was = null;
      for (let i = 0; i <= n; i++) {
        if (this.k && i % 6 === 0) yield;
        const [x, y, ux, uy, centre, rise] = at(start + (end - start) * i / n), z = centre + (rise?.(half * e) ?? 0), px = x - uy * half * e, py = y + ux * half * e;
        this.post(px, py, z - .3, z + 1.02, .11);
        if (was) {
          for (const [h, w, t] of [[1.04, .15, .05], [.62, .04, .11], [.11, .12, .12]]) this.beam([was[0], was[1], was[2] + h], [px, py, z + h], w, t, WOOD[(i + 2) % 5]);
          this.solid.push(was[0], was[1], px, py, Math.max(z, was[2]) + 1.05, Math.min(z, was[2]) - .4);
        }
        was = [px, py, z];
      }
    }.bind(this);
    for (const e of [-1, 1]) {
      let from = 0;
      for (const [side, a, b] of gaps) if (side === e) { yield* guard(e, from, a); from = Math.max(from, b); }
      yield* guard(e, from, L);
    }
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

function* square(q, { terrain, water }, bare = false) {
  const s = new Square(q.x, q.y, bare); s.floors = []; s.joints = [];
  for (const t of q.things) {
    if (t.kind === 'bridge') yield* s.bridge(t, terrain);
    else s[t.kind === 'stump' ? 'old' : t.kind](t, terrain, water);
    if (s.floor) { s.floors.push(s.floor); s.floor = null; }
  }
  return s;
}

// What stops a rider and what one stands on, for the whole city at once: a list for each square. The shapes come later, when somebody is near. In little steps, and none of them changes anything for the player
export function* lay({ things, walks, paved }, { terrain, water }) {
  const squares = new Map(), stops = walks.flatMap((w) => w.stops), all = { squares, joints: [], floors: [], walls: [], grow: [], stumps: [], trunks: [], shrubs: [] };
  for (const item of things) for (const t of item.kind === 'bridge' ? timber(item, terrain, paved || []) : [item]) {
    if (!['bridge', 'deck', 'sign', 'panel', 'stump', 'nurselog'].includes(t.kind)) continue; const [x, y] = t.at || t.line[0];
    if (t.kind === 'panel') { const s = stops.reduce((b, q) => Math.hypot(q.at[0] - x, q.at[1] - y) < Math.hypot(b.at[0] - x, b.at[1] - y) ? q : b); t.stop = { title: s.name, text: s.text }; }
    const i = Math.floor(x / CELL), j = Math.floor(y / CELL), k = `${i},${j}`; let q = squares.get(k); if (!q) squares.set(k, q = { id: `trailside ${k}`, x: (i + .5) * CELL, y: (j + .5) * CELL, things: [], mesh: null }); q.things.push(t);
  }
  for (const q of squares.values()) { const s = yield* square(q, { terrain, water }, true); q.joints = s.joints.map(({ x, y }) => [x, y]); q.walls = new Float32Array(s.solid); if (s.solid.length) all.walls.push(q.walls); q.floors = s.floors; all.floors.push(...s.floors); all.joints.push(...s.joints); for (const k of ['grow', 'stumps', 'trunks', 'shrubs']) all[k].push(...s[k]); yield; }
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
    for (let q; (q = this.next(...here()));) { yield* this.make(q); yield; } return this;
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
  next(x, y, up = 0, reach = 1) {
    const { city } = this.own;
    let best = null, least = NEAR * Math.min(1, reach);
    for (const q of this.squares.values()) {
      if (q.mesh) continue;
      const d = this.away(q, x, y); if (d >= least) continue;
      // Only the tile knows how the bank meets the deck. Wait for it
      // without holding up the other squares or rebuilding on every frame.
      if (q.joints.length && city.there && q.joints.some(([a, b]) => !city.there(a, b))) { this.waiting = true; continue; }
      least = d; best = q;
    }
    return best;
  }
  away(q, x, y) { return Math.hypot(Math.max(0, Math.abs(q.x - x) - CELL / 2), Math.max(0, Math.abs(q.y - y) - CELL / 2)); }
  *make(q) {
    const s = yield* square(q, this.own), g = new THREE.Group();
    // The first pass may have seen bare ground. Install the very floors
    // and guards that made the mesh, then reuse them on later visits.
    if (q.joints.length && !q.on) { q.floors = s.floors; q.walls = new Float32Array(s.solid); }
    if (s.k.parts.length) { const m = new THREE.Mesh(yield* slimming(yield* s.k.building()), this.wood); m.castShadow = m.receiveShadow = true; g.add(m); } if (s.faces.length) { const m = s.written(plateMaterial); m.receiveShadow = true; g.add(m); } g.position.set(q.x, 0, -q.y); g.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); }); q.mesh = g;
  }
  *bring(q) { yield* this.make(q); this.show(q); q.work = null; }
  // A long bridge can end well outside the square of its first plank.
  close(q, x, y) {
    if (this.away(q, x, y) < soon.m) return true;
    const w = q.walls;
    for (let i = 0; i < w.length; i += 6) if (Math.abs(x - w[i]) < soon.m && Math.abs(y - w[i + 1]) < soon.m) return true;
    return false;
  }
  update(x, y, up = 0, reach = 1) {
    const { came } = this.own.city;
    if (Math.hypot(x - this.at[0], y - this.at[1]) < 12 && (!this.waiting || came === this.came)) return;
    this.waiting = false; this.came = came; this.at = [x, y];
    for (const q of this.squares.values()) if ((q.keys || q.work) && this.away(q, x, y) > FAR) {
      if (q.keys) this.hide(q);
      if (q.work) { q.work.return(); q.work = null; }
    }
    // Make the nearest square after the picture, a few boards at a time.
    // Its walls, floors and mesh come together, at once if already in reach.
    for (let q; (q = this.next(x, y, up, reach));) {
      const done = little(q.work ||= this.bring(q), this.rush || !after.running() || this.close(q, x, y));
      if (this.rush) continue;
      if (!done || this.next(x, y, up, reach)) this.at = [1e9, 1e9];
      break;
    }
  }
}
