// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What is painted for bikes (pipeline/20_bikeways.py) lies where bikes ride, and its symbols point the way they ride: on the right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';

const dir = new URL('../public/data/vancouver/tiles/', import.meta.url), marks = [];
for (const f of readdirSync(dir)) {
  const b = gunzipSync(readFileSync(new URL(f, dir))), d = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  for (let i = 0, o = 0; i < d.markn.length; o += d.markn[i++] * 2) if (d.markk[i] & 32) marks.push({ k: d.markk[i] & 15, deck: !!(d.markk[i] & 16), p: Array.from({ length: d.markn[i] }, (_, j) => [d.mark[o + j * 2] / 50 + d.meta.x, d.mark[o + j * 2 + 1] / 50 + d.meta.y]) });
}
const LINE = 0, MIDDLE = 1, SYMBOL = 2, GREEN = 3, SHARED = 5, CURB = 7, mid = ({ p }) => [(p[0][0] + p.at(-1)[0]) / 2, (p[0][1] + p.at(-1)[1]) / 2], none = !marks.length && 'the map files have no bike lanes yet: run pipeline/20_bikeways.py';
// the nearest point of a line, and how far it is to the right of someone who looks along `u`
const beside = ([x, y], u, p) => { let best = [1e9]; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), qx = ax + dx * t - x, qy = ay + dy * t - y, r = Math.hypot(qx, qy); if (r < best[0]) best = [r, qx * u[1] - qy * u[0]]; } return best; };

test('bikes keep right on tracks with two directions', { skip: none }, () => {
  const lines = marks.filter((m) => m.k === MIDDLE); let seen = 0, wrong = [];
  for (const m of marks) if (m.k === SYMBOL) { const at = mid(m), u = [m.p[1][0] - m.p[0][0], m.p[1][1] - m.p[0][1]].map((v) => v / 2); for (const l of lines) { if (Math.hypot(l.p[0][0] - at[0], l.p[0][1] - at[1]) > 400) continue; const [r, right] = beside(at, u, l.p); if (r < 1) { seen++; if (right > -.4) wrong.push(at.map(Math.round)); break; } } }
  assert.ok(seen > 1000, `only ${seen} symbols beside a middle line`); assert.ok(wrong.length <= seen * .01, `${wrong.length} of ${seen} symbols on the wrong side, such as ${wrong.slice(0, 4).join(' | ')}`);
});

test('well-known bike lanes are there, of the right kind', { skip: none }, () => {
  const near = (x, y, r, k, deck = false) => marks.filter((m) => m.k === k && m.deck === deck && beside([x, y], [1, 0], m.p)[0] < r).length;
  for (const [name, x, y, k, deck] of [['Hornby Street', 6, -155, MIDDLE], ['Dunsmuir Street', 299, -73, MIDDLE], ['Richards Street', 415, -312, MIDDLE], ['Beach Avenue', -1111, -683, MIDDLE], ['Alberni Street', -798, 675, LINE], ['Homer Street', 362, -508, LINE], ['Beatty Street', 698, -592, CURB], ['Burrard Bridge', -1572, -1215, CURB, true]]) assert.ok(near(x, y, 40, k, deck), `${name} has no mark of kind ${k}`);
  assert.ok(marks.some((m) => m.k === GREEN) && marks.some((m) => m.k === SHARED));
});
