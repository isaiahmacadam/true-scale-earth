// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Asks for the first files of the city in the first moment, while the program itself is still on its way, and counts what arrives.
import { way } from '../intro/way.js'; import { again } from './patient.js'; import { get, json } from '../city/format.js';

const TEXT = import.meta.env?.VITE_DATA_EXT === 'json', EXT = TEXT ? 'json' : 'bin';
export const CITY = (globalThis.location && new URLSearchParams(location.search).get('city')?.replace(/[^a-z0-9-]/g, '')) || 'vancouver', BASE = `./data/${CITY}/`;
export const FIRST = ['city.json', 'terrain', 'maps', 'streets', 'far', 'shops', 'marinas'];      // with an ending: as it is; without: in the city's own format
const asked = new Map(), have = {}; let size = null;
const name = (n) => n.includes('.') ? n : `${n}.${EXT}`, count = () => { if (!size) return; let a = 0, b = 0; for (const n in size) { const all = size[n] * (TEXT && !n.includes('.') ? 4 / 3 : 1); b += all; a += Math.min(all, have[n] || 0); } way.set('map', a / b * .8); };

const read = (n) => again(() => once(n));
async function once(n) {
  const r = await get(BASE + name(n)); if (!r.body?.getReader) return r.arrayBuffer();
  const parts = [], from = r.body.getReader(); let all = 0; for (let p = await from.read(); !p.done; p = await from.read()) { parts.push(p.value); have[n] = all += p.value.length; count(); }
  const out = new Uint8Array(all); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out.buffer;
}
// program: the promise of the game's own code. It goes first with the list of what the city has, because with these two the start button works;
// the large files follow, side by side
export function ahead(program) {
  const put = (n, p) => { p.catch(() => {}); asked.set(n, p); }; put('places', json('./places.json', { cache: 'no-cache' }, [1000]));
  put('ahead', json(`${BASE}ahead.json`, null, [1000]).then((d) => { size = d.size; count(); return d; }));
  const [city, ...large] = FIRST; put(city, read(city)); const now = Promise.allSettled([asked.get(city), program]); for (const n of large) put(n, now.then(() => read(n)));
}
// each file once: from then on whoever took it holds it
export const take = (n) => { const p = asked.get(n) || Promise.reject(new Error(n)); asked.delete(n); return p; };
