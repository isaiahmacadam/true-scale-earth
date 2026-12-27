// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 736 Granville Street, 1912. Source: OpenStreetMap outline via Overture, CanElevation scan (28 August 2018, GPS samples from
// tile bc_092g025_3_4_2). Both the scan and the lot give 22.9 m. Register the scan to the party walls at 710 and 798:
// the north edge in the scan is 1.5 m further north. Sills, marquee, main roof, tower and mast heights are in city metres.
// Photos, dates and credits in docs/OLD-BUILDINGS.md. Estimated: depths of trim, colours, rear, south windows from the north,
// shop interiors, lamps and blinds. Sign names are invented. The clock has dark bars on pale glass, its present lighting unknown.
// 3D made with: GPT Astra 6.3
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, rnd, walls } from '../../../src/world/front.js';
import { brackets, cartouche, panel, roll } from '../../../src/world/classical.js';
import { hands } from '../../../src/world/clockface.js';
import { glassFront, room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { later, visited } from '../../../src/world/later.js';
import { sheetOn, wash } from '../../../src/world/wash.js';

export const at = { x: 179.3, y: -306.1, radius: 26 };
// x from north to south along the front, y into the building. The two courts leave the offices in an H.
const front = frame([173.88, -284.6], [157.74, -300.84]), W = front.l, M = W / 2;
const pt = (x, y) => front(x, 0, -y).slice(0, 2), rect = (a, b, c, d) => [pt(a, b), pt(c, b), pt(c, d), pt(a, d)];
const outline = [[0, 0], [W, 0], [22.875, 11.57], [18.96, 11.57], [18.9, 28.65], [23.309, 28.64], [23.28, 38.25], [-.11, 38.24], [-.08, 28.34], [3.75, 28.34], [3.81, 11.63], [-.04, 11.63]].map(([x, y]) => pt(x, y));
const sides = walls(outline), attic = rect(M - 6.95, 4.45, M + 6.95, 17.15), shaft = rect(M - 4.12, 4.46, M + 4.12, 12.7);
const faces = walls(shaft), DIAL = 97.34, R = 3.35, FOOT = 31.4, ROOF = 82.24, EDGE = 83.08;
const china = { c: '#d6d2c5', r: .46, finish: FINISH.tiles }, trim = { c: '#e2ded1', r: .43 }, relief = { c: '#c7bead', r: .58 }, stain = { c: '#958871', r: .82 };
const render = { c: '#a6a599', r: .94, finish: FINISH.concrete }, tar = { c: '#686965', r: 1 }, stone = { c: '#878680', r: .64, finish: FINISH.stone };
const iron = { c: '#20272b', r: .45, m: .35 }, green = { c: '#1d3935', r: .43, m: .35 }, gold = { c: '#b58b4f', r: .37, m: .55 }, oak = { c: '#855734', r: .59, finish: FINISH.boards };
const canopy = { c: '#7d9c93' }, dial = { c: '#bdd2ce', r: .3 }, lit = { c: '#ffe1ac', glow: 1.1 }, red = { c: '#e04331', glow: 1.3 }, white = { c: '#eee7d8', glow: .72 };
const panes = [{ c: '#a28c66', glow: .46 }, ...['#394146', '#475154', '#293437', '#636560'].map((c) => ({ c, r: .15, m: .22 }))];
const blind = ['#817e6f', '#b6b09d', '#a6a296'].map((c) => ({ c, r: .74 }));
const sills = [40.05, 43.52, 46.76, 50.1, 53.45, 56.77, 60.15, 63.52, 66.89, 70.23, 73.59, 77.15];
const rows = sills.map((z, i) => [z, z + (i === 11 ? 1.86 : 2.04)]), bays = Array.from({ length: 7 }, (_, i) => M + (i - 3) * 3.07);
const sign = (F, f, word, x, z, h, d, style) => letters(F, f, word, x - textWidth(word, h) / 2, z, h, d, style);

// The stains follow the drip edges. An inset tablet under each sill, and heavier mouldings at the two belts.
function offices(F) {
  const f = front;
  F.grid(f, 0, W, 39.68, 82.82, bays, rows, { wall: china, panes, w: 1.92, deep: .3, lit: .14, id: 736, sill: relief, rail: iron });
  for (const [lo, hi, d] of [[39.59, 39.97, .27], [42.96, 43.39, .33], [76.4, 76.95, .4]]) {
    F.cornice(outline.slice(0, 2), [[0, lo], [d * .7, lo + .09], [d * .7, hi - .13], [d, hi - .09], [d, hi], [0, hi]], trim, { closed: false });
    F.fine(() => {
      brackets(F, f, .04, W - .04, lo - .11, lo + .02, 0, .14, relief, { every: .22, w: .115 });
      for (let j = 0; j < 124; j++) {
        const x = .1 + j * .183, h = rnd(17, j) ** 3 * .21;
        F.rect(f, x, hi - .11 - h, x + .028, hi - .12, d * .7 + .012, stain);
      }
    });
  }
  const name = 'HARBOUR BLOCK';
  for (const [i, c] of [...name].entries()) if (c !== ' ') sign(F, f, c, M + (i - 6) * 1.01, 42.21, .68, .082, iron);
  for (const [i, m] of bays.entries()) for (const [k, [z, h]] of rows.entries()) {
    const a = m - .96, b = m + .96, t = rnd(736, i, k);
    if (k > 1 && k < 11) F.block(f, m - .71, z - .97, m + .71, z - .4, 0, .065, relief);
    F.bar(f, a - .08, z - .12, b + .08, z, 0, .13, trim);
    if (t > .38) F.rect(f, a, h - .19 - 1.55 * rnd(i, k, 56), b, h, -.265, blind[k % 3]);
    F.fine(() => {
      F.bar(f, a, z, a + .065, h, -.3, -.19, iron).bar(f, b - .065, z, b, h, -.3, -.19, iron);
      F.bar(f, a, h - .08, b, h, -.28, -.18, iron);
      if (k > 1 && k < 11) panel(F, f, m - .71, z - .97, m + .71, z - .4, .065, trim, { w: .05, out: .035 });
    });
  }
  // Eight brackets interrupt the cornice. The tall carved pendants beneath them thin towards their feet.
  for (let i = 0; i < 8; i++) {
    const x = M + (i - 3.5) * 3.07;
    F.block(f, x - .43, 79.63, x + .43, 81.28, 0, .71, relief).block(f, x - .57, 80.53, x + .57, 81.03, .71, 1.51, trim);
    F.fine(() => {
      F.shape(f, [[x - .18, 77.13], [x + .18, 77.13], [x + .38, 79.09], [x + .24, 79.61], [x - .24, 79.61], [x - .38, 79.09]], 0, .21, relief);
      for (const e of [-1, 1]) roll(F, f, x + e * .23, 79.45, .22, .17, .47, trim, e, { turns: 1.2, n: 10 });
      F.block(f, x - .12, 78.08, x + .12, 79.24, .21, .34, trim);
    });
  }
  F.cornice(outline.slice(0, 2), [[0, 80.7], [.32, 80.89], [1.37, 81.05], [1.4, 81.32], [1.58, 81.4], [1.58, 82.83], [1.68, 82.95], [1.68, EDGE], [0, EDGE]], china, { closed: false });
  for (const u of [0, W]) {
    F.quad(f(u, 80.7), f(u, 81.05, 1.37), f(u, 81.4, 1.58), f(u, 81.4), trim);
    F.quad(f(u, 81.4), f(u, 81.4, 1.58), f(u, EDGE, 1.68), f(u, EDGE), trim);
  }
  F.rect(f, 0, 82.81, W, EDGE, 0, china);
}

function returns(F) {
  for (let i = 1; i < sides.length; i++) {
    const f = sides[i], L = f.l, mid = L / 2, court = i === 3 || i === 9, rear = i === 6;
    const cols = rear ? bays : L > 8 ? [mid - 1.78, mid + 1.78] : [mid - .85, mid + .85];
    const foot = [1, 5].includes(i) ? 52.05 : 39.75;
    // Set the lower party walls just inside the lot, clear of the wall the neighbouring tile draws.
    const d = [1, 5, 7, 11].includes(i) ? -.055 : 0;
    F.rect(f, 0, FOOT, L, foot, d, render);
    if (d) {
      F.quad(f(0, foot, d), f(L, foot, d), f(L, foot), f(0, foot), render);
      for (const u of [0, L]) F.quad(f(u, FOOT, d), f(u, FOOT), f(u, foot), f(u, foot, d), render);
    }
    // In the court, four groups of three lights over four pairs of narrow windows.
    const windows = (lo, hi, centres, w, openings) => {
      F.grid(f, 0, L, lo, hi, centres, openings, { wall: render, w, panes, deep: .19, lit: .09, id: 840 + i });
      for (const m of centres) for (const [z, h] of openings) {
        const a = m - w / 2, b = m + w / 2;
        F.rect(f, a, h - .73, b, h - .65, -.12, relief);
        if (w > 2) F.bars(f, [a, z, b, h], 3, 1, -.19, .14, trim, .19);
        F.fine(() => {
          F.bar(f, a - .04, z - .08, b + .04, z, 0, .085, relief);
          if (w < 2) F.bars(f, [a, z, b, h], court ? 2 : 3, 1, -.18, .047, trim);
        });
      }
    };
    if (court) {
      const groups = [.125, .375, .625, .875].map((t) => L * t);
      windows(foot, 76.65, groups.flatMap((m) => [m - .93, m + .93]), 1.36, rows.slice(0, -1));
      windows(76.65, 82.82, groups, 3.21, [[77.15, 80.1]]);
    } else windows(foot, 82.82, cols, 1.23, [...rows.slice(0, -1).filter(([z]) => z > foot), [77.15, 80.1]]);
    F.bar(f, 0, 82.43, L, 82.82, 0, .19, relief);
    if (rear) {
      F.block(f, 4.2, FOOT, 8.1, 36.2, 0, .02, tar).block(f, 16.4, FOOT, 17.6, 35.3, 0, .02, iron);
      for (let z = 32.75; z < 36; z += .28) F.rect(f, 4.2, z, 8.1, z + .03, .035, iron);
    }
  }
  F.flat(outline.map((p) => [...p, ROOF]), tar).parapet(outline, ROOF, 82.82, trim, render);
}

// Three transoms, four entrances. The two food shops south of the lobby share one transom.
const ties = [.62, 4.66, 8.77, 13.28, 17.53, W - .62];
const piers = [[0, 1.15], [8.73, 9.7], [13.2, 14.17], [W - 1.15, W]];
const shops = [
  [1.15, 8.73, 5.98, 'WELL-FED BURGER', red],
  [9.7, 13.2, M - 1.15, '736', gold],
  [14.17, 17.8, 15.32, 'SHRUBS COFFEE', white],
  [17.98, W - 1.15, 18.23, 'GOSH, SUSHI', white],
];
// Behind the food shop glass, a counter, a high shelf and pendant lamps.
function counter(F, s, a, b, z, options) {
  const f = front, back = -3.55;
  glassFront(F, s, f, a, b, z, 35.62, options);
  F.rect(f, a, z, b, 35.62, back, relief);
  for (const x of [a, b]) F.quad(f(x, z, back), f(x, z, -.3), f(x, 35.62, -.3), f(x, 35.62, back), china);
  for (const h of [z, 35.62]) F.quad(f(a, h, -.3), f(b, h, -.3), f(b, h, back), f(a, h, back), h === z ? stone : trim);
  F.block(f, a + .24, z, b - .91, z + .98, -2.64, -2.13, oak).block(f, a + .18, z + .98, b - .85, z + 1.06, -2.7, -2.06, stone);
  F.block(f, a + .18, z + 1.45, b - .18, z + 1.54, back, -3.23, green);
  const n = Math.round((b - a) / 2);
  for (let i = 0; i < n; i++) {
    const x = a + (i + .5) * (b - a) / n;
    s.rod(f(x, 35.62, -1.51), f(x, 35.06, -1.51), .014, iron, 5);
    s.rod(f(x, 35.06, -1.51), f(x, 34.88, -1.51), .135, lit, 10);
  }
}

function street(F, s) {
  const f = front, g = (x) => s.height(f(x, 0, .5).slice(0, 2));
  F.rect(f, 0, 38.67, W, 39.68, 0, china);
  for (const [i, [a, b]] of piers.entries()) {
    const m = (a + b) / 2;
    F.block(f, a, FOOT, b, 38.67, -.46, .07, china).block(f, a, FOOT, b, 33.03, .07, .13, stone);
    F.fine(() => {
      panel(F, f, a - .09, 37.91, b + .09, 38.61, .07, relief, { garland: true });
      for (const e of [-1, 1]) roll(F, f, m + e * .43, 38.46, .19, .08, .32, trim, e, { turns: 1.45, n: 15 });
      if (i === 1 || i === 2) F.block(f, m - .16, 34.05, m + .16, 34.32, .07, .1, iron).rect(f, m - .1, 34.16, m + .1, 34.2, .11, gold);
    });
    if (!i) continue;
    const l = piers[i - 1][1];
    F.quad(f(l, 38.67, -.13), f(a, 38.67, -.13), f(a, 38.67), f(l, 38.67), green);
    F.rect(f, l, 36.53, a, 38.67, -.13, panes[3]).bars(f, [l, 36.53, a, 38.67], i === 2 ? 2 : 4, 1, -.13, .1, green, .16);
    F.fine(() => F.bars(f, [l, 36.53, a, 38.67], i === 2 ? 10 : 20, 3, -.13, .022, relief, .035));
  }
  // An invented initial in the lit sign over the north shop.
  const yellow = { c: '#f7bf43', glow: .95 };
  const diamond = (i, r) => f(3.19 + r * Math.cos(i * Math.PI / 2), 37.64 + r * Math.sin(i * Math.PI / 2), .11);
  for (let i = 0; i < 4; i++) F.quad(diamond(i, .63), diamond(i, .71), diamond(i + 1, .71), diamond(i + 1, .63), yellow);
  sign(F, f, 'W', 3.19, 37.42, .43, .12, red);
  F.block(f, 17.8, FOOT, 17.98, 36.59, -.45, .02, green);
  for (const [i, [a, b, door, word, colour]] of shops.entries()) {
    const m = (a + b) / 2, z = Math.max(g(a), g(b)) + .015, lobby = i === 1, bar = lobby ? oak : green;
    if (F.part !== 'fine') {
      const options = { d: -.3, doors: [door], land: (x, y) => s.height([x, y]), bar, bay: 1.62 };
      if (lobby) room(F, s, f, a, b, z, 35.62, { ...options, deep: 4.3, id: 736 });
      else counter(F, s, a, b, z, options);
    }
    F.block(f, a, 35.62, b, 36.54, -.31, .015, green);
    const h = [.41, .29, .236, .265][i];
    sign(F, f, word, m, 35.76, h, .055, colour);
    F.fine(() => {
      if (lobby) {
        for (const u of [door + .52, door + 1.78]) for (const h of [.75, .87]) F.bar(f, u - .47, z + h, u + .47, z + h + .044, -.21, -.14, gold);
        sign(F, f, 'HARBOUR BLOCK', m, 36.15, .16, .055, trim);
      } else {
        for (const u of [door, door + 2.26]) F.rect(f, u - .037, z, u + .037, z + 2.35, -.175, green);
        F.bar(f, a, 35.53, b, 35.61, -.28, 0, iron);
      }
    });
  }
  // A shallow glazed marquee hung from round ties, with the slightly higher lip above the central doors.
  F.glass(canopy).quad(f(.39, 36.76, .08), f(W - .39, 36.76, .08), f(W - .39, 36.61, 2.38), f(.39, 36.61, 2.38), canopy);
  for (const [a, b, h] of [[.34, 8.64, 36.65], [8.64, 14.26, 36.76], [14.26, W - .34, 36.65]]) F.block(f, a, 36.38, b, h, 2.31, 2.46, green);
  for (const u of ties) {
    F.block(f, u - .047, 36.48, u + .047, 36.62, .02, 2.32, green);
    if (F.part !== 'fine') {
      s.rod(f(u, 39.13, .12), f(u, 36.64, 2.35), .024, iron, 6);
      s.rod(f(u, 39.13, 0), f(u, 39.13, .14), .19, iron, 12);
    }
    F.fine(() => F.block(f, u - .135, 36.66, u + .135, 36.81, 2.16, 2.39, iron).rect(f, u - .085, 36.68, u + .085, 36.77, 2.4, lit));
  }
}

// The light on the two low bands follows the night view from the opposite sidewalk.
function lighting(s) {
  const lamps = ties.map((x) => ({ at: front(x, 36.88, 2.27), c: '#fff3d9', power: 1.4 }));
  wash(s, [[sheetOn(front, 0, 38.67, W, 39.58, .04), 38, 3, lamps], [sheetOn(front, 0, 42.1, W, 42.95, .04), 38, 3, lamps],
    ...piers.map(([a, b]) => [sheetOn(front, a, 36.76, b, 38.67, .1), 3, 5, lamps])]);
  s.flag('canada', ...pt(M, 5.1), 111.87, 2.55);
}

// Twelve black bars stop at the inner ring. The minute lights are square openings in the outside ring.
function clock(F, f) {
  const c = f.l / 2, p = (t, r, d) => f(c + r * Math.sin(t), DIAL + r * Math.cos(t), d), tick = Math.PI / 30;
  for (let i = 0; i < 60; i++) {
    const a = i * tick, b = a + tick, ring = (r, w, d) => F.quad(p(a, r - w, d), p(b, r - w, d), p(b, r, d), p(a, r, d), iron);
    F.tri(p(0, 0, .055), p(b, R, .055), p(a, R, .055), dial);
    ring(R, .32, .101); ring(1.59, .094, .104);
    if (!(i % 5)) F.quad(p(a - .048, 1.54, .118), p(a + .048, 1.54, .118), p(a + .033, R, .118), p(a - .033, R, .118), iron);
    else F.fine(() => F.quad(p(a - .019, 3.1, .114), p(a + .019, 3.1, .114), p(a + .019, 3.25, .114), p(a - .019, 3.25, .114), dial));
  }
  F.block(f, c - .165, DIAL - .165, c + .165, DIAL + .165, .06, .15, iron);
}

function tower(F, s) {
  const behind = rect(6.08, 17.1, 18.2, 23.56);
  F.prism(behind, ROOF - .06, 85.54, render, tar);
  for (const q of [rect(10.4, 32.6, 14.5, 36.5), rect(4.8, 27.84, 9.1, 30.3)]) F.prism(q, ROOF - .06, 84.71, render, tar);
  for (const [i, f] of walls(attic).entries()) {
    const h = f.l / 2, mid = i % 2 ? [h - 2.62, h + 2.62] : [h - 4.33, h, h + 4.33];
    F.grid(f, 0, f.l, ROOF, 92.18, mid, [[83.57, 86.41], [87.14, 89.98]], { wall: china, panes, w: 3.3, deep: .22, lit: .12, id: i + 407, rail: relief });
    for (const x of mid) for (const z of [83.57, 87.14]) F.bars(f, [x - 1.65, z, x + 1.65, z + 2.84], 3, 1, -.22, .11, trim, .19);
  }
  F.flat(attic.map((p) => [...p, 91.92]), tar).parapet(attic, 91.92, 92.18, trim);
  F.cornice(attic, [[0, 90.47], [.35, 90.65], [.42, 90.82], [.42, 91.72], [.59, 91.86], [.59, 92.18], [0, 92.18]], trim);
  F.prism(shaft, 91.9, 103.8, china, tar);
  for (const f of faces) {
    clock(F, f);
    for (const e of [-1, 1]) for (const j of [-1, 1]) {
      const x = f.l / 2 + 3.04 * e, z = DIAL + 3.04 * j;
      F.shape(f, [[x + e * .42, z + j * .42], [x + e * .42, z - j * 1.67], [x - e * 1.67, z + j * .42]], 0, .085, relief);
      F.fine(() => roll(F, f, x - e * .08, z - j * .08, .34, .08, .22, trim, e, { turns: 1.2, n: 12 }));
    }
    cartouche(F, f, f.l / 2, 103.39, 104.83, 1.3, .39, { trim, carved: relief, hollow: stain });
    brackets(F, f, 0, f.l, 101.66, 102.19, .17, .53, trim, { every: .39, w: .19 });
    for (const x of [.29, f.l / 2, f.l - .29]) {
      F.block(f, x - .29, 103.32, x + .29, 104.38, -.1, .37, trim);
      F.fine(() => { for (const e of [-1, 1]) roll(F, f, x + e * .19, 103.83, .235, .36, .53, relief, e); });
    }
    F.fine(() => {
      for (const z of [104.09, 104.38]) F.bar(f, .16, z, f.l - .16, z + .043, -.13, -.07, iron);
      for (let i = 1; i <= 7; i++) F.bar(f, i - .02, 103.8, i + .02, 104.43, -.13, -.07, iron);
    });
  }
  F.cornice(shaft, [[0, 101.12], [.31, 101.36], [.31, 102.09], [.65, 102.24], [.65, 102.45], [.26, 102.51], [.26, 103.35], [.38, 103.55], [.38, 103.81], [0, 103.81]], relief);
  if (F.part !== 'fine') {
    const mast = pt(M, 5.1);
    s.rod([...mast, 103.8], [...mast, 112.04], .065, iron, 7);
  }
}

// The map uses six distant boxes for this building. Retain the stepped silhouette within their sixty triangles.
function far(s) {
  const F = new Front(s);
  F.prism(rect(0, 0, W, 38.24), FOOT, EDGE, china, tar).prism(attic, EDGE, 92.18, trim, tar).prism(shaft, 92.18, 103.8, relief, tar);
  for (const f of faces) {
    const p = (i) => f(f.l / 2 + R * Math.sin(i * Math.PI / 4), DIAL + R * Math.cos(i * Math.PI / 4), .1);
    for (let i = 1; i < 7; i++) F.tri(p(0), p(i + 1), p(i), iron);
  }
  for (const z of [36.7, 43.4, 80.95]) F.rect(front, 0, z - .47, W, z, .18, z < 40 ? green : relief);
  F.done();
}

export function build(s) {
  s.solid(outline, ROOF).solid(attic, 91.92).solid(shaft, 103.8);
  for (const x of [4.2, M, 18.6]) s.lamp(...pt(x, -1.35), 36.21, 3.5, { reach: 7, power: .48, glow: false });
  visited(s, pt(M, 5.1), 205, [lighting]);
  hands(s, faces.map((f) => [f, f.l / 2, DIAL, R, .14]), iron, { reach: 210 });
  const draw = (site, part) => { const F = new Front(site, part); offices(F); returns(F); street(F, site); tower(F, site); F.done(); };
  later(s, [{ at: [at.x, at.y, 69], r: 46, far, near: (d) => draw(d, 'main'), fine: (d) => draw(d, 'fine') }], { from: 410 });
}
