// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Nothing grows or stands inside a building: no trunk in a wall or under a roof, no crown that comes out through the columns, and no lamp,
// bench, sign or box in a wall, and neither comes up through steps, a deck or a raised road, nor does a crown reach through the barrier of one. Looks at every tile as the game builds it, at the mapped buildings and at every landmark model.
// Trees of a model that are meant to stand in a rock or a glass hall are named in cities/<city>/trees-inside.json, with the reason.
// pipeline/23_inside.py uses the same eyes to repair what it finds: it trims, moves, shortens or leaves out.
// usage: node tools/check-inside.mjs [city]        SHOW=30 lists more, NEAR=x,y,r only there, JSON=file writes everything, MEND=file writes the repairs
import * as THREE from 'three'; import { existsSync, readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { KINDS } from '../src/world/props.js'; import { Site } from '../src/world/site.js'; import { passing } from '../src/world/later.js'; import { through } from './check-through.mjs';

const CELL = 4, DEEP = 1, SIDES = 16, SPARE = .4;      // metres of a bough behind a wall that nobody minds, and that a trimmed crown may still have
const TALL = new Set([8, 9, 10, 11, 22, 23, 24, 25, 26, 38, 39, 40]), NO_TREE = new Set([0, 3, 4, 5, 6, 255]), DRIVEN = new Set([0, 5, 6, 255]);      // posts and lamps; ground by the numbers of MAT in pipeline/05_ground.py
// how wide a crown is at some heights, as parts of its height and width: broadleaf, needles
const CROWN = [[[.35, .6], [.55, 1], [.75, .85], [.92, .4]], [[.2, 1], [.45, .75], [.7, .4]]], NEEDLES = new Set([1, 5]);
const FLUSH = new Set([16, 17, 18, 19, 20, 21, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 39, 41]);      // railings, edges, rocks and logs belong to the edge that they stand on

// upright and flat faces of buildings by the square that they lie in
export class Faces {
  constructor() { this.cells = new Map(); this.n = 0; }
  add(p, of, base = Infinity) { const x = [p[0], p[3], p[6]], y = [p[1], p[4], p[7]], f = { p, of, base, lo: Math.min(p[2], p[5], p[8]), hi: Math.max(p[2], p[5], p[8]) }; this.n++; for (let j = Math.floor(Math.min(...y) / CELL); j <= Math.max(...y) / CELL; j++) for (let i = Math.floor(Math.min(...x) / CELL); i <= Math.max(...x) / CELL; i++) { const k = i * 1e5 + j, l = this.cells.get(k); if (l) l.push(f); else this.cells.set(k, [f]); } }
  near(x, y, r) { const out = new Set(); for (let j = Math.floor((y - r) / CELL); j <= (y + r) / CELL; j++) for (let i = Math.floor((x - r) / CELL); i <= (x + r) / CELL; i++) for (const f of this.cells.get(i * 1e5 + j) || []) out.add(f); return [...out]; }
}
// where a face is cut at height z: a line from a to b
function cut({ p, lo, hi }, z) { if (z <= lo || z >= hi) return null; const q = []; for (let k = 0; k < 9; k += 3) { const m = (k + 3) % 9, a = p[k + 2] - z, b = p[m + 2] - z; if (a > 0 !== b > 0) { const t = a / (a - b); q.push(p[k] + (p[m] - p[k]) * t, p[k + 1] + (p[m + 1] - p[k + 1]) * t); } } return q.length === 4 ? q : null; }
const away = (x, y, [ax, ay, bx, by]) => { const u = bx - ax, v = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1))); return Math.hypot(ax + u * k - x, ay + v * k - y); };
// how far along the bough from x, y in the direction c, s a line stands, or Infinity
const hit = (x, y, c, s, [ax, ay, bx, by]) => { const u = bx - ax, v = by - ay, w = c * v - s * u; if (Math.abs(w) < 1e-9) return Infinity; const t = ((ax - x) * v - (ay - y) * u) / w, k = ((ax - x) * s - (ay - y) * c) / w; return t > 0 && k >= 0 && k <= 1 ? t : Infinity; };
const above = (x, y, z, { p }) => { const w = (p[3] - p[0]) * (p[7] - p[1]) - (p[6] - p[0]) * (p[4] - p[1]); if (Math.abs(w) < 1e-6) return Infinity; const u = ((p[3] - x) * (p[7] - y) - (p[6] - x) * (p[4] - y)) / w, v = ((p[6] - x) * (p[1] - y) - (p[0] - x) * (p[7] - y)) / w; if (u < 0 || v < 0 || u + v > 1) return Infinity; const h = u * p[2] + v * p[5] + (1 - u - v) * p[8]; return h > z ? h : Infinity; };

// A raised road beside or above a tree: its slab, its barrier and the room of a truck on it stay free of trunk and boughs. How wide the crown at
// x, y, z may be, whether the trunk comes up through the road, and how high the slab lies above its foot
const SLAB = 1.3, TRUCK = 4, RAISED = 1.5;
export const widest = (kind, from, to) => { const P = [[0, 0], ...CROWN[NEEDLES.has(kind & 7) ? 1 : 0], [1, 0]]; let w = 0; for (let i = 1; i < P.length; i++) { const [a, u] = P[i - 1], [b, v] = P[i], lo = Math.max(a, from), hi = Math.min(b, to); if (lo <= hi) w = Math.max(w, ...[lo, hi].map((q) => u + (v - u) * (q - a) / (b - a))); } return w; };
export function raised([x, y, z, h, r, kind], T, spare) {
  const deck = (a, b) => { const d = T.rideable(a, b) ? T.deck(a, b) : null; return d !== null && d > z + RAISED ? d - z : 0; }, own = deck(x, y); let wide = Infinity, up = own;
  if (own) return { trunk: h > own - SLAB, wide, up }; for (let k = 0; k < SIDES; k++) for (let far = .5; far <= r; far += .5) { const d = deck(x + Math.cos(k * 2 * Math.PI / SIDES) * far, y + Math.sin(k * 2 * Math.PI / SIDES) * far); if (!d) continue; const w = widest(kind, (d - SLAB) / h, (d + TRUCK) / h); if (w && (far + spare) / w < wide) { wide = (far + spare) / w; up = d; } }
  return { trunk: false, wide, up };
}

function facesOf(site, T, add) {
  for (const kit of [site.kit, site.glass, site.thin]) if (kit?.parts.length) { const g = kit.build(), a = g.attributes.position.array, ix = g.index?.array, n = ix ? ix.length : a.length / 3; for (let k = 0; k < n; k += 3) add([0, 1, 2].flatMap((q) => { const w = (ix ? ix[k + q] : k + q) * 3; return [a[w], -a[w + 2], a[w + 1]]; })); }
  for (const e of site.extra) if (e.userData.makes) { const d = passing(T); for (const make of e.userData.makes) make(d); e.add(d.finish()); }
  const M = new THREE.Matrix4(), v = new THREE.Vector3(), spot = (x, y) => `${Math.round(x * 5)},${Math.round(y * 5)}`, bushes = new Set(site.shrubs.map(([x, y]) => spot(x, y)));      // a bush is no wall
  for (const e of site.extra) { e.updateMatrixWorld?.(true); e.traverse?.((o) => { const g = o.geometry; if (!g?.attributes.position || !o.isMesh) return; const a = g.attributes.position, ix = g.index, n = ix ? ix.count : a.count; for (let c = 0; c < Math.min(o.isInstancedMesh ? o.count : 1, 4000); c++) { if (o.isInstancedMesh) { o.getMatrixAt(c, M); M.premultiply(o.matrixWorld); if (bushes.has(spot(M.elements[12], -M.elements[14]))) continue; } else M.copy(o.matrixWorld); for (let k = 0; k < n; k += 3) add([0, 1, 2].flatMap((q) => { v.fromBufferAttribute(a, ix ? ix.getX(k + q) : k + q).applyMatrix4(M); return [v.x, -v.z, v.y]; })); } }); }
}

// whether walls stand around a place, seen in 8 directions: `many` of them no further away than `reach`
const shut = (x, y, z, faces, reach = 40, many = 7) => { let n = 0; for (let k = 0; k < 8; k++) { const c = Math.cos(k * Math.PI / 4), s = Math.sin(k * Math.PI / 4); let far = 0, stop = false; for (; far < reach && !stop; far += 8) stop = faces.near(x + c * (far + 4), y + s * (far + 4), 4).some((f) => { const l = cut(f, z); return l && hit(x, y, c, s, l) < Math.min(reach, far + 8); }); if (stop) n++; } return n >= many; };
// the same at a new place, with a little room: places are rounded, and the ground may turn out a little higher or lower than the land says
const spoilt = (x, y, z, ...rest) => [[0, 0, 0], [0, 0, -.25], [0, 0, .25], [.1, 0, 0], [-.1, 0, 0], [0, .1, 0], [0, -.1, 0]].some(([a, b, c]) => placed(x + a, y + b, z + c, ...rest));
// what stands at x, y, z and reaches `high` metres up: null, or what is wrong. `list`: the faces nearby
function placed(x, y, z, high, list, faces, wide = .25, tree = false) {
  let roof = Infinity; for (const f of list) { for (const up of [.5, 1, 2]) { const l = up < high && cut(f, z + up); if (l && away(x, y, l) < wide) return ['in a wall', f.of]; } const top = above(x, y, z + Math.min(1.8, high), f); if (top < z + high || top < Infinity && f.base < z + 1) return ['under a roof', f.of]; roof = Math.min(roof, top); }
  if (roof === Infinity) return null; if (shut(x, y, z + 1.5, faces)) return ['inside', 'a landmark model'];
  return tree && shut(x, y, z + 2.5, faces, 5, 4) ? ['behind the columns', 'a landmark model'] : null;
}
// how wide a crown can be here before a bough goes further than `spare` through a wall: [metres, whose wall]
export function room([x, y, z, h, r, kind], list, spare) {
  let best = [Infinity, null]; for (const [at, wide] of CROWN[NEEDLES.has(kind & 7) ? 1 : 0]) for (const f of list) { const l = cut(f, z + h * at); if (!l || away(x, y, l) > r) continue; for (let k = 0; k < SIDES; k++) { const w = (hit(x, y, Math.cos(k * 2 * Math.PI / SIDES), Math.sin(k * 2 * Math.PI / SIDES), l) + spare) / wide; if (w < best[0]) best = [w, f.of]; } } return best;
}

// a tree x, y, foot, height, width, kind among these faces: null, or what is wrong with it
export function inside([x, y, z, h, r, kind], faces) {
  const list = faces.near(x, y, Math.max(r, 1)); if (!list.length) return null; const bad = placed(x, y, z, h * .95, list, faces, .25, true); if (bad) return { what: `trunk ${bad[0]}`, deep: 99, of: bad[1] };
  let deep = 0, of; for (const [at, wide] of CROWN[NEEDLES.has(kind & 7) ? 1 : 0]) for (const f of list) { const l = cut(f, z + h * at); if (!l || away(x, y, l) > r) continue; for (let k = 0; k < SIDES; k++) { const d = r * wide - hit(x, y, Math.cos(k * 2 * Math.PI / SIDES), Math.sin(k * 2 * Math.PI / SIDES), l); if (d > deep) { deep = d; of = f.of; } } }
  return deep > DEEP ? { what: 'boughs through a wall', deep, of } : null;
}

// The nearest place where it can stand, or null. `reach`: how far it may move, `fits`: whether it stands well at x, y, and how well (less is better)
function better(x, y, reach, step, fits) {
  let best = null; for (let d = step; d <= reach; d += step) { if (best && best.cost <= d) break; const n = Math.max(8, Math.ceil(d * 8)); for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n, p = [x + Math.cos(a) * d, y + Math.sin(a) * d], f = fits(...p); if (f && (!best || f.cost + d < best.cost)) best = { x: p[0], y: p[1], ...f, cost: f.cost + d }; } } return best;
}

export async function checkInside(city = 'vancouver', near = null, mend = false, base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base), S = man.tile, [X0, Y0] = man.grid;
  const known = new URL(`../cities/${city}/trees-inside.json`, import.meta.url), meant = existsSync(known) ? JSON.parse(readFileSync(known)).trees : [], faces = new Faces(), planted = [], out = [], close = (x, y, r = 0) => !near || Math.hypot(x - near[0], y - near[1]) < near[2] + r; let trees = 0, things = 0;
  for (const name of man.models) { const m = await import(`../cities/${city}/models/${name}.js`); const s = new Site(T); m.build(s); for (const p of s.planted) planted.push([p, name]); if (s.tiles.length) T.addLand(s.tiles); facesOf(s, T, (p) => close(p[0], p[1], 60) && faces.add(p, name)); }
  const tiles = man.tiles.filter(([i, j]) => close(X0 + (i + .5) * S, Y0 + (j + .5) * S, S));
  for (const [i, j] of tiles) {
    const d = raw(`tiles/${i}_${j}.bin`), X = X0 + i * S, Y = Y0 + j * S, zone = (p) => p[0] >= X && p[0] < X + S; let q = 0, o = 0;
    for (let p = 0; p < d.pb.length; p++) { const z0 = d.pz[p * 2] / 100 - 20, z1 = d.pz[p * 2 + 1] / 100 - 20, rings = []; for (let r = 0; r < d.pr[p]; r++) { const ring = []; for (let n = d.rn[q++]; n > 0; n--, o += 2) ring.push(new THREE.Vector2(X + d.xy[o] / 50, Y + d.xy[o + 1] / 50)); rings.push(ring); ring.forEach((a, k) => { const b = ring[(k + 1) % ring.length]; faces.add([a.x, a.y, z0, b.x, b.y, z0, b.x, b.y, z1], 'a mapped building'); faces.add([a.x, a.y, z0, b.x, b.y, z1, a.x, a.y, z1], 'a mapped building'); }); }
      const all = rings.flat(); for (const t of THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1))) faces.add(t.flatMap((k) => [all[k].x, all[k].y, z1]), 'a mapped building', z0); }
    let v0 = 0, i0 = 0; for (let m = 0; m < (d.mb?.length || 0); m += 5) { const [, nv, ni] = d.mb.subarray(m, m + 5); for (let k = 0; k < ni; k += 3) faces.add([0, 1, 2].flatMap((c) => { const w = (v0 + d.mi[i0 + k + c]) * 3; return [X + d.mv[w], Y + d.mv[w + 1], d.mv[w + 2]]; }), 'a mapped building'); v0 += nv; i0 += ni; }
  }
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  const road = (t) => { const q = raised(t, T, 0); return q.trunk ? { what: 'trunk through a raised road', deep: 96, of: 'a bridge or terrace' } : t[4] - q.wide > DEEP ? { what: 'boughs through a raised road', deep: t[4] - q.wide, of: 'a bridge or terrace' } : null; };
  const laid = (x, y, z, high) => { const h = T.land?.at(x, y); return h != null && through(z, z + high, h) ? { what: 'through steps or a deck', deep: 98, of: 'a landmark model' } : null; }, bare = (x, y) => [[0, 0], [.41, .13], [-.13, .41], [-.41, -.13], [.13, -.41], [.03, .05]].every(([a, b]) => T.land?.at(x + a, y + b) == null), look = (t, by, low) => { if (!close(t[0], t[1])) return null; trees++; const w = low !== undefined && laid(t[0], t[1], low, t[3]) || inside(t, faces) || road(t); if (w) out.push({ x: +t[0].toFixed(1), y: +t[1].toFixed(1), h: +t[3].toFixed(1), r: +t[4].toFixed(1), kind: t[5], thing: 'tree', by, ...w }); return w; }, floor = (x, y) => T.land?.at(x, y) ?? T.ground(x, y), repairs = {};
  for (const [i, j] of tiles) {
    const id = `${i}_${j}`; await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); if (got.error) throw new Error(got.error); if (!got.trees) continue; const d = got, X = X0 + i * S, Y = Y0 + j * S, stands = [], fix = { trees: [], things: [] };
    for (const [a, k] of [[d.trees, 6], [d.objs, 5]]) for (let q = 0; q < a.length; q += k) stands.push([a[q], a[q + 1], a === d.trees ? 1.6 : .7, a === d.trees ? q : -1 - q]);
    const under = (x, y) => x > X + .1 && y > Y + .1 && x < X + S - .1 && y < Y + S - .1 ? d.foot[Math.floor(y - Y) * S + Math.floor(x - X)] : 255, free = (x, y, own) => stands.every(([a, b, r, me]) => me === own || Math.abs(a - x) > r || Math.abs(b - y) > r || Math.hypot(a - x, b - y) > r);
    for (let k = 0; k < d.trees.length; k += 6) {
      const t = [...d.trees.subarray(k, k + 6)], h = T.land?.at(t[0], t[1]), low = t[2]; if (h != null) t[2] = h; const w = look(t, 'the map', low); if (!w || !mend) continue; const [x, y, z, high, r, kind] = t, sure = kind & 16;
      let to = null; if (w.deep < 90) { const wide = Math.min(room(t, faces.near(x, y, r), SPARE)[0], raised(t, T, SPARE).wide); if (wide >= Math.max(r * .55, .9)) to = { x, y, r: Math.min(r, wide) }; }
      to ||= better(x, y, w.deep < 90 || !sure ? 2.5 : 5, .5, (a, b) => { if (NO_TREE.has(under(a, b)) || !free(a, b, k) || laid(a, b, T.ground(a, b) - .3, high) || w.deep === 98 && !bare(a, b)) return null; const c = floor(a, b), list = faces.near(a, b, Math.max(r, 1)), u = [a, b, c, high, r, kind]; if (list.some((f) => above(a, b, c, f) < Infinity) || spoilt(a, b, c, high * .95, list, faces, .8)) return null; const ways = [0, .5, 1, 1.6].map((q) => raised([a, b, c - q, high, r, kind], T, SPARE)), wide = ways.some((q) => q.trunk) ? 0 : Math.min(r, ...ways.map((q) => q.wide), room(u, list, SPARE)[0]); return wide >= Math.max(r * .55, Math.min(r, .9)) ? { r: wide, cost: (r - wide) * .8 } : null; });
      if (!to && w.of === 'a bridge or terrace') { const h = raised(t, T, SPARE).up - SLAB - SPARE; if (h > Math.max(3, high * .45)) to = { x, y, r: r * h / high, h }; }      // it stays below the road
      fix.trees.push([k / 6, to && [+(to.x - X).toFixed(2), +(to.y - Y).toFixed(2), +to.r.toFixed(2), ...to.h ? [+to.h.toFixed(1)] : []]]); if (to) { const s = stands.find((q) => q[3] === k); s[0] = to.x; s[1] = to.y; }
    }
    for (let k = 0; k < d.objs.length; k += 5) {
      const [x, y, low, , kind] = d.objs.subarray(k, k + 5), z = T.land?.at(x, y) ?? low; if (FLUSH.has(kind) || d.high[k / 5] || !close(x, y)) continue; things++; const high = TALL.has(kind) ? 4 : 1.2, list = faces.near(x, y, 1), on = laid(x, y, low, high) || raised([x, y, z, high, 0, 0], T, 0).trunk && { what: 'through a raised road', of: 'a bridge or terrace' }, w = on ? [on.what, on.of] : list.length && placed(x, y, z, high, list, faces, .12); if (!w) continue;
      out.push({ x: +x.toFixed(1), y: +y.toFixed(1), thing: KINDS[kind]?.[0] || `kind ${kind}`, what: w[0], deep: 97, of: w[1], by: 'the map' }); if (!mend) continue;
      const to = better(x, y, 5, .4, (a, b) => DRIVEN.has(under(a, b)) || !free(a, b, -1 - k) || laid(a, b, T.ground(a, b) - .3, high) || on && !bare(a, b) || raised([a, b, floor(a, b), high, 0, 0], T, 0).trunk || spoilt(a, b, floor(a, b), high, faces.near(a, b, 1), faces, .35, true) ? null : { cost: 0 }); fix.things.push([k / 5, to && [+(to.x - X).toFixed(2), +(to.y - Y).toFixed(2)]]); if (to) { const s = stands.find((q) => q[3] === -1 - k); s[0] = to.x; s[1] = to.y; }
    }
    if (fix.trees.length || fix.things.length) repairs[id] = fix;
  }
  for (const [[x, y, h, r, kind, z], name] of planted) if (!meant.some((k) => Math.hypot(k.at[0] - x, k.at[1] - y) <= k.reach)) look([x, y, z ?? floor(x, y), h, r, kind], name); globalThis.fetch = real;
  return { trees, things, repairs, out: out.sort((a, b) => b.deep - a.deep) };
}

export const sayInside = (o) => `${o.thing} at ${o.x}, ${o.y}: ${o.what}, ${o.of}${o.deep < 90 ? `, ${o.deep.toFixed(1)} m` : ''}`;

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { trees, things, out, repairs } = await checkInside(process.argv[2], process.env.NEAR?.split(',').map(Number), !!process.env.MEND), by = {}; console.log(`${trees} trees and ${things} things on the street looked at, ${out.length} in a building or a raised road`);
  for (const o of out) (by[`${o.thing}, planted by ${o.by === 'the map' ? 'the map' : 'a model'}: ${o.what}, ${['a mapped building', 'a bridge or terrace'].includes(o.of) ? o.of : 'a landmark model'}`] ||= []).push(o);
  for (const [k, l] of Object.entries(by)) console.log(`${l.length} ${k}: ${l.slice(0, +process.env.SHOW || 6).map((o) => `${o.x},${o.y}${['a mapped building', 'a bridge or terrace'].includes(o.of) ? '' : ` ${o.of}`}${o.deep < 90 ? ` ${o.deep.toFixed(1)} m` : ''}`).join('  ')}`);
  if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(out)); if (process.env.MEND) writeFileSync(process.env.MEND, JSON.stringify(repairs)); process.exitCode = out.length && !process.env.MEND ? 1 : 0;
}
