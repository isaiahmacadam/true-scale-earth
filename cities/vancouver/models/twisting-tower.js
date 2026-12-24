// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The twisting hotel tower, 1151 West Georgia Street (2016, Arthur Erickson's last tower): three curved fronts of blue glass that turn
// about 45 degrees from the street to the top, with a column of round balconies on each of the three corners.
// Outline and turn: OpenStreetMap (eleven slices, 3.77 degrees every 15 m; checked against the 2016 federal laser scan, which agrees
// within 2 degrees from 95 m up). Measured in the scan: the main roof (214.2 m above sea level), the glass rim (218 m; published height
// 187.8 m), the sloping roof of the low wing. Seen on an open photo of June 2026: colours, pale upright lines beside the balconies, no
// roof sign. Estimated: number of storeys drawn (56 above the base), panes, the base at street level, night lighting.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, ccw, frame, pick, walls } from '../../../src/world/front.js';
import { tub } from '../../../src/world/groundfloor.js';
import { canopy, room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const C = [-218.75, 241.3], LOW = 40.2, TOP = 214.2, N = 56, H = (TOP - LOW) / N, turn = (z) => (33 - (z - 60.9) / 15 * 3.77) * Math.PI / 180;
// how far the outline lies from the middle, for every degree from a corner: the round balconies up to 15 degrees, then the curved front
const OUT = [[-15, 15.75], [-10, 16.6], [-5, 17.5], [0, 17.85], [5, 17.5], [10, 16.6], [15, 15.75]], SIDE = [[15, 15.75], [19, 15.45], [23, 15.05], [27.5, 14.65], [32.5, 14.3], [38, 13.98], [44, 13.72], [50, 13.58], [56, 13.54], [60, 13.54]].flatMap(([a, r], i, l) => i < 9 ? [[a, r]] : [[a, r], ...l.slice(0, 9).reverse().map(([b, q]) => [120 - b, q])]), BACK = [[-15, 15.75], [0, 14.6], [15, 15.75]];
const dark = { c: '#3b3d3e', r: .4 }, steel = { c: '#9aa1a5', r: .35, m: .5 }, box = { c: '#3d5a33', r: 1 };
// what lies behind the glass at the sidewalk, by the corner where a wall begins (metres east). All of it is estimated.
const key = (f) => Math.round(f(0, 0, 0)[0]), UNITS = {
  [-266]: [{ a: 1, b: 9, doors: [5], kind: 'lobby', roof: 2, deep: 5 }, { a: 11, b: 17, doors: [14], kind: 'shop', roof: 1.6, out: 1.8 }], [-231]: [{ a: 1, b: 3, doors: [1, 2, 3], roof: 2, out: 3.4, word: 'HOTEL', deep: 5 }],
  [-222]: [{ a: 2, b: 5, doors: [3], kind: 'shop' }, { a: 7, b: 12, doors: [9], kind: 'shop' }], [-212]: [{ a: 2, b: 6, doors: [4], roof: 2 }, { a: 8, b: 9, gate: 1 }, { a: 11, b: 12, doors: [11], kind: 'shop' }],
  [-237]: [{ a: 2, b: 4, doors: [3], kind: 'shop' }, { a: 7, b: 8, gate: 1 }, { a: 11, b: 14, doors: [12], roof: 1.8 }]
};
const pt = (k, [a, r], z, more = 0) => { const t = turn(z) + (k * 120 + a) * Math.PI / 180; return [C[0] + (r + more) * Math.cos(t), C[1] + (r + more) * Math.sin(t), z]; };
const glass = [{ c: '#585b5c', r: .05, m: .68, glow: .22 }, { c: '#43647f', r: .05, m: .72 }, { c: '#3d5c78', r: .04, m: .74 }, { c: '#4a6b86', r: .05, m: .71 }, { c: '#37556f', r: .04, m: .75 }], band = { c: '#314a62', r: .1, m: .66 }, recess = [{ c: '#6f6a5b', r: .08, m: .4, glow: .35 }, { c: '#3d4f5e', r: .06, m: .55 }, { c: '#2f3f4c', r: .06, m: .55 }];
const slab = { c: '#c3c1b8', r: .8 }, pale = { c: '#cfd6da', r: .35, m: .3, glow: .01 }, rail = { c: '#86a6b0', r: .08, m: .3 }, tar = { c: '#8b8c8a', r: 1 }, stone = { c: '#b7b2a8', r: .7, finish: FINISH.panels }, frameDark = { c: '#33383c', r: .4, m: .4 }, lobby = [{ c: '#5d5646', r: .08, m: .3, glow: .5 }, { c: '#46535a', r: .06, m: .4 }, { c: '#3a464d', r: .06, m: .4 }], slat = { c: '#a79a86', r: .8, finish: FINISH.slats };
const WING = ccw([[-265.9, 256.9], [-231, 223], [-225, 232], [-229, 248], [-219, 254], [-211.5, 259.3], [-237.3, 285.2]]), CORNER = ccw([[-221.8, 214.1], [-194.7, 242.7], [-203.5, 251.5], [-224, 238], [-231, 223]]), plane = ([x, y]) => 43.6 + .33 * (y - 240) - .1 * (x + 246);

export const at = { x: -225, y: 245, radius: 45 };

export function build(s) {
  const F = new Front(s); tower(F); base(F); F.done();
  s.solid(ring(LOW, 0), TOP).solid(WING, 46).solid(CORNER, 40.4); for (const [x, y] of [[-229.5, 218], [-221.5, 211.5]]) s.lamp(x, y, 30.4, 4, { reach: 10, power: .6, glow: false });
  s.sparks([0, 1, 2].map((k) => pt(k, [0, 17.5], 218.6)), { c: '#ff5a3c', size: .5, power: .6 });
}
const ring = (z, more) => [0, 1, 2].flatMap((k) => [...OUT.slice(0, -1), ...SIDE.slice(0, -1)].map((p) => pt(k, p, z, more).slice(0, 2)));

function tower(F) {
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) {
    const z = LOW + i * H, y = z + .55, t = z + H; SIDE.forEach((a, j) => { const b = SIDE[j + 1]; if (!b) return; F.quad(pt(k, a, z), pt(k, b, z), pt(k, b, y), pt(k, a, y), band).quad(pt(k, a, y), pt(k, b, y), pt(k, b, t), pt(k, a, t), pick(glass, .16, i, k, j >> 1)); });
    for (const a of [15, 105]) { const p = [a, 15.75], q = [a + (a < 60 ? 1 : -1) * 1.1, 15.68], [l, r] = a < 60 ? [p, q] : [q, p]; F.quad(pt(k, l, z, .14), pt(k, r, z, .14), pt(k, r, t, .14), pt(k, l, t, .14), pale).quad(pt(k, l, z), pt(k, l, z, .14), pt(k, l, t, .14), pt(k, l, t), pale).quad(pt(k, r, z, .14), pt(k, r, z), pt(k, r, t), pt(k, r, t, .14), pale); }
    // the corner: glass set back, a round slab in front of it with a glass railing
    BACK.slice(0, -1).forEach((a, j) => { const b = BACK[j + 1]; F.quad(pt(k, a, z), pt(k, b, z), pt(k, b, t), pt(k, a, t), pick(recess, .25, i, k, j)); });
    const lo = z - .26; OUT.slice(0, -1).forEach((a, j) => { const b = OUT[j + 1], g = z + 1.1; F.quad(pt(k, a, lo), pt(k, b, lo), pt(k, b, z), pt(k, a, z), slab).quad(pt(k, a, z, -.05), pt(k, b, z, -.05), pt(k, b, g, -.05), pt(k, a, g, -.05), rail).quad(pt(k, b, z, -.12), pt(k, a, z, -.12), pt(k, a, g, -.12), pt(k, b, g, -.12), rail).quad(pt(k, a, g, -.05), pt(k, b, g, -.05), pt(k, b, g, -.12), pt(k, a, g, -.12), pale); const m = [0, 14.6]; F.tri(pt(k, m, z), pt(k, a, z), pt(k, b, z), slab).tri(pt(k, m, lo), pt(k, b, lo), pt(k, a, lo), slab); });
  }
  // the rim of glass round the roof, a little higher than the last storey, and the box for the lifts
  const R = [...OUT.slice(0, -1), ...SIDE.slice(0, -1)], rim = (z, m) => [0, 1, 2].flatMap((k) => R.map((p) => pt(k, p, z, m))), a = rim(TOP, 0), b = rim(217.6, 0), c = rim(217.9, .12), d = rim(217.6, .12), e = rim(TOP, -.25), g = rim(217.6, -.25);
  a.forEach((p, i) => { const j = (i + 1) % a.length; F.quad(p, a[j], b[j], b[i], glass[1 + i % 4]).quad(d[i], d[j], c[j], c[i], pale).quad(c[i], c[j], g[j], g[i], pale).quad(e[j], e[i], g[i], g[j], band).quad(b[i], b[j], d[j], d[i], pale); }); F.flat(a, tar);
  const box = [0, 1, 2].flatMap((k) => [[30, 8.5], [90, 8.5]].map((p) => pt(k, p, 217).slice(0, 2))); F.prism(box, TOP, 217.2, frameDark, tar);
}

// The base: a lobby of glass below the tower, a flat roof along the corner, and the low wing with its sloping roof of slats
function base(F) {
  const G = 26.5, foot = [0, 1, 2].flatMap((k) => [...BACK.slice(0, -1), ...SIDE.slice(0, -1)].map((p) => pt(k, p, LOW).slice(0, 2)));
  const s = F.s, land = (x, y) => s.height([x, y]), shop = (l, i, top, id, units = []) => {      // glass between dark posts under a stone band that follows the roof
    // at a corner the panes, .3 m back, meet those of the next wall
    const m = l.length, f = l[i], bend = (g, h) => .3 * Math.tan(Math.atan2(Math.sin(h.a - g.a), Math.cos(h.a - g.a)) / 2), k0 = bend(l[(i + m - 1) % m], f), k1 = bend(f, l[(i + 1) % m]), n = Math.max(1, Math.round(f.l / 2.6)), e = f.l / n, h = (u) => { const p = f(u, 0, 0); return top(p); };
    // rooms behind some of the panes: from pane a to pane b, with doors at some panes and a canopy over them; or a gate
    for (const q of units) {
      const u0 = q.a * e + .08, u1 = (q.b + 1) * e - .08, z0 = Math.max(...[u0, u1].map((u) => land(...f(u, 0, .8).slice(0, 2)))) + .02; if (q.gate) { F.rect(f, u0, G, u1, 34.6, -.3, frameDark); for (let z = z0 + .1; z < 34.2; z += .3) F.block(f, u0 + .05, z, u1 - .05, z + .23, -.3, -.22, steel, { back: false }); continue; }
      const doors = (q.doors || []).map((k) => (k + .5) * e - 1.13); F.rect(f, u0, G, u1, z0, -.24, dark); room(F, s, f, u0, u1, z0, 34.5, { kind: q.kind || 'lobby', deep: q.deep || 4, id: id * 5 + q.a, d: -.3, bay: e, bar: frameDark, doors, land, lamps: 2.8 });
      if (q.roof) { const c = q.doors.map((k) => (k + .5) * e), a = Math.min(...c) - q.roof, b = Math.max(...c) + q.roof; canopy(F, s, f, a, b, z0 + 2.95, q.out || 2.6, steel, { thick: .34, hung: false }); if (q.word) letters(F, f, q.word, (a + b - textWidth(q.word, .5)) / 2, z0 + 3.4, .5, (q.out || 2.6) - .1, { c: '#f1ead9', r: .4, glow: .7 }, 1.3); for (const u of [a - .5, b + .5]) { const [x, y] = f(u, 0, 1); tub(s, x, y, f.a, dark, box); } }
    }
    const open = (k) => units.some((q) => k >= q.a && k <= q.b);
    for (let i = 0; i < n; i++) { const a = i * e, b = a + e, p = i ? a : k0, q = i < n - 1 ? b : f.l - k1, za = h(a), zb = h(b), y = 34.6, wa = za - 1.6, wb = zb - 1.6; if (!open(i)) F.rect(f, p, G, q, y, -.3, pick(lobby, .35, id, i)); F.quad(f(p, y, -.3), f(q, y, -.3), f(q, wb, -.3), f(p, wa, -.3), pick(lobby, .3, id, i, 2)).quad(f(a, wa, 0), f(b, wb, 0), f(b, zb, 0), f(a, za, 0), stone).quad(f(b, wb, 0), f(a, wa, 0), f(a, wa, -.3), f(b, wb, -.3), stone).bar(f, i || k0 < 0 ? a - .08 : 0, G, i || k0 < 0 ? a + .08 : k0, wa, -.3, 0, frameDark).block(f, a, y - .2, b, y + .2, -.3, -.02, frameDark, { back: false, ends: false }); }
    if (k1 > 0) F.bar(f, f.l - k1, G, f.l, h(f.l) - 1.6, -.3, 0, frameDark);
  };
  walls(foot).forEach((f, i) => F.rect(f, 0, G, f.l, LOW, 0, pick(lobby, .3, i)));
  walls(CORNER).forEach((_, i, l) => shop(l, i, () => 40.8, 30 + i, UNITS[key(l[i])])); F.flat(CORNER.map((p) => [...p, 40.4]), tar).parapet(CORNER, 40.4, 40.8, stone);
  walls(WING).forEach((_, i, l) => shop(l, i, plane, 40 + i, UNITS[key(l[i])])); F.flat(WING.map((p) => [...p, plane(p) - .25]), tar);
  WING.forEach((a, i) => { const b = WING[(i + 1) % WING.length], f = frame(a, b), z0 = plane(a), z1 = plane(b); F.quad(f(0, z0, 0), f(f.l, z1, 0), f(f.l, z1, -.4), f(0, z0, -.4), stone).quad(f(f.l, z1 - .3, -.4), f(0, z0 - .3, -.4), f(0, z0, -.4), f(f.l, z1, -.4), stone); });
  // slats run level across the slope
  const g = [-.1, .33], l = Math.hypot(...g), D = [-g[1] / l, g[0] / l], up = [g[0] / l, g[1] / l], M = [-240, 252], uv = WING.map(([x, y]) => [(x - M[0]) * D[0] + (y - M[1]) * D[1], (x - M[0]) * up[0] + (y - M[1]) * up[1]]), lo = Math.min(...uv.map((p) => p[1])), hi = Math.max(...uv.map((p) => p[1]));
  for (let v = lo + 1.2; v < hi - 1.4; v += 1.5) {
    const span = (w) => { const x = []; uv.forEach((a, i) => { const b = uv[(i + 1) % uv.length]; if ((a[1] - w) * (b[1] - w) < 0) x.push(a[0] + (b[0] - a[0]) * (w - a[1]) / (b[1] - a[1])); }); return x.sort((p, q) => p - q); }, a = span(v), b = span(v + .8); if (a.length !== b.length) continue;
    for (let i = 0; i < a.length; i += 2) { const u0 = Math.max(a[i], b[i]) + .6, u1 = Math.min(a[i + 1], b[i + 1]) - .6; if (u1 - u0 < 1) continue; const p = (u, w, z) => { const x = M[0] + D[0] * u + up[0] * w, y = M[1] + D[1] * u + up[1] * w; return [x, y, plane([x, y]) + z]; }, q = [p(u0, v, .22), p(u1, v, .22), p(u1, v + .8, .22), p(u0, v + .8, .22)], r = [p(u0, v, -.25), p(u1, v, -.25), p(u1, v + .8, -.25), p(u0, v + .8, -.25)]; D[0] * up[1] - D[1] * up[0] > 0 ? F.quad(...q, slat) : F.quad(...q.slice().reverse(), slat); for (let e = 0; e < 4; e++) { const j = (e + 1) % 4; F.quad(r[e], r[j], q[j], q[e], slat); } }
  }
}
