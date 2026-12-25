// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The big shops at 2220 to 2290 Cambie Street with their parking roof: a long bar along the bridge ramp with a rounded roof at its north end,
// a deck with rows of trees and a round ramp down to the lane.
// Measured in the provincial laser scan of 2018: the bar and its curve, the deck, walls and stair houses, the trees, the ramp; outline from Overture Maps.
// Which shops there are: Storefronts Inventory of the City of Vancouver; names are our own jokes.
// Estimated, because no open photo of the outside was found: colours, windows, signs.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { letters, textWidth } from '../../../../src/world/oldfront.js';
import { columns, mass, shops, standing } from './massing.js';

const wall = { c: '#a9a79f', r: .9, finish: FINISH.panels }, brick = { c: '#7d5446', r: .92, finish: FINISH.brick }, metal = { c: '#7e8488', r: .6, m: .3, finish: FINISH.ribs }, deck = { c: '#7f7e7b', r: 1 }, cap = { c: '#a5a39b', r: .9 }, dark = { c: '#3a3e41', r: .6, m: .2 }, white = { c: '#dcdedb', r: .6, glow: .12 }, yellow = { c: '#d9b23a', r: .7 }, blue = { c: '#24508f', r: .5, glow: .1 }, red = { c: '#a8322a', r: .6, glow: .1 }, paint = { c: '#c9c8c2', r: .95 }, bed = { c: '#4f4a40', r: 1 };
const panes = [{ c: '#8a8265', r: .1, glow: .2 }, ...['#41525a', '#4c5f68', '#34434a'].map((c) => ({ c, r: .07, m: .2 }))];
const DECK = 20.4;
export const at = { x: 528, y: -2147, radius: 68 };
export function build(s) { standing(s, [528, -2147, 25], 68, draw); }

function draw(F, s) {
  const more = { roof: deck, top: cap, rim: .3 }, plain = (st) => (f, u0, u1, z0, z1) => F.rect(f, u0, z0, u1, z1, 0, st);
  const front = (f, u0, u1, z0, z1, b, e, land) => {
    const L = u1 - u0, west = Math.abs(f.a + Math.PI / 2) < .3, south = Math.abs(f.a) < .3; if (!land || L < 5) return F.rect(f, u0, z0, u1, z1, 0, wall);
    if (west && L > 40) {
      const top = 21; shops(F, s, f, top, ['', 'ADEQUATE PURCHASE', '', 'TRUE NORTH SPARE PARTS', ''], { wall: brick, bar: dark, sign: white, ends: 2.9, high: 4.6, deep: 3.2, id: 11, letter: .55 });
      F.grid(f, 0, f.l, top, z1, columns(0, f.l, 5.4, 1.5), [[22, 24.6]], { wall, panes, w: 4, deep: .25, lit: .3, id: 5 }); for (const [t, u, st] of [['ADEQUATE PURCHASE', f.l * .3, blue], ['TRUE NORTH SPARE PARTS', f.l * .72, red]]) { const w = textWidth(t, .8) + 1.4; F.block(f, u - w / 2, 24.9, u + w / 2, 26.6, 0, .22, st, { back: false }); F.fine(() => letters(F, f, t, u - w / 2 + .7, 25.35, .8, .27, white)); } return F;
    }
    const low = south && L > 25 && f.l < 45, c = columns(u0, u1, 5.6, 1), t = Math.min(z1 - 1, DECK - .6); F.rect(f, u0, z0, u1, z1, 0, south ? brick : wall); for (const m of c) { F.rect(f, m - 2.1, t - 3, m + 2.1, t, .05, low ? panes[2] : metal); F.fine(() => F.bar(f, m - .05, t - 3, m + .05, t, .05, .12, dark)); }
  };
  mass(F, s, [
    { p: [[475, -2122.6], [474, -2172.6], [482.9, -2173.5], [490.4, -2172.8], [491.4, -2122.8]], z: 26.4, face: front, ...more }, { p: [[476.1, -2106.7], [475, -2122.6], [491.4, -2122.8], [491.8, -2107]], z: 24.9, face: front, ...more, rim: 0, roof: null },
    { p: [[482.9, -2173.5], [482.5, -2182.6], [498.8, -2182.7], [498.7, -2165.6], [490.5, -2165.6], [490.4, -2172.8]], z: 24.4, face: front, ...more },
    { p: [[491.8, -2107], [491.4, -2122.8], [490.5, -2165.6], [498.7, -2165.6], [498.8, -2182.7], [498.7, -2183.8], [513.3, -2184], [513.3, -2185.4], [553.5, -2186.9], [553.4, -2187.8], [582, -2188.6], [582.3, -2170], [578.9, -2168.5], [576, -2173], [570, -2176], [566, -2171], [568, -2166], [565, -2161.5], [558, -2159.8], [545.5, -2160.6], [543.6, -2160.5], [543.6, -2152.9], [544.2, -2133], [547.3, -2124.5], [547.8, -2107.7]], z: DECK, face: front, ...more, rim: 1.1 },
    { p: [[543.4, -2108.2], [547.6, -2108.4], [547.4, -2117.4], [543.2, -2117.3]], z: 25.6, face: plain(wall), ...more }, { p: [[537, -2154], [543.6, -2154.2], [545.4, -2156], [545, -2160.6], [537, -2160.4]], z: 25.5, face: plain(wall), ...more }, { p: [[499, -2180], [508.6, -2180.2], [508.6, -2183.6], [499, -2183.4]], z: 25.6, face: plain(wall), ...more }, { p: [[553.6, -2184], [560, -2184.2], [560, -2187.4], [553.6, -2187.2]], z: 25.6, face: plain(wall), ...more }, { p: [[576, -2177.6], [581, -2177.8], [580.8, -2184.4], [575.8, -2184.2]], z: 22.2, face: plain(wall), ...more },
  ]);
  // the rounded roof at the north end of the bar
  const M = 8, arc = (i, y) => { const t = Math.PI * i / M; return [483.6 - Math.cos(t) * 8.1, y, 24.9 + Math.sin(t) * 2.4]; }; for (let i = 0; i < M; i++) { const [a, b] = [i, i + 1]; F.quad(arc(b, -2106.8), arc(a, -2106.8), arc(a, -2122.6), arc(b, -2122.6), metal).tri([483.6, -2106.8, 24.9], arc(a, -2106.8), arc(b, -2106.8), panes[1]); }
  // the deck: rows of trees in beds and stalls between them, an edge round the ramp
  const rowsOf = [[508, 541, -2126.4], [506, 539, -2145.6], [506, 530, -2164.6]]; for (const [a, b, y] of rowsOf) { F.prism([[a, y - .7], [b, y - .7], [b, y + .7], [a, y + .7]], DECK, DECK + .35, cap, bed); if (F.part === 'main') for (let x = a + 1.5; x < b; x += 5) s.tree(x, y, 4.6 + (x % 3) * .3, 1.9, 5 << 8 | 16, DECK + .3); F.fine(() => { for (const k of [-1, 1]) for (let x = a - 4; x < b; x += 2.7) F.flat([[x, y + k * .9], [x + .1, y + k * .9], [x + .1, y + k * 6], [x, y + k * 6]].map((q) => [...q, DECK + .05]), paint); }); }
  if (F.part === 'main') for (const [x, y] of [[495.6, -2126.4], [495.6, -2145], [529.4, -2178.4], [555.8, -2178.8]]) s.tree(x, y, 5, 2, 5 << 8 | 16, DECK);
  // the ramp winds up from the lane; outer edge, inner edge, height
  const ramp = [[[543.8, -2153], [543.8, -2160.4], 15.9], [[552, -2153.3], [552, -2160.2], 16.8], [[560, -2153.6], [558, -2159.9], 17.6], [[570, -2154.2], [565, -2161.6], 18.7], [[578.6, -2160], [567.6, -2164.6], 19.4], [[578.8, -2168.4], [567.6, -2167.6], 19.9], [[576, -2173], [566.6, -2170], 20.2], [[570, -2176], [566, -2171], DECK]];
  for (let i = 0; i < ramp.length - 1; i++) {
    const [a, b, z] = ramp[i], [c, d, y] = ramp[i + 1], low = Math.min(s.terrain.level(...a), s.terrain.level(...c)) - .5; F.quad([...b, z], [...d, y], [...c, y], [...a, z], deck); if (F.part === 'main') s.solid([a, c], y + 1, false);
    const f = [[a, c, 0], [c, a, 1]]; for (const [p, q, k] of f) { const o = k ? 0 : .3, n = [(c[1] - a[1]), -(c[0] - a[0])], l = Math.hypot(...n), m = (r) => [r[0] - n[0] / l * o, r[1] - n[1] / l * o], zp = p === a ? z : y, zq = q === a ? z : y; F.quad([...m(p), low], [...m(q), low], [...m(q), zq + 1.1], [...m(p), zp + 1.1], wall); }
    const n = [(c[1] - a[1]), -(c[0] - a[0])], l = Math.hypot(...n), m = (r) => [r[0] - n[0] / l * .3, r[1] - n[1] / l * .3]; F.quad([...a, z + 1.1], [...m(a), z + 1.1], [...m(c), y + 1.1], [...c, y + 1.1], yellow);
  }
}
