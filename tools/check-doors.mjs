// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A door opens on to the ground before it: nobody climbs half a metre into a shop, and no door lies below the sidewalk. Looks at every
// shop, lobby, entrance, service door and garage as the game builds it, and at the ground as it is drawn before the middle of its door.
//   above    the floor lies higher than the ground before the door
//   below    the floor lies lower than the ground, so that the door is partly buried
//   nothing  no ground is drawn before the door
// usage: node tools/check-doors.mjs [city]        SHOW=30 lists more of each kind
import { readFileSync, existsSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { TYPES, isShop, plan } from '../src/city/shopfronts.js';

export const LIMIT = { step: .17, ramp: .3, before: .8 };      // m: a step that people take without noticing; the same for a car; how far before the door the ground is looked at
const OPEN = 20, CELL = 4;                               // a surface that faces up; m, search squares

// the drawn ground of a tile: the highest surface at a point that is not a bridge far above it
export function surface({ pos, nor, idx }) {
  const cells = new Map(), key = (i, j) => i * 1000 + j;
  for (let q = 0; q < idx.length; q += 3) {
    if (nor[idx[q] * 4 + 1] < OPEN) continue; const t = [idx[q], idx[q + 1], idx[q + 2]].flatMap((a) => [pos[a * 3], -pos[a * 3 + 2], pos[a * 3 + 1]]), w = (t[3] - t[0]) * (t[7] - t[1]) - (t[6] - t[0]) * (t[4] - t[1]); if (Math.abs(w) < 1e-7) continue; t.push(w);
    for (let i = Math.floor(Math.min(t[0], t[3], t[6]) / CELL); i <= Math.max(t[0], t[3], t[6]) / CELL; i++) for (let j = Math.floor(Math.min(t[1], t[4], t[7]) / CELL); j <= Math.max(t[1], t[4], t[7]) / CELL; j++) { const l = cells.get(key(i, j)); l ? l.push(t) : cells.set(key(i, j), [t]); }
  }
  return (x, y, z) => { let best = null; for (const [ax, ay, az, bx, by, bz, cx, cy, cz, w] of cells.get(key(Math.floor(x / CELL), Math.floor(y / CELL))) || []) { const e = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / w, f = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / w; if (e < -1e-4 || f < -1e-4 || e + f > 1.0001) continue; const h = e * az + f * bz + (1 - e - f) * cz; if (h < z + 2.2 && (best === null || h > best)) best = h; } return best; };
}

// what is wrong with a door whose floor lies at z above ground at h, or null
export function judge(z, h, garage = false) {
  if (h === null) return 'nothing'; const up = z - h, may = garage ? LIMIT.ramp : LIMIT.step; return up > may ? 'above' : up < -may ? 'below' : null;
}

export async function checkDoors(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), found = []; let count = 0;
  if (!existsSync(new URL('shops.bin', base))) return { count, found };
  const terr = raw('terrain.bin'), T = landOf(terr, man, base), send = globalThis.postMessage, get = globalThis.fetch; let got = null;
  globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u)));
  try {
    await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel, shops: raw('shops.bin'), rooms: [] } } });
    for (const [i, j] of man.tiles) {
      const id = `${i}_${j}`; await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error); if (!d.shops.length) continue;
      const ground = surface(d.ground); got = null; await globalThis.onmessage({ data: { fronts: id, what: 'list' } });
      for (const f of got.fronts) {
        if (f.side || f.floor !== undefined) continue;      // the side windows of a corner shop have no door, and docks are looked at in tests/loading-docks.test.js
        const p = isShop(f.type) ? plan(f) : null, u = p ? p.side + p.door / 2 : f.W / 2, x = f.a[0] + f.t[0] * u + f.o[0] * LIMIT.before, y = f.a[1] + f.t[1] * u + f.o[1] * LIMIT.before; if (x < 0 || y < 0 || x > man.tile || y > man.tile || T.land?.at(x + d.x, y + d.y) != null) continue;      // the ground there belongs to the next tile or to a model
        count++; const h = ground(x, y, f.z), type = TYPES[f.type], kind = judge(f.z, h, type === 'garage'); if (kind) found.push({ kind, type, x: +(x + d.x).toFixed(1), y: +(y + d.y).toFixed(1), by: h === null ? 0 : +Math.abs(f.z - h).toFixed(2) });
      }
    }
  } finally { globalThis.postMessage = send; globalThis.fetch = get; }
  return { count, found: found.sort((a, b) => b.by - a.by) };
}
export const sayDoor = (o) => `${o.type} at ${o.x}, ${o.y}: ${o.kind === 'nothing' ? 'no ground before its door' : `the floor lies ${Math.round(o.by * 100)} cm ${o.kind} the ground`}`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { count, found } = await checkDoors(process.argv[2]); for (const kind of ['below', 'above', 'nothing']) { const l = found.filter((o) => o.kind === kind); if (l.length) console.log(`${kind}: ${l.length}`); for (const o of l.slice(0, +process.env.SHOW || 8)) console.log(`   ${sayDoor(o)}`); }
  console.log(`${count} doors looked at, ${found.length || 'none'} that don't open on to the ground`); process.exitCode = found.length ? 1 : 0;
}
