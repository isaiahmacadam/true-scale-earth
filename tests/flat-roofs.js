// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Reads from the drawn triangles of a model where somebody could stand high up: level, not glass, nothing drawn above it. Looked at once a metre.
import { Solid } from '../src/world/solid.js';
import { Site } from '../src/world/site.js';

const LEVEL = .995, SLOPE = .94, HIGH = 3, STEP = .3, CLOSE = .05, CLEAR = 1.1, ROOM = 4;      // how upright its normal is, at most 6 degrees, and 20 for a roof that is told; m above the ground; m between neighbours on one roof; m, how exactly a told roof lies on what is drawn; m, as far as way-out.js lets a floor lie from its roof; m
// Every level drawn surface of at least `least` m² that no registered roof or floor lies on: [{ z, area, x, y, known, under }].
// known: the highest registered roof there. told: roofs given to stand() that nothing level and solid is drawn for, as [height, x, y]. under: how much air is below it, up to the next thing drawn, or 0 where it is closed
export function unknownRoofs(build, terrain, man, least = 60) {
  const s = new Site(terrain), told = [], stand = s.stand; s.stand = function (poly, z, holes) { told.push([poly.map(([x, y, h]) => [x, y, z ?? h]), undefined, holes]); return stand.call(this, poly, z, holes); }; build(s); const top = new Map(), below = new Map(), city = new Solid(man), out = []; city.decks = null; city.addRoofs(new Float32Array(s.roofs), 'model');
  for (const [kit, clear] of [[s.kit, false], [s.glass, true]]) for (const g of kit.parts) {
    const P = g.attributes.position.array, I = g.index.array, K = g.attributes.kit.array;
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ax = P[a], ay = -P[a + 2], az = P[a + 1], ux = P[b] - ax, uy = -P[b + 2] - ay, uz = P[b + 1] - az, vx = P[c] - ax, vy = -P[c + 2] - ay, vz = P[c + 1] - az, w = ux * vy - vx * uy, l = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, w); if (!(Math.abs(w) > 1e-3 * l) || l < 1e-9) continue;
      const level = w / l > LEVEL && !clear && K[I[i] * 4] >= .135, down = w < 0, x0 = Math.min(ax, ax + ux, ax + vx), x1 = Math.max(ax, ax + ux, ax + vx), y0 = Math.min(ay, ay + uy, ay + vy), y1 = Math.max(ay, ay + uy, ay + vy);
      for (let y = Math.ceil(y0 - .5) + .5; y <= y1; y++) for (let x = Math.ceil(x0 - .5) + .5; x <= x1; x++) {
        const p = ((x - ax) * vy - vx * (y - ay)) / w, q = (ux * (y - ay) - (x - ax) * uy) / w; if (p < -1e-6 || q < -1e-6 || p + q > 1 + 1e-6) continue;
        const k = `${x},${y}`, z = az + uz * p + vz * q, t = top.get(k); (below.get(k) || below.set(k, []).get(k)).push([z, down, !clear && !down && w / l > SLOPE]); if (!t || z > t.z + .02 || (z > t.z - .02 && level)) top.set(k, { x, y, z, level });
      }
    }
  }
  const floor = (x, y, z) => s.floors.some((f) => { let c = false; for (let i = 0, j = f.poly.length - 1, p = f.poly; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c && Math.abs((f.slope ? f.slope[0] * x + f.slope[1] * y + f.slope[2] : f.z) - z) < CLEAR; });
  const on = ({ x, y, z }) => [s.land.at(x, y), terrain.deck(x, y)].some((h) => h != null && Math.abs(h - z) < CLEAR);      // laid as ground, or a bridge of the map
  const open = new Map(); for (const [k, t] of top) if (t.level && t.z > terrain.ground(t.x, t.y) + HIGH && !((t.known = city.roof(t.x, t.y, 1e4)) > t.z - CLEAR) && !on(t) && !floor(t.x, t.y, t.z)) open.set(k, t);
  for (const [k, t] of open) {
    if (t.seen) continue; t.seen = true; const cells = [t]; for (const c of cells) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = open.get(`${c.x + u},${c.y + v}`); if (n && !n.seen && Math.abs(n.z - c.z) < STEP) { n.seen = true; cells.push(n); } }
    // only where the helicopter has room: whatever is less than ROOM wide, a ledge or the top of a wall, doesn't count
    const all = new Set(cells.map((c) => `${c.x},${c.y}`)), wide = new Set(); for (const c of cells) { const block = []; for (let u = 0; u < ROOM; u++) for (let v = 0; v < ROOM; v++) block.push(`${c.x + u},${c.y + v}`); if (block.every((k) => all.has(k))) for (const k of block) wide.add(k); }
    if (wide.size < least) continue; const mid = cells.reduce((a, c) => [a[0] + c.x / cells.length, a[1] + c.y / cells.length], [0, 0]), c = cells.reduce((a, c) => (Math.hypot(c.x - mid[0], c.y - mid[1]) < Math.hypot(a.x - mid[0], a.y - mid[1]) ? c : a));
    const airs = cells.map((c) => { const l = below.get(`${c.x},${c.y}`).filter(([z]) => z < c.z - .05).sort((a, b) => b[0] - a[0]); if (!l.length || !l[0][1] || c.z - l[0][0] > 2) return 0; return l[0][0] - Math.max(terrain.ground(c.x, c.y), l.find(([z, d]) => !d && z < l[0][0])?.[0] ?? -1e9); }).sort((a, b) => a - b);
    out.push({ z: c.z, area: wide.size, x: c.x, y: c.y, known: c.known, under: airs[airs.length >> 1], cells });
  }
  // the other way round: is a roof drawn, not glass and not steep, wherever one was told?
  out.sort((a, b) => b.area - a.area); out.told = [];
  const lids = told.map((p) => { const c = new Solid(man), site = new Site(terrain); c.decks = null; stand.call(site, ...p); c.addRoofs(new Float32Array(site.roofs), 'model'); return c; });
  told.forEach(([p], i) => {
    const X = p.map((q) => q[0]), Y = p.map((q) => q[1]), miss = new Map(); let most = [];
    for (let y = Math.ceil(Math.min(...Y)) - .5; y < Math.max(...Y); y++) for (let x = Math.ceil(Math.min(...X)) - .5; x < Math.max(...X); x++) { const z = lids[i].roof(x, y, 1e4); if (z > -1e8 && !lids.some((c, j) => j !== i && c.roof(x, y, 1e4) > z) && !below.get(`${x},${y}`)?.some(([h, , flat]) => flat && Math.abs(h - z) < CLOSE)) miss.set(`${x},${y}`, [x, y, z]); }
    // one metre alone can be a sliver between two triangles
    for (const [k, c] of miss) { miss.delete(k); const patch = [c]; for (const [x, y] of patch) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = `${x + u},${y + v}`; if (miss.has(n)) { patch.push(miss.get(n)); miss.delete(n); } } if (patch.length > most.length) most = patch; }
    if (most.length > 1) out.told.push([+most[0][2].toFixed(2), most[0][0], most[0][1], `${most.length} m² in one piece`]);
  });
  return out;
}
