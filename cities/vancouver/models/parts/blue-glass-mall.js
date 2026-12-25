// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shops and offices on the north-west corner of West Broadway and Cambie Street, 501 to 545 West Broadway (2008): two blocks of blue glass with dark ledges
// between the floors, over a dark base with shops, and a garden on the roof between them.
// Measured in the provincial laser scan of 2018: both blocks with every step, the roof garden, terraces, beds and trees; outline from Overture Maps.
// Worked out from an openly licensed photo of the corner (link in docs/HOSPITALS-AND-MALLS.md): blue glass, ledges, panes that open, dark brick over the shops,
// glass rails, steel canopies. Which shops there are: Storefronts Inventory of the City of Vancouver; names are our own jokes.
// Estimated: the sides away from the corner, how wide each shop is.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { canopy } from '../../../../src/world/lobby.js';
import { mass, shops, standing } from './massing.js';

const ledge = { c: '#5b5753', r: .7, m: .1 }, brick = { c: '#33343a', r: .85, finish: FINISH.brick }, line = { c: '#3e5668', r: .4, m: .4 }, deck = { c: '#8b8a87', r: 1 }, steel = { c: '#9aa1a4', r: .4, m: .6 }, white = { c: '#d5d8d6', r: .6 }, stone = { c: '#a7a49c', r: .92 }, rail = { c: '#a9c2cb', r: .1, m: .1 }, green = { c: '#5a7440', r: 1 }, path = { c: '#a9a59c', r: .95, finish: FINISH.pavers }, plant = { c: '#7d8285', r: .7, finish: FINISH.slats };
const panes = [{ c: '#87866c', r: .08, glow: .16 }, ...['#3f6d8e', '#4a7b9c', '#386482', '#5586a4', '#43738f'].map((c) => ({ c, r: .05, m: .32 }))];
const POD = 30.4;
export const at = { x: 373, y: -2320, radius: 62 };
export function build(s) { standing(s, [373, -2320, 35], 62, draw); }

function draw(F, s) {
  const more = { roof: deck, top: ledge, rim: .4 };
  // offices: glass from ledge to ledge
  const glass = (f, u0, u1, z0, z1, b) => {
    const n = Math.max(1, Math.round((b.z - z0) / 4)), h = (b.z - z0) / n; F.glazing(f, u0, u1, z0, b.z, { bay: 1.55, floor: h, list: panes, lit: .25, id: (u0 * 3 + z1) | 0, d: 0, line: F.part === 'fine' ? line : null, w: .05, out: .05, spandrel: .9, under: panes[3] });
    for (let k = 1; k <= n; k++) F.block(f, u0 - .5, z0 + k * h - .3, u1 + .5, z0 + k * h + (k === n ? .4 : .25), 0, k === n ? .7 : .9, ledge); F.rect(f, u0, b.z, u1, z1, 0, ledge);
  };
  const pod = (f, u0, u1, z0, z1, b, e, land) => {
    if (!land || u1 - u0 < 8) return F.rect(f, u0, z0, u1, z1, 0, brick); const south = Math.abs(f.a) < .3, east = Math.abs(f.a - Math.PI / 2) < .3, north = Math.abs(f.a) > 2.8;
    const names = south ? ['TRIANGLE THEORY', 'FORTY WINKS', "OLD MACDOUGALL'S", '', 'PARIS PHARMACY', 'DIMMER SWITCH CAFÉ', 'GLAZED & CONFUSED', 'GOOD BOY MOBILE', 'LOYAL SUBJECTS BANK'].slice(f.l > 60 ? 0 : 3) : east ? ['LOYAL SUBJECTS BANK', 'INLAND HARBOUR SEAFOOD', 'WHOLE TRUTH MARKET', ''] : north ? ['GATE', '', 'GATE'] : ['GATE', ''];
    const top = south ? 28 : east ? 26.6 : 23.6; shops(F, s, f, top, names, { wall: brick, bar: ledge, sign: white, ends: 2.9, high: 4, deep: 3, id: e * 17, letter: .4 }); F.rect(f, 0, top, f.l, z1, 0, brick);
    if (F.part !== 'fine' && !F.far && (south || east)) for (let u = 4; u < f.l - 10; u += 14) canopy(F, s, f, u, u + 9, top - .7, 2.2, steel, { thick: .2, hung: false }); F.fine(() => { for (let u = .3; u < f.l - 1; u += 1.8) F.rect(f, u, z1, Math.min(f.l, u + 1.7), z1 + .75, -.2, rail); });
  };
  const plain = (st) => (f, u0, u1, z0, z1) => F.rect(f, u0, z0, u1, z1, 0, st);
  mass(F, s, [
    { p: [[324, -2282.9], [349.3, -2283.6], [391.5, -2284], [391.7, -2298.6], [404.2, -2298.8], [404, -2293], [425.8, -2293.2], [424.3, -2354.6], [409.8, -2354.3], [409.7, -2357.8], [392.2, -2357.3], [350.3, -2356.9], [347.5, -2355.8], [347.5, -2353.2], [323.3, -2352.7], [320.6, -2354.7], [321.3, -2325.5], [322.9, -2325.6]], z: POD, face: pod, ...more, rim: .5 },
    { p: [[404, -2293], [404.2, -2285], [425.9, -2285], [425.8, -2293.2]], z: 29.4, face: pod, ...more },
    { p: [[336.6, -2284.2], [359, -2284.4], [358.6, -2299.4], [355.4, -2299.4], [355.3, -2303], [356.8, -2303], [356.2, -2330.4], [352.7, -2330.4], [352.4, -2347.6], [332.2, -2347.2], [332.5, -2327.6], [335.6, -2327.5]], z: 47, face: glass, ...more },
    { p: [[399, -2309], [413.4, -2309], [413.2, -2321], [416, -2321], [415.9, -2330.4], [418.6, -2330.4], [418.5, -2339.7], [421.6, -2339.7], [421.4, -2352.8], [407, -2352.6], [407, -2356.6], [389.2, -2356.4], [389.4, -2352], [381.4, -2351.8], [381.7, -2329.6], [386, -2329.5], [386.4, -2314.5], [399, -2314.7]], z: 47.6, face: glass, ...more },
    { p: [[396.6, -2334.5], [406.6, -2334.5], [406.4, -2344.6], [401, -2344.6], [401, -2343], [396.4, -2343]], z: 50.4, face: plain(plant), ...more }, { p: [[349.4, -2296.4], [356.6, -2296.4], [356.5, -2299.4], [349.3, -2299.4]], z: 49.6, face: plain(plant), ...more },
    { p: [[352.6, -2330.6], [356.4, -2326.2], [382, -2326.4], [381.7, -2329.6], [381.4, -2350.6], [352.4, -2350.2]], z: 33.8, face: plain(stone), ...more },
  ]);
  if (F.part === 'main') {      // the garden on the roof
    F.flat([[362, -2301], [396, -2301.4], [385.5, -2313.6], [381, -2325.8], [361.6, -2325.6]].map((q) => [...q, POD + .06]), path); for (const [x, y, l, w] of [[368, -2307, 11, 8], [368, -2321, 11, 6], [387, -2304.6, 12, 6]]) F.flat([[x - l / 2, y - w / 2], [x + l / 2, y - w / 2], [x + l / 2, y + w / 2], [x - l / 2, y + w / 2]].map((q) => [...q, POD + .12]), green);
    for (const [x, y, h] of [[365.5, -2303.5, 5.2], [370.5, -2303.4, 5], [365.4, -2308.8, 5.4], [371, -2308.6, 4.8], [364.8, -2321.6, 5], [370.6, -2321.8, 5.2], [382.6, -2303.4, 4.8], [391, -2304.4, 5], [390, -2310.4, 4.4], [406.6, -2295.8, 5.2], [400.6, -2304.6, 4.6], [410.4, -2304.4, 4.6], [416.6, -2312.6, 5], [417.8, -2321.4, 4.4]]) s.tree(x, y, h, h * .42, 5 << 8 | 16, POD);
    for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) s.shrub(362.6 + i * 4.15, -2288.4 - k * 1.8, POD, .9, 1, .5);
  }
  for (let i = 0; i < 7; i++) F.prism([[361.8 + i * 4.15, -2294.6], [363.4 + i * 4.15, -2294.6], [363.4 + i * 4.15, -2287.6], [361.8 + i * 4.15, -2287.6]], POD, POD + .6, stone, green);
}
