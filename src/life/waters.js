// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where an animal can be: open water without docks, boats or land, how deep it is, and shallows to stand in. Shared by everything
// that lives along the shore. Nothing drawn here. Places are city metres, x east, y north.
const { cos, sin, hypot, min, max, PI } = Math;
export const TAU = PI * 2, wrap = (a) => Math.atan2(sin(a), cos(a)), clamp = (v, a, b) => min(b, max(a, v)), smooth = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
const STONE = { 34: .6, 35: 1, 36: 1.5, 37: .95 };                          // m, half the width of the boulders by object kind
const POND = 2500;                                                   // m2
export const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));

export class Waters {
  constructor({ city, terrain, sky, seed = 5 }, keep = []) { Object.assign(this, { city, terrain, sky, seed, keep }); this.sea = sky.sea; this.threats = []; this.stones = new Set(); this.at = [1e9, 0]; }
  rnd = (a = 1, b) => { this.seed = (this.seed * 16807) % 2147483647; const r = this.seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
  // one of the places that birds leave free, [east, north, m around it]
  kept(x, y, more = 0) { return this.keep.some(([u, v, r]) => Math.hypot(x - u, y - v) < r + more); }
  pick(l) { return l[Math.floor(this.rnd() * l.length)]; }
  // Boulders that stand in the water around x, y, as squares of one metre, so that nobody swims through one
  around(x, y, dt) {
    this.old = (this.old || 0) + dt; if (hypot(x - this.at[0], y - this.at[1]) < 50 && (this.version === this.city.version || this.old < 2)) return; this.old = 0; this.at = [x, y]; this.version = this.city.version; this.stones.clear();
    for (const t of this.city.near(x, y, 220)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) { const r = STONE[o[i + 4]]; if (!r || hypot(o[i] - x, o[i + 1] - y) > 220 || o[i + 2] > this.sea + .3) continue; for (let u = Math.floor(o[i] - r); u <= o[i] + r; u++) for (let v = Math.floor(o[i + 1] - r); v <= o[i + 1] + r; v++) if (hypot(u + .5 - o[i], v + .5 - o[i + 1]) < r + .35) this.stones.add(u * 1e5 + v); }
  }
  stone(x, y) { return this.stones.has(Math.floor(x) * 1e5 + Math.floor(y)); }
  // height of the water here, or null. A lake counts from the size of a duck pond; its bed is a guess, the scan does not see it
  surface(x, y) { for (const l of this.sky.ponds || this.sky.lakes) if (l.a > POND && x > l.b[0] && x < l.b[2] && y > l.b[1] && y < l.b[3]) { const z = this.sky.lake(x, y, this.sky.ponds); if (z !== null) return z; } const w = this.sky.water(x, y); return w === this.sea && this.bed(x, y) > w - .15 ? null : w; }
  // the ground below the water, with the rock and sand that runs on into it from the shore
  // Right at the edge of the land the strip has no height of its own, because it runs on underneath; there the metre beside it counts, or a seal takes a hole in the sand for deep water
  bed(x, y) {
    const g = this.terrain.ground(x, y), c = this.city; if (!c.shore) return g; let s = c.shore(x, y); if (s === null && g < this.sea && g > this.sea - 2) for (let k = 0; k < 4; k++) { const n = c.shore(x + (k & 1 ? 0 : k - 1), y + (k & 1 ? k - 2 : 0)); if (n !== null && (s === null || n > s)) s = n; }
    return s != null && s > g ? s : g;
  }
  // free surface here: its height, or null on land, below a dock, or where a boat or a quay is
  level(x, y) { const s = this.sky, w = this.surface(x, y); return w === null || s.dock(x, y) || s.top(x, y) - w > .5 || this.stone(x, y) ? null : w; }
  open(x, y, r = 0) { if (this.level(x, y) === null) return false; for (let k = 0; r && k < 6; k++) if (this.level(x + cos(k * TAU / 6) * r, y + sin(k * TAU / 6) * r) === null) return false; return true; }
  depth(x, y) { const w = this.surface(x, y); return w === null ? 0 : w !== this.sea ? 1.2 : this.sky.inCity(x, y) ? w - this.bed(x, y) : 30; }
  // how deep the free water is here, and less than nothing on land, below a dock or where a stone or a boat is
  room(x, y) { return this.level(x, y) === null ? -1 : this.depth(x, y); }
  // can one swim straight from here to there? need: how deep it must be all the way
  way(x, y, u, v, r = 0, need = 0) { const d = hypot(u - x, v - y), n = Math.ceil(d / (need ? 2.5 : 5)); for (let i = 1; i <= n; i++) { const p = x + (u - x) * i / n, q = y + (v - y) * i / n; if (!this.open(p, q, i === n ? r : 0) || (need && this.depth(p, q) < need)) return false; } return true; }
  // The direction nearest to `a` in which the next `far` metres are at least `need` deep, or null
  heading(x, y, a, far, need) { for (let k = 0; k < 9; k++) for (const s of k && k < 8 ? [1, -1] : [1]) { const b = a + s * k * PI / 8, c = cos(b), q = sin(b); if (this.room(x + c * far * .4, y + q * far * .4) > need && this.room(x + c * far, y + q * far) > need) return b; } return null; }
  // The shortest way out of shallow water: the direction in which it first gets `need` deep, or null when that is nowhere near
  out(x, y, need, far = 30) { for (let r = 1; r <= far; r *= 1.35) { let best = null, most = need; for (let k = 0; k < 16; k++) { const a = k * TAU / 16, d = this.room(x + cos(a) * r, y + sin(a) * r); if (d > most) { most = d; best = a; } } if (best !== null) return best; } return null; }

  // Whoever moves nearby: [x, y, height, speed, and 0 for whoever comes on foot, on wheels or as a gull]. How alarmed something at x, y is, 0 not at all, 1 when it has to go. shy: how
  // close a slow walker may come, in metres; quick ones and aircraft count from further away. quick: how much their speed counts.
  // bold: only machines count, a boat or an aircraft, and nobody on foot or on wheels
  alarm(x, y, z, shy, quick = 2, bold = false) { let a = 0, by = null; for (const t of this.threats) { if (bold && t[4] === 0) continue; const d = hypot(t[0] - x, t[1] - y, (t[2] - z) * .8), q = (shy + t[3] * quick) / max(d, .1); if (q > a) { a = q; by = t; } } this.by = by; return a; }
  // a place between r0 and r1 from x, y that `good` accepts, as far from any alarm as it can be found in a few tries
  find(x, y, r0, r1, good, tries = 10, away = null) {
    let best = null, most = -1e9; for (let i = 0; i < tries; i++) { const a = away === null ? this.rnd(TAU) : away + this.rnd(-1.1, 1.1), r = this.rnd(r0, r1), u = x + cos(a) * r, v = y + sin(a) * r; if (!good(u, v)) continue; let s = this.rnd(6); for (const t of this.threats) s += min(50, hypot(t[0] - u, t[1] - v)); if (s > most) { most = s; best = [u, v]; } } return best;
  }
}
