// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Everything on the street stands on something: no lamp, sign, tree or parked car in the water, in mid-air or sunk into the ground,
// nothing on a path that has no business there, no trunk that ends in the air above a slope, and no bench on a road or with its back to the sea.
// Boulders and breakwaters may stand in the water: that is where they belong.
// Looks at every tile as the game builds it. usage: node tools/check-standing.mjs [city]
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { KINDS } from '../src/world/props.js';


const LONG = { logShort: 1.4, log: 2.2, logLong: 3.1 }, PATHS = new Set([0, 1, 3, 6]);      // half the length of each log, a little short; road, sidewalk, path and bike path as tile.worker.js counts them
const DRIVEN = { 0: 'stands on a street', 5: 'stands in a lane', 6: 'stands on a bike path' }, LAID = new Set([5, 7, 11, 13]);      // LAID: lane, plaza, paving and slabs

const within = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };

export async function checkStanding(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base), S = man.tile, sea = man.seaLevel;
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea } } });
  const wrong = [], lakes = (man.lakes || []).map((l) => l.p); let count = 0;
  for (const [i, j] of man.tiles) {
    await globalThis.onmessage({ data: { id: `${i}_${j}`, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error);
    const pier = (x, y) => { const k = Math.min(799, (y - d.y) * 2 | 0) * 800 + Math.min(799, (x - d.x) * 2 | 0); return !!((d.pier[k >> 3] >> (k & 7)) & 1); };
    const see = (name, x, y, z, on) => {
      count++; const say = (what) => wrong.push({ name, what, x: Math.round(x), y: Math.round(y) }), deck = T.deck(x, y);
      if (on & 64) { if (deck === null || Math.abs(z - deck) > .3) say('is not on its bridge'); } else if (on & 128) { if (![[0, 0], [.8, 0], [-.8, 0], [0, .8], [0, -.8]].some(([a, b]) => pier(x + a, y + b))) say('is not on its dock'); } else if (z < sea + .05 && !/^(rock|riprap)/.test(name)) say('stands in the water');
    };
    // logs and rocks lie beside paths, never on them; benches stand beside them too, and near the water they look at it
    const foot = (x, y) => { const i = Math.floor(x - d.x), j = Math.floor(y - d.y); return d.foot && i >= 0 && j >= 0 && i < 400 && j < 400 ? d.foot[j * 400 + i] : 255; }, wet = (x, y) => T.ground(x, y) < sea - .3 || lakes.some((p) => within(p, x, y));
    const view = (x, y, a, far) => { for (let r = 3; r <= far; r += 1.5) if (wet(x + Math.cos(a) * r, y + Math.sin(a) * r)) return true; return false; };
    for (let k = 0, o = d.objs; k < o.length; k += 5) {
      const name = KINDS[o[k + 4]]?.[0] ?? '', x = o[k], y = o[k + 1]; if (d.high[k / 5] & 192) continue;
      if (/^(log|rock)/.test(name)) { const c = -Math.sin(o[k + 3]), s = Math.cos(o[k + 3]), l = LONG[name] ?? 0; for (const t of l ? [-1, -.5, 0, .5, 1] : [0]) if (PATHS.has(foot(x + c * t * l, y + s * t * l)) || (l && LAID.has(foot(x + c * t * l, y + s * t * l)))) { wrong.push({ name, what: 'lies on a path or on paving', x: Math.round(x), y: Math.round(y) }); break; } }
      if (name.startsWith('bench') && DRIVEN[foot(x, y)]) wrong.push({ name, what: DRIVEN[foot(x, y)], x: Math.round(x), y: Math.round(y) });
      if (name.startsWith('bench') && view(x, y, o[k + 3] + Math.PI, 14) && ![-.8, 0, .8].some((q) => view(x, y, o[k + 3] + q, 45))) wrong.push({ name, what: 'has its back to the water', x: Math.round(x), y: Math.round(y) });
      if (name.startsWith('bench') && [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].every(([a, b]) => foot(x + a, y + b) === 0)) wrong.push({ name, what: 'stands on a road', x: Math.round(x), y: Math.round(y) });
    }
    for (let k = 0, o = d.trees; k < o.length; k += 6) { let low = 1e9; for (let a = 0; a < 8; a++) low = Math.min(low, T.ground(o[k] + Math.cos(a * .785) * .3, o[k + 1] + Math.sin(a * .785) * .3)); if (o[k + 2] > low + .15 && T.deck(o[k], o[k + 1]) === null) wrong.push({ name: 'tree', what: 'ends in the air', x: Math.round(o[k]), y: Math.round(o[k + 1]) }); }
    for (let k = 0, o = d.objs; k < o.length; k += 5) see(KINDS[o[k + 4]]?.[0] ?? `kind ${o[k + 4]}`, o[k], o[k + 1], o[k + 2], d.high[k / 5]);
    for (let k = 0, o = d.trees; k < o.length; k += 6) see('tree', o[k], o[k + 1], o[k + 2], 0);
    for (let k = 0, o = d.cars; k < o.length; k += 5) see('parked car', o[k], o[k + 1], o[k + 2], 0);
  }
  globalThis.fetch = real; return { count, wrong };
}
export const sayStanding = (o) => `${o.name} at ${o.x}, ${o.y} ${o.what}`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const r = await checkStanding(process.argv[2]); const by = {}; for (const o of r.wrong) (by[`${o.name} ${o.what}`] ||= []).push(`${o.x},${o.y}`); for (const [k, l] of Object.entries(by)) console.log(`WRONG ${k}: ${l.length}, at ${l.slice(0, 10).join('  ')}`); console.log(`${r.count} objects looked at, ${r.wrong.length || 'none'} standing wrongly`); process.exitCode = r.wrong.length ? 1 : 0; }
