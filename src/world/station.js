// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Parts of railway stations that hand-made models share: platforms, benches, glass houses, moving stairs, and stairs that
// go down from the street to a station below it.
import * as THREE from 'three';
import { FINISH } from './site.js';

export const M = {
  concrete: { c: '#a8a6a0', r: .92, finish: FINISH.concrete }, light: { c: '#c9c8c3', r: .9 }, floor: { c: '#8f8d88', r: .85, finish: FINISH.slabs }, yellow: { c: '#d9b43a', r: .8 }, steel: { c: '#d3d7d8', r: .4, m: .35 }, dark: { c: '#23292d', r: .5, m: .3 }, roof: { c: '#b9bdbd', r: .55, m: .2, finish: FINISH.ribs }, under: { c: '#d8d9d6', r: .7 }, glass: { c: '#9fc0c4' }, wood: { c: '#8a6a48', r: .7, finish: FINISH.slats }, glow: { c: '#fff1d6', r: .3, glow: .55 }, blue: { c: '#2b5f8a', r: .45 }, black: { c: '#0c0e10', r: 1 },
  tile: { c: '#cfd3d1', r: .45, finish: FINISH.tiles }, sign: { c: '#1f7ea8', r: .4, glow: .12 }, clear: { c: '#a9c4c8' },
};
const { blue, clear, concrete, dark, floor, glass, glow, light, roof, sign, steel, tile, under, wood, yellow } = M;

export const mix = (a, b, t) => a + (b - a) * t;
// a station has its own frame: s along the platform, t to the left of it, z up
export const frame = ([x, y], [x0, y0, x1, y1]) => { const a = Math.atan2(y1 - y0, x1 - x0), c = Math.cos(a), n = Math.sin(a), f = (s, t, z) => [x + c * s - n * t, y + n * s + c * t, z]; f.a = a; return f; };
// a frame made of another one often lacks its direction, so it is asked for it
const turned = (f) => { if (f.a !== undefined) return f.a; const [x, y] = f(0, 0, 0), [u, v] = f(1, 0, 0); return Math.atan2(v - y, u - x); };
export const box = (s, f, S0, S1, t0, t1, z0, z1, m) => { const [x, y] = f((S0 + S1) / 2, (t0 + t1) / 2, 0); s.box(x, y, z0, S1 - S0, t1 - t0, z1 - z0, m, turned(f)); };
export const ring = (f, S0, S1, t0, t1) => [f(S0, t0, 0), f(S1, t0, 0), f(S1, t1, 0), f(S0, t1, 0)].map(([x, y]) => [x, y]);
// a skin along the platform: the same outline [t, z] at every cut
export function skin(s, f, cuts, line, m, target) { for (let i = 0; i < cuts.length - 1; i++) for (let k = 0; k < line.length - 1; k++) s.panel(f(cuts[i], ...line[k]), f(cuts[i + 1], ...line[k]), f(cuts[i + 1], ...line[k + 1]), f(cuts[i], ...line[k + 1]), m, target); }
export const every = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };
export function platform(s, f, S0, S1, t0, t1, z) {
  s.prism(ring(f, S0, S1, t0, t1), z - .5, z, light, { top: floor }); s.floor(ring(f, S0, S1, t0, t1), z); for (const t of [t0, t1]) if (Math.abs(t) < 12) { const e = Math.sign((t0 + t1) / 2 - t) || (t === t0 ? 1 : -1); box(s, f, S0, S1, Math.min(t + e * .06, t + e * .5), Math.max(t + e * .06, t + e * .5), z, z + .012, yellow); }
}
export function bench(s, f, S, t, z) { box(s, f, S - 1.2, S + 1.2, t - .24, t + .24, z + .4, z + .47, wood); for (const d of [-.95, .95]) box(s, f, S + d - .04, S + d + .04, t - .2, t + .2, z, z + .4, dark); }
// walls of glass between slim posts, on all sides of a box
export function house(s, f, S0, S1, t0, t1, z0, z1, { open = [] } = {}) {
  const c = [[S0, t0], [S1, t0], [S1, t1], [S0, t1]]; c.forEach((a, i) => { if (open.includes(i)) return; const b = c[(i + 1) % 4]; s.curtain(f(...a, z0), f(...b, z0), f(...a, z1), f(...b, z1), { bay: 2.4, row: 2.6, glass, frame: steel }); s.solid([f(...a, 0), f(...b, 0)], z1, false); });
  box(s, f, S0 + .3, S1 - .3, t0 + .3, t1 - .3, z0, z0 + .06, floor); box(s, f, S0 + 1, S1 - 1, (t0 + t1) / 2 - .15, (t0 + t1) / 2 + .15, z1 - .3, z1 - .2, glow);
}
// moving stairs: a sloping box with a handrail on either side
export function flight(s, f, S0, z0, S1, z1, t, w = 1.5) {
  s.panel(f(S0, t - w / 2, z0), f(S1, t - w / 2, z1), f(S1, t + w / 2, z1), f(S0, t + w / 2, z0), dark); s.panel(f(S0, t + w / 2, z0 - .5), f(S1, t + w / 2, z1 - .7), f(S1, t - w / 2, z1 - .7), f(S0, t - w / 2, z0 - .5), steel);
  for (const e of [-1, 1]) { s.panel(f(S0, t + e * w / 2, z0 - .5), f(S1, t + e * w / 2, z1 - .7), f(S1, t + e * w / 2, z1 + .9), f(S0, t + e * w / 2, z0 + .9), steel); s.rod(f(S0, t + e * w / 2, z0 + .95), f(S1, t + e * w / 2, z1 + .95), .05, dark, 5); }
}
export const ground = (s, f, S, t) => { const [x, y] = f(S, t, 0); return s.terrain.ground(x, y) + .15; };


// --- from the street down to a station below it ------------------------------------------------------------------------
// The way down starts at S0, level with the street, and ends before a lit doorway in the wall at S1. The street is cut open
// between t0 and t1, so walk down and look. `drop` is how deep it goes; moving stairs run at the places in `lanes`.
export function well(s, f, { S0, S1, t0, t1, drop = 5.5, lanes = [], lip = .95 }) {
  const top = Math.min(ground(s, f, S0, t0), ground(s, f, S0, t1)), z = top - drop, foot = Math.min(S1 - 1.6, S0 + drop * 1.95), W = .22;
  s.steps(f(foot, t0, z), f(foot, t1, z), f(S0, t0, null), f(S0, t1, null), floor, { rise: .17 }); s.ground([f(foot, t0, z), f(S1, t0, z), f(S1, t1, z), f(foot, t1, z)], floor);
  for (const [a, b] of [[t0 - W, t0], [t1, t1 + W]]) for (const [A, B] of [[S0, (S0 + S1) / 2], [(S0 + S1) / 2, S1 + W]]) box(s, f, A, B, a, b, z - .3, Math.max(ground(s, f, A, a), ground(s, f, B, a)) + lip, tile);
  box(s, f, S1, S1 + W, t0, t1, z - .3, ground(s, f, S1, (t0 + t1) / 2) + lip, tile); door(s, f, S1, t0 + .5, t1 - .5, z); for (const t of lanes) flight(s, f, foot, z + .1, S0 + .3, top + .1, t, 1.15);
  for (let i = 1; i < lanes.length; i++) { const a = lanes[i - 1] + .575, b = lanes[i] - .575, e = S0 + .3; if (b - a > .4) continue;        // a narrow gap between two of them has a cover and closed ends
    s.panel(f(foot, a, z + 1), f(e, a, top + 1), f(e, b, top + 1), f(foot, b, z + 1), steel); for (const [S, h] of [[foot, z], [e, top]]) s.panel(f(S, a, h - .6), f(S, b, h - .6), f(S, b, h + 1), f(S, a, h + 1), steel); }
  s.rod(f(foot, t0 + .1, z + .95), f(S0, t0 + .1, top + .95), .03, steel, 5); s.rod(f(foot, t1 - .1, z + .95), f(S0, t1 - .1, top + .95), .03, steel, 5); return z;
}
// a wide lit doorway in a wall that faces the way we came from, with closed glass doors: the station behind it isn't built
export function door(s, f, S, t0, t1, z, h = 2.7) {
  box(s, f, S - .05, S, t0, t1, z, z + h, dark); box(s, f, S - .12, S, t0 - .15, t1 + .15, z + h, z + h + .5, sign); box(s, f, S - .16, S, t0, t1, z + h + .56, z + h + .66, glow);
  const n = Math.max(2, Math.round((t1 - t0) / 1.1)), w = (t1 - t0) / n; for (let i = 0; i < n; i++) box(s, f, S - .08, S - .05, t0 + i * w + .07, t0 + (i + 1) * w - .07, z + .12, z + h - .1, { c: '#8f8a78', r: .15, glow: .35 });
}
// The glass shelter over it: closed on three sides, open at S0. `z` is the roof at its four corners: S0 t0, S1 t0, S1 t1, S0 t1.
export function shelter(s, f, { S0, S1, t0, t1, z, over = 1.6, lip = .95, cover = roof, band = sign, bay = 2.4 }) {
  const at = (S, t) => { const u = (S - S0) / (S1 - S0), v = (t - t0) / (t1 - t0); return mix(mix(z[0], z[1], u), mix(z[3], z[2], u), v); }, low = (S, t) => ground(s, f, S, t) + lip, e = .12, side = [[[S1, t0 - e], [S1 + e, t1 + e]], [[S0, t0 - e], [S1 + e, t0 - e]], [[S1 + e, t1 + e], [S0, t1 + e]]];
  side[0] = [[S1 + e, t0 - e], [S1 + e, t1 + e]]; for (const [a, b] of side) { s.curtain(f(...a, low(...a)), f(...b, low(...b)), f(...a, at(...a) - .3), f(...b, at(...b) - .3), { bay, row: 9, glass: clear, frame: steel }); s.solid([f(...a, 0), f(...b, 0)], Math.min(at(...a), at(...b)), false); }
  const A = S0 - over, c = [[A, t0 - .35], [S1 + .35, t0 - .35], [S1 + .35, t1 + .35], [A, t1 + .35]].map((q) => f(...q, at(...q))); if (cover === clear) { s.panel(c[0], c[1], c[2], c[3], clear, s.glass); for (const S of every(A + .1, S1 + .2, bay)) s.rod(f(S, t0 - .3, at(S, t0) - .12), f(S, t1 + .3, at(S, t1) - .12), .09, steel, 4); for (const t of [t0 - .25, t1 + .25]) s.rod(f(A, t, at(A, t) - .1), f(S1 + .3, t, at(S1, t) - .1), .1, steel, 4); } else s.slab(c, .22, { top: cover, edge: steel, under });
  for (const t of [t0 - .12, t1 + .12]) box(s, f, S0 - .3, S0 + .12, t - .17, t + .17, ground(s, f, S0, t) - .3, at(S0, t) - .2, light);
  const g = Math.max(ground(s, f, S0, t0), ground(s, f, S0, t1)), h = Math.min(g + 2.75, at(S0, t0) - 1.1, at(S0, t1) - 1.1); box(s, f, S0 - .12, S0 + .04, t0, t1, h, h + .6, band); box(s, f, S0 + 1, S1 - 1, (t0 + t1) / 2 - .06, (t0 + t1) / 2 + .06, Math.min(...z) - .5, Math.min(...z) - .42, glow);
  const [x, y] = f(S0 - 1, (t0 + t1) / 2, 0); s.lamp?.(x, y, ground(s, f, S0 - 1, (t0 + t1) / 2), 3.4, { reach: 13 });
}

// Sets copies of one geometry from the kit into the model itself, turned and in their own colour. Unlike `instances` this costs
// no draw call, so it suits things that stand still. list: { x, y, z, a = turn, s = [stretch along, up, across], tone }
export function stamp(s, geo, list) {
  const at = new THREE.Matrix4(), tint = new THREE.Color(); for (const { x, y, z, a = 0, s: k = [1, 1, 1], tone = '#fff' } of list) {
    const g = geo.clone(), c = g.attributes.color, m = g.attributes.kit; tint.set(tone); for (let i = 0; i < c.count; i++) if (m.getW(i) === 1) { c.setXYZ(i, c.getX(i) * tint.r, c.getY(i) * tint.g, c.getZ(i) * tint.b); m.setW(i, 0); }
    g.applyMatrix4(at.makeRotationY(a).scale(new THREE.Vector3(...k)).setPosition(x, z, -y)); s.kit.parts.push(g);
  } return s;
}

// Repeated pieces that `draw` adds are drawn only within `reach` metres of [x, y]: farther away they are two pixels high at
// most, and each kind would still cost phones a draw call.
export function nearby(s, [x, y], reach, draw) {
  const n = s.extra.length; draw(); const l = s.extra.slice(n).filter((o) => o.isInstancedMesh); s.moving.push((dt, w) => { const on = Math.hypot(w.x - x, w.y - y) < reach; for (const o of l) o.visible = on; });
}
