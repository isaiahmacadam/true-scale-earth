// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The church at Hastings and Homer, at 401 West Hastings since 1980, as a friendly parody: raised letters on the mirrored panels, a blade sign at
// the corner, posters in the windows, and a table on the sidewalk with a stress meter that only ever finds one thing. Name, emblem and words are
// our own. The source of the building stands in hastings-street-homer.json. What the jokes are about: free personality and stress tests offered on
// the sidewalk, the crowds that tried to run through the building in May 2026 (globalnews.ca/news/11828282), and the larger building that the
// church bought in October 2026. They are about habits, never about anybody's faith. 3D made with: Claude Opus 5.6
import { Front, frame, near } from '../../../../src/world/front.js';
import { letters, st, textWidth } from '../../../../src/world/oldfront.js';
import { onWall, write } from '../../../../src/world/oldshops.js';

const NAME = 'SIGNUPTOLOGY', NAVY = '#172b52', GOLD = '#d8b04a', WHITE = '#f4f1e8';
const navy = st(NAVY, { r: .6 }), white = st(WHITE, { r: .7 }), gold = st(GOLD, { r: .4, m: .3, glow: .45 }), steel = st('#a9afb2', { r: .35, m: .8 }), dark = st('#1d1f20', { r: .5, m: .5 }), cloth = st(NAVY, { r: .95 }), top = st('#d9d6cc', { r: .6 }), card = st('#e9dfc2', { r: .9 });
const ground = (s, p) => s.height([p[0], p[1]]);      // s.height() gives back a third number as it is
const ZONE = ['#5d9a57', '#d9a53a', '#c0392f'].map((c) => st(c, { r: .7 }));

// a clipboard with an S for a signature, on the line where one signs
const EMBLEM = { wide: 100, parts: [
  { d: 'M18 10H82Q88 10 88 16V93Q88 99 82 99H18Q12 99 12 93V16Q12 10 18 10Z', ink: [216, 176, 74] }, { d: 'M20 20H80V91H20Z', ink: [250, 248, 240] }, { d: 'M36 3H64V18H36Z', ink: [120, 126, 130] },
  { d: 'M62 38C56 29 38 31 38 43C38 55 63 50 63 62C63 74 42 75 36 66', ink: [29, 52, 97], line: 7 }, { d: 'M34 83H74', ink: [29, 52, 97], line: 2.5 }, { d: 'M24 76L31 83M31 76L24 83', ink: [192, 57, 47], line: 3 }] };

// what the posters say: where along the wall, the lines, 1 for gold on navy, and how much higher it hangs, clear of the table
const HASTINGS = [
  [.7, ['WALK-INS', 'WELCOME.', '', 'RUN-INS,', 'LESS SO.'], 1],
  [6.05, ['FREE', 'PERSONALITY', 'TEST', '', 'RESULT:', 'YOU HAVE ONE'], 0, .32],
  [9.0, ['200 QUESTIONS', '', 'NO. 1:', 'GOT TWO', 'MINUTES?'], 1, .32],
  [11.35, ['LEVEL 1: FREE', 'LEVEL 2: $$$', 'LEVEL 3: SO,', 'WHAT DO YOU', 'DO FOR WORK?'], 0],
  [14.35, ["WE'RE MOVING!", '', 'SAME QUESTIONS,', 'BIGGER', 'BUILDING'], 1]];
const HOMER = [
  [1.0, ['STRESS TEST:', 'FREE', '', 'STRESS:', 'ALSO FREE'], 0],
  [10.1, ['OUR NEWSLETTER', 'IS OPTIONAL.', '', "(YOU'RE ON IT.)"], 1],
  [14.7, ['YOU LOOK LIKE', 'SOMEBODY WITH', 'A PERSONALITY'], 0]];
const WIDE = 1.15, TALL = 1.5;

function poster(F, f, u, z, say, flip) {
  F.rect(f, u, z, u + WIDE, z + TALL, -.045, flip ? navy : white).rect(f, u + .05, z + .05, u + WIDE - .05, z + .06, -.042, flip ? white : navy).rect(f, u + .05, z + TALL - .06, u + WIDE - .05, z + TALL - .05, -.042, flip ? white : navy);
  const rows = say.reduce((n, t) => n + (t ? 1 : .5), 0), h = (TALL - .24) / Math.max(rows, 4.5), e = Math.min(h * .44, 1.1 * (WIDE - .16) / Math.max(...say.map((t) => t.length))); let y = z + TALL - .12 - ((TALL - .24) - rows * h) / 2;
  for (const t of say) { const k = t ? h : h / 2; if (t) write(F, onWall(f, u + .08, y - k / 2 - e, u + WIDE - .08, y - k / 2 + e, -.04), t, flip ? GOLD : NAVY, { font: 'heavy', lit: 1, type: 'books' }); y -= k; }
}

// The table: cloth, leaflets, a clipboard, two tin cans on wires, and the meter. Its needle stands at RENT.
function table(F, s, f, u, d) {
  const g = Math.max(...[-.8, .8].flatMap((x) => [d, d + .6].map((y) => ground(s, f(u + x, 0, y))))), low = Math.min(...[-.8, .8].map((x) => ground(s, f(u + x, 0, d + .6)))), h = g + .74, at = (x, z, y) => f(u + x, z, d + y);
  F.block(f, u - .8, h - .03, u + .8, h, d, d + .6, top, { back: true }); F.block(f, u - .81, low + .06, u + .81, h + .004, d + .6, d + .612, cloth, { back: true });
  for (const x of [-.74, .74]) for (const y of [.05, .55]) s.rod(at(x, ground(s, at(x, 0, y)), y), at(x, h - .03, y), .014, dark, 5);
  write(F, onWall(f, u - .7, h - .34, u + .7, h - .12, d + .616), 'FREE STRESS TEST', GOLD, { font: 'heavy', lit: 1, type: 'books' }); write(F, onWall(f, u - .7, h - .5, u + .7, h - .38, d + .616), 'no appointment, no pressure, no exit survey', WHITE, { font: 'italic', type: 'books' });
  // the meter: a board on the back half of the table, a dial of three zones
  const y = d + .2, r = .27, m = u, z = h + .13, N = 12, P = (i, q) => { const a = Math.PI * (1 - i / N); return [m + Math.cos(a) * q, z + Math.sin(a) * q]; };
  F.block(f, m - .42, h, m + .42, h + .6, y - .14, y, navy, { back: true });
  F.shape(f, Array.from({ length: N + 1 }, (_, i) => P(i, r + .02)), y, y + .004, white); for (let i = 0; i < N; i++) F.quad(f(...P(i + 1, r * .72), y + .008), f(...P(i, r * .72), y + .008), f(...P(i, r), y + .008), f(...P(i + 1, r), y + .008), ZONE[i < 5 ? 0 : i < 9 ? 1 : 2]);
  const [nx, nz] = P(11.2, r * .92), e = .012; F.tri(f(m - e, z - e, y + .014), f(m + e, z - e, y + .014), f(nx, nz, y + .014), dark).tri(f(m + e, z + e, y + .014), f(m - e, z + e, y + .014), f(nx, nz, y + .014), dark);
  for (const [t, a, b] of [['CALM', -.41, -.2], ['FINE', -.1, .1], ['RENT', .2, .41]]) write(F, onWall(f, m + a, t === 'FINE' ? h + .47 : h + .03, m + b, t === 'FINE' ? h + .56 : h + .115, y + .006), t, t === 'RENT' ? '#ff8d7a' : WHITE, { font: 'heavy', lit: 1, type: 'books' });
  // two cans to hold on to, with their wires
  for (const [x, q] of [[.52, .42], [.66, .34]]) { s.rod(at(x, h, q), at(x, h + .115, q), .036, steel, 12); let was = at(.4, h + .05, .12); for (let i = 1; i <= 6; i++) { const t = i / 6, to = at(.4 + (x - .4) * t, h + .05 + .07 * t - .16 * t * (1 - t), .12 + (q - .12) * t); s.rod(was, to, .004, dark, 4); was = to; } }
  for (let i = 0; i < 3; i++) F.block(f, u - .74, h + i * .012, u - .56, h + i * .012 + .011, d + .1 + i * .008, d + .3 + i * .008, i & 1 ? white : card, { back: true });
  F.block(f, u - .2, h, u + .02, h + .012, d + .36, d + .56, card, { back: true });
  s.solid([[-.82, 0], [.82, 0], [.82, .62], [-.82, .62]].map(([x, q]) => f(u + x, 0, d + q).slice(0, 2)), h);
}

// a folding board on the sidewalk, the same on both sides, square to the wall so that whoever walks along it can read it
function board(F, s, f, u, d) {
  const g = ground(s, f(u, 0, d)), h = 1.02, w = .32, face = (e) => frame(f(u + e * .22, 0, d + e * w), f(u + e * .22, 0, d - e * w));
  for (const e of [-1, 1]) {
    const k = face(e), P = (a, z, out = 0) => { const t = z / h; return k(a, g + z, out - .2 * t); }; F.quad(P(0, .02), P(k.l, .02), P(k.l, h), P(0, h), navy).quad(P(k.l, .02, -.02), P(0, .02, -.02), P(0, h, -.02), P(k.l, h, -.02), dark);
    const line = (t, z0, z1, ink, font) => write(F, [P(.04, z0, .006), P(k.l - .04, z0, .006), P(k.l - .04, z1, .006), P(.04, z1, .006)], t, ink, { font, lit: 1, type: 'books' });
    line('GOT TWO', .74, .88, GOLD, 'heavy'); line('MINUTES?', .57, .72, GOLD, 'heavy'); line('(bring', .33, .44, WHITE, 'italic'); line('a lunch)', .19, .31, WHITE, 'italic');
  }
  s.solid([[-.24, -w], [.24, -w], [.24, w], [-.24, w]].map(([a, b]) => f(u + a, 0, d + b).slice(0, 2)), g + h);
}

// b: the building's entry in hastings-street-homer.json. Its walls 2 and 3 look at Hastings Street and at Homer Street, the corner lies between them
export function signUpChurch(s, b) {
  const [, , A, C] = b.o, [, street, roof] = b.z, hastings = frame(A, C), homer = frame(C, b.o[0]), edge = roof - .3;
  // what can be read from down the street
  near(s, C, 170, (d) => {
    const F = new Front(d); for (const [f, h, u] of [[hastings, .86], [homer, .86, 3.6]]) { const t = `CHURCH OF ${NAME}`; letters(F, f, t, u ?? f.l - textWidth(t, h) - .6, edge + .1, h, .16, gold); }
    // the blade at the corner, on Homer Street, read from both ends of it
    const f = homer, u = .75, z0 = street + 4.95, z1 = roof - .35, n = NAME.length, step = (z1 - z0 - 1.15) / n; F.block(f, u - .09, z0, u + .09, z1, .3, 1.2, navy, { back: true }); for (const z of [z0 + .5, z1 - .5]) d.rod(f(u, z, 0), f(u, z, .3), .04, dark, 6);
    for (const e of [-1, 1]) { const o = f(u + e * .095, 0, e > 0 ? 1.2 : .3), q = f(u + e * .095, 0, e > 0 ? .3 : 1.2), side = frame(o, q);
      [...NAME].forEach((c, i) => letters(F, side, c, .45 - textWidth(c, step * .8) / 2, z1 - 1.1 - (i + 1) * step + step * .1, step * .8, .01, gold)); write(F, onWall(side, .1, z1 - 1, .8, z1 - .14, .01), NAME, WHITE, { lit: 1, type: 'books', art: EMBLEM }); }
    F.done();
  });
  // what one reads in passing
  near(s, hastings(8, 0, 1).slice(0, 2), 70, (d) => {
    const F = new Front(d), foot = (f, u) => Math.min(street, ground(d, f(u + WIDE / 2, 0, .8))) + .95;
    for (const [f, list] of [[hastings, HASTINGS], [homer, HOMER]]) for (const [u, say, flip, up = 0] of list) poster(F, f, u, foot(f, u) + up, say, flip);
    write(F, onWall(homer, 2.8, foot(homer, 2.8), 4.3, foot(homer, 2.8) + 1.5, -.045), NAME, WHITE, { lit: 1, type: 'books', art: EMBLEM });
    table(F, d, hastings, 8.1, .75); board(F, d, hastings, 6.2, 1.1); F.done();
  });
}
