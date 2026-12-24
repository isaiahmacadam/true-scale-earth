// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A small made-up place to fly in: a bay 4 km wide with land in the south, a tower and a row of houses on it, a park with trees,
// and a high bridge across the bay.
import { Skyline } from '../src/world/skyline.js'; import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { float } from '../src/play/flight.js';

export const E = [-2000, -2000, 2000, 2000], W = 2000, SHORE = -600, SPEC = VEHICLES.seaplane, KEYS = { go: 0, turn: 0, sharp: 0, fast: false, hop: false, pitch: 0 }, maps = { meta: { w: W, h: W }, roof: new Uint8Array(W * W), tree: new Uint8Array(W * W) };
export const block = (x0, y0, x1, y1, h) => { for (let j = (y0 - E[1]) / 2; j < (y1 - E[1]) / 2; j++) maps.roof.fill(h, j * W + (x0 - E[0]) / 2, j * W + (x1 - E[0]) / 2); }; block(-20, -900, 20, -860, 150); block(-400, -1300, 400, -1200, 30);
for (let j = 300; j < 340; j++) for (let i = 200; i < 300; i += 3) maps.tree[j * W + i] = 14 << 2;      // trees 14 m high
export const bridge = (x, y) => (x > 700 && x < 724 && y > SHORE ? 40 : null), dock = (x, y) => x > -10 && x < 10 && y > SHORE && y < SHORE + 40;
export const terrain = { ground: (x, y) => (y < SHORE ? 5 : -10), deck: bridge, surface: (x, y, z) => (dock(x, y) && z > .4 ? 1.2 : y < SHORE ? 5 : -10) };
export const plane = (x = 0, y = 0, a = 0, z) => { const r = new Rider({ man: { seaLevel: 0, extent: E }, wallsNear: () => [], near: () => [] }, terrain); r.sky = new Skyline(terrain, maps, { seaLevel: 0, extent: E }); r.berth = { x: 22, y: SHORE + 20, a: Math.PI / 2, gate: [8, SHORE + 20], name: 'Dock' }; r.spec = SPEC; float(r, x, y, a); if (z) { Object.assign(r.fl, { up: true, hold: z }); r.z = z; r.v = SPEC.cruise; }; return r; };
export const fly = (r, s, keys = {}, each) => { for (let t = 0; t < s; t += 1 / 60) { r.update(1 / 60, { ...KEYS, ...(typeof keys === 'function' ? keys(t) : keys) }); if (each?.(t)) return t; if (r.lost) { r.back = (r.back || 0) + 1; float(r, r.lost.x, r.lost.y, r.lost.a); } } return s; };
// touching something at a chosen speed: v m/s, sink m/s down, bank and nose in degrees
export const touching = ({ v = 46, sink = 1, bank = 0, nose = 0, x = -1500, y = 800, a = 0, z = 1.2 }) => { const r = plane(x, y, a, z); r.v = v; r.pitch = nose / 57.3; r.lean = bank / 57.3; Object.assign(r.fl, { vz: -sink, hold: null, ask: Math.asin(Math.max(-1, -sink / v)), bank: r.lean }); return r; };
export const mode = (r) => (r.fl.body ? 'thrown' : r.fl.up ? 'air' : r.fl.ground ? 'ground' : 'water');
