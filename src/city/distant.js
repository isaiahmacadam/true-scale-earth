// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Tiles as they are seen from afar, ready-made while the game is built, so that nobody's phone has to work out the exact ground of a whole city to
// show a light copy of it. tools/distant.mjs writes them: what a tile holds apart from its ground, and the light ground that coarse() makes of it, packed
// by tools/distant-pack.mjs. Here it is unpacked. The heights come from the land itself, so a spot is stored as a place on a grid of 12.5 cm and as the
// little that it lies above the land. Triangles are named one after the other along their shared edges, and a new spot is stored as its distance from
// where the next one would be expected. Several kinds of surface can meet at a spot, and each of them has its own corner there.
// On the side of a tile 12.5 cm are too coarse: at a low wall the land would be torn open there, because the next tile bends at the true place. So a spot
// on a side also says how far it lies from its place on the grid.

export const GRID = 8, STEP = 128, REST = 254;           // parts of a metre: places on the map, heights. REST: parts of a step on the map
export const onSide = (x, y) => !(x % (400 * GRID) && y % (400 * GRID));
export const EDGES = 15, NEWS = 14, KEEP = 64;           // how many edges and spots back a triangle can name, and how many edges are kept in mind
export const kept = (edges) => { if (edges.length > KEEP) edges.splice(0, KEEP / 2); };
export const seen = (list, k) => list.splice(k - 1, 1)[0];
export const fresh = (list, s, k) => { list.unshift(s); if (list.length > NEWS) list.pop(); };
export const zig = (v) => v < 0 ? -2 * v - 1 : 2 * v, zag = (v) => v & 1 ? -(v + 1) / 2 : v / 2;

// The way the land leans at a place, as the light needs it. The shader of the ground shows bare rock where it is steep: a bank with grass and trees on it never leans
// that far, and the earth beside a path that was dug into a hill no further than that hill does without the path
const LEAN = .48;
export const bankOf = (T, ox, oy) => (x, y) => {
  const X = ox + x, Y = oy + y, crag = T.crags.at(X, Y) !== null, e = crag || T.path?.near(X, Y) ? .6 : 3, upTo = (v) => crag && v >= 0 ? Math.min(e, v) : e, l = upTo(x), r = upTo(400 - x), d = upTo(y), u = upTo(400 - y);      // what rock there is past the side of a tile isn't known here
  let a = (T.level(X - l, Y) - T.level(X + r, Y)) / (l + r), b = (T.level(X, Y - d) - T.level(X, Y + u)) / (d + u);
  const most = () => crag && T.crags.bank ? LEAN : T.path?.dug(X, Y, T.grid(X, Y)) ? Math.max(LEAN, Math.hypot(T.grid(X + 3, Y) - T.grid(X - 3, Y), T.grid(X, Y + 3) - T.grid(X, Y - 3)) / 6) : 99;
  const h = Math.hypot(a, b), k = h > LEAN ? Math.min(1, most() / h) : 1, n = 1 / Math.hypot(a * k, b * k, 1); return [a * k * n, b * k * n, n];
};
export const leans = ([a, b, c]) => [a * 127 | 0, c * 127 | 0, -b * 127 | 0];

// The tile for afar, or the whole tile when this build has none, or when the one that came was made for another version of the city
// load: from format.js. It is handed over, because this file may import nothing that the worker itself uses: see tools/alone.mjs
export const distant = async (load, url, stamp) => { if (stamp) { const d = await load(url.replace(/tiles(\/[^/]*)$/, 'distant$1')).catch(() => null); if (d?.meta.distant === stamp) return d; } return load(url); };

export const foreOf = (steps) => { const n = 401, h = new Uint16Array(n * n); for (let j = 0, k = 0; j < n; j++) for (let i = 0, a = 0; i < n; i++, k++) h[k] = a = (a + steps[k]) & 65535; return h; };      // rock and sand below the seawall, one height per metre
// Yes or no for every half metre: stored as what changes from one row to the next
export const ROW = 100; const rows = (b) => { const o = b.slice(); for (let i = ROW; i < o.length; i++) o[i] ^= o[i - ROW]; return o; };
export const AWAY = 100, CM = 100;                       // railings: m that they can lie outside the tile, or below the sea, and parts of a metre

const two = (d, name, i) => d[`${name}0`][i] | d[`${name}1`][i] << 8;
export function unpack(d, T, ox, oy) {
  const slope = bankOf(T, ox, oy), n = d.fx0.length, m = d.fc.length, pos = new Float32Array(m * 3), nor = new Int8Array(m * 4), mat = new Uint8Array(m * 4), idx = new Uint32Array(d.fk.length * 3);
  const X = new Int32Array(n), Y = new Int32Array(n), Z = new Float32Array(n), U = new Float64Array(n), V = new Float64Array(n), own = Array(n), corner = new Map(), last = new Uint8Array(1024), wall = [0, 0, 0], edges = [], list = []; let spots = 0, corners = 0, rest = 0, far = 0, raw = 0, hub = 0, t = 0, kind = 0;
  const spot = (code, x, y) => {
    let s = code === 0 ? spots++ : code <= NEWS ? seen(list, code) : spots - two(d, 'ff', far++); fresh(list, s); if (code) return s;
    X[s] = x + zag(two(d, 'fx', s)); Y[s] = y + zag(two(d, 'fy', s)); const side = onSide(X[s], Y[s]); U[s] = (X[s] + (side ? d.fr[rest++] / REST : 0)) / GRID; V[s] = (Y[s] + (side ? d.fr[rest++] / REST : 0)) / GRID; Z[s] = T.level(ox + U[s], oy + V[s]) + zag(two(d, 'fz', s)) / STEP; return s;
  };
  const at = (s) => {
    const k = s * 256 + kind; let c = corner.get(k); if (c !== undefined) return c; corner.set(k, c = corners++); const how = d.fc[c]; let v;
    if (how === 0) v = own[s] || leans(slope(U[s], V[s])); else if (how === 1) v = [0, 127, 0]; else if (how === 2) v = leans(slope(U[s], V[s])); else { if (how === 4) for (let e = 0; e < 3; e++) wall[e] = d.fn[raw++]; v = wall.slice(); }
    own[s] ||= v; pos[c * 3] = U[s]; pos[c * 3 + 1] = Z[s]; pos[c * 3 + 2] = -V[s]; nor.set(v, c * 4); last[kind * 4] = kind; last[kind * 4 + 1] += d.fa[c]; if (d.meta.hubs.includes(kind)) { last[kind * 4 + 2] += d.fh[hub++]; last[kind * 4 + 3] += d.fh[hub++]; } mat.set(last.subarray(kind * 4, kind * 4 + 4), c * 4); return c;
  };
  for (let q = 0; t < d.fk.length; t++) {
    const code = d.ft[q++], e = code >> 4; let a, b, c; const k = d.fk[t] & 63, r = d.fk[t] >> 6; if (k) kind = k - 1;
    if (e === EDGES) { const s = list[0] ?? 0, more = d.ft[q++]; a = spot(code & 15, X[s], Y[s]); b = spot(more >> 4, X[a], Y[a]); c = spot(more & 15, X[b], Y[b]); edges.push([a, b, c]); }
    else { let o; [b, a, o] = edges.splice(edges.length - 1 - e, 1)[0]; c = spot(code & 15, X[a] + X[b] - X[o], Y[a] + Y[b] - Y[o]); }
    edges.push([b, c, a], [c, a, b]); kept(edges); idx[t * 3 + (3 - r) % 3] = at(a); idx[t * 3 + (4 - r) % 3] = at(b); idx[t * 3 + (5 - r) % 3] = at(c);
  }
  return { light: { pos, nor, mat, idx }, road: rows(d.froad), alley: rows(d.falley), pier: d.fpier.length ? rows(d.fpier) : null, fore: d.fore?.length ? foreOf(d.fore) : null, railSeg: Array.from(d.frail, (v, i) => v / CM - AWAY + (i % 6 > 3 ? 0 : i % 6 % 2 ? oy : ox)) };
}
