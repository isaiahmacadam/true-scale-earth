// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The drawing that shows while a city loads: its shoreline, streets and larger buildings, taken from the city's own data while
// the game is built, so it is always up to date and nothing has to be kept by hand. Small enough to be there almost at once.
import { existsSync, readFileSync, readdirSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url'; import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Skyline } from '../src/world/skyline.js'; import { Streets } from '../src/play/streets.js'; import { FlyIn } from '../src/play/flyin.js';

const MOST = 1500, LOW = 14, SIDE = 3000;              // buildings in the drawing, metres below which one is left out, and how far away side streets are still drawn
const open = (f) => { const b = gunzipSync(readFileSync(f)); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

// fewer points on a line [x, y, x, y ...], never further than `off` metres from the real one
export function simpler(p, off) {
  const n = p.length / 2, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const todo = [[0, n - 1]];
  while (todo.length) { const [a, b] = todo.pop(), ax = p[a * 2], ay = p[a * 2 + 1], dx = p[b * 2] - ax, dy = p[b * 2 + 1] - ay, l = Math.hypot(dx, dy); let far = off, at = -1; for (let i = a + 1; i < b; i++) { const x = p[i * 2] - ax, y = p[i * 2 + 1] - ay, d = l > .01 ? Math.abs(x * dy - y * dx) / l : Math.hypot(x, y); if (d > far) { far = d; at = i; } } if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]); } }
  const out = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(Math.round(p[i * 2]), Math.round(p[i * 2 + 1])); return out;
}

export function sketch(dir) {
  const man = JSON.parse(readFileSync(`${dir}/city.json`)), [x0, y0, x1, y1] = man.extent, edge = (x, y) => x <= x0 + 2 || x >= x1 - 2 || y <= y0 + 2 || y >= y1 - 2, terrain = landOf(open(`${dir}/terrain.bin`), man, pathToFileURL(`${dir}/`)), streets = new Streets(open(`${dir}/streets.bin`));
  // the shore, without the straight cuts along the edge of the map
  const coast = []; for (const p of [...man.water, ...man.land]) { let line = []; const end = () => { if (line.length > 6) coast.push(simpler(line, 4)); line = []; }; for (let i = 0; i <= p.length - 2; i += 2) { const cut = i && edge(p[i], p[i + 1]) && edge(p[i - 2], p[i - 1]); if (cut) end(); line.push(p[i], p[i + 1]); } end(); }
  const big = new Set(['primary', 'secondary', 'trunk', 'motorway']), seen = ({ p }) => Math.hypot(p[0] - man.spawn.xy[0], p[1] - man.spawn.xy[1]) < SIDE, roads = streets.list.filter((s) => big.has(s.cls) || seen(s)).map((s) => [+big.has(s.cls), ...simpler(s.p, 3)]);
  let houses = []; for (const f of readdirSync(`${dir}/tiles`)) {
    const d = open(`${dir}/tiles/${f}`), { x, y } = d.meta; let o = 0, q = 0; if (!d.pb) continue;
    for (let p = 0; p < d.pb.length; p++) for (let r = 0; r < d.pr[p]; r++) { const n = d.rn[q++], ring = Array.from(d.xy.subarray(o, o + n * 2), (v, i) => v / 50 + (i % 2 ? y : x)); o += n * 2; const lo = d.pz[p * 2] / 100 - 20, hi = d.pz[p * 2 + 1] / 100 - 20; if (r || hi - lo < 4 || hi < LOW) continue; let a = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += ring[i * 2] * ring[j * 2 + 1] - ring[j * 2] * ring[i * 2 + 1]; } a = Math.abs(a / 2); if (a > 60) { const s = simpler([...ring, ring[0], ring[1]], 2.5).slice(0, -2); if (s.length >= 6 && s.length <= 28) houses.push([(hi - lo) * Math.sqrt(a), [Math.round(lo), Math.round(hi), ...s]]); } }
  }
  houses = houses.sort((a, b) => b[0] - a[0]).slice(0, MOST).map((h) => h[1]);
  // where the opening flight starts for a first visit, so that the drawing and the city are seen from the same place
  const [x, y] = man.spawn.xy, [lx, ly] = man.spawn.look, z = terrain.ground(x, y), fly = new FlyIn(new Skyline(terrain, open(`${dir}/maps.bin`), man, open(`${dir}/far.bin`)), { x, y, z, a: Math.atan2(ly - y, lx - x) }), round = (l) => l.map((v) => Math.round(v));
  return { name: man.name, sea: man.seaLevel, from: round(fly.p[0]), aim: round(fly.aim), at: round([x, y]), coast, roads, houses };
}

let data = 'public/data'; const cities = () => readdirSync(data).filter((c) => existsSync(`${data}/${c}/city.json`)), file = (c) => JSON.stringify(sketch(`${data}/${c}`));
export default () => ({
  name: 'sketch', configResolved(c) { data = `${c.publicDir}/data`; },
  generateBundle() { if (this.environment?.config.consumer === 'worker') return; for (const c of cities()) this.emitFile({ type: 'asset', fileName: `data/${c}/sketch.json`, source: file(c) }); },
  configureServer(s) { s.middlewares.use((q, r, next) => { const c = q.url.match(/\/data\/([a-z0-9-]+)\/sketch\.json/)?.[1]; if (!c || !cities().includes(c)) return next(); r.setHeader('content-type', 'application/json'); r.end(file(c)); }); },
});
