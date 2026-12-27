// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Finds missing walls in the hand-made models: places where somebody on foot or in the seaplane looks into the inside of a
// building, because the piece that should close the building there is missing. Of a closed building one ever only sees one
// side of each surface. Where both sides show, there is an opening. Thin sheets that are meant to be seen
// from both sides count too, so a few models have a documented allowance in cities/<city>/open-backs.json, with the reason.
// usage: node tools/check-walls.mjs [city] [model...]        SHOW=20 lists more places
import * as THREE from 'three'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Patches } from '../src/city/patches.js'; import { Site } from '../src/world/site.js'; import { passing } from '../src/world/later.js';

const LEAST = .35, SPREAD = 3, CELL = 2, key = (i, j) => (i + 4096) * 8192 + j + 4096;        // m2 of the smallest piece, m between looks at a large one, m of the search grid
const EYES = [...[10, 26, 60].flatMap((far) => Array.from({ length: 8 }, (_, k) => [k * Math.PI / 4 + far, far, 1.7])), ...Array.from({ length: 4 }, (_, k) => [k * Math.PI / 2 + .6, 60, 45])];      // direction, how far away, height above the ground

// triangles by place, for a line of sight
class Mesh {
  constructor(x, y) { this.x = x; this.y = y; this.cells = new Map(); this.t = []; }
  add(p) { const n = this.t.length, at = (v, o) => Math.floor((v - o) / CELL); this.t.push(...p); for (let i = at(Math.min(p[0], p[3], p[6]), this.x), i1 = at(Math.max(p[0], p[3], p[6]), this.x); i <= i1; i++) for (let j = at(Math.min(p[1], p[4], p[7]), this.y), j1 = at(Math.max(p[1], p[4], p[7]), this.y); j <= j1; j++) { const k = key(i, j), l = this.cells.get(k); if (l) l.push(n); else this.cells.set(k, [n]); } }
  // does anything stand between o and the point `far` metres away in direction d?
  blocked(o, d, far) {
    const ox = o[0] - this.x, oy = o[1] - this.y; let i = Math.floor(ox / CELL), j = Math.floor(oy / CELL); const si = d[0] > 0 ? 1 : -1, sj = d[1] > 0 ? 1 : -1, di = Math.abs(CELL / d[0]), dj = Math.abs(CELL / d[1]);
    let ti = d[0] ? ((i + (si > 0)) * CELL - ox) / d[0] : Infinity, tj = d[1] ? ((j + (sj > 0)) * CELL - oy) / d[1] : Infinity;
    for (let t = 0; t <= far;) { const l = this.cells.get(key(i, j)); if (l) for (const n of l) if (this.hit(n, o, d) < far) return true; if (ti < tj) { t = ti; ti += di; i += si; } else { t = tj; tj += dj; j += sj; } }
    return false;
  }
  hit(n, o, d) {
    const t = this.t, a = t[n + 3] - t[n], b = t[n + 4] - t[n + 1], c = t[n + 5] - t[n + 2], e = t[n + 6] - t[n], f = t[n + 7] - t[n + 1], g = t[n + 8] - t[n + 2], px = d[1] * g - d[2] * f, py = d[2] * e - d[0] * g, pz = d[0] * f - d[1] * e, det = a * px + b * py + c * pz; if (Math.abs(det) < 1e-9) return Infinity;
    const x = o[0] - t[n], y = o[1] - t[n + 1], z = o[2] - t[n + 2], u = (x * px + y * py + z * pz) / det; if (u < -.001 || u > 1.001) return Infinity;
    const qx = y * c - z * b, qy = z * a - x * c, qz = x * b - y * a, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < -.001 || u + v > 1.001) return Infinity; const h = (e * qx + f * qy + g * qz) / det; return h > .015 ? h : Infinity;
  }
}

export async function checkWalls(city = 'vancouver', only = []) {
  const root = new URL('../', import.meta.url), data = new URL(`public/data/${city}/`, root), b = gunzipSync(readFileSync(new URL('terrain.bin', data))), man = JSON.parse(readFileSync(new URL('city.json', data))), T = landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, data), out = [];
  const names = [...new Set([...man.models || [], ...existsSync(new URL(`cities/${city}/landmarks.json`, root)) ? JSON.parse(readFileSync(new URL(`cities/${city}/landmarks.json`, root)))._models?.files || [] : []])];      // also models that the packed city data doesn't know yet
  const list = await Promise.all(names.map(async (name) => ({ name, m: await import(new URL(`cities/${city}/models/${name}.js`, root).href) })));
  const tris = (l) => { const s = new Site(T), own = []; l.m.build(s); for (const [a, b, c, under] of s.tiles) land.add(a, b, c, under !== null); for (const [kit, glass] of [[s.kit, false], [s.glass, true], [s.thin, true]]) if (kit.parts.length) { const g = kit.build(), a = g.attributes.position.array, ix = g.index?.array, n = ix ? ix.length : a.length / 3; for (let k = 0; k < n; k += 3) { const p = []; for (let q = 0; q < 3; q++) { const w = (ix ? ix[k + q] : k + q) * 3; p.push(a[w], -a[w + 2], a[w + 1]); } own.push([p, glass]); } }
    for (const e of s.extra) if (e.userData.makes) { const d = passing(T); for (const make of e.userData.makes) make(d); e.add(d.finish()); }      // small parts that load when somebody comes near: they close an opening, but aren't looked at themselves
    for (const e of s.extra) { e.updateMatrixWorld?.(true); e.traverse?.((o) => { const g = o.geometry; if (!g?.attributes.position || !o.isMesh) return; const a = g.attributes.position, ix = g.index, n = ix ? ix.count : a.count, M = new THREE.Matrix4(), v = new THREE.Vector3(); for (let c = 0; c < Math.min(o.isInstancedMesh ? o.count : 1, 4000); c++) { if (o.isInstancedMesh) { o.getMatrixAt(c, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld); for (let k = 0; k < n; k += 3) { const p = []; for (let q = 0; q < 3; q++) { v.fromBufferAttribute(a, ix ? ix.getX(k + q) : k + q).applyMatrix4(M); p.push(v.x, -v.z, v.y); } own.push([p, true]); } } }); }
    return own; };
  const land = new Patches(); const near = (a, b) => a.at && b.at && Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y) < a.at.radius + b.at.radius + 30, made = new Map(), of = (l) => made.get(l) || (made.set(l, tris(l)), made.get(l));
  for (const l of list) {
    if (!l.m.at || only.length && !only.includes(l.name)) continue; const own = of(l), all = new Mesh(l.m.at.x, l.m.at.y), spots = new Map(), sky = new Map(), street = (x, y) => (land.at(x, y) ?? Math.max(T.ground(x, y), 0)) + 1.7, hill = (o, d, L) => { for (let r = 1; r < L - 1; r += 1.5) if (o[2] + d[2] * r / L < T.ground(o[0] + d[0] * r / L, o[1] + d[1] * r / L) + .1) return true; return false; }, free = (x, y, z) => { const k = `${x},${y},${Math.round(z)}`; if (!sky.has(k)) sky.set(k, !all.blocked([x, y, z], [.001, .001, 1], 300)); return sky.get(k); };
    for (const o of list) if (o === l || near(l.m, o.m)) for (const [p] of of(o)) all.add(p);
    // from where, if from anywhere, one sees the side of a surface at o that faces along n
    const look = (o, n) => {
      const q = o.map((v, k) => v + n[k] * .02); for (const [dir, far, up] of EYES) {
        const x = Math.round((q[0] + Math.cos(dir) * far) / 3) * 3 + .1, y = Math.round((q[1] + Math.sin(dir) * far) / 3) * 3 + .1, high = up > 9, z = high ? q[2] + up : street(x, y), d = [x - q[0], y - q[1], z - q[2]], L = Math.hypot(...d);
        if ((d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / L < .12 || !free(x, y, high ? z : street(x, y)) || all.blocked(q, d.map((v) => v / L), L) || hill(q, d, L)) continue; return [x, y, z];
      }
      return null;
    };
    for (const [p, glass] of own) {
      if (glass) continue; const a = [p[3] - p[0], p[4] - p[1], p[5] - p[2]], c = [p[6] - p[0], p[7] - p[1], p[8] - p[2]], n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], len = Math.hypot(...n), area = len / 2; if (area < LEAST || Math.abs(n[2]) > len * .6) continue;      // upright surfaces only: a deck may well be one sheet
      const m = Math.min(12, Math.max(1, Math.ceil(Math.sqrt(area) / SPREAD))); for (let u = 0; u < m; u++) for (let v = 0; v < m - u; v++) {
        const s = (u + 1 / 3) / m, t = (v + 1 / 3) / m, o = [0, 1, 2].map((k) => p[k] + a[k] * s + c[k] * t); if (o[2] < T.ground(o[0], o[1]) + .3) continue; const eye = look(o, n.map((q) => -q / len));
        if (eye && look(o, n.map((q) => q / len))) { const id = o.map((q) => Math.round(q / 6)).join(), w = spots.get(id) || { area: 0, at: o, n: n.map((q) => q / len), eye }; w.area += area / (m * (m + 1) / 2); spots.set(id, w); }
      }
    }
    out.push({ name: l.name, area: [...spots.values()].reduce((q, w) => q + w.area, 0), spots: [...spots.values()].sort((x, y) => y.area - x.area) });
  }
  const file = new URL(`cities/${city}/open-backs.json`, root), known = existsSync(file) ? JSON.parse(readFileSync(file)).models : {}; for (const r of out) r.may = known[r.name]?.area ?? 0;
  return out.sort((x, y) => y.area - x.area);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) for (const r of await checkWalls(process.argv[2], process.argv.slice(3))) if (r.area > 0) { if (r.area > r.may) process.exitCode = 1; console.log(`${r.name}: ${r.area.toFixed(1)} m2, ${r.area > r.may ? 'MORE than' : 'at most'} ${r.may}`); for (const w of r.spots.slice(0, +process.env.SHOW || 5)) console.log(`   ${w.at.map((q) => q.toFixed(1)).join(', ')}   ${w.area.toFixed(1)} m2, faces ${w.n.map((q) => q.toFixed(1)).join(' ')}, seen from ${w.eye.map((q) => q.toFixed(1)).join(', ')}`); }
