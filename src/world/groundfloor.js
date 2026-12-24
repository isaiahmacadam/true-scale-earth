// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ground floor of an older building: a wall with deep openings, clear glass and real rooms behind it, doors, a dark stone foot,
// signs of single letters, cloth awnings. Knows nothing about any one building.
// 3D made with: Claude Opus 5.6
import { canopy, glassFront, room } from './lobby.js';
import { letters, textWidth } from './oldfront.js';

const granite = { c: '#4b4a49', r: .35 }, brass = { c: '#b8934f', r: .35, m: .5, glow: .22 }, steel = { c: '#6d7173', r: .5, m: .4 }, dark = { c: '#23282a', r: .5 }, lens = { c: '#fff1d6', r: .3, glow: 1 };

// Fills the wall w from u0 to u1, from below the sidewalk to `top`. Each unit is one room behind one or more openings:
// { u: [from, to], n: openings, kind: 'shop' | 'lobby' | 'gate' | 'service', door: which openings hold doors, sign, awning: a cloth, sill, head }
export function groundFloor(F, s, w, u0, u1, top, units, { wall, side = wall, sign = brass, foot = granite, high = .55, pier = .8, bar, deep = 3, id = 0, letter = .34, floor = null } = {}) {
  const land = (x, y) => floor ?? s.height([x, y]), at = (u) => { const [x, y] = w(u, 0, .7); return land(x, y); }, solid = (a, b, d = 0) => { if (b - a < .02) return; const z = Math.min(at(a), at(b)); F.rect(w, a, z - .8, b, top, d, wall).block(w, a, z - .8, b, Math.max(at(a), at(b)) + high, d, d + .06, foot, { back: false, under: false }); }; let u = u0;
  units.forEach((q, k) => {
    const [a, b] = q.u, { n = 1, kind = 'shop', door = [], sill = high } = q, m = (a + b) / 2, z = Math.max(at(a), at(b)), head = q.head ?? Math.min(top - 1, z + 3.6), doors = []; solid(u, a); u = b;
    const e = (b - a + pier) / n; for (let i = 0; i < n; i++) {
      const x = a + i * e, y = x + e - pier, open = kind !== 'shop' && kind !== 'lobby' || [door].flat().includes(i), low = open ? z : z + sill; if (i) solid(x - pier, x); if (open) doors.push((x + y) / 2 - 1.13);
      F.hole(w, x, z - 1, y, top, [x, low, y, head], .32, { wall, side, pane: null }); if (!open) F.block(w, x, z - .8, y, low, 0, .06, foot, { back: false, under: false });
      if (q.awning) awning(F, w, x - .12, y + .12, head + .12, q.awning);
      if (kind === 'gate') { F.rect(w, x, low, y, head, -.3, dark); for (let h = low + .06; h < head - .2; h += .27) F.block(w, x + .03, h, y - .03, h + .21, -.3, -.24, steel, { back: false }); }
      if (kind === 'service') F.rect(w, x, low, y, head, -.3, steel).block(w, y - .28, low + 1, y - .13, low + 1.16, -.3, -.2, dark, { back: false }).block(w, x + .06, low + .05, y - .06, low + .3, -.3, -.28, dark, { back: false });
    }
    if (kind === 'shop' || kind === 'lobby') room(F, s, w, a, b, z, head + .04, { kind, deep: q.deep || deep, id: id + k, d: -.36, doors, land, ...(bar && { bar }) });
    if (q.sign) { const l = textWidth(q.sign, letter); letters(F, w, q.sign, m - l / 2, head + (q.awning ? .75 : .38), letter, .05, sign, 1.25); }
  }); solid(u, u1); return F;
}

// a cloth blind on a frame: a slope with a straight hem, seen from above and from below
export function awning(F, w, a, b, z, cloth, { out = 1.15, drop = .75, hem = .24 } = {}) {
  const q = (u, h, d) => w(u, z + h, d), side = (o, flip) => {      // the inside lies 5 cm behind the outside, so that neither shows through
    const top = [q(a + o, 0, .04), q(a + o, -drop - o, out - o), q(b - o, -drop - o, out - o), q(b - o, 0, .04)], front = [q(a + o, -drop - hem, out - o), q(b - o, -drop - hem, out - o), q(b - o, -drop - o, out - o), q(a + o, -drop - o, out - o)]; for (const f of [top, front]) F.quad(...(flip ? f.reverse() : f), cloth);
    for (const [u, k] of [[a + o, 0], [b - o, 1]]) { const t = [q(u, 0, .04), q(u, -drop - o, .04), q(u, -drop - o, out - o)]; k ^ flip ? F.tri(t[0], t[2], t[1], cloth) : F.tri(...t, cloth); }
  }; side(0, 0); side(.05, 1); return F;
}

// An awning like a quarter of a shell in the head of a round arch: m its middle, z where the arch begins, w half its width. `hem`: the cloth of its straight lower edge
export function bonnet(F, f, m, z, w, d, cloth, { up = w * .98, out = 1, drop = .5, hem = cloth } = {}) {
  const n = F.far ? 4 : 10, k = F.far ? 1 : 3, foot = z - drop, p = (i, j, e) => { const a = i / n * Math.PI, q = j / k * Math.PI / 2; return f(m - Math.cos(a) * Math.cos(q) * (w - e), z + Math.sin(q) * (up - e), d + Math.sin(a) * Math.cos(q) * (out - e) + .02); }, low = (i, e) => { const a = i / n * Math.PI; return f(m - Math.cos(a) * (w - e), foot, d + Math.sin(a) * (out - e) + .02); };
  for (let i = 0; i < n; i++) { F.quad(low(i, 0), low(i + 1, 0), p(i + 1, 0, 0), p(i, 0, 0), hem); for (let j = 0; j < k; j++) F.quad(p(i, j, 0), p(i + 1, j, 0), p(i + 1, j + 1, 0), p(i, j + 1, 0), cloth); if (F.far) continue; F.quad(low(i + 1, .06), low(i, .06), p(i, 0, .06), p(i + 1, 0, .06), hem); for (let j = 0; j < k; j++) F.quad(p(i + 1, j, .06), p(i, j, .06), p(i, j + 1, .06), p(i + 1, j + 1, .06), cloth); F.quad(low(i, .06), low(i + 1, .06), low(i + 1, 0), low(i, 0), hem); } return F;
}
// a lantern on a wall, for both sides of a door
export function lantern(F, s, w, u, z, frame = dark) {
  F.block(w, u - .16, z, u + .16, z + .55, .16, .46, lens).block(w, u - .2, z + .55, u + .2, z + .64, 0, .5, frame).block(w, u - .2, z - .06, u + .2, z, 0, .5, frame); const [x, y] = w(u, 0, .5); s.sparks([[x, y, z + .28]], { c: '#ffdca8', size: .8, power: .7 }); return F;
}

// a stone tub with a clipped ball of box, for both sides of a door
export function tub(s, x, y, a, stone, leaf) { const z = s.height([x, y]); s.box(x, y, z, .7, .7, .6, stone, a); s.kit.ball(.42, leaf, x, z + .95, -y, 9); return s; }

// A whole street side of a newer building, one unit for each name: a word is a shop with its sign, '' a lobby under a small canopy,
// 'GATE' a garage door. Each unit has its floor at the height of the sidewalk there. `high`: how far the glass goes up,
// `ends`: the closed piece at each corner, one number or two. A sharp corner needs a longer one, or the room behind it comes out of the next wall. `floor`: one
// height for all units, where the model lays its own ground
export function row(F, s, w, top, names, { ends = .6, gap = .7, high = 3.4, wall, roof, sill = .35, floor = null, ...o } = {}) {
  const [a, b] = [ends].flat().length > 1 ? ends : [ends, ends], k = names.length, e = (w.l - a - b + gap) / k, units = names.map((name, i) => {
    const u = [a + i * e, a + (i + 1) * e - gap], z = floor ?? Math.max(...u.map((q) => { const [x, y] = w(q, 0, .7); return s.height([x, y]); })), n = Math.max(1, Math.round((u[1] - u[0]) / 3.2)), head = Math.min(top - (name && name !== 'GATE' ? .85 : .5), z + high);
    return { u, n: name === 'GATE' ? 1 : n, head, sill, kind: name === 'GATE' ? 'gate' : name ? 'shop' : 'lobby', door: name ? i % 2 ? 0 : n - 1 : Math.floor(n / 2), sign: name && name !== 'GATE' ? name : null };
  });
  groundFloor(F, s, w, 0, w.l, top, units, { wall, pier: .3, high: sill, floor, ...o }); for (const q of units) if (q.kind === 'lobby') canopy(F, s, w, q.u[0] - .2, q.u[1] + .2, q.head + .08, 1.8, roof || steel, { thick: .26, hung: false }); return F;
}

// A small glass porch that stands out from a closed wall, with doors in front and a warm wall behind them
export function porch(F, s, w, u, { wide = 4.4, out = 2.2, high = 3, d = 0, roof = steel, sign = null } = {}) {
  const a = u - wide / 2, b = u + wide / 2, z = s.height(w(u, 0, d + out + .6).slice(0, 2)), warm = { c: '#c39a6b', r: .6, glow: .35 }, side = (x, k) => { const p = (v, h, o) => w(x + k * o, h, d + (k > 0 ? out - v : v)); p.l = out; p.a = w.a + k * Math.PI / 2; return p; };
  F.rect(w, a, z, b, z + high, d + .05, warm).block(w, a, z - .8, b, z + .02, d, d + out, granite); glassFront(F, s, w, a, b, z, z + high, { d: d + out, doors: wide > 5.4 ? [u - 2.4, u + .1] : [u - 1.13], bay: 1.4, land: (x, y) => s.height([x, y]), bar: steel });
  for (const [x, k] of [[a, -1], [b, 1]]) glassFront(F, s, side(x, k), 0, out, z, z + high, { bay: 1.4, bar: steel }); canopy(F, s, w, a - .4, b + .4, z + high, d + out + .9, roof, { thick: .3, hung: false }); if (sign) { const h = .42; letters(F, w, sign, u - textWidth(sign, h) / 2, z + high + .38, h, d + out + .7, brass, 1.3); } return F;
}
