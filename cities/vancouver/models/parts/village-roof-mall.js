// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The mall between West 7th and West 8th Avenue on the east side of Cambie Street (2008): shops along Cambie, and on their roof a village of
// 92 homes in rows round a lawn, one of the first of its kind in the city.
// Measured in the provincial laser scan of 2018: every row of homes, the lawn, terraces and edges of the roof; outline from Overture Maps.
// Worked out from two openly licensed photos taken from Broadway (links in docs/HOSPITALS-AND-MALLS.md): grey metal walls, deep fins between the homes,
// white balconies, small flat canopies, the blue sheet in the corner window, white blocks to the south, dark ribbed columns above the shops.
// Which shops there are: Storefronts Inventory of the City of Vancouver; names are our own jokes.
// Estimated: the sides towards 7th Avenue and Yukon Street, the courts between the homes, how wide each shop is.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { columns, mass, turned, shops, standing } from './massing.js';

const dark = { c: '#4d5054', r: .75, m: .1 }, mid = { c: '#777a7e', r: .7, m: .1, finish: FINISH.cladding }, light = { c: '#8d9195', r: .7, m: .1 }, white = { c: '#c9ccca', r: .6 }, blocks = { c: '#c6c4bb', r: .9, finish: FINISH.blocks }, ribs = { c: '#55585b', r: .7, m: .15, finish: FINISH.ribs }, deck = { c: '#8b8a87', r: 1 }, blue = { c: '#1d3f86', r: .35, glow: .05 }, steel = { c: '#b4babc', r: .4, m: .5 }, lawn = { c: '#5f7a3a', r: 1 }, path = { c: '#a9a59c', r: .95, finish: FINISH.pavers }, concrete = { c: '#8a8883', r: .93 };
const panes = [{ c: '#8d8461', r: .12, glow: .2 }, ...['#38444a', '#445259', '#2d383d', '#566065'].map((c) => ({ c, r: .08, m: .15 }))];
const { pt, rect } = turned(525, -2250, -1.25), LAWN = 31.4, SHOPS = ['SPEND-A-BIT FOODS', 'WRAP BATTLE', 'PLEASE TELL US', 'A BIT NORDIC', "VIOLET'S CHOCOLATES", 'CAFÉ CRAFTSMANO', 'FOURTH TRIP'];
export const at = { x: 524, y: -2248, radius: 68 };
export function build(s) { standing(s, [524, -2248, 30], 68, draw); }

function draw(F, s) {
  const plain = (st) => (f, u0, u1, z0, z1) => F.rect(f, u0, z0, u1, z1, 0, st), more = { roof: deck, top: dark, rim: .35 };
  // a row of homes on the roof: deep fins below, a balcony that runs through, dark windows and a small canopy for each home on top
  const homes = (f, u0, u1, z0, z1, b, e) => {
    const L = u1 - u0, lift = b.z - 5.4; if (f.l < 16 && e % 2 === 0) {
      F.rect(f, u0, z0, u1, z1, 0, mid); if (L > 8 && z1 - z0 > 6) for (const [x, y] of [[1, lift - 3.4], [1, lift + 1.6], [L - 3.2, lift + 1.6]]) F.rect(f, u0 + x, y, u0 + x + 2, y + 2.6, .06, panes[2]).block(f, u0 + x - .12, y + 1.2, u0 + x + 2.12, y + 1.32, .06, .12, light, { back: false }); return;
    }
    const n = Math.max(1, Math.round(L / 4.6)), w = L / n; F.rect(f, u0, z0, u1, lift + .3, -.02, dark).rect(f, u0, lift + .3, u1, z1, 0, mid);
    for (let i = 0; i < n; i++) {
      const a = u0 + i * w; if (z0 < lift - 2.5) { F.rect(f, a + .7, z0 + .5, a + w - .5, lift - .5, .03, panes[(i * 3 + e) % 4 + 1]); F.block(f, a - .06, z0, a + .14, lift, 0, .95, dark, { back: false, top: false }); F.fine(() => F.bar(f, a + w / 2, z0 + .5, a + w / 2 + .1, lift - .5, .03, .1, light).bar(f, a + .7, z0 + 3, a + w - .5, z0 + 3.12, .03, .1, light)); }
      F.rect(f, a + .5, lift + .45, a + w - .5, lift + 3.4, .04, panes[(i * 7 + e) % 5]).block(f, a + .3, lift + 3.9, a + w - .6, lift + 4.05, 0, 1.25, light); F.fine(() => { F.bar(f, a + w / 2, lift + .45, a + w / 2 + .1, lift + 3.4, .04, .12, light); F.block(f, a - .05, lift + .3, a + .1, lift + 3.9, 0, 1.1, dark, { back: false }); });
    }
    F.block(f, u0, lift, u1, lift + .28, 0, 1.35, white); F.fine(() => { for (let u = u0; u < u1 - .5; u += 1.55) F.block(f, u + .06, lift + .4, Math.min(u1, u + 1.45), lift + 1.2, 1.28, 1.33, white); }); F.block(f, u0, lift + 1.24, u1, lift + 1.3, 1.26, 1.35, steel);
  };
  // the edge of the mall: shops on Cambie Street under ribbed columns, white blocks on 8th Avenue, a garage and closed walls behind
  const mall = (f, u0, u1, z0, z1, b, e, land) => {
    if (!land || u1 - u0 < 4) return F.rect(f, u0, z0, u1, z1, 0, ribs); const west = Math.abs(f.a + Math.PI / 2) < .3, south = Math.abs(f.a) < .3, north = Math.abs(f.a) > 2.8;
    const shop = (names, top, o = {}) => shops(F, s, f, top, names, { wall: concrete, bar: dark, sign: white, ends: 2.9, high: 4, deep: 3.2, id: e * 31, letter: .42, ...o });
    if (west && f.l > 30) { shop(SHOPS, 22); for (let u = .1; !F.far && u < f.l; u += 1.5) F.block(f, u, 22, Math.min(f.l, u + .22), z1 - .4, 0, .3, dark, { back: false }); return F.rect(f, 0, 22, f.l, z1, 0, panes[3]).block(f, 0, z1 - .4, f.l, z1, 0, .5, white, { back: false }); }
    if (south && f.l > 30) { shop(['', 'FOURTH TRIP THIS WEEKEND', 'TOOLS & LUMBER', 'GATE', 'GATE'], 24.4); return F.rect(f, 0, 24.4, f.l, z1, 0, blocks); }
    if (north && f.l > 30) { shop(['GATE', 'GATE', '', 'SPEND-A-BIT FOODS', 'SPEND-A-BIT CARTS'], 19.6); return F.rect(f, 0, 19.6, f.l, z1, 0, ribs); }
    const c = columns(u0, u1, 6.2, 1); F.rect(f, u0, z0, u1, z1, 0, f.l < 12 ? light : concrete); for (const m of c) F.rect(f, m - 2, z1 - 3.4, m + 2, z1 - 1.2, .05, panes[2]);
    if (f.l < 12 && b.z > 30) F.rect(f, u0 + .6, 25.6, u1 - .6, 30.4, .06, blue);
  };
  const north = (f, u0, u1, z0, z1, b, e) => homes(f, u0, u1, z0, z1, { z: 34.4 }, e);
  mass(F, s, [
    { p: [pt(-49.6, -20.5), pt(-46.6, -20.8), [483, -2278], [482.9, -2286.7], [561.6, -2288.3], [561.8, -2283.4], pt(46, -21.5), pt(46, 43.5), pt(-49.4, 43.5)], z: LAWN, face: mall, ...more, rim: .9, top: white },
    { p: [[471.3, -2224], [470.2, -2269.6], [473.7, -2269.7], pt(-46.6, -20.8), pt(-49.6, -20.5), pt(-49.6, 43.5), [474.8, -2207.3], [474.5, -2224]], z: 25, face: mall, ...more, rim: 1, top: white },
    { p: [pt(46, 43.5), pt(46, -21.5), [561.8, -2283.4], [568.1, -2284.5], [575.7, -2288.7], [577.5, -2209.6]], z: 25, face: mall, ...more, rim: .9, top: concrete },
    { p: rect(-47.6, 29.8, 45.5, 43), z: 34.4, face: north, ...more },
    { p: rect(-49.5, -20.3, -36, 28), z: 39.7, face: homes, ...more }, { p: rect(-30.5, -4.4, -17, 27.5), z: 39.7, face: homes, ...more }, { p: rect(-30.5, -33.6, -17, -7), z: 39.7, face: homes, ...more }, { p: rect(14, -36.3, 27.2, 26), z: 36.4, face: homes, ...more }, { p: rect(32.5, -21.4, 45.8, 26.4), z: 36.4, face: homes, ...more },
    { p: rect(-35, -36.2, -30.5, -27), z: 40.4, face: plain(light), ...more }, { p: rect(27.2, -36.6, 30.8, -28.4), z: 40.4, face: plain(light), ...more },
  ]);
  // the lawn with its beds and trees, the walk along it
  if (F.part === 'main') {
    F.flat(rect(-8.6, -14, 5.4, 26).map((q) => [...q, LAWN + .06]), lawn).flat(rect(-13.5, -34, 10.5, -15).map((q) => [...q, LAWN + .05]), path);
    for (const u of [-13.6, 9.4]) for (let i = 0; i < 9; i++) s.tree(...pt(u + (i % 2) * 1.6, -30 + i * 6.6), 4.6 + (i * 7 % 3) * .5, 2, 5 << 8 | 16, LAWN); for (const u of [-33.4, 29.8]) for (let i = 0; i < 6; i++) s.tree(...pt(u, -16 + i * 7.6), 3.6, 1.5, 5 << 8 | 16, LAWN);
    for (const u of [-15.4, 12]) for (let i = 0; i < 22; i++) s.shrub(...pt(u, -26 + i * 2.4), LAWN, .8, .9, .5);
  }
}
