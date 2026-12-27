// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 736 Granville Street, 1912. Source: OpenStreetMap outline via Overture, CanElevation scan (28 August 2018, GPS samples from
// tile bc_092g025_3_4_2). Both the scan and the lot give 22.9 m. Register the scan to the party walls at 710 and 798:
// the north edge in the scan is 1.5 m further north. Sills, marquee, main roof, tower and mast heights are in city metres.
// Photos, dates and credits in docs/OLD-BUILDINGS.md. Estimated: depths of trim, colours, rear, south windows from the north,
// shop fittings, lamp levels, carving, projecting courses and blinds. Sign names are invented.
// The clock radius is estimated at 3.6 m. The tubes are still visible in 2026. Lighting them as in 2007 and 2012 is an estimate.
// 3D made with: GPT Astra 6.3
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, pick, rnd, walls } from '../../../src/world/front.js';
import { cartouche, console as consoleBracket, courses, roll, sash, sheet } from '../../../src/world/classical.js';
import { hands } from '../../../src/world/clockface.js';
import { tubeMesh } from '../../../src/world/neon.js';
import { onWall, pane, write } from '../../../src/world/oldshops.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { later, visited } from '../../../src/world/later.js';
import { sheetOn, wash } from '../../../src/world/wash.js';

export const at = { x: 179.3, y: -306.1, radius: 26 };
// x from north to south along the front, y into the building. The two courts leave the offices in an H.
const front = frame([173.88, -284.6], [157.74, -300.84]), W = front.l, M = W / 2;
const pt = (x, y) => front(x, 0, -y).slice(0, 2), rect = (a, b, c, d) => [pt(a, b), pt(c, b), pt(c, d), pt(a, d)];
const outline = [[0, 0], [W, 0], [22.875, 11.57], [18.96, 11.57], [18.9, 28.65], [23.309, 28.64], [23.28, 38.25], [-.11, 38.24], [-.08, 28.34], [3.75, 28.34], [3.81, 11.63], [-.04, 11.63]].map(([x, y]) => pt(x, y));
const sides = walls(outline), attic = rect(M - 6.95, 4.45, M + 6.95, 17.15), shaft = rect(M - 4.12, 4.46, M + 4.12, 12.7);
const faces = walls(shaft), DIAL = 97.34, R = 3.6, FOOT = 31.4, ROOF = 82.24, EDGE = 83.08;
const china = { c: '#d6d2c5', r: .46 }, trim = { c: '#e2ded1', r: .43 }, relief = { c: '#c7bead', r: .58 }, stain = { c: '#958871', r: .82 };
const render = { c: '#919889', r: .94 }, tar = { c: '#686965', r: 1 }, stone = { c: '#878680', r: .64, finish: FINISH.stone };
const wood = { c: '#ddd4bc', r: .56 }, joint = { c: '#776e5c', r: .9 }, ashlar = { ...china, finish: FINISH.ashlar };
const iron = { c: '#20272b', r: .45, m: .35 }, green = { c: '#1d3935', r: .43, m: .35 }, gold = { c: '#b58b4f', r: .37, m: .55 }, oak = { c: '#855734', r: .59, finish: FINISH.boards };
const canopy = { c: '#7d9c93', thin: true }, dial = { c: '#bdd2ce', r: .3 }, lit = { c: '#ffe1ac', glow: 1.1 }, red = { c: '#e04331', glow: 1.3 }, white = '#eee7d8';
// A smooth pane with a lamp uses the office interior in site.js, with dark glass during the day.
const panes = [{ c: '#6c6050', r: .105, m: .22, glow: .67 }, ...['#394146', '#475154', '#293437', '#636560'].map((c) => ({ c, r: .15, m: .22 }))];
const blind = ['#817e6f', '#b6b09d', '#a6a296'].map((c) => ({ c, r: .74 }));
const sills = [40.05, 43.52, 46.76, 50.1, 53.45, 56.77, 60.15, 63.52, 66.89, 70.23, 73.59, 77.15];
const rows = sills.map((z, i) => [z, z + (i === 11 ? 1.86 : 2.04)]), bays = Array.from({ length: 7 }, (_, i) => M + (i - 3) * 3.07);
const sign = (F, f, word, x, z, h, d, style) => letters(F, f, word, x - textWidth(word, h) / 2, z, h, d, style);

// The short courses stand proud of the tall ones. The joints keep stepping across the width of each pier.
function pier(F, a, b) {
  const f = front, d = .16, band = .034;
  F.bar(f, a, 43.39, b, 75.67, 0, d, china);
  for (let k = 1; k <= 10; k++) {
    const z = k === 1 ? 43.39 : sills[k], step = (sills[k + 1] - z) / 6;
    for (let j = 0; j < 6; j++) {
      const h = z + j * step;
      if (h + .19 > 75.67) break;
      F.rect(f, a, h, b, h + .17, d + band, trim);
      F.fine(() => {
        F.quad(f(a, h, d), f(b, h, d), f(b, h, d + band), f(a, h, d + band), relief);
        F.quad(f(a, h + .17, d + band), f(b, h + .17, d + band), f(b, h + .19, d), f(a, h + .19, d), joint);
        for (const u of [.18, .82]) {
          const x = a + (b - a) * u;
          F.rect(f, x - .008, h + .19, x + .008, Math.min(h + step, 75.67), d + .015, stain);
        }
        const m = (a + b) / 2;
        F.rect(f, m - .008, h, m + .008, h + .17, d + band + .015, stain);
      });
    }
  }
  for (const [lo, hi, w, out] of [[75.67, 75.78, .03, .21], [75.78, 75.96, .065, .25], [75.96, 76.4, .1, .3]]) {
    F.block(f, Math.max(0, a - w), lo, Math.min(W, b + w), hi, 0, out, trim, { top: false });
  }
}

// The name on the tile band, in even strokes with short flared ends. Draw it with the shop lettering.
function nameBand(F) {
  if (F.mute) return;
  const stem = 'M17 12v76', bow = 'M17 12h40c33 0 33 37 0 37h-40';
  const strokes = {
    H: stem + 'M83 12v76M17 50h66', A: 'M12 88l38-76 38 76M26 61h48',
    R: stem + bow + 'M48 49c20 0 21 39 41 39', B: stem + bow + 'M55 49c39 0 39 39 0 39h-38',
    O: 'M50 11a37 39 0 1 1 0 78a37 39 0 1 1 0-78z', U: 'M16 12v44c0 44 68 44 68 0v-44',
    L: stem + 'h65l7-8', C: 'M83 23c-22-24-69-11-69 27s47 51 69 27', K: stem + 'M17 58l68-46M44 40l42 48',
  };
  const top = { H: [17, 83], R: [17], B: [17], U: [16, 84], L: [17], K: [17, 85] };
  const feet = { H: [17, 83], A: [12, 88], R: [17], B: [17], L: [17], K: [17, 86] };
  const ink = [32, 39, 43], parts = [];
  let x = 0;
  for (const c of 'HARBOUR BLOCK') {
    if (c === ' ') { x += 130; continue; }
    const d = strokes[c].replace(/M(\d+)/g, (_, u) => 'M' + (x + Number(u)));
    parts.push({ d, ink, line: 11 });
    for (const u of top[c] || []) parts.push({ d: 'M' + (x + u - 9) + ' 8h18l-5 9h-8z', ink });
    for (const u of feet[c] || []) parts.push({ d: 'M' + (x + u - 9) + ' 92h18l-5-9h-8z', ink });
    x += 100;
  }
  write(F, onWall(front, M - 6.65, 42.08, M + 6.65, 43.08, .08), 'HARBOUR BLOCK', iron.c, { art: { wide: 1330, parts } });
}

function offices(F) {
  const f = front;
  // Lit runs from the street photo of 29 September 2012, from the lowest row up. Today's use is an estimate.
  const lights = ['......x', '...x...', '.....xx', 'xxxx...', '.xxxxx.', '.......', '.......', '...x...', '.......', '..xx...', '.......', 'xxxxxxx'];
  for (let i = 0; i <= bays.length; i++) {
    const a = i ? bays[i - 1] + .96 : 0, b = i === bays.length ? W : bays[i] - .96;
    F.rect(f, a, 39.68, b, 82.82, 0, china);
    pier(F, a, b);
    F.fine(() => {
      for (let j = 0; j < 5; j++) {
        const z = 39.97 + j * .435, m = a + (b - a) * (j % 2 ? .5 : .27);
        F.rect(f, a, z, b, z + .018, .008, joint).rect(f, m, z, m + .016, z + .435, .008, joint);
      }
    });
  }
  for (const [lo, hi, d] of [[39.59, 39.97, .27], [43.01, 43.39, .33], [76.4, 76.95, .4]]) {
    F.cornice(outline.slice(0, 2), [[0, lo], [d * .7, lo + .09], [d * .7, hi - .13], [d, hi - .09], [d, hi], [0, hi]], trim, { closed: false });
    F.fine(() => {
      F.rect(f, 0, hi - .145, W, hi - .12, d * .7 + .018, stain);
      for (let j = 0; j < 124; j++) {
        const x = .1 + j * .183, h = rnd(17, j) ** 3 * .18;
        F.rect(f, x, hi - .135 - h, x + .028, hi - .12, d * .7 + .022, stain);
      }
    });
  }
  for (let i = 1; i < 28; i++) {
    const x = W * i / 28;
    F.rect(f, x - .009, 42.1, x + .009, 43.01, .007, joint).rect(f, x - .009, 38.67, x + .009, 39.59, .007, joint);
  }
  F.bar(f, 0, 42.09, W, 42.16, 0, .13, relief);
  nameBand(F);
  for (const [i, m] of bays.entries()) for (const [k, [z, h]] of rows.entries()) {
    const a = m - .96, b = m + .96, on = lights[k][i] === 'x';
    const pane = on ? panes[0] : pick(panes, 0, 736, Math.round(m * 9), k);
    F.hole(f, a, k ? rows[k - 1][1] : 39.68, b, k === 11 ? 82.82 : h, [a, z, b, h], .43, { wall: china, pane });
    F.bar(f, a - .02, z - .12, b + .02, z, 0, .09, trim);
    if (!on && rnd(736, i, k) > .38) F.rect(f, a, h - .19 - 1.55 * rnd(i, k, 56), b, h, -.41, blind[k % 3]);
    sash(F, f, a, b, z, h, -.43, wood);
    if (k < 2 || k === 11) continue;
    F.block(f, m - .74, z - .97, m + .74, z - .37, 0, .067, china);
    F.fine(() => {
      F.rect(f, m - .77, z - 1.02, m + .77, z - .98, .01, stain).rect(f, m - .008, z - .97, m + .008, z - .37, .082, stain);
      for (const x of [m - .31, m + .31]) F.rect(f, x, z - 1.26, x + .016, z - 1.02, .01, joint);
    });
  }
  cornice(F);
}

// Six slender carved pendants between the windows. Only the draped silhouette and its main folds are clear in the photos.
function cornice(F) {
  const f = front;
  for (let i = 0; i < 8; i++) {
    const x = M + (i - 3.5) * 3.07, end = !i || i === 7, w = end ? .62 : .49;
    F.block(f, x - w, 80.15, x + w, 81.13, 0, 1.48, relief, { top: false });
    F.block(f, x - w - .07, 80.28, x + w + .07, 80.87, 1.48, 1.56, trim, { top: false, back: false });
    F.block(f, x - .33, 79.55, x + .33, 80.15, 0, .65, trim, { top: false });
    F.block(f, x - w, 82.48, x + w, 83.61, -.39, .36, china, { back: true, under: false });
    F.block(f, x - w - .08, 83.61, x + w + .08, 83.79, -.48, .45, trim, { back: true });
    if (end) {
      consoleBracket(F, f, x, 1.01, 78.86, 80.15, .02, 1.27, trim);
      F.fine(() => { for (const e of [-1, 1]) roll(F, f, x + e * .28, 79.69, .25, 1.13, 1.37, relief, e, { back: false }); });
    } else {
      F.block(f, x - .3, 77.02, x + .3, 79.55, 0, .16, trim);
      F.fine(() => {
        // Sections through the taper, gathered cloth, shoulders and head. Leave the face plain.
        const sections = [[77.34, .015, .04], [77.79, .125, .14], [78.04, .235, .24], [78.43, .145, .22], [78.81, .27, .32], [78.97, .26, .26], [79.035, .09, .21], [79.12, .136, .32], [79.32, .165, .33], [79.44, .115, .2], [79.465, .01, .025]];
        F.s.kit.loft(sections.map(([z, w, out]) => Array.from({ length: 9 }, (_, k) => {
          const t = k * Math.PI / 8, fold = z < 78.97 && k % 2 ? .79 : 1;
          const [east, north] = f(x - w * Math.cos(t), z, .155 + out * fold * Math.sin(t));
          return [east, z, -north];
        })), relief, { keep: true });
      });
    }
  }
  // The deep front moulding stops at the painted sides. Close its two cut ends.
  const profile = [[0, 80.7], [.32, 80.89], [1.37, 81.05], [1.4, 81.32], [1.58, 81.4], [1.58, 81.66], [1.36, 81.73], [1.36, 82.2], [1.61, 82.31], [1.61, 82.47], [0, 82.47]];
  F.cornice(outline.slice(0, 2), profile, trim, { closed: false });
  sheet(F, frame(outline[0], pt(0, -1)), profile, 0, trim);
  sheet(F, frame(outline[1], pt(W, 1)), profile.map(([out, z]) => [-out, z]), 0, trim);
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
    // Six triplets over three groups of four in the north court (2015). The south arrangement is inferred.
    const windows = (lo, hi, centres, w, openings) => {
      F.grid(f, 0, L, lo, hi, centres, openings, { wall: render, w, panes, deep: .22, lit: .09, id: 840 + i });
      for (const m of centres) for (const [z, h] of openings) {
        const a = m - w / 2, b = m + w / 2;
        const triplet = court && h - z > 2.5;
        sash(F, f, a, b, z, h, -.22, wood, triplet ? 1 : court ? 2 : 3);
        if (triplet) for (const x of [m - w * .23, m + w * .23]) F.rect(f, x - .1, z, x + .1, h, -.09, wood);
        F.rect(f, a - .03, z - .075, b + .03, z, .028, relief);
        if (h - z > 2.5) F.rect(f, a, h - .8, b, h - .74, -.13, wood);
      }
    };
    if (court) {
      const span = L / 3, groups = [.5, 1.5, 2.5].map((t) => span * t);
      windows(foot, 76.65, groups.flatMap((m) => [-1.5, -.5, .5, 1.5].map((j) => m + j * span * .233)), 1.01, rows.slice(0, -1));
      windows(76.65, 82.82, groups.flatMap((m) => [m - .231 * span, m + .231 * span]), .41 * span, [[77.15, 80.1]]);
    } else windows(foot, 82.82, cols, 1.23, [...rows.slice(0, -1).filter(([z]) => z > foot), [77.15, 80.1]]);
    if (rear) {
      F.block(f, 4.2, FOOT, 8.1, 36.2, 0, .02, tar).block(f, 16.4, FOOT, 17.6, 35.3, 0, .02, iron);
      for (let z = 32.75; z < 36; z += .28) F.rect(f, 4.2, z, 8.1, z + .03, .035, iron);
    }
  }
  const back = [...outline.slice(1), outline[0]];
  F.cornice(back, [[0, 76.42], [.15, 76.66], [.15, 76.95], [0, 76.95]], render, { closed: false });
  F.cornice(back, [[0, 81.73], [.18, 81.87], [.18, 82.28], [.34, 82.38], [.34, 82.62], [0, 82.62]], trim, { closed: false });
  F.flat(outline.map((p) => [...p, ROOF]), tar).parapet(outline, ROOF, 82.82, trim, render);
}

// Three transoms, four entrances. The two food shops south of the lobby share one transom.
const ties = [.62, 4.66, 8.77, 13.28, 17.53, W - .62];
const piers = [[0, 1.15], [8.73, 9.7], [13.2, 14.17], [W - 1.15, W]];
const shops = [
  [1.15, 8.73, 5.98, 2.26, 'quick', 734],
  [9.7, 13.2, M - 1.15, 2.3, 'lobby', 736],
  [14.17, 17.8, 15.99, 1.21, 'cafe', 738],
  [17.98, W - 1.15, 18.23, 1.21, 'food', 742],
];
const paper = { c: '#efe1c1', r: .79, glow: .04 }, clear = { c: '#b5c5c2', thin: true }, brass = { c: '#ceb171', r: .28, m: .6 };

// The 2013 doorway. A long hall, two arched lights in the oak doors and three brass bars on each leaf.
function entrance(F, a, b, z, q) {
  const f = front, e = -6, head = z + 3.06;
  F.glass(clear).rect(f, a, z, b, head, -.41, clear);
  F.rect(f, a, z, b, head, e, relief);
  F.quad(f(a, z, -.41), f(b, z, -.41), f(b, z, e), f(a, z, e), stone);
  F.quad(f(a, head, e), f(b, head, e), f(b, head, -.41), f(a, head, -.41), paper);
  F.quad(f(a, z, -.41), f(a, z, e), f(a, head, e), f(a, head, -.41), paper);
  F.quad(f(b, z, e), f(b, z, -.41), f(b, head, -.41), f(b, head, e), paper);
  F.rect(f, M - .74, z, M + .74, z + 2.35, e + .03, iron);
  for (const x of [M - .69, M + .02]) F.rect(f, x, z, x + .67, z + 2.29, e + .055, stain);
  for (const d of [-1.38, -3.26, -5.14]) F.block(f, M - .28, head - .085, M + .28, head, d - .21, d + .21, lit, { top: false });
  for (const x of [q, q + 2.3]) F.bar(f, x - .06, z, x + .06, head, -.45, -.25, green);
  F.bar(f, a, z + 2.42, b, z + 2.52, -.41, -.24, green);
  sign(F, f, 'HARBOUR BLOCK', M, z + 2.8, .214, -.375, iron);
  sign(F, f, '736', M, z + 2.58, .18, -.385, iron);
  for (const x of [q + .06, q + 1.15]) {
    const m = x + .545;
    for (const u of [x, x + .98]) F.bar(f, u, z, u + .11, z + 2.42, -.42, -.29, oak);
    F.bar(f, x + .11, z, x + .98, z + .19, -.41, -.29, oak);
    const arc = Array.from({ length: 13 }, (_, i) => [m + .435 * Math.cos(i * Math.PI / 12), z + 2.17 + .14 * Math.sin(i * Math.PI / 12)]);
    F.shape(f, [...arc, [x + .11, z + 2.42], [x + .98, z + 2.42]], -.41, -.29, oak);
    F.fine(() => {
      for (const h of [.81, .93, 1.05]) F.bar(f, x + .025, z + h, x + 1.065, z + h + .035, -.29, -.22, brass);
      for (const u of [x + .04, x + 1.015]) F.bar(f, u, z + .76, u + .032, z + 1.14, -.29, -.215, gold);
    });
  }
  F.fine(() => F.block(f, b - .51, z + .79, b - .09, z + 1.49, -.39, -.22, iron).rect(f, b - .46, z + 1.12, b - .14, z + 1.41, -.21, relief));
}

// The same clear rooms, menus, seats and lamps as other shops of each trade. The fitted frames and signs follow the August 2026 front.
function shop(F, a, b, z, q, width, type, seed) {
  const f = front, quick = type === 'quick', cafe = type === 'cafe', top = 35.62;
  // The shop shader takes the full storey height and puts its ceiling at 86 percent of that.
  pane(F, f, a, z, b, top, -.41, { x: a, z, W: b - a, H: (top - z) / .86, type, seed });
  F.bar(f, a, top - .1, b, top, -.44, -.19, green);
  for (const x of [q, q + width]) F.bar(f, x - .055, z, x + .055, top, -.44, -.23, green);
  if (quick) F.bar(f, q + 1.09, z, q + 1.17, z + 2.4, -.42, -.27, green);
  F.bar(f, q, z + 2.34, q + width, z + 2.43, -.4, -.21, green);
  F.rect(f, q, z, q + width, z + .13, -.29, stone);
  for (const [l, r] of [[a, q - .055], [q + width + .055, b]]) {
    if (r - l < .1) continue;
    F.block(f, l, z, r, z + (quick ? .2 : .38), -.44, -.19, green);
    if (r - l > 3) F.bar(f, (l + r) / 2 - .035, z, (l + r) / 2 + .035, top, -.4, -.26, iron);
  }
  const m = (a + b) / 2;
  if (quick) {
    F.block(f, m - 2.12, 35.54, m + 2.12, 36.25, -.17, .09, iron);
    sign(F, f, 'WELL-FED BURGER', m, 35.7, .385, .111, red);
    write(F, onWall(f, a + .57, z + 2.03, a + 1.61, z + 2.49, -.34), 'OPEN', red.c, { font: 'narrow', type, lit: 2 });
  } else if (cafe) {
    F.block(f, a, 35.55, b, 36.17, -.18, .07, iron);
    write(F, onWall(f, a + .12, 35.5, m + .27, 36.23, .091), 'Shrubs.', white, { font: 'heavy', lit: 1 });
    write(F, onWall(f, m + .37, 35.62, b - .14, 36.05, .091), 'COFFEE', paper.c, { font: 'plain', space: .1, lit: 1 });
  } else {
    F.block(f, a, 35.58, b, 36.13, -.16, .1, paper);
    write(F, onWall(f, a + .3, 35.48, b - .3, 36.24, .119), 'Gosh, Sushi', '#9c392b', { font: 'italic', type });
    F.rect(f, q + width + .06, z + .38, b, z + .87, -.385, paper);
  }
  F.fine(() => {
    for (const u of quick ? [q + .98, q + 1.28] : [q + width - .16]) F.bar(f, u - .018, z + .83, u + .018, z + 1.49, -.39, -.2, brass);
  });
  // Small window cards, each with a different heading and colour.
  const x = quick ? a + 1.08 : cafe ? a + .69 : b - .56, h = z + (quick ? 1.04 : 1.28), ink = quick ? { c: '#ae372a', r: .8 } : cafe ? green : iron;
  F.rect(f, x - .27, h, x + .27, h + .72, -.383, paper).rect(f, x - .24, h + .34, x + .24, h + .68, -.367, ink);
  write(F, onWall(f, x - .21, h + .4, x + .21, h + .62, -.351), quick ? 'COMBO' : cafe ? 'ICED' : 'LUNCH', white, { type });
  write(F, onWall(f, x - .23, h + .06, x + .23, h + .28, -.365), quick ? 'FRIES + DRINK' : cafe ? 'COLD BREW' : 'BENTO', ink.c, { type, font: 'narrow' });
}

function capital(F, s, a, b) {
  const f = front, m = (a + b) / 2;
  F.block(f, a - .045, 37.69, b + .045, 37.93, .07, .17, relief);
  F.block(f, a - .02, 37.93, b + .02, 38.44, .07, .195, china);
  F.block(f, a - .13, 38.44, b + .13, 38.59, .07, .35, trim);
  F.block(f, a - .16, 38.59, b + .16, 38.67, .07, .41, china);
  F.fine(() => {
    for (const e of [-1, 1]) roll(F, f, m + e * .452, 38.32, .186, .13, .397, trim, e, { turns: 1.6, n: 20, back: false });
    for (const [drop, radius] of [[.11, .033], [.245, .066]]) {
      const points = Array.from({ length: 9 }, (_, j) => {
        const t = j / 4 - 1, [x, y, z] = f(m + t * .38, 38.34 - drop * (1 - t * t), .32);
        return [x, z, -y];
      });
      s.kit.tube(points, radius, trim, 16, 7);
    }
  });
}

function street(F, s) {
  const f = front, g = (x) => s.height(f(x, 0, .5).slice(0, 2));
  F.rect(f, 0, 38.67, W, 39.68, 0, china);
  F.bar(f, 0, 38.66, W, 38.74, 0, .16, trim);
  for (const [i, [a, b]] of piers.entries()) {
    const m = (a + b) / 2;
    F.block(f, a, FOOT, b, 33.18, -.46, .13, stone);
    F.quad(f(a, 33.18, -.46), f(a, 33.18, .07), f(a, 38.67, .07), f(a, 38.67, -.46), china);
    F.quad(f(b, 33.18, .07), f(b, 33.18, -.46), f(b, 38.67, -.46), f(b, 38.67, .07), china);
    courses(F, f, a, b, 33.18, 38.67, .07, [33.24, 33.79, 34.05, 34.58, 34.84, 35.39, 35.65, 36.2, 36.46, 37.03, 37.3], [], china, { gap: .037, deep: .045, shade: joint });
    for (const z of [33.79, 34.58, 35.39, 36.2, 37.03]) F.rect(f, m - .007, z + .037, m + .007, z + .26, .078, stain);
    capital(F, s, a, b);
    if (i === 1 || i === 2) F.block(f, m - .16, 34.05, m + .16, 34.32, .07, .1, iron).rect(f, m - .1, 34.16, m + .1, 34.2, .11, gold);
    if (!i) continue;
    const l = piers[i - 1][1];
    F.quad(f(l, 38.67, -.13), f(a, 38.67, -.13), f(a, 38.67), f(l, 38.67), green);
    // The two heavy uprights enclose a wider middle light over the entrance.
    const n = i === 2 ? 10 : 21, first = i === 2 ? 2 : 7;
    F.rect(f, l, 36.53, a, 38.67, -.13, panes[3]);
    for (let k = 1; k < n; k++) {
      const x = l + (a - l) * k / n;
      if (k === first || k === n - first) F.bar(f, x - .08, 36.53, x + .08, 38.67, -.13, .03, green);
      else F.fine(() => F.rect(f, x - .011, 36.53, x + .011, 38.67, -.104, relief));
    }
    F.fine(() => {
      for (let k = 1; k < 5; k++) F.rect(f, l, 36.53 + k * .428, a, 36.55 + k * .428, -.099, relief);
    });
  }
  const yellow = { c: '#f7bf43', glow: .7 };
  const diamond = (i, r) => f(3.19 + r * Math.cos(i * Math.PI / 2), 37.64 + r * Math.sin(i * Math.PI / 2), .11);
  for (let i = 0; i < 4; i++) F.quad(diamond(i, .63), diamond(i, .71), diamond(i + 1, .71), diamond(i + 1, .63), yellow);
  sign(F, f, 'W', 3.19, 37.42, .43, .12, red);
  F.block(f, 17.8, FOOT, 17.98, 36.59, -.45, .02, green);
  for (const [a, b, door, width, type, seed] of shops) {
    const z = Math.max(g(a), g(b)) + .015, lobby = type === 'lobby', head = lobby ? z + 3.06 : 35.62;
    F.block(f, a, head, b, 36.54, -.43, -.055, green);
    F.rect(f, a, FOOT, b, z, -.41, stone);
    for (const x of [a, b]) F.bar(f, x - .036, z, x + .036, head, -.44, -.21, green);
    const right = door + width;
    F.block(f, door, FOOT, right, z + .01, -.41, -.055, stone, { under: false });
    if (lobby) entrance(F, a, b, z, door);
    else shop(F, a, b, z, door, width, type, seed);
  }
  canopyFrame(F, s);
}

// The rounded centre projects a little farther above the doors.
function canopyFrame(F, s) {
  const f = front;
  F.glass(canopy).quad(f(.39, 36.76, .08), f(W - .39, 36.76, .08), f(W - .39, 36.61, 2.38), f(.39, 36.61, 2.38), canopy);
  for (const [a, b] of [[.34, 8.64], [W - 8.64, W - .34]]) F.block(f, a, 36.38, b, 36.65, 2.31, 2.46, green);
  const lip = [[8.64, 2.33]];
  for (const e of [-1, 1]) for (let j = 0; j <= 6; j++) {
    const t = (e < 0 ? j : 6 - j) * Math.PI / 12;
    lip.push([M + e * (M - 9.09 + .45 * Math.cos(t)), 2.46 + .45 * Math.sin(t)]);
  }
  lip.push([W - 8.64, 2.33]);
  F.prism(lip.map(([u, d]) => pt(u, -d)), 36.38, 36.76, green, green, true);
  for (const u of ties) {
    F.block(f, u - .047, 36.48, u + .047, 36.62, .02, 2.32, green);
    if (F.part !== 'fine') {
      s.rod(f(u, 39.13, .12), f(u, 36.64, 2.35), .024, iron, 6);
      s.rod(f(u, 39.13, 0), f(u, 39.13, .14), .19, iron, 12);
    }
    F.fine(() => F.block(f, u - .135, 36.66, u + .135, 36.81, 2.16, 2.39, iron).rect(f, u - .085, 36.68, u + .085, 36.77, 2.4, lit));
  }
}

function lighting(s) {
  const lamps = ties.map((x) => ({ at: front(x, 36.88, 2.27), c: '#fff3d9', power: .052 }));
  const sheets = [[sheetOn(front, 0, 36.78, W, 43.08, .082), 36, 8, lamps, (u, v) => Math.min(1, (1 - v) * 4)]];
  // Broad reflected light on the stone and the course of eggs above it. Keep the glass itself dark.
  for (const f of faces) {
    const rim = (u, r, d) => f(f.l / 2 + r * Math.sin(u * Math.PI * 2), DIAL + r * Math.cos(u * Math.PI * 2), d);
    const spill = [1, 2, 4, 5, 7, 8, 10, 11].map((i) => ({ at: rim(i / 12, R - .08, 1.68), power: .072, c: '#ff1331' }));
    sheets.push([(u, v) => rim(u, R + v * .51, .15), 24, 3, spill, (u, v) => 1 - v]);
    sheets.push([sheetOn(f, 0, 101.26, f.l, 102.56, .41), 16, 4, spill, (u, v) => Math.min(1, u * 6, (1 - u) * 6, (1 - v) * 2)]);
  }
  wash(s, sheets);
  s.flag('canada', ...pt(M, 5.1), 111.87, 2.55);
}

// Blue at the four quarter hours and along the hands, orange-red around the other eight marks and the hands.
const ember = { c: '#ff620e', r: .017, glow: .16, power: .48 }, blue = { c: '#178dff', r: .017, glow: .16, power: .51 };
function clock(F, f, runs) {
  const c = f.l / 2, p = (t, r, d) => f(c + r * Math.sin(t), DIAL + r * Math.cos(t), d), tick = Math.PI / 30;
  for (let i = 0; i < 60; i++) {
    const a = i * tick, b = a + tick;
    const ring = (r, w, d, end) => F.quad(p(a, r - w, d), p(end, r - w, d), p(end, r, d), p(a, r, d), iron);
    if (!(i % 2)) {
      F.tri(p(0, 0, .052), p(b + tick, R, .052), p(a, R, .052), dial);
      ring(1.66, .113, .124, b + tick);
    }
    ring(R, .38, .205, b);
    F.quad(p(a, R, .205), p(b, R, .205), p(b, R, 0), p(a, R, 0), iron);
    F.quad(p(b, R - .38, .052), p(b, R - .38, .205), p(a, R - .38, .205), p(a, R - .38, .052), iron);
    if (i % 5) {
      F.fine(() => F.quad(p(a - .022, R - .27, .214), p(a + .022, R - .27, .214), p(a + .022, R - .125, .214), p(a - .022, R - .125, .214), dial));
      continue;
    }
    const mark = (u, r, d) => f(c + r * Math.sin(a) + u * Math.cos(a), DIAL + r * Math.cos(a) - u * Math.sin(a), d);
    F.bar(mark, -.085, 1.6, .085, R - .38, .055, .13, iron);
    F.block(mark, -.123, R - .44, .123, R + .038, .2, .351, iron, { back: false });
    if (runs) runs.push({ p: [[-.09, -.392], [.09, -.392], [.09, .002], [-.09, .002]].map(([u, r]) => mark(u, R + r, .367)), closed: true, ...(i % 15 ? ember : blue) });
  }
  F.shape(f, Array.from({ length: 16 }, (_, i) => [c + .187 * Math.sin(i * Math.PI / 8), DIAL + .187 * Math.cos(i * Math.PI / 8)]), .06, .44, iron);
}

// Curved, framed spandrels between the circle and the square of the case.
function spandrel(F, f, e, j) {
  const corner = (x, y) => [f.l / 2 + e * x, DIAL + j * y];
  const arc = Array.from({ length: 8 }, (_, i) => {
    const a = .36 + i * (Math.PI / 2 - .72) / 7;
    return [3.82 * Math.cos(a), 3.82 * Math.sin(a)];
  });
  const carved = (points, d, out, st) => F.shape(f, points.map(([x, y]) => corner(x, y)), d, out, st);
  carved([[3.73, 3.63], [3.73, arc[0][1]], ...arc, [arc.at(-1)[0], 3.63]], 0, .065, relief);
  F.fine(() => {
    carved([[1.38, 3.54], [3.7, 3.54], [3.7, 3.61], [1.38, 3.61]], .065, .105, trim);
    carved([[3.63, 1.37], [3.7, 1.37], [3.7, 3.54], [3.63, 3.54]], .065, .105, trim);
    carved([...arc, ...arc.map(([x, y]) => [x * 1.019, y * 1.019]).reverse()], .065, .102, trim);
    roll(F, f, ...corner(3.15, 3.1), .29, .065, .135, trim, e * j, { n: 12, turns: 1, back: false });
    for (const t of [false, true]) carved([[2.93, 3.36], [2.23, 3.45], [2.55, 3.16], [2.96, 2.98]].map(([x, y]) => t ? [y, x] : [x, y]), .065, .112, trim);
  });
}

// Egg and dart below the lip. Only the exposed half of each egg faces the street.
function eggs(F, f) {
  const n = 16, width = f.l / n;
  for (let i = 0; i < n; i++) {
    const m = (i + .5) * width;
    const point = (k, z, r) => f(m + r * Math.cos(k * Math.PI / 5), z, .182 + r * Math.sin(k * Math.PI / 5));
    for (let k = 0; k < 5; k++) {
      const a = point(k, 101.45, .19), b = point(k + 1, 101.45, .19), c = point(k, 101.65, .207), d = point(k + 1, 101.65, .207);
      F.tri(f(m, 101.265, .185), b, a, trim).quad(b, a, c, d, trim).tri(d, c, f(m, 101.775, .211), trim);
    }
    F.tri(f(m + .177, 101.74, .29), f(m + width / 2, 101.27, .25), f(m + width - .177, 101.74, .29), relief);
  }
}

function tower(F, s) {
  const behind = rect(6.08, 17.1, 18.2, 23.56);
  F.prism(behind, ROOF - .06, 85.54, render, tar);
  for (const q of [rect(10.4, 32.6, 14.5, 36.5), rect(4.8, 27.84, 9.1, 30.3)]) F.prism(q, ROOF - .06, 84.71, render, tar);
  for (const [i, f] of walls(attic).entries()) {
    const h = f.l / 2, mid = i % 2 ? [h - 2.62, h + 2.62] : [h - 4.33, h, h + 4.33];
    F.grid(f, 0, f.l, ROOF, 92.18, mid, [[83.57, 86.41], [87.14, 89.98]], { wall: ashlar, panes, w: 3.3, deep: .22, lit: .12, id: i + 407, rail: relief });
    for (const x of mid) for (const z of [83.57, 87.14]) F.bars(f, [x - 1.65, z, x + 1.65, z + 2.84], 3, 1, -.22, .11, trim, .19);
  }
  F.flat(attic.map((p) => [...p, 91.92]), tar).parapet(attic, 91.92, 92.18, trim);
  F.cornice(attic, [[0, 90.47], [.35, 90.65], [.42, 90.82], [.42, 91.72], [.59, 91.86], [.59, 92.18], [0, 92.18]], trim);
  F.prism(shaft, 91.9, 103.8, ashlar, tar);
  const runs = F.part === 'fine' ? null : [];
  for (const f of faces) {
    clock(F, f, runs);
    for (const e of [-1, 1]) for (const j of [-1, 1]) spandrel(F, f, e, j);
    cartouche(F, f, f.l / 2, 103.39, 104.83, 1.3, .39, { trim, carved: relief, hollow: stain });
    F.fine(() => eggs(F, f));
    for (const x of [.29, f.l / 2, f.l - .29]) {
      F.block(f, x - .29, 103.32, x + .29, 104.38, -.1, .37, trim);
      if (x !== f.l / 2) F.fine(() => { for (const e of [-1, 1]) roll(F, f, x + e * .14, 103.88, .175, .36, .53, relief, e, { back: false, n: 10, turns: 1 }); });
    }
    F.fine(() => {
      for (const z of [104.09, 104.38]) F.bar(f, .16, z, f.l - .16, z + .043, -.13, -.07, iron);
      for (let i = 1; i <= 7; i++) F.bar(f, i - .02, 103.8, i + .02, 104.43, -.13, -.07, iron);
    });
  }
  F.cornice(shaft, [[0, 101.12], [.17, 101.26], [.17, 101.76], [.52, 101.84], [.52, 101.95], [.39, 102], [.39, 102.5], [.58, 102.56], [.58, 102.7], [.26, 102.76], [.26, 103.35], [.38, 103.55], [.38, 103.81], [0, 103.81]], relief);
  if (F.part !== 'fine') {
    // These tubes are high above the street, behind the rooftop ledge. Only the clock case catches their shine.
    s.extra.push(tubeMesh(runs, { day: 1 }));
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
  hands(s, faces.map((f) => [f, f.l / 2, DIAL, R, .33]), iron, { reach: 210, tube: ember, stripe: blue, day: 1 });
  const draw = (site, part) => { const F = new Front(site, part); offices(F); returns(F); street(F, site); tower(F, site); F.done(); };
  later(s, [{ at: [at.x, at.y, 69], r: 46, far, near: (d) => draw(d, 'main'), fine: (d) => draw(d, 'fine') }], { from: 410 });
}
