// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Butterfly (2024), 969 Burrard Street: a white tower of four round lobes that stands behind a stone church of 1911.
// Outline, the four lobes and the low buildings beside it: OpenStreetMap. 178.6 m and 57 floors: skyscrapercenter.com. White
// moulded panels, open gardens on every floor in the gaps between the lobes, a foot cut away like the pipes of an organ, a 50 m
// pool under 36 arched ribs: reveryarchitecture.com and newatlas.com (read 2026-12-23). It is newer than the open laser scan.
// Worked out from one photo, with the church tower as the yardstick: the tall arch facing the church, 40 m high and 13 m wide.
// Estimated: the waves of the bands, the balconies, the crown, the other three arches, the lobby, all low buildings and their shops. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { Kit } from '../../../src/world/kit.js';
import { visited } from '../../../src/world/later.js';
import { Front, frame, pick, rnd } from '../../../src/world/front.js';
import { row } from '../../../src/world/groundfloor.js';
import { glassFront } from '../../../src/world/lobby.js';

const white = { c: '#dcdcd6', r: .55 }, bright = { c: '#e6e6e0', r: .5 }, soffit = { c: '#c9c9c3', r: .8, glow: .06 }, deck = { c: '#8f8f8b', r: .9 }, line = { c: '#2b3338', r: .4, m: .5 }, roofing = { c: '#8e908e', r: .95 }, screen = { c: '#c9d6d8', r: .05 }, rail = { c: '#a9bcc0', r: .05 }, timber = { c: '#7d6a55', r: .7, glow: .22 }, leaf = { c: '#4d6b38', r: 1 }, basin = { c: '#2f8fa6', r: .08, glow: .5 }, tiles = { c: '#cfcdc5', r: .7, glow: .3, finish: FINISH.tiles }, stone = { c: '#c3c1b9', r: .85, finish: FINISH.slabs };
const panes = [{ c: '#36291a', r: .07, m: .6, glow: 1.5 }, { c: '#2f3c46', r: .06, m: .7 }, { c: '#364551', r: .06, m: .7 }, { c: '#2a353e', r: .05, m: .72 }, { c: '#3d4d58', r: .07, m: .68 }], deep = [{ c: '#35281a', r: .1, m: .4, glow: 1.4 }, { c: '#23292d', r: .1, m: .5 }, { c: '#2a3034', r: .1, m: .5 }], organ = [{ c: '#2d261c', r: .07, m: .6, glow: 1 }, { c: '#23231f', r: .06, m: .65, glow: .5 }, { c: '#2b2c29', r: .06, m: .65, glow: .4 }, { c: '#1e1f1d', r: .05, m: .66, glow: .5 }];

const RAD = Math.PI / 180, R = 8.6, G = 40, TOP = G + 171, FLOORS = 54, first = G + 6.4, H = (TOP - first) / FLOORS, O = [-403, -305];
// The outline, counter-clockwise from the south-west gap. arc: middle, from and to in degrees. bay: where its balconies lie.
// cut: the arch in its foot, [which way it looks, its height]. The two gaps with the gardens are plain lines.
const SIDES = [
  { c: [-396.9, -317.1], a: [161, 382], bay: [221, 297], cut: [302, 40] },
  { c: [-393.6, -306.6], a: [-58, 113], bay: [-46, 18], cut: [30, 17], high: true },
  { gap: [[-398, -298.5], [-399.4, -297.8], [-400.2, -296.7]] },
  { c: [-407.8, -291.6], a: [-30, 191], bay: [41, 117], cut: [150, 22] },
  { c: [-413, -301.2], a: [112, 289], bay: [134, 198], cut: [222, 26], high: true },
  { gap: [[-408.3, -309.6], [-405.9, -310.9], [-404.9, -313]] },
];
const bite = (below) => Math.min(4.8, .36 * Math.max(0, below) ** .73), WAVE = 9.5;      // how far an arch cuts into its lobe, by the distance below its tip
export const at = { x: O[0], y: O[1], radius: 60 };

// The outline at one height, as one or more open lines. A point: x, y, outward direction, metres along, and what lies behind it.
function outline(z, step = 1.25) {
  const runs = [[]]; let s = 0;
  for (const side of SIDES) {
    if (side.gap) { side.gap.forEach(([x, y], i, g) => { const a = g[Math.max(0, i - 1)], b = g[Math.min(g.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); runs.at(-1).push({ x, y, nx: (b[1] - a[1]) / l, ny: -(b[0] - a[0]) / l, s: s += 1.8, kind: 'gap' }); }); continue; }
    const [a0, a1] = side.a, n = Math.round((a1 - a0) * RAD * R / step), [look, tall] = side.cut, d = bite(G + tall - z), half = z < G + tall ? Math.acos(1 - d / R) / RAD : 0, add = (a) => { const nx = Math.cos(a * RAD), ny = Math.sin(a * RAD); runs.at(-1).push({ x: side.c[0] + nx * R, y: side.c[1] + ny * R, nx, ny, s: s + (a - a0) * RAD * R, kind: a >= side.bay[0] && a < side.bay[1] ? 'bay' : 'glass', rise: Math.sin((a - a0) / (a1 - a0) * Math.PI) }); };
    let open = false; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; if (half && a > look - half && a < look + half) { if (!open) add(look - half); open = true; continue; } if (open) { runs.push([]); add(look + half); open = false; } add(a); } s += (a1 - a0) * RAD * R;
  }
  if (runs.length === 1) runs[0].push({ ...runs[0][0], s }); else { runs[0].unshift(...runs.pop()); } outline.length_ = s; return runs;
}
const inward = (p, d) => [p.x - p.nx * d, p.y - p.ny * d];

// a rounded band along a line: `shape` gives its height, how far it stands out and where its middle is
function band(run, z, shape, [ox, oy] = [0, 0]) {
  const pos = [], idx = [], M = 5; run.forEach((p) => { const [h, out, mid] = shape(p), prof = [[-.65, mid + h / 2 - .05], [out * .62, mid + h * .42], [out, mid], [out * .62, mid - h * .42], [-.65, mid - h / 2 + .05]]; for (const [o, y] of prof) pos.push(p.x + p.nx * o - ox, z + y, -(p.y + p.ny * o - oy)); });
  for (let i = 0; i < run.length - 1; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// The bands swell and thin like waves. Low down the crests of one floor stand over the troughs of the next, near the top almost in line.
const wave = (shift) => (p) => { const n = Math.round(outline.length_ / WAVE), w = .5 + .5 * Math.cos((p.s / outline.length_ * n + shift) * 2 * Math.PI); return [.5 + 1.25 * w, .28 + .76 * w, .2 + .16 * w]; };
const level = (k) => first + (k - 1) * H, swing = (k) => k % 2 ? 0 : k < 34 ? .5 : .28;

export function build(s) {
  // the thin lines between the panes, the railings and the gardens are put together only when the camera is near, a few floors on every frame
  const F = new Front(s, 'main').glass(screen, rail), low = 13; tower(s, F, low); const plants = []; visited(s, O, 420, Array.from({ length: 11 }, (_, i) => (d) => { if (!i) plants.length = 0; const N = new Front(d, 'fine').glass(rail); tower(d, N, low, i * 5, i * 5 + 4, plants); N.done(); if (i === 10) gardens(d, plants); })); crown(s, F); for (const side of SIDES) if (side.cut) arch(s, F, side); podium(s, F); F.done();
  for (const [odd, from, to] of [[1, low, FLOORS + 1], [0, low, 33], [0, 34, FLOORS + 1]]) { const list = []; for (let k = from; k <= to; k++) if (k % 2 === odd) list.push({ x: O[0], y: O[1], z: level(k) }); const k = new Kit(); k.add(band(outline(TOP)[0], 0, wave(odd ? 0 : from < 34 ? .5 : .28), O), white); s.instances(k.build(), list); }
}

function tower(s, F, low, from = 0, to = FLOORS, plants = []) {
  const P = (p, d, z) => [...inward(p, d), z], near = F.part === 'fine';
  if (!near) lobby(s, F); for (let k = Math.max(1, from); k <= to; k++) {
    const z = level(k), z1 = level(k + 1), runs = outline(z + .3); if (k < low && !near) for (const r of runs) s.kit.add(band(r, z, wave(swing(k))), white);
    for (const r of runs) for (let i = 0; i < r.length - 1; i++) {
      const p = r[i], q = r[i + 1], kind = p.kind, d = { glass: .55, bay: 2.3, gap: 3.4 }[kind], flat = k * 40 + Math.floor(p.s / 7);
      if (kind === 'gap') F.quad(P(p, d, z), P(q, d, z), P(q, d, z1), P(p, d, z1), timber); else F.quad(P(p, d, z), P(q, d, z), P(q, d, z1), P(p, d, z1), pick(kind === 'bay' ? deep : panes, rnd(flat, 5) < .38 ? .75 : .04, k, i, 1));
      if (kind !== 'gap') { const [x, y] = [(q.x - p.x), (q.y - p.y)], l = Math.hypot(x, y), w = .045, m = P(p, d - .05, 0), n = [m[0] + x / l * w, m[1] + y / l * w]; F.fine((F) => F.quad([m[0], m[1], z], [n[0], n[1], z], [n[0], n[1], z1], [m[0], m[1], z1], line)); }
      const back = r[i - 1] && r[i - 1].kind !== kind ? { glass: .55, bay: 2.3, gap: 3.4 }[r[i - 1].kind] : d; if (back !== d) F.quad(P(p, back, z), P(p, d, z), P(p, d, z1), P(p, back, z1), soffit);
      if (d > 1) { F.quad(P(q, d, z1 - .12), P(p, d, z1 - .12), P(p, .6, z1 - .12), P(q, .6, z1 - .12), soffit); F.quad(P(p, .6, z + .22), P(q, .6, z + .22), P(q, d, z + .22), P(p, d, z + .22), deck).fine((F) => F.quad(P(p, .12, z + .4), P(q, .12, z + .4), P(q, .12, z + 1.35), P(p, .12, z + 1.35), rail)); }
      if (kind === 'gap' && i % 2) plants.push({ x: p.x - p.nx * 1.5, y: p.y - p.ny * 1.5, z: z + 1.25, a: k * 2.3, s: [.8 + rnd(k, i) * .5, 1 + rnd(k, i, 2) * .9, .8 + rnd(i, k) * .4], tone: ['#fff', '#d8e0b8', '#c8b890'][k % 3] });
    }
  }
  if (near) return;
  const foot = outline(G + 1.5, 3).flatMap((r) => r.map((p) => [p.x, p.y])), wide = outline(TOP, 3)[0].slice(0, -1).map((p) => [p.x, p.y]); s.solid(foot, G + 14); s.roofs.push(TOP, 1, wide.length, ...wide.flat(), 0); wide.forEach((a, i) => { const b = wide[(i + 1) % wide.length]; s.rails.push(a[0], a[1], b[0], b[1], TOP, G + 14); });
  F.flat(wide.map((p) => [...p, TOP + .1]), roofing);
}

// The lobby between the arches: clear glass, a floor and a warm wall behind it, doors where the ground is level with the floor
function lobby(s, F) {
  const z = G + .75, z1 = level(1) - .12, D = 1.3, E = 4.2, P = (p, d, y) => [...inward(p, d), y], cream = { c: '#dcd3c2', r: .7, glow: .3 }, warm = { c: '#b98d5c', r: .6, glow: .3 }, floor = { c: '#b9b2a5', r: .3 }, up = { c: '#efeadf', r: .8, glow: .4 };
  for (const r of outline(G + 3, 2.6)) {
    const gap = r.map((p, i) => i < r.length - 1 ? Math.abs(s.height(P(p, D - 1, 0).slice(0, 2)) - z) : 9), best = gap.indexOf(Math.min(...gap));
    for (let i = 0; i < r.length - 1; i++) {
      const p = r[i], q = r[i + 1], f = frame(inward(p, D), inward(q, D)), doors = f.l > 2.4 && (i === best || (i + 3 < r.length && i === best + 3)) ? [f.l / 2 - 1.13] : []; glassFront(F, s, f, 0, f.l, z, z1, { doors, bay: 1.4, bar: line, rail: 2.7, land: (x, y) => s.height([x, y]) }); F.rect(f, 0, z - 2.4, f.l, z - .1, .03, stone);
      F.quad(P(p, E, z), P(q, E, z), P(q, E, z1), P(p, E, z1), i % 3 ? cream : warm).quad(P(p, D, z), P(q, D, z), P(q, E, z), P(p, E, z), floor).quad(P(p, E, z1), P(q, E, z1), P(q, D, z1), P(p, D, z1), up).quad(P(p, D, z1), P(q, D, z1), P(q, .6, z1), P(p, .6, z1), soffit);
      if (i === 0) F.quad(P(p, D, z), P(p, E, z), P(p, E, z1), P(p, D, z1), cream); if (i === r.length - 2) F.quad(P(q, E, z), P(q, D, z), P(q, D, z1), P(q, E, z1), cream);
    }
  }
}

// the gardens in the gaps, a small tree or two on every floor, all of them drawn in one go
function gardens(s, plants) { const ball = (r, n) => new Kit().add(new THREE.IcosahedronGeometry(r, n), { ...leaf, paint: 1 }).build(); s.instances(ball(.85, 1), plants).simpler(ball(.93, 0), O); }

// one arch at the foot: dark glass folded like organ pipes, in tall triangles, and a thin white edge
function arch(s, F, { c, cut: [look, tall] }) {
  const ax = [Math.cos(look * RAD), Math.sin(look * RAD)], tip = G + tall, rows = 12, W = 8, at_ = (i, u, extra = 0) => { const below = tall * (i / rows) ** 1.35 + (i ? 0 : .02), d = R - bite(below), w = Math.sqrt(R * R - d * d); return [c[0] + ax[0] * (d - extra) - ax[1] * u * w, c[1] + ax[1] * (d - extra) + ax[0] * u * w, tip - below]; };
  const node = (i, j) => at_(i, j / W * 2 - 1, .12 + (j % 2 ? .75 : 0) * Math.min(1, i / 4));
  for (let i = 0; i < rows; i++) for (let j = 0; j < W; j++) { const a = node(i + 1, j), b = node(i + 1, j + 1), d = node(i, j), e = node(i, j + 1), st = (n) => pick(organ, .3, look, i, j, n); if ((i + j) % 2) F.tri(a, b, e, st(1)).tri(a, e, d, st(2)); else F.tri(a, b, d, st(1)).tri(b, e, d, st(2)); s.rod(...((i + j) % 2 ? [a, e] : [b, d]), .05, line, 3); if (j) s.rod(node(i, j), node(i + 1, j), .07, line, 4); }
  for (const u of [-1, 1]) for (let i = 0; i < rows; i++) { const edge = (n, r) => { const [x, y, z] = at_(n, u), l = Math.hypot(x - c[0], y - c[1]); return [c[0] + (x - c[0]) / l * r, c[1] + (y - c[1]) / l * r, z]; }, q = [edge(i + 1, R - .7), edge(i + 1, R + 1.05), edge(i, R + 1.05), edge(i, R - .7)]; F.quad(...(u < 0 ? q : q.reverse()), bright); s.rod(edge(i, R + .98), edge(i + 1, R + .98), .17, bright, 6); }
}

// two tiers of glass screens round the roof gardens, each with a white cap that rises over the middle of every lobe
function crown(s, F) {
  const tier = (run, z0, z1, d) => { const up = (p) => z1 + .7 * (p.rise ?? 0); for (let i = 0; i < run.length - 1; i++) { const p = run[i], q = run[i + 1], a = inward(p, d), b = inward(q, d); F.quad([...a, z0], [...b, z0], [...b, up(q)], [...a, up(p)], screen); s.rod([...a, z0], [...a, up(p)], .075, bright, 4); } s.kit.add(band(run, 0, (p) => [.85 + .35 * (p.rise ?? 0), .55, up(p) + .3]), white); };
  tier(outline(TOP)[0], TOP + .5, TOP + 2.7, .2);
  for (const { c, high } of SIDES) if (high) { const n = 40, run = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * Math.PI, nx = Math.cos(a), ny = Math.sin(a), off = Math.atan2(c[1] - O[1], c[0] - O[0]); return { x: c[0] + nx * (R - 1.5), y: c[1] + ny * (R - 1.5), nx, ny, rise: .5 + .5 * Math.cos(a - off) }; }); tier(run, TOP + .2, TOP + 6, .1); F.flat(run.slice(0, -1).map((p) => [p.x, p.y, TOP + 3.3]), roofing); }
  s.box(O[0], O[1], TOP, 13, 7, 4.6, stone, .77); s.box(O[0] + 1, O[1] - 1, TOP + 4.6, 6, 4, 1.4, roofing, .77);
}

// What lies at the sidewalk, side by side: a word is a shop, '' a lobby
const STREET = { wing: [['FLOWERS'], ['', 'BREAD', 'BOOKS', '', 'PENS', 'GATE', 'TEA'], ['BIKES', ''], ['', 'SWIM', '', 'YOGA', '', 'GATE', '']], homes: [['', 'PLANTS', '', 'CAKES', 'KITES'], ['MOTHS', '', 'CHESS'], ['KNOTS', '', 'SOAP', 'GATE', ''], ['BUTTONS', '', 'SOUP']] };

// Low buildings: a long wing with the pool on top, and seven floors of rental homes with a roof garden
function podium(s, F) {
  const wing = [[-376.5, -316.5], [-365.2, -304.8], [-406.9, -264.2], [-415.5, -272.7]], homes = [[-433, -289.9], [-406.9, -264.2], [-424.7, -246.3], [-450.8, -272]], up = G + 9.2, floors = 7, h = 3.05, z = 39.5, low1 = 42.5, up1 = low1 + h + .4;
  wing.forEach((a, i) => { const f = frame(a, wing[(i + 1) % 4]); row(F, s, f, z + 5.2, STREET.wing[i], { wall: bright, bar: line, sign: line, ends: 2.9, high: 4, deep: 2.7, id: 500 + i * 9 }); F.block(f, 0, z + 5.2, f.l, up + .9, -.4, .12, white); for (let u = 1.6; u < f.l - 2; u += 3.1) F.rect(f, u, z + 6.3, u + 2.2, z + 8.6, .16, pick(panes, .35, i, u)); }); F.flat(wing.map((p) => [...p, up]), stone); s.solid(wing, up + .9);
  const A = [-371.6, -309.8], dir = [-.697, .717], side = [.717, .697], N = 8, at_ = (u, t, r = 1) => { const a = t * Math.PI / N, w = -Math.cos(a) * 5.2 * r; return [A[0] + dir[0] * u + side[0] * w, A[1] + dir[1] * u + side[1] * w, up + .1 + Math.sin(a) ** .8 * 5.4 * r]; };
  for (let i = 0; i < 36; i++) { const u = 3.4 + i * 1.44; for (let t = 0; t < N; t++) { const q = (e, r, k) => at_(u + e, k, r); F.quad(q(-.16, 1.05, t), q(-.16, 1.05, t + 1), q(.16, 1.05, t + 1), q(.16, 1.05, t), bright).quad(q(.16, .93, t), q(.16, .93, t + 1), q(-.16, .93, t + 1), q(-.16, .93, t), bright); for (const e of [-.16, .16]) F.quad(q(e, .93, t), q(e, .93, t + 1), q(e, 1.05, t + 1), q(e, 1.05, t), bright); if (i < 35) F.quad(q(.16, 1, t), q(.16, 1, t + 1), q(1.28, 1, t + 1), q(1.28, 1, t), screen); } }
  const pool = (u, w, y) => [A[0] + dir[0] * u + side[0] * w, A[1] + dir[1] * u + side[1] * w, y]; F.flat([pool(3, -5, up + .06), pool(3, 5, up + .06), pool(54.5, 5, up + .06), pool(54.5, -5, up + .06)], tiles); F.flat([pool(3.8, -2.3, up + .14), pool(3.8, 2.3, up + .14), pool(53.8, 2.3, up + .14), pool(53.8, -2.3, up + .14)], basin);
  homes.forEach((a, i) => { const f = frame(a, homes[(i + 1) % 4]); row(F, s, f, up1, STREET.homes[i], { wall: bright, bar: line, sign: line, ends: 2.9, high: 2.9, deep: 2.6, id: 600 + i * 9 }); for (let k = 0; k < floors; k++) { const y = low1 + k * h + (k ? .4 : 0), y1 = low1 + (k + 1) * h + .4; if (k) F.glazing(f, 0, f.l, y, y1, { bay: 1.8, floor: 9, list: panes, lit: .28, id: 600 + i * 10 + k, line, w: .05 }); F.block(f, -.1, y1 - .55, f.l + .1, y1, -.2, .16, white); if (k) for (let u = 1.2 + (k + i) % 2 * 1.8; u < f.l - 5; u += 7.2) { F.block(f, u, y - .3, u + 4.2, y - .05, 0, 1.6, white); F.rect(f, u, y - .05, u + 4.2, y + 1.05, 1.55, rail); } } }); const top = low1 + floors * h + .4;
  F.flat(homes.map((p) => [...p, top - .2]), roofing); s.solid(homes, top + .5); const mid = homes.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0]); s.box(mid[0], mid[1], top - .2, 9, 6, 3, stone, .78);
  const green = new Kit(); green.add(new THREE.IcosahedronGeometry(.9, 1), { ...leaf, paint: 1 }); s.instances(green.build(), homes.flatMap((a, i) => { const b = homes[(i + 1) % 4], n = 9; return Array.from({ length: n }, (_, k) => { const t = (k + .5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, e = .13; return { x: x + (mid[0] - x) * e, y: y + (mid[1] - y) * e, z: top + .2, a: k, s: .8 + rnd(i, k) * .5, tone: k % 3 ? '#fff' : '#dfd8b0' }; }); }));
}
