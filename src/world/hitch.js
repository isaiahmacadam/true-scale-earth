// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Things that go about by themselves and that something small can sit on. Whoever moves them says so once, with hitch(); whoever
// wants to sit there asks for where(). Their entries are x, y, z and a heading `a`, with `up` (bow up) and `bank` (right side down) in radians where
// they pitch and roll, on boats `p` and `q` as in decks.js.
export const hitches = [];

// list: the entries, which stay the same objects and are written every frame. seats: [forward, left, up] in metres from x, y, z
export const hitch = (list, seats, kind) => { for (const b of list) hitches.push({ b, seats, kind }); };

// where a seat is now, tip() says how far the bow is up where that isn't `up`; null while its thing isn't there
export function where({ b, seats, tip }, i, o = {}) {
  if (b.gone || b.z === undefined || b.z < -50 || !(Math.abs(b.a) < 1e9)) return null; const [u, v, h] = seats[i], c = Math.cos(b.a), s = Math.sin(b.a), t = Math.sin(tip ? tip() : b.p ?? b.up ?? 0), k = Math.sin(b.q ?? b.bank ?? 0), f = u - t * h, l = v - k * h;
  o.x = b.x + c * f - s * l; o.y = b.y + s * f + c * l; o.z = b.z + h + t * u + k * v; o.yaw = b.a; return o;
}
