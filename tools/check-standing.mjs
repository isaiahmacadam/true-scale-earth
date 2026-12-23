// Everything on the street stands on something: no lamp, sign, tree or parked car in the water, in mid-air or sunk into the ground.
// Boulders and breakwaters may stand in the water: that is where they belong.
// Looks at every tile as the game builds it. usage: node tools/check-standing.mjs [city]
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { Terrain } from '../src/city/terrain.js'; import { KINDS } from '../src/world/props.js';


export async function checkStanding(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = new Terrain(terr, man.extent), S = man.tile, sea = man.seaLevel;
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea } } });
  const wrong = []; let count = 0;
  for (const [i, j] of man.tiles) {
    await globalThis.onmessage({ data: { id: `${i}_${j}`, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error);
    const pier = (x, y) => { const k = Math.min(799, (y - d.y) * 2 | 0) * 800 + Math.min(799, (x - d.x) * 2 | 0); return !!((d.pier[k >> 3] >> (k & 7)) & 1); };
    const see = (name, x, y, z, on) => {
      count++; const say = (what) => wrong.push({ name, what, x: Math.round(x), y: Math.round(y) }), deck = T.deck(x, y);
      if (on & 64) { if (deck === null || Math.abs(z - deck) > .3) say('is not on its bridge'); } else if (on & 128) { if (![[0, 0], [.8, 0], [-.8, 0], [0, .8], [0, -.8]].some(([a, b]) => pier(x + a, y + b))) say('is not on its dock'); } else if (z < sea + .05 && !/^(rock|riprap)/.test(name)) say('stands in the water');
    };
    for (let k = 0, o = d.objs; k < o.length; k += 5) see(KINDS[o[k + 4]]?.[0] ?? `kind ${o[k + 4]}`, o[k], o[k + 1], o[k + 2], d.high[k / 5]);
    for (let k = 0, o = d.trees; k < o.length; k += 6) see('tree', o[k], o[k + 1], o[k + 2], 0);
    for (let k = 0, o = d.cars; k < o.length; k += 5) see('parked car', o[k], o[k + 1], o[k + 2], 0);
  }
  globalThis.fetch = real; return { count, wrong };
}
export const sayStanding = (o) => `${o.name} at ${o.x}, ${o.y} ${o.what}`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const r = await checkStanding(process.argv[2]); const by = {}; for (const o of r.wrong) (by[`${o.name} ${o.what}`] ||= []).push(`${o.x},${o.y}`); for (const [k, l] of Object.entries(by)) console.log(`WRONG ${k}: ${l.length}, at ${l.slice(0, 10).join('  ')}`); console.log(`${r.count} objects looked at, ${r.wrong.length || 'none'} standing wrongly`); process.exitCode = r.wrong.length ? 1 : 0; }
