// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The routes in cities/<city>/inspect.json as points to stop at, for the tools that look at the city along the way.
// A route follows the footpaths ("on": "walk") or the streets ("on": "road") between its `via` points, or goes straight ("on": "line").
// Every seawall section in the city's data is a route too, so a new one is inspected without being listed here.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Line, Network } from '../src/life/network.js';

export function readRoutes(city = 'vancouver', only = null) {
  const base = new URL(`../public/data/${city}/`, import.meta.url), b = gunzipSync(readFileSync(new URL('network.bin', base))), net = new Network(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))), man = JSON.parse(readFileSync(new URL('city.json', base)));
  const { routes } = JSON.parse(readFileSync(new URL(`../cities/${city}/inspect.json`, import.meta.url))), all = [...routes, ...(man.quays || []).map((q) => ({ name: 'quay ' + q.name, on: 'line', via: q.line }))];
  const wanted = all.filter((r) => !only || only.some((o) => r.name.toLowerCase().includes(o.toLowerCase())));
  return wanted.map((r) => { const line = new Line(r.on === 'line' ? r.via.flat() : r.via.slice(1).flatMap((to, i) => follow(net, r.on, r.via[i], to))); return { ...r, line, metres: line.L }; });
}

// the part of a network that hangs together, without the loose ends
function main(out) {
  let best = new Set(); const seen = new Set(), back = out.map(() => []); out.forEach((l) => l.forEach((e) => { back[e.b].push(e.a); back[e.a].push(e.b); }));
  for (let i = 0; i < out.length; i++) { if (seen.has(i)) continue; const part = new Set([i]), todo = [i]; seen.add(i); while (todo.length) for (const m of back[todo.pop()]) if (!seen.has(m)) { seen.add(m); part.add(m); todo.push(m); } if (part.size > best.size) best = part; } return { out, main: best };
}

// the shortest way between two points over the network
const graphs = new WeakMap();
function follow(net, on, from, to) {
  const walk = on === 'walk', made = graphs.get(net) || graphs.set(net, {}).get(net), g = made[on] ||= { at: walk ? net.wnodes : net.nodes, ...main(walk ? net.wout : net.out) };
  const nearest = ([x, y]) => { let best = 0, d = 1e9; for (let i = 0; i < g.out.length; i++) if (g.main.has(i)) { const e = Math.hypot(g.at[i * 2] - x, g.at[i * 2 + 1] - y); if (e < d) { d = e; best = i; } } return best; }, a = nearest(from), z = nearest(to);
  const cost = new Map([[a, 0]]), came = new Map(), open = new Set([a]);
  while (open.size) {
    let n = null; for (const k of open) if (n === null || cost.get(k) < cost.get(n)) n = k; if (n === z) break; open.delete(n);
    for (const e of g.out[n]) { const m = e.a === n ? e.b : e.a, c = cost.get(n) + e.line.L; if (c < (cost.get(m) ?? 1e9)) { cost.set(m, c); came.set(m, [n, e]); open.add(m); } }
  }
  if (!came.has(z) && a !== z) throw new Error(`no way from ${from} to ${to} over the ${on} network`);
  const parts = []; for (let n = z; n !== a;) { const [m, e] = came.get(n), p = []; for (let i = 0; i < e.line.p.length; i += 2) p.push([e.line.p[i], e.line.p[i + 1]]); if (e.a === n) p.reverse(); parts.unshift(p); n = m; } return parts.flat(2);
}

// a stop every so many metres, facing the way
export function stops(route, every) { const out = [], q = {}; for (let s = 0; s < route.line.L; s += every) { route.line.at(s, 0, q); const a = {}; route.line.at(Math.min(route.line.L, s + 6), 0, a); const d = Math.hypot(a.x - q.x, a.y - q.y); out.push({ x: q.x, y: q.y, a: d > 1 ? Math.atan2(a.y - q.y, a.x - q.x) : q.a, s: Math.round(s) }); } return out; }
