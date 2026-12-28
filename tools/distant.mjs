// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Makes the tiles for afar at the end of `npm run build`, for every city in public/data: src/city/distant.js says what they are for. The game's own code lays the
// ground, so a new map and a changed worker both bring new tiles without anybody thinking of it. Takes about a minute on four cores, and nothing when neither
// the map nor the code has changed since the last build. DISTANT=off leaves them out: the game then works out every tile by itself, and looks the same.
//   node tools/distant.mjs <folder of a city> <folder to write to>      makes them by hand
import { createHash } from 'node:crypto'; import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { gunzipSync, gzipSync } from 'node:zlib';
import { AWAY, CM, ROW } from '../src/city/distant.js'; import { mark } from './mark.mjs'; import { pack } from './distant-pack.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url)), CODE = ['src/city', 'src/core', 'tools/distant.mjs', 'tools/distant-pack.mjs'];
const STEPS = { ff0: 1, fn: 3, frail: 6, joints: 5 };      // these pack smaller as steps from an earlier value, see docs/DATA_FORMAT.md
// What only the exact ground needs stays in the whole tile
const GROUND = /^(gv|gi|gmat|gnv|gni|cells|cang|slab|slabp|kerb|kerbn|kerbk|mark|markn|markk|path|shore|shoren|shorek|dedge|dedgen|dedgek|rail|railn|railk|ramp|deckv|decki|rdeckv|rdecki|tv|ti|tmat|tnv|tni|pierv|pieri)$/;
const files = (p) => readdirSync(p, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort();
export const stampOf = (data) => { const h = createHash('sha256').update(mark(data)); for (const c of CODE) for (const f of c.endsWith('.mjs') ? [join(ROOT, c)] : files(join(ROOT, c))) h.update(readFileSync(f)); return h.digest('hex').slice(0, 10); };

const open = (path) => { const b = gunzipSync(readFileSync(path)), n = b.readUInt32LE(0); return { b, at: 4 + n, ...JSON.parse(b.subarray(4, 4 + n)) }; }, SIZE = { 8: 1, 6: 2, 2: 4 }, bytesOf = (type, n) => SIZE[type.replace('~', '').at(-1)] * n;
const container = (meta, parts) => {
  const arrays = {}, blob = []; let o = 0; for (const [k, [type, bytes, length, step]] of Object.entries(parts)) { arrays[k] = [type, o, length, ...step ? [step] : []]; const gap = -bytes.length & 3; blob.push(bytes, Buffer.alloc(gap)); o += bytes.length + gap; }
  let head = Buffer.from(JSON.stringify({ meta, arrays })); head = Buffer.concat([head, Buffer.alloc(-(head.length + 4) & 3, ' ')]); const n = Buffer.alloc(4); n.writeUInt32LE(head.length); return gzipSync(Buffer.concat([n, head, ...blob]), { level: 9, memLevel: 7 });      // shorter deflate blocks suit the separate arrays of a tile
};

const rows = (b) => b.map((v, i) => i < ROW ? v : v ^ b[i - ROW]);
// A maker for one city: gives the file of a tile
export async function maker(dir, stamp) {
  const { parse } = await import('../src/city/format.js'), { Terrain } = await import('../src/city/terrain.js'), { Land } = await import('../src/city/land.js'), { Crags } = await import('../src/city/profile.js'), { Joints } = await import('../src/city/joints.js'), { coarse } = await import('../src/city/coarse.js');
  const read = (n) => { const b = gunzipSync(readFileSync(join(dir, n))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(join(dir, 'city.json'))), land = new Terrain(read('terrain.bin'), man.extent).parts(), T = new Land(land, man.extent);
  globalThis.postMessage ||= () => {}; const { lay } = await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: land, extent: man.extent, sea: man.seaLevel, own: man.ownDecks, mark: '' } } });
  return (id) => {
    const file = open(join(dir, 'tiles', `${id}.bin`)), d = read(`tiles/${id}.bin`), { x, y } = d.meta, g = lay(d, false); T.crags = new Crags(); T.crags.add(x, y, d.crag); T.joints = new Joints(); T.joints.add(x, y, d.joints);
    const { arrays, hubs } = pack(coarse({ ...g.ground, idx: g.ground.mid }), T, x, y), parts = {}; Object.assign(arrays, d.joints.length ? { joints: d.joints } : {}, { froad: rows(g.road), falley: rows(g.alley), fpier: g.pier ? rows(g.pier) : new Uint8Array(0), frail: Uint16Array.from(g.railSeg, (v, i) => { const u = Math.round((v - (i % 6 > 3 ? 0 : i % 6 % 2 ? y : x) + AWAY) * CM); if (u < 0 || u > 65535) throw new Error(`${id}: a railing lies too far away`); return u; }) });
    for (const [k, [type, o, n, step]] of Object.entries(file.arrays)) if (!GROUND.test(k)) parts[k] = [type, file.b.subarray(file.at + o, file.at + o + bytesOf(type, n)), n, step];
    for (const k in arrays) { const a = arrays[k], step = STEPS[k]; if (step) for (let i = a.length; --i >= step;) a[i] -= a[i - step]; parts[k] = [a.constructor.name.replace('Array', '').toLowerCase(), Buffer.from(a.buffer, a.byteOffset, a.byteLength), a.length, step]; }
    return container({ ...file.meta, distant: stamp, hubs }, parts);
  };
}

export async function make(dir, to, stamp, threads = Math.max(1, Math.min(8, cpus().length))) {
  const ids = JSON.parse(readFileSync(join(dir, 'city.json'))).tiles.map(([i, j]) => `${i}_${j}`); mkdirSync(to, { recursive: true }); let next = 0;
  await Promise.all(Array.from({ length: threads }, () => new Promise((go, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { distant: { dir, to, stamp } } }); w.on('message', () => { if (next < ids.length) w.postMessage(ids[next++]); else w.terminate().then(go); }); w.on('error', no); })));
  return ids.length;
}
if (!isMainThread && workerData?.distant) { const { dir, to, stamp } = workerData.distant, of = await maker(dir, stamp); parentPort.on('message', (id) => { try { writeFileSync(join(to, `${id}.bin`), of(id)); } catch (e) { throw new Error(`distant tile ${id}: ${e.stack}`); } parentPort.postMessage(1); }); parentPort.postMessage(1); }
else if (isMainThread && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const [dir, to] = process.argv.slice(2); console.log(`${await make(dir, to, stampOf(join(dir, '..')))} tiles`); }

let data = 'public/data', out = 'dist', stamp = '';
export default () => ({
  name: 'distant', apply: 'build', configResolved(c) { data = join(c.publicDir, 'data'); out = resolve(c.root, c.build.outDir); if (process.env.DISTANT !== 'off') stamp = stampOf(data); },
  transformIndexHtml: () => stamp ? [{ tag: 'meta', attrs: { name: 'distant', content: stamp }, injectTo: 'head' }] : [],
  // kept from one build to the next beside what other tools keep there, only the newest
  async closeBundle() {
    if (!stamp || this.environment && this.environment.config.consumer === 'worker') return; const keep = join(ROOT, 'node_modules/.cache/distant'), t0 = Date.now();
    for (const c of readdirSync(data).filter((n) => existsSync(join(data, n, 'city.json')))) {
      const at = join(keep, stamp, c), done = join(at, 'done'); if (!existsSync(done)) { for (const old of existsSync(keep) ? readdirSync(keep) : []) if (old !== stamp) rmSync(join(keep, old), { recursive: true, force: true }); const n = await make(join(data, c), at, stamp); writeFileSync(done, ''); console.log(`${c}: ${n} tiles for afar in ${Math.round((Date.now() - t0) / 1000)} s`); }
      cpSync(at, join(out, 'data', c, 'distant'), { recursive: true, filter: (f) => !f.endsWith('done') });
    }
  },
});
