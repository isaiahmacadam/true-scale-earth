// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stops a rider and how high the kerbs are. Used by the game and by the automatic rider, so both feel the same city.
import { SHAFT, enclosed } from '../city/columns.js';
import { rise } from '../city/foot.js';
import { dip } from '../city/ramps.js';
import * as decks from './decks.js';
// One wall and one roof read their numbers from the list they came in. There are a hundred thousand walls around a rider, and numbers kept in each of them took four times as much
class Wall {
  constructor(id, kind, of, i, low) { this.id = id; this.kind = kind; this.of = of; this.i = i; this.low = low; }
  get ax() { return this.of[this.i]; } get ay() { return this.of[this.i + 1]; } get bot() { return this.low ? this.of[this.i + 5] : -1e9; }
  get bx() { return this.of[this.i + 2]; } set bx(v) { this.of[this.i + 2] = v; } get by() { return this.of[this.i + 3]; } set by(v) { this.of[this.i + 3] = v; }      // a room behind a shop front shortens the wall at its door
  get top() { return this.of[this.i + 4]; } set top(v) { this.of[this.i + 4] = v; }      // and a building that one walks into lowers those inside
}
class Roof {
  constructor(id, of, i, shaped) { this.id = id; this.of = of; this.i = i; this.shaped = shaped; }      // i: where its height stands in the list. shaped: where its triangles begin, 0 for a flat one
  get top() { return this.of[this.i]; }
  get rings() { const { of } = this, out = []; let i = this.i + 1; for (let n = of[i++]; n > 0; n--) { const m = of[i++] * 2; out.push(of.subarray(i, i += m)); } return out; }
  get tri() { const { of, shaped: i } = this; return i ? of.subarray(i, i + of[i - 1] * 9) : null; }
}
export class Solid {
  constructor(man) { this.man = man; this.tiles = new Map(); this.walls = new Map(); this.roofs = new Map(); this.roofVersion = 0; this.asleep = new Map(); this.upper = new Map(); this.high = false; this.decks = decks; this.built = []; this.insides = []; }      // built: where models brought walls, like terrain.built

  // Trees and street furniture stand on built ground where a landmark model has laid some. A mapped tree on a raised terrace
  // keeps its top where it was measured.
  settle(d, l = this.terrain?.land) { if (!l) return false; let n = 0; for (const [a, k] of [[d.trees, 6], [d.objs, 5], [d.cars, 5]]) for (let i = 0; i < a.length; i += k) { if (a === d.objs && d.high?.[i / k] || a === d.trees && this.potted?.has(a[i])) continue; const h = l.at(a[i], a[i + 1]); if (h !== null) { const up = h - a[i + 2]; if (a === d.trees && up > 1 && !this.planted?.[d.id]?.includes(a[i])) a[i + 3] = Math.max(a[i + 3] - up, a[i + 3] * .4); a[i + 2] = h; n++; } } return n > 0; }

  // The walls and roofs of a tile wait as plain lists, which take a fifth of the memory, until somebody comes near. A building
  // may reach over the edge of its tile, so the tiles around are woken too. The walls that begin high up are six times as many, so only
  // the gull and drone index them across the neighbourhood. Other players need just a few at a time.
  wait(t, d) { this.local = null; t.segs = []; t.columns = d.columns; this.asleep.set(t.id, { t, walls: d.walls, rails: d.rails, roofs: d.roofs }); if (d.raised?.length) this.upper.set(t.id, { t, raised: d.raised }); }
  wake(x, y) {
    const high = this.high && this.upper.size; if (!this.asleep?.size && !high) return; const e = this.man.grid || this.man.extent, S = this.man.tile, i = Math.floor((x - e[0]) / S), j = Math.floor((y - e[1]) / S);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const id = `${i + a}_${j + b}`, w = this.asleep.get(id), u = high && this.upper.get(id); if (w) { this.asleep.delete(id); w.t.segs = [...this.addWalls(w.walls, id, 0), ...this.addWalls(w.rails, id, 2)]; this.addRoofs(w.roofs, id); } if (u) { this.upper.delete(id); u.t.segs = [...u.t.segs, ...this.addWalls(u.raised, id, 4)]; } }
  }

  // wall segments in a 16 m hash, for collisions. kind: 0 a wall, 2 a rail with air below it, 3 a doorway, open to who walks, 4 a wall that begins high up, on top of something else
  addWalls(a, id, kind) {
    this.local = null; const keys = new Set(), low = kind === 2 || kind === 4, n = low ? 6 : 5; if (a.length % n) throw new Error(`${id}: walls of kind ${kind} need ${n} numbers each`);      // one number too few, and every wall after it runs across the city
    if (id === 'model' && a.length) { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < a.length; i += n) for (const k of [i, i + 2]) { b[0] = Math.min(b[0], a[k]); b[1] = Math.min(b[1], a[k + 1]); b[2] = Math.max(b[2], a[k]); b[3] = Math.max(b[3], a[k + 1]); } this.built.push(b); }
    for (let i = 0; i < a.length; i += n) {
      const s = new Wall(id, kind, a, i, low), L = Math.hypot(s.bx - s.ax, s.by - s.ay), m = Math.max(1, Math.ceil(L / 8)); let last = '';
      if (!(L < 500)) { console.error(`${id}: a wall of ${Math.round(L)} m from ${s.ax}, ${s.ay} is left out`); continue; }      // no real wall is that long: the numbers have slipped
      for (let k = 0; k <= m; k++) { const key = `${Math.floor((s.ax + (s.bx - s.ax) * k / m) / 16)},${Math.floor((s.ay + (s.by - s.ay) * k / m) / 16)}`; if (key === last) continue; last = key; keys.add(key); const l = this.walls.get(key); if (l) { if (l.at(-1) !== s) l.push(s); } else this.walls.set(key, [s]); }
    }
    return keys;
  }
  dropWalls(keys, id) { this.local = null; for (const k of keys) { const l = this.walls.get(k); if (l) { const r = l.filter((s) => s.id !== id); r.length ? this.walls.set(k, r) : this.walls.delete(k); } } }
  // Roofs as a flat list: height, number of rings, then each ring's length and corners, then the number of triangles of a
  // shaped roof and their corners. Only someone in the air or already up there asks for them.
  addRoofs(a, id) {
    this.local = null; if (a.length) this.roofVersion++;
    for (let i = 0; i < a.length;) {
      const from = i++; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let n = a[i++]; n > 0; n--) for (let m = a[i++]; m > 0; m--) { const x = a[i++], y = a[i++]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      this.roofChanged?.(x0, y0, x1, y1);
      const t = a[i++] * 9, f = new Roof(id, a, from, t && i); i += t;
      for (let v = Math.floor(y0 / 16); v <= Math.floor(y1 / 16); v++) for (let u = Math.floor(x0 / 16); u <= Math.floor(x1 / 16); u++) { const k = `${u},${v}`, l = this.roofs.get(k); if (l) l.push(f); else this.roofs.set(k, [f]); }
    }
  }
  dropRoofs(id) {
    this.local = null;
    for (const [k, l] of this.roofs) {
      const r = l.filter((f) => f.id !== id); if (r.length === l.length) continue;
      if (r.length) this.roofs.set(k, r); else this.roofs.delete(k);
      this.roofVersion++;
      if (this.roofChanged) { const [x, y] = k.split(',').map(v => Number(v) * 16); this.roofChanged(x, y, x + 16, y + 16); }
    }
  }
  // does a place belong to the rooms of a landmark that no aircraft lets out into, whether they are loaded or not? See indoors() in site.js
  indoors(x, y, z) { return this.insides.some((at) => at(x, y, z)); }
  roofsAt(x, y) { this.wake(x, y); return this.roofs.get(`${Math.floor(x / 16)},${Math.floor(y / 16)}`) || []; }
  // the highest roof at a point that is no higher than z, or -Infinity. not: whose roofs don't count
  // from: a list of roofs already found near here, or true for the leaf map, which asks only for fixed roofs already loaded and leaves sleeping tiles and passing boats alone
  roof(x, y, z, not, from = false, best = -Infinity) {
    const roofs = Array.isArray(from) ? from : from ? this.roofs.get(`${Math.floor(x / 16)},${Math.floor(y / 16)}`) : this.roofsAt(x, y);
    if (!roofs) return best;
    for (const f of roofs) {
      if (not && f.id === not || (f.shaped ? false : f.top > z || f.top <= best)) continue; let c = false;
      for (const r of f.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
      if (!c) continue; let h = f.top;
      for (let i = 0, t = f.tri; t && i < t.length; i += 9) { const ux = t[i + 3] - t[i], uy = t[i + 4] - t[i + 1], vx = t[i + 6] - t[i], vy = t[i + 7] - t[i + 1], w = ux * vy - vx * uy; if (Math.abs(w) < 1e-6) continue; const px = x - t[i], py = y - t[i + 1], u = (px * vy - vx * py) / w, v = (ux * py - px * uy) / w; if (u >= 0 && v >= 0 && u + v <= 1) { h = t[i + 2] + (t[i + 5] - t[i + 2]) * u + (t[i + 8] - t[i + 2]) * v; break; } }
      if (h <= z && h > best) best = h;
    }
    return from !== true && this.decks ? Math.max(best, this.decks.deck(x, y, z)) : best;
  }
  // How far the visible ground stands above the bare height field: a kerb, except on the roadway itself.
  step(x, y) { const e = this.man.grid || this.man.extent, s = this.man.tile, i = Math.floor((x - e[0]) / s), j = Math.floor((y - e[1]) / s), t = this.tiles.get(`${i}_${j}`); if (!t?.road) return 0; const u = x - e[0] - i * s, v = y - e[1] - j * s; return onRoad(t, u, v) ? 0 : .15 * (1 - dip(t.ramps || [], u, v)); }
  // The strip of rock and sand below a seawall, or null. It ends at the wall: what runs on under the land does not count,
  // except where the land itself begins a little further on, or a slit of water would open between the two.
  shore(x, y) {
    const e = this.man.grid || this.man.extent, s = this.man.tile, i = Math.floor((x - e[0]) / s), j = Math.floor((y - e[1]) / s), h = this.tiles.get(`${i}_${j}`)?.fore; if (!h) return null;
    const u = x - e[0] - i * s, v = y - e[1] - j * s, a = Math.min(399, u | 0), b = Math.min(399, v | 0), k = b * 401 + a, p = h[k], q = h[k + 1], r = h[k + 401], t = h[k + 402]; if (!p || !q || !r || !t) return null;
    const f = u - a, g = v - b, z = (c) => (c & 1023) / 100 - 1, at = (z(p) * (1 - f) + z(q) * f) * (1 - g) + (z(r) * (1 - f) + z(t) * f) * g;
    return (p | q | r | t) & 2048 && (!this.terrain || this.terrain.ground(x, y) > this.man.seaLevel - .25) ? null : at;
  }
  // brick, stone setts and boards, which shake the handlebar a little
  rough(x, y) { const e = this.man.grid || this.man.extent, s = this.man.tile, i = Math.floor((x - e[0]) / s), j = Math.floor((y - e[1]) / s), t = this.tiles.get(`${i}_${j}`); if (!t?.rough) return 0; const k = Math.min(799, (y - e[1] - j * s) * 2 | 0) * 800 + Math.min(799, (x - e[0] - i * s) * 2 | 0); return t.rough[k >> 3] >> (k & 7) & 1; }
  // the floor of a forest, where its ferns grow
  wood(x, y) { const e = this.man.grid || this.man.extent, s = this.man.tile, i = Math.floor((x - e[0]) / s), j = Math.floor((y - e[1]) / s), t = this.tiles.get(`${i}_${j}`); if (!t?.wood) return false; const k = Math.min(799, (y - e[1] - j * s) * 2 | 0) * 800 + Math.min(799, (x - e[0] - i * s) * 2 | 0); return !!(t.wood[k >> 3] >> (k & 7) & 1); }
  // grass, sand, gravel and earth, which give way under a float
  soft(x, y) { const e = this.man.grid || this.man.extent, s = this.man.tile, i = Math.floor((x - e[0]) / s), j = Math.floor((y - e[1]) / s), t = this.tiles.get(`${i}_${j}`); if (!t?.soft) return 0; const k = Math.min(799, (y - e[1] - j * s) * 2 | 0) * 800 + Math.min(799, (x - e[0] - i * s) * 2 | 0); return +!!(t.soft[k >> 3] >> (k & 7) & 1 && !(t.road[k >> 3] >> (k & 7) & 1) || this.sand(x, y)); }
  // sand, on a beach or below a seawall, where the exact ground is loaded
  sand(x, y) { const m = this.cover(x, y); return m === 4 || m === 32; }
  lawn(x, y) { return this.cover(x, y) === 2; }
  // How far the grass is drawn above the height one stands on, by a few centimetres where its triangles cut a corner. Nobody sees that below a shoe,
  // but a mat or a blanket would vanish in it. 0 where no grass is
  sward(x, y) {
    const u = x - .5, v = y - .5, i = Math.floor(u), j = Math.floor(v); let sum = 0, all = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const h = rise(this.tiles, this.man, i + a, j + b), w = (a ? u - i : 1 - u + i) * (b ? v - j : 1 - v + j); if (h !== null) { sum += h * w; all += w; } }
    return all > 0 && this.terrain?.land?.at(x, y) == null ? sum / all : 0;
  }
  cover(x, y) { const e = this.man.grid || this.man.extent, s = this.man.tile, i = Math.floor((x - e[0]) / s), j = Math.floor((y - e[1]) / s); return this.tiles.get(`${i}_${j}`)?.foot?.[Math.min(399, y - e[1] - j * s | 0) * 400 + Math.min(399, x - e[0] - i * s | 0)]; }
  // height of the planks of a mapped dock, or null
  pier(x, y) { const e = this.man.grid || this.man.extent, s = this.man.tile, i = Math.floor((x - e[0]) / s), j = Math.floor((y - e[1]) / s), t = this.tiles.get(`${i}_${j}`); if (!t?.pier) return null; const k = Math.min(799, (y - e[1] - j * s) * 2 | 0) * 800 + Math.min(799, (x - e[0] - i * s) * 2 | 0); return t.pier[k >> 3] >> (k & 7) & 1 ? this.man.seaLevel + .6 : null; }
  // Keep the drawn panels separate from the walls used by the people in the city.
  // A model can have thousands of windows, so keep just the numbers until somebody comes close.
  addPanels(faces, stride = 0) {
    if (faces.shafts) for (const [size, sides] of faces.shafts) this.addPanels(sides, size);
    if (!faces.length) return;
    this.local = null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < faces.length; i += 6) {
      x0 = Math.min(x0, faces[i], faces[i + 2]); y0 = Math.min(y0, faces[i + 1], faces[i + 3]);
      x1 = Math.max(x1, faces[i], faces[i + 2]); y1 = Math.max(y1, faces[i + 1], faces[i + 3]);
    }
    (this.panels ||= []).push({ x0, y0, x1, y1, faces, stride });
  }
  // The player travels at most eight metres before looking again. Four more cover both wheels
  // and the longest step of the photo camera. The rest of the city keeps its street wall list.
  playerWalls(x, y, reach = 4) {
    const last = this.local;
    if (last && Math.abs(x - last.x) <= 12 - reach && Math.abs(y - last.y) <= 12 - reach) return last.walls;
    this.wake(x, y);
    const walls = [], close = (a, b, c, d) => !(a < x - 12 && c < x - 12 || a > x + 12 && c > x + 12 || b < y - 12 && d < y - 12 || b > y + 12 && d > y + 12);
    for (const s of this.streetWalls(x, y)) if (close(s.ax, s.ay, s.bx, s.by)) walls.push(s);
    const e = this.man.grid || this.man.extent, n = this.man.tile;
    const read = (id, f, stride) => {
      for (let k = 0; k < f.length; k += 6) if (close(f[k], f[k + 1], f[k + 2], f[k + 3])) {
        const w = new Wall(id, 4, f, k, true); if (stride) w.column = stride;
        walls.push(w);
      }
    };
    if (this.panels) for (const m of this.panels) if (close(m.x0, m.y0, m.x1, m.y1)) read('model', m.faces, m.stride);
    // A bridge support stands under its deck. Keep its faces with its own
    // tile and out of the street walls used by pedestrians and traffic.
    if (this.upper.size || this.tiles.size) {
      const i = Math.floor((x - e[0]) / n), j = Math.floor((y - e[1]) / n);
      for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) {
        const id = a + '_' + b, f = this.upper.get(id)?.raised;
        if (f) read(id, f);
        const columns = this.tiles.get(id)?.columns;
        if (columns) {
          for (let k = 0; k < columns.length; k += SHAFT) {
            const a = columns[k], b = columns[k + SHAFT / 2], v = columns[k + 1], r = (a - b) / 2;
            if (!close(a, v + r, b, v - r)) continue;
            for (let p = k; p < k + SHAFT; p += 6) {
              const w = new Wall(id, 4, columns, p, true);
              w.column = SHAFT;
              walls.push(w);
            }
          }
        }
      }
    }
    this.local = { x, y, walls }; return walls;
  }
  // A place to stand needs the same room as a walker. Check before placing someone:
  // right on the line there is no direction in which to push them clear.
  atWall(x, y, z) {
    for (const w of this.playerWalls(x, y)) {
      if (w.kind === 3 || w.top < z + .35 || w.bot > z + 1.6) continue;
      if (w.column && !(w.i % w.column) && enclosed(w.of, w.i, x, y, w.column)) return true;
      const dx = w.bx - w.ax, dy = w.by - w.ay, u = x - w.ax, v = y - w.ay;
      const t = Math.max(0, Math.min(1, (u * dx + v * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(u - t * dx, v - t * dy) < .34 - 1e-5) return true;
    }
    return false;
  }
  // A single look covers the rotor, wing tips and floats for several steps. The points
  // within ten metres of this height share the same walls and candidate roof planes.
  airspace(x, y, z, reach = 2) {
    const walls = this.playerWalls(x, y, reach), q = this.local;
    if (q.air && Math.abs(z - q.air.z) <= (reach > 2 ? 3 : 10)) return q.air;
    const i = Math.floor(q.x / 16), j = Math.floor(q.y / 16), roofs = [], sides = [];
    let top = -Infinity;
    for (const w of new Set(walls)) if ((w.kind === 0 || w.kind === 4) && w.top >= z - 12 && w.bot <= z + 12) {
      const { ax, ay, bx, by, bot } = w;
      top = Math.max(top, w.top);
      sides.push({ ax, ay, dx: bx - ax, dy: by - ay, bot, top: w.top, x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by) });
    }
    for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) {
      const l = this.roofs.get(a + ',' + b);
      if (l) for (const f of l) if (f.top >= z - 12 && (f.shaped || f.top <= z + 12) && !roofs.includes(f)) {
        top = Math.max(top, f.top); roofs.push(f);
      }
    }
    return q.air = { z, top, roofs, sides };
  }
  *streetWalls(x, y) {
    const i = Math.floor(x / 16), j = Math.floor(y / 16);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const l = this.walls.get(`${i + a},${j + b}`); if (l) yield* l;
    }
  }
  *wallsNear(x, y, player = false) {
    if (player) yield* this.playerWalls(x, y);
    else { this.wake(x, y); yield* this.streetWalls(x, y); }
    if (this.decks) yield* this.decks.walls(x, y);
  }
}

// Test the wheel against the actual road where a cell contains more than one
// surface. An uninterrupted street needs only its ordinary half-metre mask.
function onRoad(t, u, v) {
  if (t.streets) {
    const { start, xy } = t.streets, k = (v / 8 | 0) * 50 + (u / 8 | 0), end = start[k + 1];
    if (start[k] < end) {
      const x = u * 100, y = v * 100;
      for (let i = start[k]; i < end; i += 6) {
        const ax = xy[i] - x, ay = xy[i + 1] - y, bx = xy[i + 2] - x, by = xy[i + 3] - y, cx = xy[i + 4] - x, cy = xy[i + 5] - y;
        const a = ax * by - ay * bx, b = bx * cy - by * cx, c = cx * ay - cy * ax;
        if (Math.abs(a + b + c) > .5 && (Math.min(a, b, c) >= -1e-7 || Math.max(a, b, c) <= 1e-7)) return true;
      }
      return false;
    }
  }
  const k = Math.min(799, v * 2 | 0) * 800 + Math.min(799, u * 2 | 0);
  return t.road[k >> 3] >> (k & 7) & 1;
}
