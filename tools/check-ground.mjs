// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Looks over all the ground that people walk and ride on, not only the streets, for what an eye would catch at once:
// paving that bends or tips over, paving that runs down into the water, cracks between two surfaces, mapped ground that pokes
// through a hand-made plaza, and street furniture that is tilted, doubled, in a building, in the roadway or turned away from the view,
// and trees that stand in the middle of a path or reach across it at eye height.
// usage: node tools/check-ground.mjs [city]        SHOW=30 lists more of each kind, KIND=bend only one kind, JSON=file writes everything
import { readFileSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Network } from '../src/life/network.js'; import { KERB, Site } from '../src/world/site.js'; import { KINDS, PIECES } from '../src/world/props.js';

const STEP = 2;                                                                    // m between the points looked at
const ROADWAY = new Set([0, 26, 27, 28, 29, 30]), SOFT = new Set([2, 4, 8, 9, 10]), EDGE = new Set([12, 13, 16]), DECK = new Set([14, 15, 17]), SHORE = new Set([31, 32]);        // materials: see M in src/city/tile.worker.js
export const LIMIT = { bend: .22, steep: .24, bank: .5, tilt: .22, afloat: .08, crack: .02, gap: .006, seam: .002, groove: .28 };   // change of slope over 4 m; slope of paving; slope of grass; m under a piece of furniture; m between its foot and the ground; m between two surfaces, up or down; sideways; and sideways where a lawn, sand or forest meets something else; a long edge of a lawn, m that it runs too low times its length: the longer the trench, the sooner one sees it
const FEET = { bench: [.3, .85], shelter: [.7, 1.9], dock: [.9, 2.6], planter: [.5, .5], benchIron: [.3, .85], benchSteel: [.3, .85] };       // half depth, half width
const FIRS = { 1: [.1, 6.2], 5: [.03, 6] }, CLEAR = 2.3;                                // needle trees: where the boughs begin and how tall for their width, see SHAPES in src/world/trees.js; m of free height above a path
const SEATS = new Set(['bench', 'benchIron', 'benchSteel']), LOOSE = /^(rip|rock|log)/;            // stones and driftwood lie in the beach, not on it

function open(city) {
  const base = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin');
  return { base, raw, man, terr, T: landOf(terr, man, base) };
}
const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

// one share of the tiles
async function look({ city, part, of }) {
  const { base, raw, man, terr, T } = open(city), S = man.tile, sea = man.seaLevel, n = S / STEP, found = [], net = new Network(raw('network.bin')); let points = 0, things = 0;
  // metres from a point to the middle of the nearest path or seawall
  const lines = (man.quays || []).map((q) => q.line.flat()), toPath = (x, y) => { let best = 99; const near = (p) => { for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dy = p[i + 1] - p[i - 1], t = Math.min(1, Math.max(0, ((x - p[i - 2]) * dx + (y - p[i - 1]) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(x - p[i - 2] - dx * t, y - p[i - 1] - dy * t)); } }; for (const w of net.around(net.wgrid, x, y, 12)) near(w.line.p); for (const p of lines) if (Math.abs(p[0] - x) < 1500) near(p); return best; };
  for (const name of man.models) { const s = new Site(T); (await import(`../cities/${city}/models/${name}.js`)).build(s); if (s.tiles.length) T.addLand(s.tiles); }
  let got = null; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea } } });
  const wet = (x, y) => { let c = false; for (const p of man.water) { for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; } return c; };
  for (const [k, [i, j]] of man.tiles.entries()) {
    if (k % of !== part) continue; const id = `${i}_${j}`; await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error);
    const say = (kind, x, y, size, what) => found.push({ kind, x: +(x + d.x).toFixed(1), y: +(y + d.y).toFixed(1), size: +size.toFixed(3), what });
    const { pos, nor, mat, idx } = d.ground, type = new Uint8Array(n * n).fill(255), top = new Float32Array(n * n);
    // which surface is drawn at every point, and how high
    for (let q = 0; q < idx.length; q += 3) {
      const [a, b, c] = [idx[q], idx[q + 1], idx[q + 2]], m = mat[a * 4]; if (nor[a * 4 + 1] < 20 || EDGE.has(m) || DECK.has(m)) continue; const ax = pos[a * 3], ay = -pos[a * 3 + 2], bx = pos[b * 3], by = -pos[b * 3 + 2], cx = pos[c * 3], cy = -pos[c * 3 + 2], w = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(w) < 1e-6) continue;
      for (let v = Math.max(0, Math.ceil(Math.min(ay, by, cy) / STEP - .5)); v < n && (v + .5) * STEP <= Math.max(ay, by, cy); v++) for (let u = Math.max(0, Math.ceil(Math.min(ax, bx, cx) / STEP - .5)); u < n && (u + .5) * STEP <= Math.max(ax, bx, cx); u++) { const x = (u + .5) * STEP, y = (v + .5) * STEP, e = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / w, f = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / w; if (e < 0 || f < 0 || e + f > 1) continue; const z = e * pos[a * 3 + 1] + f * pos[b * 3 + 1] + (1 - e - f) * pos[c * 3 + 1]; if (type[v * n + u] === 255 || z > top[v * n + u]) { type[v * n + u] = m; top[v * n + u] = z; } }
    }
    const g = (x, y) => T.level(x + d.x, y + d.y), lane = (x, y) => { const k = Math.min(799, Math.max(0, y * 2 | 0)) * 800 + Math.min(799, Math.max(0, x * 2 | 0)); return d.road[k >> 3] >> (k & 7) & 1; }, amid = (x, y) => [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].every(([a, b]) => lane(x + a, y + b));
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
      const m = type[v * n + u]; if (m === 255) continue; points++; const x = (u + .5) * STEP, y = (v + .5) * STEP, z = g(x, y), sx = (g(x + 1, y) - g(x - 1, y)) / 2, sy = (g(x, y + 1) - g(x, y - 1)) / 2, s = Math.hypot(sx, sy), soft = SOFT.has(m), built = T.land?.at(x + d.x, y + d.y);
      if (built != null && Math.abs(top[v * n + u] - built) < .6 && top[v * n + u] > built + .01) say('poke', x, y, top[v * n + u] - built, `mapped ground (surface ${m}) comes up through a hand-made one`); if (built != null) continue;
      if (s > (soft ? LIMIT.bank : LIMIT.steep)) say(soft ? 'bank' : 'steep', x, y, s, `surface ${m} slopes ${Math.round(s * 100)}%`);
      if (soft) continue; let bend = 0; for (const [a, b] of [[4, 0], [0, 4], [2.8, 2.8], [2.8, -2.8]]) bend = Math.max(bend, Math.abs(g(x + a, y + b) - 2 * z + g(x - a, y - b)) / 4);
      if (bend > LIMIT.bend) say('bend', x, y, bend, `surface ${m} bends by ${Math.round(bend * 100)}% within 4 m`); if (!ROADWAY.has(m) && !SHORE.has(m) && z < sea + 1.1 && s > .12) say('dive', x, y, s, `surface ${m} runs down to ${z.toFixed(1)} m, the water is at ${sea}`);
    }
    // grooves: a long edge of the lawn's triangles that runs too low shows as a dark, dead straight trench. Where a lawn is drawn at a height of its own (on a deck, a terrace), the ground under it says nothing about it
    { const seen = new Set(); for (let q = 0; q < idx.length; q += 3) { const m = mat[idx[q] * 4]; if ((m !== 2 && m !== 10) || nor[idx[q] * 4 + 1] < 20) continue; for (const [a, b] of [[idx[q], idx[q + 1]], [idx[q + 1], idx[q + 2]], [idx[q + 2], idx[q]]]) { const e = a < b ? a * 4194304 + b : b * 4194304 + a; if (seen.has(e)) continue; seen.add(e);
      const ax = pos[a * 3], ay = -pos[a * 3 + 2], bx = pos[b * 3], by = -pos[b * 3 + 2]; const L = Math.hypot(bx - ax, by - ay); if (L < 3) continue; let low = 0; const za = g(ax, ay), zb = g(bx, by); if (Math.abs(pos[a * 3 + 1] - za - KERB) > .05 || Math.abs(pos[b * 3 + 1] - zb - KERB) > .05) continue; for (const t of [.25, .5, .75]) { const x = ax + (bx - ax) * t, y = ay + (by - ay) * t; if (T.land?.at(x + d.x, y + d.y) == null) low = Math.max(low, g(x, y) - za - (zb - za) * t); }
      if (low > Math.max(.025, LIMIT.groove / L)) say('groove', (ax + bx) / 2, (ay + by) / 2, low, `a straight groove in the lawn, ${Math.round(low * 100)} cm deep`); } } }
    // cracks: a corner of one piece that lies on the long edge of another, but higher or lower than that edge
    const near = new Map(), key = (x, y) => Math.floor(x) * 1000 + Math.floor(y), ends = new Map(), name = (a) => `${Math.round(pos[a * 3] * 100)},${Math.round(pos[a * 3 + 2] * 100)}`, open_ = new Map();
    for (let q = 0; q < idx.length; q += 3) { if (nor[idx[q] * 4 + 1] < 20 || EDGE.has(mat[idx[q] * 4]) || DECK.has(mat[idx[q] * 4])) continue; for (const [a, b] of [[idx[q], idx[q + 1]], [idx[q + 1], idx[q + 2]], [idx[q + 2], idx[q]]]) { const p = name(a), r = name(b), e = p < r ? `${p}|${r}` : `${r}|${p}`, o = open_.get(e); if (o) o[2]++; else open_.set(e, [a, b, 1]); if (!ends.has(p)) { ends.set(p, a); const c = key(pos[a * 3], -pos[a * 3 + 2]), l = near.get(c); l ? l.push(a) : near.set(c, [a]); } } }
    for (const [a, b, uses] of open_.values()) {
      if (uses > 1) continue; const ax = pos[a * 3], ay = -pos[a * 3 + 2], bx = pos[b * 3], by = -pos[b * 3 + 2], L = Math.hypot(bx - ax, by - ay); if (L < 1) continue; const seen = new Set();
      for (let s = 0; s <= L; s += .7) for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) { const c = key(ax + (bx - ax) * s / L + e * .3, ay + (by - ay) * s / L + f * .3); if (seen.has(c)) continue; seen.add(c); for (const p of near.get(c) || []) { const px = pos[p * 3] - ax, py = -pos[p * 3 + 2] - ay, t = (px * (bx - ax) + py * (by - ay)) / L; if (t < .05 || t > L - .05 || Math.abs(px * (by - ay) - py * (bx - ax)) / L > .012) continue; const lift = ROADWAY.has(mat[p * 4]) === ROADWAY.has(mat[a * 4]), dz = Math.abs(pos[p * 3 + 1] - pos[a * 3 + 1] - (pos[b * 3 + 1] - pos[a * 3 + 1]) * t / L); if (lift && dz > LIMIT.crack && dz < .5) say('crack', pos[p * 3], -pos[p * 3 + 2], dz, `a gap of ${Math.round(dz * 100)} cm between surfaces ${mat[a * 4]} and ${mat[p * 4]}`); } }
    }
    // gaps: just past an open edge there is nothing, and a hand further there is ground again, so the dark below shows as a line
    const cover = new Map(), under = (x, y) => (cover.get(Math.floor(x / 2) * 1000 + Math.floor(y / 2)) || []).find(([ax, ay, bx, by, cx, cy, w]) => ((bx - x) * (cy - y) - (cx - x) * (by - y)) / w > -1e-5 && ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / w > -1e-5 && ((ax - x) * (by - y) - (bx - x) * (ay - y)) / w > -1e-5)?.[7], at = (x, y) => under(x, y) !== undefined;
    for (let q = 0; q < idx.length; q += 3) { const p = [idx[q], idx[q + 1], idx[q + 2]].flatMap((a) => [pos[a * 3], -pos[a * 3 + 2]]), w = (p[2] - p[0]) * (p[5] - p[1]) - (p[4] - p[0]) * (p[3] - p[1]); if (Math.abs(w) < 1e-7) continue; p.push(w, mat[idx[q] * 4], q); for (let i = Math.floor(Math.min(p[0], p[2], p[4]) / 2); i <= Math.max(p[0], p[2], p[4]) / 2; i++) for (let j = Math.floor(Math.min(p[1], p[3], p[5]) / 2); j <= Math.max(p[1], p[3], p[5]) / 2; j++) { const k = i * 1000 + j, l = cover.get(k); l ? l.push(p) : cover.set(k, [p]); } }
    for (const [a, b, uses] of open_.values()) {
      if (uses > 1) continue; const ax = pos[a * 3], ay = -pos[a * 3 + 2], bx = pos[b * 3], by = -pos[b * 3 + 2], L = Math.hypot(bx - ax, by - ay); if (L < .5) continue; const ux = (by - ay) / L, uy = -(bx - ax) / L, green = SOFT.has(mat[a * 4]); let long = 0, thin = 0;
      for (let s = .25; s < L; s += .5) { const x = ax + (bx - ax) * s / L, y = ay + (by - ay) * s / L; if (x < .3 || y < .3 || x > S - .3 || y > S - .3) continue; for (const o of [1, -1]) if (!at(x + ux * LIMIT.gap * o, y + uy * LIMIT.gap * o) && at(x + ux * .15 * o, y + uy * .15 * o)) long += .5; else if (!at(x + ux * LIMIT.seam * o, y + uy * LIMIT.seam * o)) { const m = under(x + ux * .15 * o, y + uy * .15 * o); if (m !== undefined && SOFT.has(m) !== green) thin += .5; } }
      if (long >= 1) say('gap', (ax + bx) / 2, (ay + by) / 2, long, `a line of ${long} m where you see through the ground, beside surface ${mat[a * 4]}`); if (thin >= 1) say('seam', (ax + bx) / 2, (ay + by) / 2, thin, `a hair-thin line of ${thin} m where the sea or the sky shines through, between a lawn and surface ${mat[a * 4]}: the lawn has to run on a little below its neighbour`);
    }
    // The centre of a 2 m square may be in the road although the post stands on the sidewalk.
    // Interpolate the same upward faces as the grid at the foot itself. Keep the grid estimate where there is no such face.
    const footing = (x, y) => {
      let z = -Infinity;
      for (const [ax, ay, bx, by, cx, cy, w, m, q] of cover.get(Math.floor(x / 2) * 1000 + Math.floor(y / 2)) || []) {
        if (nor[idx[q] * 4 + 1] < 20 || EDGE.has(m) || DECK.has(m)) continue;
        const e = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / w, f = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / w;
        if (e >= 0 && f >= 0 && e + f <= 1) z = Math.max(z, e * pos[idx[q] * 3 + 1] + f * pos[idx[q + 1] * 3 + 1] + (1 - e - f) * pos[idx[q + 2] * 3 + 1]);
      }
      return z;
    };
    // furniture
    const t = raw(`tiles/${id}.bin`), rings = []; { let q = 0, o = 0; for (let p = 0; p < t.pb.length; p++) for (let r = 0; r < t.pr[p]; r++) { const ring = []; for (let c = t.rn[q++]; c > 0; c--, o += 2) ring.push([t.xy[o] / 50, t.xy[o + 1] / 50]); if (!r && t.pz[p * 2] / 100 - 20 < g(...ring[0]) + 1.5) rings.push(ring); } let mr = 0; for (let m = 0; m < t.mb.length; m += 5) { rings.push(Array.from({ length: t.mb[m + 3] }, (_, c) => [t.mr[(mr + c) * 3], t.mr[(mr + c) * 3 + 1]])); mr += t.mb[m + 3]; } }
    const boxes = rings.map((r) => [Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1]))]), housed = (x, y) => rings.some((r, c) => x > boxes[c][0] && x < boxes[c][2] && y > boxes[c][1] && y < boxes[c][3] && inside(r, x, y));
    const list = [];
    for (let o = 0; o < d.objs.length; o += 5) {
      const [X, Y, Z, a, kind] = d.objs.subarray(o, o + 5), x = X - d.x, y = Y - d.y, what = KINDS[kind]?.[0] ?? `kind ${kind}`, up = d.high[o / 5]; things++; if (PIECES.has(kind)) continue; const c = Math.cos(a), s = Math.sin(a), foot = FEET[what];
      for (const e of list) if (!LOOSE.test(what) && Math.hypot(e.x - x, e.y - y) < (e.what === what ? .9 : .3)) say('doubled', x, y, 1, `${what} on top of ${e.what}`); list.push({ x, y, what }); if (up) continue;
      if (housed(x, y)) say('housed', x, y, 1, `${what} inside a building`); else if (amid(x, y) && !['signal', 'dock'].includes(what)) say('roadway', x, y, 1, `${what} in the roadway`);
      { const h = footing(x, y), under = Number.isFinite(h) ? [h] : [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].map(([p, q]) => { const u = Math.floor((x + p) / STEP), v = Math.floor((y + q) / STEP), k = v * n + u; return u >= 0 && v >= 0 && u < n && v < n && type[k] !== 255 ? top[k] + g(x, y) - g((u + .5) * STEP, (v + .5) * STEP) : null; }).filter((h) => h !== null);      // the drawn ground round its foot
        const kerb = lane(x, y) !== lane(x + .5, y) || lane(x, y) !== lane(x - .5, y) || lane(x, y) !== lane(x, y + .5) || lane(x, y) !== lane(x, y - .5);      // on the edge of the roadway either height will do
        if (kerb || LOOSE.test(what)) under.length = 0; if (under.length && Z - Math.max(...under) > LIMIT.afloat) say('afloat', x, y, Z - Math.max(...under), `${what} hangs ${Math.round((Z - Math.max(...under)) * 100)} cm above the ground`); else if (under.length && Math.min(...under) - Z > LIMIT.afloat && Math.min(...under) - Z < 2) say('sunk', x, y, Math.min(...under) - Z, `${what} is ${Math.round((Math.min(...under) - Z) * 100)} cm deep in the ground`); }
      if (foot && T.land?.at(X, Y) == null) { const h = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([p, q]) => g(x + c * foot[0] * p - s * foot[1] * q, y + s * foot[0] * p + c * foot[1] * q)), dz = Math.max(...h) - Math.min(...h); if (dz > LIMIT.tilt) say('tilted', x, y, dz, `${what} stands on ground that falls ${Math.round(dz * 100)} cm below it`); }
      if (SEATS.has(what)) { let best = null; for (let r = 4; r <= 24 && best === null; r += 4) for (let k = 0; k < 24; k++) { const b = k * Math.PI / 12; if (wet(X + Math.cos(b) * r, Y + Math.sin(b) * r)) { (best ||= []).push(b); } } if (best) { const mx = best.reduce((q, b) => q + Math.cos(b), 0), my = best.reduce((q, b) => q + Math.sin(b), 0), l = Math.hypot(mx, my) || 1, dot = (mx * c + my * s) / l; if (dot < -.5) say('turned', x, y, -dot, `${what} with its back to the water`); } if (housed(x + c * 1.4, y + s * 1.4) && !housed(x - c * 1.4, y - s * 1.4)) say('turned', x, y, 1, `${what} facing a wall`); }
    }
    for (let o = 0; o < d.trees.length; o += 6) { const x = d.trees[o] - d.x, y = d.trees[o + 1] - d.y; things++; if (housed(x, y)) say('housed', x, y, 1, 'tree inside a building'); else if (amid(x, y)) say('roadway', x, y, 1, 'tree in the roadway'); else { const far = toPath(d.trees[o], d.trees[o + 1]), h = d.trees[o + 3], r = d.trees[o + 4], fir = FIRS[d.trees[o + 5]]; if (far < .7) say('inpath', x, y, 1 - far, `tree ${far.toFixed(1)} m from the middle of a path`); else if (fir && fir[0] * h - .4 * r < CLEAR && far < r * .8) say('boughs', x, y, r - far, `boughs reach ${(r - far).toFixed(1)} m past the middle of a path at eye height`); } }
  }
  return { found, points, things };
}

// neighbouring points of one kind belong to one place
export function places(found, reach = 9) {
  const out = [], cells = new Map(), key = (x, y) => `${Math.floor(x / reach)},${Math.floor(y / reach)}`;
  for (const o of [...found].sort((a, b) => b.size - a.size)) { let p = null; const [i, j] = [Math.floor(o.x / reach), Math.floor(o.y / reach)]; for (let a = -1; a <= 1 && !p; a++) for (let b = -1; b <= 1 && !p; b++) p = (cells.get(`${o.kind},${i + a},${j + b}`) || [])[0]; if (!p) out.push(p = { ...o, n: 0 }); p.n++; const k = `${o.kind},${key(o.x, o.y)}`; if (!cells.has(k)) cells.set(k, [p]); }
  return out;
}
export const countGround = (list) => list.reduce((o, p) => { o[p.kind] = (o[p.kind] || 0) + 1; return o; }, {});
export async function checkGround(city = 'vancouver') {
  const of = Math.min(4, Math.max(1, cpus().length - 1)), all = await Promise.all(Array.from({ length: of }, (_, part) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { ground: true, city, part, of } }); w.once('message', ok); w.once('error', no); })));
  return { points: all.reduce((s, a) => s + a.points, 0), things: all.reduce((s, a) => s + a.things, 0), places: places(all.flatMap((a) => a.found)) };
}

if (!isMainThread && workerData?.ground) parentPort.postMessage(await look(workerData));
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const r = await checkGround(process.argv[2]), by = {}; for (const p of r.places) (by[p.kind] ||= []).push(p); if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(r.places));
  for (const [k, l] of Object.entries(by)) { if (process.env.KIND && k !== process.env.KIND) continue; l.sort((a, b) => b.size * Math.sqrt(b.n) - a.size * Math.sqrt(a.n)); console.log(`${k}: ${l.length} places`); for (const p of l.slice(0, +process.env.SHOW || 8)) console.log(`   ${p.x}, ${p.y}  ${p.what}${p.n > 1 ? `, ${p.n} points` : ''}`); }
  console.log(`${r.points} points of ground and ${r.things} things looked at, ${r.places.length || 'no'} places to fix`); process.exitCode = r.places.length ? 1 : 0;
}
