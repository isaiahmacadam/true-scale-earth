// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { gunzipSync, gzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { GRID } from '../src/city/distant.js'; import { maker } from '../tools/distant.mjs';
import '../src/city/terrain.js';

const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base)));
const IDS = ['8_5', '10_5', '-1_17', '12_13', '-1_12'];      // brick fans, bridges and docks, a shore with houses, a port, nothing but water
const made = await maker(fileURLToPath(base), 'right'), files = Object.fromEntries(IDS.map((id) => [id, made(id)]));

// Has the game's own worker lay tiles, with or without those for afar. `serve` gives the file for a place in distant/, or nothing
async function worker(distant, serve, ask) {
  const send = globalThis.postMessage, get = globalThis.fetch, asked = []; let got; globalThis.postMessage = (o) => { if (!o.alive && !o.news) got = o; };
  globalThis.fetch = async (u) => { const p = new URL(u).pathname, id = p.match(/distant\/(.*)\.bin$/)?.[1]; asked.push(p.split('/').slice(-2).join('/')); if (!id) return new Response(readFileSync(new URL(u))); const b = serve(id); return b ? new Response(b) : new Response('', { status: 404 }); };
  try {
    await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel, own: man.ownDecks, shops: raw('shops.bin'), distant } } });
    const out = []; for (const [id, how] of ask) { await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href, near: false, body: true, shells: true, full: true, ...how } }); assert.ok(!got.error, got.error); out.push(got); } return { out, asked };
  } finally { globalThis.postMessage = send; globalThis.fetch = get; }
}
// m² of each kind of surface and each way that it can lie, upright ones too: the last corner of a triangle speaks for all of it
const kinds = ({ pos: P, mat, idx }) => { const n = {}; for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], u = [0, 1, 2].map((e) => P[b + e] - P[a + e]), v = [0, 1, 2].map((e) => P[c + e] - P[a + e]), A = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2, s = idx[t + 2] * 4; for (const m of [mat[s], `${mat[s]} at ${mat.subarray(s + 1, s + 4)}`]) n[m] = (n[m] || 0) + A; } return n; };
const places = ({ pos, idx }) => { const l = new Map(); for (const i of new Set(idx)) { const k = `${Math.round(pos[i * 3] * GRID)},${Math.round(-pos[i * 3 + 2] * GRID)}`, v = l.get(k); if (v) v.push(i); else l.set(k, [i]); } return l; };
const area = ({ pos: P, idx }) => { let s = 0; for (let q = 0; q < idx.length; q += 3) { const [a, b, c] = [idx[q] * 3, idx[q + 1] * 3, idx[q + 2] * 3]; s += ((P[b] - P[a]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c] - P[a])) / 2; } return s; };

test('a tile for afar gives the same houses, trees, cars and railings as the whole tile, from a smaller file', async () => {
  const ask = IDS.flatMap((id) => [[id, {}], [id, { body: false, full: false, walls: true }]]), whole = await worker('', null, ask), afar = await worker('right', (id) => files[id], ask); assert.ok(!afar.asked.some((p) => p.startsWith('tiles/')), 'the whole tile was loaded too');
  const same = (a, b, at) => {
    if (ArrayBuffer.isView(a)) { assert.equal(b?.length, a.length, at); const most = at.endsWith('.rails') ? .006 : 0; for (let i = 0; i < a.length; i++) if (!(Math.abs(a[i] - b[i]) <= most) && !(Number.isNaN(a[i]) && Number.isNaN(b[i]))) assert.fail(`${at}: ${a[i]} became ${b[i]}`); }
    else if (a && typeof a === 'object') for (const k of new Set([...Object.keys(a), ...Object.keys(b || {})])) { if (k !== 'light' && k !== 'bytes') same(a[k], b?.[k], `${at}.${k}`); } else assert.equal(b, a, at);
  };
  whole.out.forEach((a, i) => same(a, afar.out[i], a.id)); const sum = (l) => l.reduce((s, n) => s + n, 0); assert.ok(sum(IDS.map((id) => files[id].length)) < .85 * sum(IDS.map((id) => readFileSync(new URL(`tiles/${id}.bin`, base)).length)), 'not smaller');
});

test('its ground is the light ground of the whole tile: every corner within 9 cm along and 1 cm up, every kind of surface, nothing turned over', async () => {
  const ask = IDS.map((id) => [id, {}]), whole = await worker('', null, ask), afar = await worker('right', (id) => files[id], ask);
  whole.out.forEach(({ id, light: a }, k) => {
    const b = afar.out[k].light, there = places(a); let steep = 0; for (const [p, l] of places(b)) { const was = there.get(p); assert.ok(was, `${id}: a corner at ${p} that was not there`); for (const i of l) { const near = Math.min(...was.map((j) => Math.abs(a.pos[j * 3 + 1] - b.pos[i * 3 + 1]))); assert.ok(near < .01, `${id}: ${near.toFixed(2)} m too high or low at ${p}`); const lies = Math.min(...was.map((j) => Math.max(...[0, 1, 2].map((e) => Math.abs(a.nor[j * 4 + e] - b.nor[i * 4 + e]))))); if (lies > 2) steep++; } }
    assert.ok(steep <= b.pos.length / 3 * .01, `${id}: ${steep} corners lean another way`); const [m, n] = [kinds(a), kinds(b)]; for (const c in m) { if (process.env.SAY) console.log(id, c, m[c].toFixed(1), (n[c] || 0).toFixed(1)); assert.ok(Math.abs((n[c] || 0) - m[c]) <= m[c] * .01 + 20, `${id}: ${m[c].toFixed(0)} m² of kind ${c} became ${(n[c] || 0).toFixed(0)}`); }
    assert.ok(Math.abs(area(a) - area(b)) <= Math.abs(area(a)) * .002 + 1, `${id}: ${area(a).toFixed(0)} m² became ${area(b).toFixed(0)}`); assert.ok(!b.idx.length || b.mid.length, 'nothing simpler for the ground kilometres away');
  });
});

test('one that is missing, broken or made for another version is left alone: the whole tile comes instead', async () => {
  const other = await maker(fileURLToPath(base), 'other'); for (const serve of [() => null, () => gzipSync(Buffer.from('nonsense')), other]) { const { out, asked } = await worker('right', serve, [['-1_17', {}]]); assert.ok(out[0].light.idx.length > 0); assert.ok(asked.includes('tiles/-1_17.bin')); }
  const { asked } = await worker('right', (id) => files[id], [['-1_17', { near: true }]]); assert.ok(asked.includes('tiles/-1_17.bin') && !asked.some((p) => p.startsWith('distant/')), 'close by, the exact ground is needed');
});

test('a host that serves only text gets them in the bundles of the shops, so there are no more files than before', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'distant-')); try {
    for (const f of ['tiles', 'shops', 'distant']) mkdirSync(join(dir, 'data/x', f), { recursive: true }); for (const id of ['-1_17', '8_5']) { writeFileSync(join(dir, `data/x/distant/${id}.bin`), files[id]); writeFileSync(join(dir, `data/x/tiles/${id}.bin`), 'whole'); } writeFileSync(join(dir, 'data/x/shops/8_5.bin'), 'shops');
    execFileSync(process.execPath, [fileURLToPath(new URL('../tools/text-data.mjs', import.meta.url)), dir]); assert.deepEqual(readdirSync(join(dir, 'data/x'), { recursive: true }).sort(), ['shops', 'shops/c-4.json', 'shops/c8.json', 'tiles', 'tiles/c-2.json', 'tiles/c8.json']);
    const c = JSON.parse(readFileSync(join(dir, 'data/x/shops/c8.json'))); assert.deepEqual(Object.keys(c).sort(), ['8_5', '~8_5']); assert.ok(Buffer.from(c['~8_5'], 'base64').equals(files['8_5']));
  } finally { rmSync(dir, { recursive: true }); }
});

test('the game asks for shops and tiles for afar in the bundle that tools/text-data.mjs puts them in', async () => {
  const { load } = await import('../src/city/format.js'), dir = mkdtempSync(join(tmpdir(), 'bundles-')), was = globalThis.fetch, asked = [];
  try {
    for (const f of ['tiles', 'shops', 'distant']) { mkdirSync(join(dir, 'x', f), { recursive: true }); for (const id of ['-5_1', '-4_1', '0_2', '1_2', '12_3']) writeFileSync(join(dir, `x/${f}/${id}.bin`), files['8_5']); }
    execFileSync(process.execPath, [fileURLToPath(new URL('../tools/text-data.mjs', import.meta.url)), dir]);
    globalThis.fetch = async (url) => { const p = new URL(url).pathname.slice(1); asked.push(p); return new Response(readFileSync(join(dir, p))); };
    for (const f of ['tiles', 'shops', 'distant']) for (const id of ['-5_1', '-4_1', '0_2', '1_2', '12_3']) assert.ok(await load(`http://host/x/${f}/${id}.json`), `${f} ${id}`);
    assert.deepEqual(readdirSync(join(dir, 'x/shops')).sort(), ['c-4.json', 'c-8.json', 'c0.json', 'c12.json']); assert.ok(asked.length <= 9, 'a bundle is asked for more than once');
  } finally { globalThis.fetch = was; rmSync(dir, { recursive: true }); }
});

test('a gangway opening keeps the face under it and the next curb, with no parapet in the way', async () => {
  // A turn at the head of a ramp on the deck in False Creek. Give the worker just the cut and its continuation.
  const { lay } = await import('../src/city/tile.worker.js'), d = raw('tiles/9_1.bin'), { x, y } = d.meta;
  const edge = [[1182.02, -1379.82], [1183.50, -1379.88], [1183.88, -1380.26], [1183.82, -1381.82]];
  d.dedge = Int16Array.from([...edge, edge.at(-1), [1183.46, -1392.74]].flatMap(([u, v]) => [Math.round((u - x) * 50), Math.round((v - y) * 50)]));
  d.dedgen = [edge.length, 2]; d.dedgek = [128, 0];
  const { railSeg, ground: { pos, nor, mat, mid } } = lay(d, false);
  assert.equal(railSeg.length, 0);
  const face = [], curb = [];
  for (const i of mid) {
    const u = x + pos[3 * i], v = y - pos[3 * i + 2], z = pos[3 * i + 1];
    if (mat[4 * i] !== 14) continue;      // concrete
    if (Math.hypot(u - edge[1][0], v - edge[1][1]) < .02 && !nor[4 * i + 1]) face.push(z);
    if (Math.abs(u - 1183.64) < .2 && Math.abs(v + 1387.28) < .1 && nor[4 * i + 1] > 120) curb.push(z);
  }
  assert.ok(Math.min(...face) < 2.1 && Math.max(...face) > 3.3 && Math.max(...face) < 3.6);
  assert.ok(curb.some((z) => z > 3.7 && z < 3.9));
});
