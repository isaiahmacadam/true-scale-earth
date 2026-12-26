// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whoever sits has room for their legs: no bench or log of the map is offered as a seat when a wall, a stone, a railing or another bench stands
// where the shins would be. Fifteen steel benches by the harbour stand right behind a low wall, and people sat there with their legs in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { landOf } from '../tools/rock.mjs';
import * as play from '../src/play/seats.js';
import { KINDS, propModels } from '../src/world/props.js';

const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const { abs, ceil, cos, hypot, max, min, round, sin, PI } = Math, LOW = .12, KNEE = .6, GRID = .05, models = propModels();
// where a model has something between the ground and the knees, seen from above on a grid of 5 cm
const drawn = KINDS.map(([name], kind) => {
  if (play.SEATS[kind] && !play.SEATS[kind][2] || !models[name]) return null; const g = models[name].index ? models[name].toNonIndexed() : models[name], p = g.attributes.position, at = new Set(); let deep = 0, long = 0;
  for (let i = 0; i < p.count; i += 3) {
    const v = [0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]), up = v.map((q) => q[1]); if (max(...up) < LOW || min(...up) > KNEE) continue; const m = ceil(max(...v.map((q, k) => hypot(...q.map((e, j) => e - v[(k + 1) % 3][j])))) / GRID) + 1;
    for (let a = 0; a <= m; a++) for (let b = 0; a + b <= m; b++) { const [x, y, z] = [0, 1, 2].map((j) => (v[0][j] * a + v[1][j] * b + v[2][j] * (m - a - b)) / m); if (y > LOW && y < KNEE) { at.add(`${round(x / GRID)},${round(z / GRID)}`); deep = max(deep, abs(x)); long = max(long, abs(z)); } }
  } return at.size ? { at, deep, long } : null;
});

test('the list of what can be in the way has the size of what is drawn', () => {
  drawn.forEach((d, kind) => { const q = play.IN_WAY?.[kind], name = KINDS[kind][0]; assert.equal(!!q, !!d, `${name}, kind ${kind}`); if (d) assert.ok(abs(q[0] - d.deep) < .06 && abs(q[1] - d.long) < .06, `${name}: ${q} in the list, ${d.deep.toFixed(2)}, ${d.long.toFixed(2)} drawn`); });
});

test('nobody in the whole city sits with their legs in a wall, a stone, a railing or another bench', () => {
  const man = JSON.parse(readFileSync(new URL('city.json', base))), T = landOf(raw('terrain.bin'), man, base), wrong = []; let all = 0, kept = 0;
  for (const [i, j] of man.tiles) {
    const d = raw(`tiles/${i}_${j}.bin`), objs = new Float32Array(d.ok.length * 5); for (let q = 0; q < d.ok.length; q++) { const x = d.oxy[q * 2] / 50 + d.meta.x, y = d.oxy[q * 2 + 1] / 50 + d.meta.y; objs.set([x, y, d.ok[q] & 192 ? T.deck(x, y) ?? .95 : T.ground(x, y), d.oa[q] / 65535 * PI * 2, d.ok[q] & 63], q * 5); if (play.SEATS[d.ok[q] & 63]) all++; }
    for (const s of play.seatsNear({ near: () => [{ objs }] }, T, d.meta.x + 200, d.meta.y + 200, 400)) {
      kept++; const c = cos(s.a), n = sin(s.a); let what = '';
      for (let o = 0; o < objs.length && !what; o += 5) {
        const f = drawn[objs[o + 4]], X = objs[o], Y = objs[o + 1]; if (!f || hypot(X - s.x, Y - s.y) < .01 || hypot(X - s.x, Y - s.y) > s.half + 4.5 || abs(objs[o + 2] - s.z) > .5) continue; const e = cos(objs[o + 3]), g = sin(objs[o + 3]);
        for (let u = .36; u < .72; u += GRID) for (let v = .2 - s.half; v <= s.half - .2; v += .1) { const x = s.x + c * u - n * v - X, y = s.y + n * u + c * v - Y; if (f.at.has(`${round((x * e + y * g) / GRID)},${round((x * g - y * e) / GRID)}`)) what = KINDS[objs[o + 4]][0]; }
      } if (what) wrong.push(`${what} at ${s.key}`);
    }
  }
  assert.deepEqual(wrong, [], `${wrong.length} seats`); assert.ok(all > 2500 && kept > all * .96, `${kept} of ${all} seats left`);
});
