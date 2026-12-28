// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Paths with heights of their own. The ground is a grid with one height every 4 m, which mixes a level path with the cliff on
// one side of it and the wall on the other. Along the seawall the pipeline therefore stores the middle line of the path with
// its height every 3 m (pipeline/promenade.py), and those win here: level across, smooth along, and the cliff starts beside it.
export const CELL = 8; const FLAT = 2.6, WET = 8.8, HARD = .35, HELD = 192; export const SOFT = 3.4, FAR = WET + SOFT, HALF = [1.2, 1.6, 2.2, 3];      // m either side of the middle that are level, on the land side and on the water's side, and how far the ground takes to get back to its own height. HARD: the same where a seat wall holds it, which the file marks with both bits (HELD)

// The squares of CELL m that a path comes near to, in a table without objects: a city has 50,000 of them, and every thread keeps a copy.
const spot = (key, n) => Math.imul(key, 0x9E3779B1) >>> 0 & n - 1;
export function find(keys, key) { const n = keys.length / 2; for (let i = spot(key, n); ; i = i + 1 & n - 1) { const v = keys[i * 2 + 1]; if (!v || keys[i * 2] === key) return v; } }
export function table(S) {      // S: square -> the points whose piece of path comes near
  let n = 16, all = 0; while (n < S.size * 2) n *= 2; const keys = new Int32Array(n * 2), from = new Uint32Array(S.size + 1); for (const l of S.values()) all += l.length; const list = new Uint16Array(all); let o = 0, v = 0;
  for (const [key, l] of S) { let i = spot(key, n); while (keys[i * 2 + 1]) i = i + 1 & n - 1; keys[i * 2] = key; keys[i * 2 + 1] = ++v; list.set(l, o); o += l.length; from[v] = o; } return { keys, from, list };
}

export class Profile {
  // d: what waysOf() in terrain.js found in the file
  constructor(d) { Object.assign(this, d); }
  #square = NaN; #list = 0; #strength = 0;

  // Which of the lists of points belongs to the square around a place, 0 for none. The next place asked for mostly lies in the same square. r: also to those that it reaches within r metres
  near(x, y, r = 0) {
    const b = this.box; if (!(x + r > b[0] && x - r < b[2] && y + r > b[1] && y - r < b[3])) return 0; const i = Math.floor(x / CELL), j = Math.floor(y / CELL), key = i * 65536 + j; if (key !== this.#square) { this.#list = find(this.keys, key); this.#square = key; }
    if (r && !this.#list) for (let u = Math.floor((x - r) / CELL); u <= (x + r) / CELL; u++) for (let v = Math.floor((y - r) / CELL); v <= (y + r) / CELL; v++) if (u !== i || v !== j) { const n = find(this.keys, u * 65536 + v); if (n) return n; }
    return this.#list;
  }

  // Any other path that would lean on a hillside (pipeline/camber.py): level as far as it is wide, then the slope begins. All of them that
  // are near have a say, so where two meet the ground goes over from one into the other.
  side(from, to, x, y, g) {
    let sum = 0, all = 0, hold = 0, way = -1, best = 1e9, z = 0, f = 0, flat = 0; const { list } = this;
    const done = () => {
      const r = flat + SOFT;
      if (best < r && f) {
        // At the end of a path a trace of influence right under the wheel
        // mustn't outweigh a whole path beside it. As the end fades, count
        // it as far away as its rim. Keep the same sum in camber.drawn.
        const p = (f * (r - best) / (best + .4 + (1 - f) * (r - best))) ** 2;
        const q = best < flat ? 0 : (best - flat) / SOFT;
        all += p; sum += p * z; hold = Math.max(hold, f * (1 - q * q * (3 - 2 * q)));
      }
      best = 1e9;
    };
    for (let k = from; k < to; k++) {
      const i = list[k]; if (this.kind[i] !== 2) continue; if (this.way[i] !== way) { done(); way = this.way[i]; }
      const ax = this.x[i], ay = this.y[i], ux = this.x[i + 1] - ax, uy = this.y[i + 1] - ay, L = ux * ux + uy * uy; if (!L) continue; const s = ((x - ax) * ux + (y - ay) * uy) / L, t = s < 0 ? 0 : s > 1 ? 1 : s, d = Math.hypot(x - ax - ux * t, y - ay - uy * t);
      if (d < best) { best = d; z = this.z[i] + (this.z[i + 1] - this.z[i]) * t; f = ((this.f[i] & 63) * (1 - t) + (this.f[i + 1] & 63) * t) / 63; flat = HALF[this.f[i] >> 6]; }
    }
    done(); return all ? g + (sum / all - g) * hold : g;
  }

  // Whether such a path changes the ground at a place where the grid says `g`: there it was dug or banked up, and is earth
  dug(x, y, g) { const n = this.others ? this.near(x, y) : 0; return n > 0 && Math.abs(this.side(this.from[n - 1], this.from[n], x, y, g) - g) > .01; }

  // The height at a place, where the grid says `g`
  at(x, y, g, cap = false) {
    const n = this.near(x, y); if (!n) return g; const k = this.from[n - 1], to = this.from[n], b = this.strips; if (this.others) g = this.side(k, to, x, y, g); g = this.main(k, to, x, y, g, cap);
    return b && x > b[0] && x < b[2] && y > b[1] && y < b[3] ? this.strip(k, to, x, y, g) : g;      // strips: the square that holds all of them
  }

  // A walk of measured height between a wall and a slope of stones (strips() in pipeline/shore.py) has the last word, or the ground behind the wall and the
  // paths near it lift it. Level across, with a hard rim at the wall. Where it runs out it counts less and less, and its rim gets as soft as beside any path.
  strip(k, to, x, y, g) {
    let best = 1e9, z = 0, f = 0, flat = 0; const { list } = this;
    for (; k < to; k++) {
      const i = list[k]; if (this.kind[i] !== 3) continue;
      const ax = this.x[i], ay = this.y[i], ux = this.x[i + 1] - ax, uy = this.y[i + 1] - ay, L = ux * ux + uy * uy; if (!L) continue; const s = ((x - ax) * ux + (y - ay) * uy) / L, t = s < 0 ? 0 : s > 1 ? 1 : s, d = Math.hypot(x - ax - ux * t, y - ay - uy * t);
      if (d < best) { best = d; z = this.z[i] + (this.z[i + 1] - this.z[i]) * t; f = ((this.f[i] & 63) * (1 - t) + (this.f[i + 1] & 63) * t) / 63; flat = HALF[this.f[i] >> 6]; }
    }
    const q = Math.max(0, best - flat) / (HARD + (SOFT - HARD) * (1 - f)); return q < 1 ? g + (z - g) * f * (1 - q * q * (3 - 2 * q)) : g;
  }

  // An offset profile can fold back behind a cove. Where both arms cover the
  // same paving, give both a say instead of switching at the perpendicular
  // bisector. Keep the height on the line, distinct levels and wall caps.
  fork(from, to, x, y, kind, d, z, f) {
    const span = Math.min(FLAT / 2, d, FAR - d);
    this.#strength = f;
    if (span <= 0) return z;
    let sum = 0, weight = 0, total = 0;
    for (let k = from; k < to; k++) {
      const i = this.list[k];
      if (this.kind[i] !== kind) continue;
      const ax = this.x[i], ay = this.y[i], u = this.x[i + 1] - ax, v = this.y[i + 1] - ay, l = u * u + v * v;
      if (!l) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * u + (y - ay) * v) / l));
      const a = x - ax - t * u, b = y - ay - t * v, r = Math.sqrt(a * a + b * b);
      if (r >= d + span) continue;
      // Only a local minimum belongs to an arm. Splitting a straight run
      // into more pieces must not change its grade or count a corner twice.
      if (t === 1 && !this.last[i + 1]) continue;
      if (!t && i && !this.last[i - 1] && (ax - this.x[i - 1]) * a + (ay - this.y[i - 1]) * b < 0) continue;
      const h = this.z[i] + (this.z[i + 1] - this.z[i]) * t;
      if (Math.abs(h - z) > .3) continue;
      const share = (1 - (r - d) / span) ** 2;
      const w = share * ((this.f[i] & 63) * (1 - t) + (this.f[i + 1] & 63) * t) / 63;
      sum += w * h; weight += w; total += share;
    }
    // The nearer arm can be fading to nothing. Its weight has to change
    // as continuously as its elevation or it hides the whole other arm.
    if (total) this.#strength = weight / total;
    return weight ? sum / weight : z;
  }

  // The seawall and the quays: the nearest point of the ride and of the walk count, the closer one more.
  main(k, to, x, y, g, cap) {
    const { list } = this; let nextA = 1e9, nextB = 1e9, da = 1e9, za = 0, fa = 0, ea = 1e9, sa = SOFT, open = FAR, db = 1e9, zb = 0, fb = 0, eb = 1e9;
    const from = k;
    for (; k < to; k++) {
      const i = list[k]; if (this.kind[i] > 1) continue;
      const ax = this.x[i], ay = this.y[i], ux = this.x[i + 1] - ax, uy = this.y[i + 1] - ay, L = ux * ux + uy * uy; if (!L) continue; const s = ((x - ax) * ux + (y - ay) * uy) / L, t = s < 0 ? 0 : s > 1 ? 1 : s, px = x - ax - ux * t, py = y - ay - uy * t, d = Math.sqrt(px * px + py * py); if (d >= FAR) continue;
      if (this.kind[i]) nextB = Math.min(nextB, Math.max(d, db));
      else nextA = Math.min(nextA, Math.max(d, da));
      if (d >= (this.kind[i] ? db : open)) continue;
      if (!this.kind[i]) {
        if ((this.f[i] & this.f[i + 1] & HELD) !== HELD) open = d;
        if (d >= da) continue;
      }
      const f0 = this.f[i], f1 = this.f[i + 1], mix = (a, b) => a + (b - a) * t, side = ux * py - uy * px > 0 ? 64 : 128, z = mix(this.z[i], this.z[i + 1]), f = mix(f0 & 63, f1 & 63) / 63, h0 = (f0 & HELD) === HELD, h1 = (f1 & HELD) === HELD, e = d - FLAT - (WET - FLAT) * mix(!h0 && !!(f0 & side), !h1 && !!(f1 & side));
      if (this.kind[i]) { db = d; zb = z; fb = f; eb = e; } else { da = d; za = z; fa = f; ea = e; sa = h0 && h1 ? HARD : SOFT; }
    }
    if (da > 1e8 && db > 1e8) return g;
    if (!cap && nextA < da + FLAT / 2) { za = this.fork(from, to, x, y, 0, da, za, fa); fa = this.#strength; }
    if (!cap && nextB < db + FLAT / 2) { zb = this.fork(from, to, x, y, 1, db, zb, fb); fb = this.#strength; }
    const p = (d) => (d > FAR ? 0 : ((FAR - d) / (d + .4)) ** 2), wa = p(da) * fa, wb = p(db) * fb, w = wa + wb; if (!w) return g;
    const hold = (e, f, s) => { const q = e / s; return q <= 0 ? f : q >= 1 ? 0 : f * (1 - q * q * (3 - 2 * q)); };
    // Ease the bank into the open walk wherever the two are equally close, even across a bend. On a straight
    // walk the difference of squared distances gives the distance along the wall squared. Ease over one half-width,
    // less where the path fades. The concrete wall itself still takes its dimensions from the full bank.
    let a = hold(ea, fa, sa);
    if (sa === HARD && !cap && ea > 0 && ea < SOFT) {
      const along = open * open - da * da, reach = (FLAT * fa) ** 2;
      if (along < reach) a += hold(along, hold(ea, fa, SOFT) - a, reach);
    }
    return g + ((za * wa + zb * wb) / w - g) * Math.max(a, hold(eb, fb, SOFT));      // a line that counts for nothing here, at a street, takes nothing away from the other
  }
}

// Rock and banks beside such a path, once per metre: they come with their tile (`crag`, uint16 in centimetres above -20 m, 401 by
// 401 corners, 0 where the plain grid is enough, + BANK where it is no cliff). Their rims already lie at the height of that grid.
// Only one cell in ninety has any, so what is kept is patches of 16 m that hold some: 1 MB for the whole city, where full tiles took 29.
const TILE = 400, SIDE = TILE + 1, BANK = 32768, EDGE = 16, ROW = TILE / EDGE, STEP = EDGE + 1;      // EDGE: cells along a patch. It has its far corners too, so a cell is always read from one patch
export class Crags {
  constructor() { this.tiles = new Map(); this.x = this.y = null; }
  key(x, y) { return Math.floor((x - this.x) / TILE) * 65536 + Math.floor((y - this.y) / TILE); }
  has(x, y) { return this.x !== null && this.tiles.has(this.key(x, y)); }
  // x, y: the corner of the tile. steps: the file's differences along each row
  add(x, y, steps) {
    if (!steps?.length) return; this.x ??= x; this.y ??= y; const h = new Uint16Array(SIDE * SIDE); for (let j = 0, k = 0; j < SIDE; j++) for (let i = 0, a = 0; i < SIDE; i++, k++) h[k] = a = (a + steps[k]) & 65535;
    const at = new Uint16Array(ROW * ROW), own = []; for (let j = 0; j < TILE; j++) for (let i = 0, k = j * SIDE; i < TILE; i++, k++) { const c = (j / EDGE | 0) * ROW + (i / EDGE | 0); if (!at[c] && (h[k] | h[k + 1] | h[k + SIDE] | h[k + SIDE + 1]) & ~BANK) at[c] = own.push(c); }
    const z = new Uint16Array(own.length * STEP * STEP); own.forEach((c, n) => { const k = (c / ROW | 0) * EDGE * SIDE + c % ROW * EDGE; for (let j = 0; j < STEP; j++) z.set(h.subarray(k + j * SIDE, k + j * SIDE + STEP), (n * STEP + j) * STEP); });
    this.tiles.set(this.key(x + 1, y + 1), { at, z });      // at: the number of the patch, counted from 1, or 0
  }
  // Whether measured rock lies in one of the patches within r metres of a place. Beside the border of a tile always yes: a height on it can come from the tile next to it (at)
  near(x, y, r) {
    if (this.x === null) return false; const u = x - this.x, v = y - this.y, rim = (w) => { const a = w - Math.floor(w / TILE) * TILE; return a <= r || a >= TILE - r; }; if (rim(u) || rim(v)) return true; for (let i = Math.floor((u - r) / EDGE); i <= (u + r) / EDGE; i++) for (let j = Math.floor((v - r) / EDGE); j <= (v + r) / EDGE; j++) { const c = Math.floor(i / ROW), d = Math.floor(j / ROW); if (this.tiles.get(c * 65536 + d)?.at[(j - d * ROW) * ROW + i - c * ROW]) return true; }
    return false;
  }
  // How many tiles with rock have come that a box touches
  come(x0, y0, x1, y1) { let n = 0; if (this.x === null) return n; const at = (v) => Math.floor(v / TILE); for (let c = at(x0 - this.x); c <= at(x1 - this.x); c++) for (let d = at(y0 - this.y); d <= at(y1 - this.y); d++) if (this.tiles.has(c * 65536 + d)) n++; return n; }
  // Both tiles beside a border hold the heights on it, and four hold a corner. There only those heights count, never the cell behind them, which just one of
  // the tiles knows. So each tile gives the same answer, and whichever has come speaks for the others.
  // null where a height is missing. With `land` only where all of them are: otherwise its grid fills in for the missing ones, so that the rock goes over into the ground around it without a step.
  at(x, y, land) {
    if (this.x === null) return null; const u = x - this.x, v = y - this.y, c = Math.floor(u / TILE), d = Math.floor(v / TILE); let a = u - c * TILE, b = v - d * TILE, l = this.tiles.get(c * 65536 + d); const rim = !a || !b;
    if (!l && rim) for (let k = 1; k < 4 && !l; k++) { const w = k & 1, s = k >> 1; if (w && a || s && b || !(l = this.tiles.get((c - w) * 65536 + d - s))) continue; a += w * TILE; b += s * TILE; }
    if (!l) return null; const i = Math.min(TILE - 1, a | 0), j = Math.min(TILE - 1, b | 0), n = l.at[(j / EDGE | 0) * ROW + (i / EDGE | 0)]; if (!n) return null;
    const h = l.z, k = ((n - 1) * STEP + j % EDGE) * STEP + i % EDGE, f = a - i, g = b - j; const p = h[k] & ~BANK, q = h[k + 1] & ~BANK, r = h[k + STEP] & ~BANK, t = h[k + STEP + 1] & ~BANK;
    const P = f < 1 && g < 1, Q = f > 0 && g < 1, R = f < 1 && g > 0, S = f > 0 && g > 0;      // which of the four count here
    if (p && q && r && t || rim && (p || !P) && (q || !Q) && (r || !R) && (t || !S)) this.bank = h[k + (f < 1 ? 0 : 1) + (g < 1 ? 0 : STEP)] >= BANK;      // of the last place that had all its heights
    else {
      // The grid bends between two metres, and the cell beside this one follows it. So the more a place leans on missing heights, the more it follows that bend too
      if (!land || !(P && p || Q && q || R && r || S && t)) return null; let z = 0, lost = 0, bend = land.grid(x, y);
      [p, q, r, t].forEach((e, n) => { const o = n & 1, s = n >> 1, w = (o ? f : 1 - f) * (s ? g : 1 - g); if (!w) return; const own = land.grid(x - f + o, y - g + s); bend -= own * w; if (e) z += (e / 100 - 20) * w; else { z += own * w; lost += w; } });
      return z + bend * lost;
    }
    return ((p * (1 - f) + q * f) * (1 - g) + (r * (1 - f) + t * f) * g) / 100 - 20;
  }
}
