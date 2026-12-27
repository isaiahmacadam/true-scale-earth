// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// node tools/check-paint.mjs vancouver [tile ...]
// Check each mark against the tables the road shader reads, including both edges in
// adjacent tiles. A record can include many dashes, or all parts of one symbol.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { markings, joined } from '../src/city/markings.js';
import { Streets } from '../src/play/streets.js';

const root = new URL('../public/data/' + (process.argv[2] || 'vancouver') + '/', import.meta.url);
const read = (file) => readFileSync(new URL(file, root));
const raw = (name) => parse(Uint8Array.from(gunzipSync(read(name + '.bin'))).buffer);
const { tiles } = JSON.parse(read('city.json')), streets = new Streets(raw('streets')), only = process.argv.slice(3);
const road = [.11, .11, .11, .6, .2, .11, .45, .11], bike = [.1, .1, 1.2, 2.7, .4, 1.2, 1.5];
const drawings = new Map(), tables = new Map(), errors = new Set();
const id = (i, j) => i + '_' + j;
let records = 0, strokes = 0, samples = 0, peak = 0, lookups = 0;
// Distinct heights make a change to the road/deck choice visible even on a flat tile.
const low = () => 0, high = () => 10;
for (const [i, j] of tiles) {
  const name = id(i, j);
  if (only.length && !only.includes(name)) continue;
  const d = raw('tiles/' + name), marks = [];
  const drawing = markings(d, low, high, (index, mark) => (marks[index] ||= []).push(mark));
  drawings.set(name, { i, j, d: { mark: d.mark, markn: d.markn, markk: d.markk, meta: d.meta }, marks, drawing });
}
function table(i, j) {
  const key = id(i, j);
  if (!tables.has(key)) {
    const edges = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) {
      const e = drawings.get(id(i + x, j + y))?.drawing?.edges[4 - 3 * y - x];
      if (e) edges.push(e);
    }
    tables.set(key, joined(drawings.get(key)?.drawing?.data, edges));
  }
  return tables.get(key);
}

for (const [name, { i, j, d, marks }] of drawings) {
  for (let k = 0, o = 0; k < d.markn.length; o += d.markn[k++] * 2) {
    const code = d.markk[k], type = code & 15, width = code & 32 ? bike[type] : road[type] || .18;
    if (!width) continue; // solid dividers and posts
    const fail = (why) => {
      const x = d.meta.x + d.mark[o] / 50, y = d.meta.y + d.mark[o + 1] / 50;
      errors.add([name, k, code, x.toFixed(2), y.toFixed(2), ...streets.where(x, y), why].join(','));
    };
    if (!marks[k]) {
      // A short length between two dashes or squares carries no paint.
      const n = d.markn[k], gaps = code & 32 && (type === 1 || type === 4);
      let length = 0;
      for (let r = o + 2; r < o + n * 2; r += 2) length += Math.hypot(d.mark[r] - d.mark[r - 2], d.mark[r + 1] - d.mark[r - 1]) / 50;
      if (length > (gaps ? type === 1 ? 2 : .2 : type > 7 ? 1 : 0)) fail('missing');
      continue;
    }
    records++;
    for (const [x, y, u, v, a, b, flags, z] of marks[k]) {
      strokes++;
      const tip = (flags & 15) === 8;
      if ((flags & 48) !== (code & 48) || z !== (code & 16 ? 10 : 0)) fail('wrong level');
      const check = (px, py) => {
        const X = Math.floor(px / 400), Y = Math.floor(py / 400), data = table(i + X, j + Y);
        const cell = Math.floor(px / 4) - 100 * X + (Math.floor(py / 4) - 100 * Y) * 100;
        const head = data?.[cell] || 0, count = head & 255;
        samples++; peak = Math.max(peak, count); lookups += 1 + 2 * count;
        for (let r = 0; r < count; r++) {
          const p = 8 * ((head >> 8) + r), dx = 400 * X, dy = 400 * Y;
          if (data[p + 6] === flags && data[p + 7] === z && data[p] === Math.fround(x - dx) && data[p + 1] === Math.fround(y - dy) &&
              data[p + 2] === Math.fround(tip ? u - dx : u) && data[p + 3] === Math.fround(tip ? v - dy : v) &&
              data[p + 4] === Math.fround(tip ? a - dx : a) && data[p + 5] === Math.fround(tip ? b - dy : b)) return;
        }
        fail('missing stroke in ' + id(i + X, j + Y) + ' cell ' + cell);
      };
      if (tip) {
        if ((u - x) * (b - y) <= (v - y) * (a - x)) fail('reversed arrow');
        check(x, y); check(u, v); check(a, b);
      } else {
        if (Math.abs(Math.hypot(u, v) - 1) > 1e-6 || a <= 0 || Math.abs(2 * b - width) > 1e-6) fail('width or direction');
        const n = Math.ceil(2 * a);
        for (let t = 0; t <= n; t++) {
          const s = a * (2 * t / n - 1);
          for (const r of [-b, 0, b]) check(x + s * u + r * v, y + s * v - r * u);
        }
      }
    }
  }
}
if (!records) throw new Error('No road markings found');
console.log({ records, strokes, samples, peak, fetchesPerSample: lookups / samples, errors: errors.size });
if (errors.size) { console.error('tile,id,code,x,y,street,cross,problem'); for (const line of errors) console.error(line); process.exitCode = 1; }
