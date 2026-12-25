// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Closes the side walls of the described buildings of old streets (docs/OLD-STREETS.md). Where two houses touch, `e` gives a wall one
// height above which it shows, because the neighbour hides the rest. But a neighbour rarely covers all of a wall: it stands a step further
// back, or it is lower at one end, and there one looked past the last strip into an empty house. This goes along every such wall, compares
// it with the outlines and roofs of all described buildings, and writes the strips that nobody covers into `bare`: [wall, from, to, foot, gap], in
// metres along the wall, and the height at which the strip begins if something lower stands before it, or null. `gap` only where the neighbour is too thin at
// the end of a strip to hide the piece that oldfront.js turns out there: how far out it hides one, 0 for not at all. Run it again after any change to o, z, e or low.
// usage: node tools/side-walls.mjs [city] [--write]        without --write it only says where the file and the outlines disagree
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { isDeepStrictEqual } from 'node:util'; import { BEHIND, REACH } from '../src/world/oldfront.js';

const STEP = .1, OUT = [.06, .3], LEAST = .1, OVER = .15;      // m along the wall between two looks; how far before it the neighbour may begin; the narrowest strip; how much lower than the neighbour's roof the drawn part may begin
const inside = (l, x, y) => { let odd = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) odd = !odd; return odd; };

// everything that stands there: [outline, roof, box], the lower parts of a building by themselves
const parts = (all) => all.flatMap((b) => [[b.o, b.z[2]], ...(b.low || []).map(([o, z]) => [o, z])].map(([o, top]) => ({ b, o, top, box: [0, 1].flatMap((k) => [Math.min(...o.map((p) => p[k])) - .5, Math.max(...o.map((p) => p[k])) + .5]) })));

// the strips of one building that are missing, as they belong into `bare`
export function bare(b, stands) {
  const out = [], [lo, , roof] = b.z, near = stands.filter((s) => s.b !== b || s.o !== b.o);
  b.e.forEach((e, i) => {
    if (typeof e !== 'number') return; const p = b.o[i], q = b.o[(i + 1) % b.o.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], top = Math.min(e, roof), n = Math.max(1, Math.round(L / STEP)), foot = [];
    for (let k = 0; k < n; k++) { const u = (k + .5) * L / n; let z = -Infinity; for (const d of OUT) { const x = p[0] + t[0] * u + t[1] * d, y = p[1] + t[1] * u - t[0] * d; for (const s of near) if (s.top > z && x > s.box[0] && x < s.box[1] && y > s.box[2] && y < s.box[3] && inside(s.o, x, y)) z = s.top; } foot.push(z > top - OVER ? null : z === -Infinity ? lo : z); }
    // how far before the wall the neighbour still hides something behind its corner
    const hides = (at) => { const u = Math.min(L, Math.max(0, at)); let far = 0; for (let d = .05; d < REACH + .01; d += .05) { const x = p[0] + t[0] * u + t[1] * d, y = p[1] + t[1] * u - t[0] * d; if (near.some((s) => s.top > top - OVER && inside(s.o, x, y))) far = d; } return +far.toFixed(2); };
    for (let k = 0; k < n;) { let j = k + 1; while (j < n && foot[j] === foot[k]) j++; const [u, v] = [k * L / n, j * L / n]; if (foot[k] !== null && v - u > LEAST) { const z = foot[k] === lo ? undefined : +(foot[k] - OVER).toFixed(2), gap = Math.min(...[[u, -1, k - 1], [v, 1, j]].map(([at, way, m]) => foot[m] === null ? hides(at + way * BEHIND) : REACH)); out.push([i, +u.toFixed(2), +v.toFixed(2), ...(gap < REACH ? [z ?? null, gap] : z === undefined ? [] : [z])]); } k = j; }
  });
  return out;
}

export function streets(city = 'vancouver') {
  const dir = new URL(`../cities/${city}/models/`, import.meta.url), files = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => ({ f: new URL(f, dir), name: f.slice(0, -5), data: JSON.parse(readFileSync(new URL(f, dir))) })).filter((o) => Array.isArray(o.data.buildings) && o.data.buildings.some((b) => b.o && b.e && b.z));
  const all = files.flatMap((o) => o.data.buildings).filter((b) => b.o && b.z && b.e), stands = parts(all); return { files, stands };
}
// where the strips in the files are not those that the outlines ask for
export function wrong(city = 'vancouver') {
  const { files, stands } = streets(city), out = []; for (const { name, data } of files) for (const b of data.buildings) if (b.o && b.z && b.e) { const l = bare(b, stands); if (JSON.stringify(l) !== JSON.stringify(b.bare || [])) out.push({ name, b, l }); } return { out, files };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { out, files } = wrong(process.argv.slice(2).find((a) => a[0] !== '-')); let n = 0; for (const { name, b, l } of out) for (const [i, u, v, z] of l) { n++; const p = b.o[i], q = b.o[(i + 1) % b.o.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = (u + v) / 2 / L; console.log(`${name} ${b.i || ''} wall ${i}, ${(v - u).toFixed(1)} of ${L.toFixed(1)} m, ${(Math.min(b.e[i], b.z[2]) - (z ?? b.z[1])).toFixed(1)} m high, at ${(p[0] + (q[0] - p[0]) * m).toFixed(1)}, ${(p[1] + (q[1] - p[1]) * m).toFixed(1)}`); }
  console.log(`${n} strips in ${out.length} buildings are not in the files`);
  // the files keep their layout: a strip list goes right behind the list `e` of its building, which is the only list with that name
  if (process.argv.includes('--write')) for (const o of files) {
    const now = out.filter((w) => w.name === o.name); if (!now.length) continue; let k = 0; const built = o.data.buildings.filter((b) => b.e), text = readFileSync(o.f, 'utf8').replace(/,\s*"bare":\s*\[\[[^"{}]*\]\]/g, '').replace(/"e":(\s*)\[[^\]]*\]/g, (m, gap) => { const b = built[k++], l = now.find((w) => w.b === b)?.l ?? b.bare; return l?.length ? `${m},${gap}"bare":${gap}${JSON.stringify(l)}` : m; });
    for (const { b, l } of now) if (l.length) b.bare = l; else delete b.bare; if (!isDeepStrictEqual(JSON.parse(text), o.data)) throw new Error(`${o.name}: the strips would land in the wrong place`); writeFileSync(o.f, text);
  }
}
