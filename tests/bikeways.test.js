// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What is painted for bikes (pipeline/20_bikeways.py) lies where bikes ride, and its symbols point the way they ride: on the right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';

const dir = new URL('../public/data/vancouver/tiles/', import.meta.url), marks = [], things = [], ground = new Map(), BARRIER = 'barrier';
let corner; for (const f of readdirSync(dir)) {
  const b = gunzipSync(readFileSync(new URL(f, dir))), d = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  corner ??= [d.meta.x, d.meta.y]; ground.set(`${(d.meta.x - corner[0]) / 400},${(d.meta.y - corner[1]) / 400}`, d);
  for (let i = 0; i < d.ok.length; i++) things.push({ k: d.ok[i] & 63, x: d.oxy[i * 2] / 50 + d.meta.x, y: d.oxy[i * 2 + 1] / 50 + d.meta.y });
  for (let i = 0, o = 0; i < (d.dedgek?.length || 0); o += d.dedgen[i++] * 2) if (d.dedgek[i] === 8) marks.push({ k: BARRIER, deck: true, p: Array.from({ length: d.dedgen[i] }, (_, j) => [d.dedge[o + j * 2] / 50 + d.meta.x, d.dedge[o + j * 2 + 1] / 50 + d.meta.y]) });      // pipeline/decking.py
  for (let i = 0, o = 0; i < d.markn.length; o += d.markn[i++] * 2) if (d.markk[i] & 32) marks.push({ k: d.markk[i] & 15, deck: !!(d.markk[i] & 16), p: Array.from({ length: d.markn[i] }, (_, j) => [d.mark[o + j * 2] / 50 + d.meta.x, d.mark[o + j * 2 + 1] / 50 + d.meta.y]) });
}
const LINE = 0, MIDDLE = 1, SYMBOL = 2, GREEN = 3, SHARED = 5, mid = ({ p }) => [(p[0][0] + p.at(-1)[0]) / 2, (p[0][1] + p.at(-1)[1]) / 2], none = !marks.length && 'the map files have no bike lanes yet: run pipeline/20_bikeways.py';
// the nearest point of a line, and how far it is to the right of someone who looks along `u`
const beside = ([x, y], u, p) => { let best = [1e9]; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), qx = ax + dx * t - x, qy = ay + dy * t - y, r = Math.hypot(qx, qy); if (r < best[0]) best = [r, qx * u[1] - qy * u[0]]; } return best; };

test('bikes keep right on tracks with two directions', { skip: none }, () => {
  const lines = marks.filter((m) => m.k === MIDDLE); let seen = 0, wrong = [];
  for (const m of marks) if (m.k === SYMBOL) { const at = mid(m), u = [m.p[1][0] - m.p[0][0], m.p[1][1] - m.p[0][1]].map((v) => v / 2); for (const l of lines) { if (Math.hypot(l.p[0][0] - at[0], l.p[0][1] - at[1]) > 400) continue; const [r, right] = beside(at, u, l.p); if (r < 1) { seen++; if (right > -.4) wrong.push(at.map(Math.round)); break; } } }
  assert.ok(seen > 1000, `only ${seen} symbols beside a middle line`); assert.ok(wrong.length <= seen * .01, `${wrong.length} of ${seen} symbols on the wrong side, such as ${wrong.slice(0, 4).join(' | ')}`);
});

test('well-known bike lanes are there, of the right kind', { skip: none }, () => {
  const near = (x, y, r, k, deck = false) => marks.filter((m) => m.k === k && m.deck === deck && beside([x, y], [1, 0], m.p)[0] < r).length;
  for (const [name, x, y, k, deck] of [['Hornby Street', 6, -155, MIDDLE], ['Dunsmuir Street', 299, -73, MIDDLE], ['Richards Street', 415, -312, MIDDLE], ['Beach Avenue', -1111, -683, MIDDLE], ['Alberni Street', -798, 675, LINE], ['Homer Street', 362, -508, LINE], ['Beatty Street', 698, -592, SYMBOL], ['Burrard Bridge', -1572, -1215, BARRIER, true], ['Dunsmuir Viaduct', 1055, -745, BARRIER, true]]) assert.ok(near(x, y, 40, k, deck), `${name} has no mark of kind ${k}`);
  assert.ok(marks.some((m) => m.k === GREEN) && marks.some((m) => m.k === SHARED));
});

test('planters stand beside the tracks that have them, and nothing stands on a track', { skip: none || !things.some((t) => t.k === 41) && 'the map files have no planters yet: run pipeline/20_bikeways.py' }, () => {
  const lines = marks.filter((m) => m.k === MIDDLE && !m.deck).map((m) => ({ ...m, x: m.p.map((q) => q[0]), y: m.p.map((q) => q[1]) })).map((m) => ({ ...m, box: [Math.min(...m.x) - 3, Math.min(...m.y) - 3, Math.max(...m.x) + 3, Math.max(...m.y) + 3] })), on = [], far = [];
  for (const t of things) { let d = 9; for (const l of lines) if (t.x > l.box[0] && t.y > l.box[1] && t.x < l.box[2] && t.y < l.box[3]) d = Math.min(d, beside([t.x, t.y], [1, 0], l.p)[0]); if (t.k === 41 ? d < .8 : d < .8 && t.k !== 7 && t.k !== 28) on.push(t); if (t.k === 41 && d > 3) far.push(t); }
  assert.ok(on.length < 12, `${on.length} things stand on a track, such as ${on.slice(0, 5).map((t) => `${t.k} at ${t.x | 0}, ${t.y | 0}`).join(' | ')}`); assert.ok(things.filter((t) => t.k === 41).length - far.length > 150, 'too few planters beside Hornby and Dunsmuir');      // the others stand on Beatty and Cambie, where each track leads one way
});

test('lights for bikes stand at traffic lights, beside a track and not on it, a pair at each crossing', { skip: none || !things.some((t) => t.k === 42) && 'the map files have no lights for bikes yet: run pipeline/20_bikeways.py' }, () => {
  const lights = things.filter((t) => t.k === 42), poles = things.filter((t) => t.k === 10), green = marks.filter((m) => m.k === GREEN && !m.deck), wrong = [];
  for (const t of lights) { const d = Math.min(...green.map((m) => Math.hypot(m.p[0][0] - t.x, m.p[0][1] - t.y) < 90 ? beside([t.x, t.y], [1, 0], m.p)[0] : 9)); if (d < .9 || d > 6 || !poles.some((p) => Math.hypot(p.x - t.x, p.y - t.y) < 45)) wrong.push(`${t.x | 0}, ${t.y | 0}`); }
  assert.ok(lights.length > 60, `only ${lights.length} lights for bikes`); assert.ok(wrong.length < lights.length * .06, `${wrong.length} of ${lights.length} in a wrong place, such as ${wrong.slice(0, 5).join(' | ')}`);
  assert.ok(lights.some((t) => Math.hypot(t.x - 6, t.y + 155) < 160), 'none on Hornby Street');
});

test('the low curb between a bike path and the walk beside it leaves the bikes their room', { skip: none || !marks.some((m) => m.k === 8) && 'the map files have no such curbs yet: run pipeline/05_ground.py and what follows it' }, () => {
  const curbs = marks.filter((m) => m.k === 8), wrong = [];
  for (const m of marks) if (m.k === SYMBOL) { const at = mid(m), u = [m.p[1][0] - m.p[0][0], m.p[1][1] - m.p[0][1]]; for (const c of curbs) if (Math.hypot(c.p[0][0] - at[0], c.p[0][1] - at[1]) < 400 && beside(at, u, c.p)[0] < .55) wrong.push(at.map(Math.round).join(', ')); }
  assert.deepEqual(wrong, [], 'a bike painted on a curb');
});

// the number of the ground's material at a place, -1 for none
const triangles = new Map(), material = (x, y) => {
  const key = `${Math.floor((x - corner[0]) / 400)},${Math.floor((y - corner[1]) / 400)}`, d = ground.get(key); if (!d) return -1; const px = x - d.meta.x, py = y - d.meta.y, cell = Math.floor(py / 8) * 50 + Math.floor(px / 8); if (d.cells[cell] !== 255) return d.cells[cell];
  if (!triangles.has(key)) {
    const by = new Map(); triangles.set(key, by);
    for (let k = 0, v = 0, i = 0; k < d.gmat.length; v += d.gnv[k++] * 2) for (const end = i + d.gni[k]; i < end; i += 3) { const t = [0, 1, 2].flatMap((e) => [d.gv[v + d.gi[i + e] * 2] / 100, d.gv[v + d.gi[i + e] * 2 + 1] / 100]), c = Math.floor((t[1] + t[3] + t[5]) / 24) * 50 + Math.floor((t[0] + t[2] + t[4]) / 24); by.has(c) ? by.get(c).push([t, d.gmat[k]]) : by.set(c, [[t, d.gmat[k]]]); }
  }
  for (const [[ax, ay, bx, by, cx, cy], m] of triangles.get(key).get(cell) || []) { const s = [(bx - ax) * (py - ay) - (by - ay) * (px - ax), (cx - bx) * (py - by) - (cy - by) * (px - bx), (ax - cx) * (py - cy) - (ay - cy) * (px - cx)]; if (s.every((v) => v >= -1e-6) || s.every((v) => v <= 1e-6)) return m; }
  return -1;
};

test('green for bikes leads from curb to curb, with paving behind both, and never lies on top of other green', { skip: none }, () => {
  const ROAD = [0, 5, 27, 28], SOFT = [2, 9, 10], green = marks.filter((m) => m.k === GREEN && !m.deck), ends = green.flatMap((m) => [[m.p[0], m.p[1]], [m.p.at(-1), m.p.at(-2)]]), road = [], bare = [], twice = [], apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const [at, from] of ends) {
    if (ends.some(([q]) => q !== at && apart(q, at) < .1)) continue;      // cut at the edge of a tile, it goes on there
    const L = apart(at, from), on = (d) => material(at[0] + (at[0] - from[0]) / L * d, at[1] + (at[1] - from[1]) / L * d), beyond = Array.from({ length: 36 }, (_, i) => on(.1 + i * .1)), curb = beyond.findIndex((m) => m >= 0 && !ROAD.includes(m)), name = at.map(Math.round).join(', ');
    if (curb < 0 || curb > 17) road.push(name); else if (!beyond.slice(curb, curb + 20).some((m) => m >= 0 && !ROAD.includes(m) && !SOFT.includes(m))) bare.push(name);
  }
  green.forEach((m, i) => { const [a, b] = [m.p[0], m.p.at(-1)], c = mid({ p: [a, b] }); if (m.p.length === 2 && green.some((o, j) => j !== i && ![o.p[0], o.p.at(-1)].some((q) => apart(q, a) < .1 || apart(q, b) < .1) && beside(c, [1, 0], o.p)[0] < 1.2)) twice.push(c.map(Math.round).join(', ')); });
  assert.ok(green.length > 200, `only ${green.length} green crossings`); assert.deepEqual({ 'end in the road': road, 'lead into a lawn': bare, 'on top of another': twice }, { 'end in the road': [], 'lead into a lawn': [], 'on top of another': [] });
});
