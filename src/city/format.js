// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Reads the binary container written by pipeline/09_pack.py. See docs/DATA_FORMAT.md.
import { again } from '../core/patient.js'; import { HOME, MIRROR } from '../settings.js';

const TYPES = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array, int16: Int16Array, uint32: Uint32Array, int32: Int32Array, float32: Float32Array };

export function parse(buffer) {
  const n = new DataView(buffer).getUint32(0, true), out = {};
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))); out.meta = head.meta;
  for (const [k, [type, offset, length, step]] of Object.entries(head.arrays)) {
    const [kind, tight] = type.split('~'); let a = new TYPES[kind](buffer, 4 + n + offset, length); if (tight != null) a = loosen(a); else if (step) a = a.slice();
    if (step) for (let i = step; i < length; i++) a[i] += a[i - step];      // stored as steps from the value before; wraps around like the way there
    out[k] = a;
  }
  return out;
}
// A type with ~ behind it: the first bytes of all values, then all second ones and so on, and the sign of a value in its lowest bit. Packs far smaller, for most first bytes are 0 then
export function loosen(a) {
  const w = a.BYTES_PER_ELEMENT, n = a.length, b = new Uint8Array(a.buffer, a.byteOffset, n * w), o = new a.constructor(n);
  for (let i = 0; i < n; i++) { let v = 0; for (let j = w; j--;) v = v << 8 | b[j * n + i]; o[i] = v >>> 1 ^ -(v & 1); }
  return o;
}

export const EXT = import.meta.env?.VITE_DATA_EXT || 'bin';
const TEXT = !import.meta.env?.PROD || EXT !== 'bin';      // a build for a host of its own needs nothing of what is only there for text

// What is heard about the files of the city, for core/newer.js: ms, when the newest one was made, and how many did not come or could not be read.
export const news = { date: 0, missed: 0 };
// The map this page belongs to (tools/mark.mjs). Its files are asked for by it: a browser keeps files for a while, and a page of the new map must not get some of the old one.
export let mark = EXT === 'bin' && globalThis.document?.querySelector?.('meta[name="map"]')?.content || ''; export const marked = (m) => { mark = m; };
export const fileOf = (url) => mark && /(^|\/)data\/[^?]*$/.test(url) ? `${url}?${mark}` : url;

// The same files at a second address (MIRROR in src/settings.js), which takes the load off the website. There they lie in a folder named after their map, so a file of another map can't
// come from there. What doesn't come is asked for at home, and after two such misses in this thread everything is. Only the real website uses it, never a copy of it.
export const mirror = { at: globalThis.location?.host === new URL(HOME).host ? MIRROR : '', missed: 0 };
export const mirrored = (url) => { const f = mirror.at && mark && mirror.missed < 2 && url.match(/(?:^|\/)data\/([^?]*)$/); return f ? `${mirror.at}m/${mark}/${f[1]}` : ''; };
async function ask(url, how) {
  const far = mirrored(url); if (far) { try { const r = await fetch(far, how); if (r.ok) return r; } catch (e) { if (how.signal.aborted) { mirror.missed++; throw e; } } mirror.missed++; }
  const r = await fetch(fileOf(url), how); if (fileOf(url) !== url) news.date = Math.max(news.date, Date.parse(r.headers.get('last-modified')) || 0); return r;
}

export const unpack = (s64) => { const s = atob(s64), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
const columns = new Map();                             // bundles of tiles and shops that this thread read last. The tiles for afar lie with the shops, which whoever sees a tile needs as well

// A request that no byte comes for is given up, so that it can be sent again: some connections break off without a word.
const STILL = 40000;
export async function get(url, signal, how, still = STILL) {
  const stop = new AbortController(); let t; const on = () => { clearTimeout(t); t = setTimeout(() => stop.abort(new Error(`${url}: no answer`)), still); }; signal?.addEventListener('abort', () => stop.abort(signal.reason)); on();
  try { const r = await ask(url, { ...how, signal: stop.signal }); if (!r.ok) throw Object.assign(new Error(`${url}: ${r.status}`), { gone: r.status === 404 || r.status === 410 }); if (!r.body) { clearTimeout(t); return r; } on(); return new Response(r.body.pipeThrough(new TransformStream({ transform(part, to) { on(); globalThis.loading?.beat(url); to.enqueue(part); }, flush() { clearTimeout(t); } })), { headers: r.headers }); } catch (e) { clearTimeout(t); throw e; }
}
export const json = (url, how, waits) => again(async () => (await get(url, null, how)).json(), waits);

// tiles come two columns at a time, shops four: tools/text-data.mjs bundles them so
export const columnOf = (i, shops) => `c${i & (shops ? ~3 : ~1)}`;
async function column(url, i) {
  const u = url.replace(/[^/]+$/, `${columnOf(i, url.includes('/shops/'))}.json`); let c = columns.get(u); if (!c) { c = get(u).then((r) => r.json()); c.catch(() => columns.delete(u)); } columns.delete(u); columns.set(u, c);
  if (columns.size > 4) columns.delete(columns.keys().next().value); return c;
}

async function bundled(url) { const t = url.match(/\/(tiles|shops|distant)\/((-?\d+)_-?\d+)\.json$/), afar = t?.[1] === 'distant'; return t && unpack((await column(afar ? url.replace(/distant(\/[^/]*)$/, 'shops$1') : url, t[3]))[(afar ? '~' : '') + t[2]]); }

// some hosts serve only text: tools/text-data.mjs stores the same bytes as a base64 JSON string
const plain = (buf) => TEXT && new Uint8Array(buf, 0, 1)[0] === 0x22 ? unpack(JSON.parse(new TextDecoder().decode(buf))) : buf;
export const bytes = async (url, signal) => plain(await (await get(url, signal)).arrayBuffer());                       // a file as it is, such as the recording in public/music

// given: the bytes, where somebody has asked for them already (core/ahead.js)
export const load = (url, given) => (given ? read(url, given) : again(() => read(url))).catch((e) => { news.missed++; throw e; });
async function read(url, given) {
  let buf = await (given || TEXT && bundled(url)) || await (await get(url)).arrayBuffer();
  const size = buf.byteLength; buf = plain(buf); const b = new Uint8Array(buf, 0, 2);
  // some hosts unpack gzip for us, some do not
  if (b[0] === 0x1f && b[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const out = parse(buf);
  out.bytes = size;
  return out;
}
