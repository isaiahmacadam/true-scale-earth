// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A shape in as few bytes as it goes: the browser's own packing, after every number was replaced by its step from the one before.
// Neighbours in a list are neighbours in the building, so the steps are small and repeat themselves: a ninth of the memory is left.
// lists: [typed array, how many numbers belong together][]

// The steps: first all of the first number of each corner, then of the second and so on, and of each the low bytes before the high ones, which are nearly all the same
export function steps(a, w) {
  const bytes = a.BYTES_PER_ELEMENT, n = a.length, v = new (bytes === 4 ? Int32Array : Int16Array)(a.buffer, a.byteOffset, n), out = new Uint8Array(n * bytes), cut = 32 - bytes * 8, m = n / w;
  for (let i = 0; i < n; i++) { const d = v[i] - (i < w ? 0 : v[i - w]) << cut >> cut, z = d << 1 ^ d >> 31; for (let b = 0, k = i % w * m + (i / w | 0); b < bytes; b++) out[b * n + k] = z >>> b * 8; } return out;      // z: near zero on both sides is a small number
}
export function sums(raw, Kind, w) {
  const bytes = Kind.BYTES_PER_ELEMENT, n = raw.length / bytes, out = new Kind(n), v = new (bytes === 4 ? Int32Array : Int16Array)(out.buffer), m = n / w;
  for (let i = 0; i < n; i++) { let z = 0; for (let b = 0, k = i % w * m + (i / w | 0); b < bytes; b++) z |= raw[b * n + k] << b * 8; const d = z >>> 1 ^ -(z & 1); v[i] = d + (i < w ? 0 : v[i - w]); } return out;
}

const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
export const pack = (lists) => Promise.all(lists.map(async ([a, w]) => ({ kind: a.constructor.name, w, bytes: await through(steps(a, w), new CompressionStream('deflate-raw')) })));
const KINDS = { Int16Array, Uint16Array, Uint32Array };
export const unpack = (parcel) => Promise.all(parcel.map(async ({ kind, w, bytes }) => sums(await through(bytes, new DecompressionStream('deflate-raw')), KINDS[kind], w)));

// The simple shapes of a building alone, with only the corners they use. far: { start, count, off, next } as in afar.js; it comes back with its new places
export function farther(lists, far) {
  const index = lists.at(-1)[0], corners = lists.slice(0, -1), n = corners[0][0].length / corners[0][1], to = new Int32Array(n).fill(-1), from = [], out = []; let next = null, first = null;
  for (let f = far; f; f = f.next) { const s = { start: out.length, count: f.count, off: f.off }; for (let i = f.start; i < f.start + f.count; i++) { const v = index[i]; if (to[v] < 0) { to[v] = from.length; from.push(v); } out.push(to[v]); } if (next) next.next = s; else first = s; next = s; }
  return { far: first, lists: [...corners.map(([a, w]) => { const b = new a.constructor(from.length * w); from.forEach((v, i) => { for (let k = 0; k < w; k++) b[i * w + k] = a[v * w + k]; }); return [b, w]; }), [(from.length < 65536 ? Uint16Array : Uint32Array).from(out), 1]] };
}
