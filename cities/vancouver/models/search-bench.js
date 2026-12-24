// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Search: a woman of bronze on a park bench by the Coal Harbour seawall, going through her bag for the glasses that sit on her head. J. Seward Johnson Jr., 1975;
// the work belongs to the artist's heirs and isn't covered by this project's licence. Place: OpenStreetMap. Figure, bench, paving and flower bed: Wikimedia
// Commons, category "Lady on a Bench Searching in Stanley Park, Vancouver". The road is on the left behind her and the park on the right, so she looks towards
// downtown. People and the Park Board's gardener put fresh flowers into her glasses case, so in the growing season she has some. Guessed: her back, how
// large the paved corner is. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { hewn, place, stack } from '../../../src/world/plinth.js';
import { FINISH } from '../../../src/world/site.js';
import { rnd } from '../../../src/world/front.js';
import { face, hand, shoe } from '../../../src/world/figure.js';
import { plates } from '../../../src/world/plates.js';
import { visited } from '../../../src/world/later.js';

export const PLAIN = [];                              // 'search'
export const overQuay = true;                       // its paving lies on the mapped ground, which stays
export const at = { x: -935.2, y: 938.6, radius: 4 };
const B = { both: true }, bronze = { c: '#4b4a3e', r: .46, m: .5 }, tint = aged('#3a3b35', '#74867a', '#191b18', .8), wool = aged('#5e5142', '#8f8a74', '#28211a', .55), yarn = aged('#55564a', '#8b937f', '#23241e', .7), wood = { c: '#26282b', r: .62 }, roses = ['#c23a5e', '#e08aa0', '#d8c4b4'].map((c) => ({ c, r: .8 })), leaf = { c: '#3c5a26', r: .9 }, iron = { c: '#15171a', r: .5, m: .4 }, paving = { c: '#8d8075', r: .94, finish: FINISH.herring }, granite = { c: '#9a978f', r: .92 }, { abs, cos, sin, PI, max, min } = Math;

// a bare foot in a sandal: a broad band of thin straps over it, the toes free. The ankle is the origin, y runs along the foot, `turn` 1 is the right one
function sandal(q, turn) {
  q.limb([[0, -.045, -.05, .027], [0, -.02, -.028, .031], [0, .045, -.040, .030], [0, .10, -.062, .027]], { k: .02 }).limb([[0, .06, -.066, .033], [0, .125, -.074, .036]], { flat: [[0, 0, 1], .5], k: .015 });
  for (let i = 0; i < 5; i++) { const x = turn * (-.029 + i * .0145), y = .166 - i * i * .0022; q.limb([[x * .95, .125, -.070, .0095], [x, y, -.078, i ? .0078 : .0105]], { k: .004 }); }
  for (let i = 0; i < 6; i++) q.press([[-.044, .052 + i * .013, -.072], [-.022, .058 + i * .014, -.036], [.022, .056 + i * .014, -.036], [.044, .050 + i * .013, -.072]], .007, -.0042, { on: true });
  q.limb([[0, -.05, -.092, .036], [0, .03, -.092, .034], [0, .11, -.092, .044], [0, .15, -.092, .042]], { flat: [[0, 0, 1], .20], k: .003, square: true });
}

// cloth hanging along a line on the ground plan, in folds that grow towards the hem; the third number of a point is how high it starts there
function curtain(line, hem, seed) {
  const seg = line.slice(1).map(([c, d, h], i) => { const [a, b, g] = line[i], l = Math.hypot(c - a, d - b); return [a, b, (c - a) / l, (d - b) / l, l, 0, g, h]; }); let run = 0; for (const q of seg) { q[5] = run; run += q[4]; }
  return (x, y, z) => {
    let best = 1e9, a = 0, e = 0, top = 0; for (const [p, q, u, v, l, r, g, h] of seg) { const t = max(0, min(l, (x - p) * u + (y - q) * v)), m = Math.hypot(x - p - u * t, y - q - v * t); if (m < best) { best = m; a = r + t; top = g + (h - g) * t / l; e = ((x - p) * v - (y - q) * u) * (line[0][0] > 0 ? 1 : -1); } }
    const low = max(0, (top - z) / (top - hem)), o = .018 * low + .020 * low * sin(a * 62 + seed + low) + .006 * low * sin(a * 131 + seed), over = max(best - abs(e), 0);
    return max((Math.hypot(e - o, over) - .013) * .75, z - top, hem + .014 * sin(a * 31 + seed * 2) - z);
  };
}

export function woman() {
  const s = new Sculpt({ k: .022, cell: .0125 }), rib = [26, .0035, .15, .1], fall = [9, .014, 1.6, .6];
  // hips and the trunk, leaning a little over the bag, the dress cut low at the neck
  s.ball([0, .02, .545], [.19, .15, .125], { k: .04 }).limb([[0, .0, .58, .130], [0, .0, .74, .112], [0, .022, .90, .122], [0, .018, 1.00, .095]], { oval: [1.20, .84], k: .04 }).limb([[.070, .078, .875, .074], [.062, .060, .82, .070]], { ...B, k: .05 }).limb([[.05, .02, 1.035, .030], [.15, -.01, 1.005, .045]], { ...B, k: .04 }).limb([[0, .0, 1.03, .060], [0, .045, 1.13, .050]], { k: .035 });
  const body = [...s.parts], form = (x, y, z) => s.at(x, y, z, body);
  s.sheet(form, [[0, .925], [.028, .934], [.062, .965], [.098, 1.03], [.135, 1.10], [.24, 1.10], [.24, .56], [0, .56]], .011, [-.26, -.02, .54], [.26, .24, 1.08], { round: .006 });
  for (let i = 0; i < 26; i++) { const x = -.156 + i * .0125; if (abs(x) > .012) s.press([[x * .8, .2, .93], [x, .2, .82], [x * .82, .2, .68]], .004, .0020, { on: true }); } for (let i = 0; i < 9; i++) s.ball(s.onto([0, .19, .915 - i * .027]), [.0085, .008, .0085], { k: .002 });
  // her left leg lies over the right one, knee on knee, and its foot hangs free
  s.limb([[.095, .06, .525, .098], [.045, .30, .515, .080], [.004, .455, .485, .062], [-.018, .488, .40, .053], [-.040, .492, .26, .047], [-.058, .485, .14, .032], [-.060, .480, .09, .033]], { k: .02 }).limb([[-.095, .06, .555, .098], [-.055, .30, .610, .084], [.018, .485, .612, .062], [.060, .535, .525, .052], [.105, .575, .40, .049], [.165, .625, .245, .033], [.190, .645, .185, .033]], { k: .010 });
  s.in([-.060, .485, .096], [-.06, 1, 0], [0, 0, 1], .96, (q) => sandal(q, 1)); s.in([.193, .648, .172], [.34, 1, -.38], [.10, .34, 1], .96, (q) => sandal(q, -1));
  // the skirt: over both thighs, spread out on the seat, and from its front edge down in deep folds, open where the knees come out
  s.limb([[-.10, .06, .575, .112], [-.070, .28, .630, .098], [-.012, .400, .645, .078]], { k: .03 }).limb([[.10, .06, .54, .112], [.085, .28, .540, .098], [.075, .370, .525, .080]], { k: .035 }).limb([[.17, .08, .480, .075], [.205, .30, .474, .066]], { ...B, flat: [[0, 0, 1], .52], k: .05, cloth: [12, .008, 2, 1] }).limb([[-.155, .08, .520, .080], [-.165, .31, .540, .072]], { k: .05, cloth: [12, .008, 2, 1] });
  s.part(curtain([[.268, .318, .485], [.215, .360, .505], [.135, .378, .555], [.070, .400, .575]], .300, .2), [-.1, .25, .24], [.36, .52, .60], { k: .032 }).part(curtain([[-.238, .318, .485], [-.200, .360, .515], [-.140, .385, .600], [-.080, .415, .665], [-.030, .440, .665]], .272, 1.4), [-.33, .25, .22], [.06, .54, .70], { k: .032 });
  // bare arms: the right hand at the end of the bag, the left one feeling about in it
  s.limb([[.185, .0, .955, .050], [.215, .05, .84, .046], [.222, .085, .755, .043], [.188, .23, .705, .036], [.150, .325, .700, .026]], { k: .018 }).limb([[-.185, .0, .955, .050], [-.222, .05, .85, .046], [-.232, .10, .775, .043], [-.185, .24, .775, .036], [-.130, .325, .800, .025]], { k: .018 });
  const h = new Sculpt({ k: .018, cell: .0068 });
  h.in([.146, .335, .700], [.25, .35, -1], [-.75, .62, -.18], .94, (q) => hand(q, { turn: 1, curl: .34, spread: .10, thumb: .7 })); h.in([-.122, .335, .800], [.35, -.55, -.5], [.66, .40, -.62], .94, (q) => hand(q, { turn: -1, curl: .36, spread: .10, thumb: .6 }));
  const head = new Sculpt({ k: .018, cell: .0058 });
  head.in([0, .075, 1.215], [-.26, 1, -.56], [-.05, .50, 1], .97, (q) => {
    // thick hair combed up from the brow and the temples into a knot, the sunglasses pushed up into it
    q.ball([0, -.040, .045], [.096, .098, .092], { k: .01 }).ball([0, -.075, -.015], [.088, .060, .058], { k: .03 }).ball([.078, -.018, .022], [.036, .060, .062], { ...B, k: .03 }).limb([[.078, .026, .045, .030], [.045, .058, .078, .032], [-.015, .070, .088, .034], [-.060, .046, .070, .032], [-.080, .015, .040, .028]], { k: .02 }).ball([0, .000, .118], [.078, .062, .040], { k: .025 }).ball([-.004, -.030, .152], [.046, .046, .026], { k: .03 });
    for (let i = 0; i < 23; i++) { const u = (i - 11) / 11, e = abs(u), w = .006 * sin(i * 2.3); q.press([[u * .098 + w, .105 - .075 * e * e, .062 - .10 * e ** 1.6], [u * .112 - w, .100 - .060 * e * e, .100 - .080 * e ** 1.6], [u * .085 + w, .040 - .035 * e * e, .160 - .050 * e * e], [u * .035, -.015, .185]], .0062, i % 3 ? .0042 : .0062, { on: true }); }
    for (let i = 0; i < 17; i++) { const a = -.25 + i / 16 * (PI + .5), w = .010 * sin(i * 1.9); q.press([[-cos(a) * .12, -.045 - sin(a) * .11, -.060], [-cos(a + w * 3) * .13, -.045 - sin(a) * .12, .010], [-cos(a) * .11, -.045 - sin(a) * .11, .080], [-cos(a) * .045, -.035 - sin(a) * .05, .165]], .0062, i % 3 ? .0042 : .0060, { on: true }); }
    face(q, { neck: .10, jaw: .92, nose: 1.05, age: .35 });
    for (const e of [-1, 1]) { const at = (a, r) => [e * .037 + cos(a) * r, .084 - .52 * sin(a) * r, .135 + .85 * sin(a) * r], n = 18; q.limb([[...at(0, 0), .033], [...at(0, .001), .033]], { flat: [[0, .85, .52], .24], k: .003 }).limb(Array.from({ length: n + 1 }, (_, i) => [...at(i / n * 2 * PI, .034), .0052]), { k: .002 }).limb([[e * .071, .080, .137, .005], [e * .102, .01, .105, .005]], { k: .003 }); } q.limb([[-.008, .087, .138, .005], [.008, .087, .138, .005]], { k: .003 });
  });
  return [s, h, head];
}

// the cardigan round her shoulders, open in front with a ribbed edge, its corners out on the seat
export function knitted() {
  const s = new Sculpt({ k: .03, cell: .0115 }), mould = new Sculpt({ k: .05 }), wool = [15, .007, .8, .5], edge = [[1.13, .050], [1.055, .072], [.985, .100], [.87, .140], [.76, .176], [.64, .212], [.53, .246], [.44, .275]];
  mould.limb([[0, -.03, 1.03, .108], [0, -.005, .90, .138], [0, -.02, .70, .140], [0, -.03, .50, .148]], { oval: [1.2, .9] }).limb([[.05, -.015, 1.07, .058], [.13, -.012, 1.02, .070], [.190, 0, .96, .073]], { ...B, k: .04, cloth: wool }).limb([[.190, 0, .96, .073], [.228, .04, .84, .070], [.246, .075, .74, .070], [.262, .07, .58, .066], [.285, .05, .47, .062]], { ...B, k: .03, cloth: wool }).limb([[.10, -.09, .95, .06], [.13, -.09, .70, .08], [.16, -.06, .47, .10]], { ...B, k: .05, cloth: wool });
  mould.ball([.075, .085, .88], [.085, .062, .09], { ...B, k: .05 });
  // its shell, open in front, with a ribbed band along the edge
  s.part((x, y, z) => {
    let i = 0; while (i < 6 && z < edge[i + 1][0]) i++; const [a, b] = [edge[i], edge[i + 1]], w = b[1] + (a[1] - b[1]) * max(-.2, min(1.2, (z - b[0]) / (a[0] - b[0]))), e = abs(x) - w, rim = y > -.03 && e < .034, m = mould.at(x, y, z) - (rim ? .006 : 0);
    return max(m, -m - .024, min(-e, y + .02 + (z > 1.06 ? (z - 1.06) * .9 : 0)), .438 - z);
  }, [-.40, -.24, .42], [.40, .30, 1.16], { k: .01 });
  s.limb([[.200, .13, .765, .060], [.180, .25, .715, .062]], { ...B, cut: true, k: .008 });
  for (const h of [.93, .84, .74, .65, .57]) { let i = 0; while (h < edge[i + 1][0]) i++; const x = -(edge[i + 1][1] + (edge[i][1] - edge[i + 1][1]) * (h - edge[i + 1][0]) / (edge[i][0] - edge[i + 1][0]) + .017); s.ball(s.onto([x, .16, h]), [.009, .007, .009], { k: .002 }); }
  return s;
}

// the bag, knitted and wide open, with a thick cord round it and the case for the missing glasses sticking out
export function bag() {
  const s = new Sculpt({ k: .014, cell: .0095 }), knit = [30, .005, 1.1, .6];
  s.limb([[.135, .395, .672, .042], [.060, .400, .690, .060], [-.030, .395, .712, .062], [-.110, .385, .722, .050], [-.160, .380, .716, .026]], { k: .02, cloth: knit, flat: [[0, 0, 1], .92] }).limb([[.120, .385, .725, .018], [.050, .385, .752, .026], [-.040, .385, .775, .024], [-.090, .380, .775, .016]], { cut: true, k: .012 });
  for (const [y, o] of [[.420, 0], [.352, .4]]) s.limb(Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [.135 - t * .245, y - .02 * sin(t * PI) * (o ? 1 : -1), .708 + t * .062 + .004 * sin(i * 2.4 + o), .0095]; }), { k: .005, cloth: [40, .004, 1] });
  const cord = Array.from({ length: 13 }, (_, i) => { const a = -.75 + i / 12 * 2.2; return [-.030 + .010 * sin(i), .392 + cos(a) * .070, .712 + sin(a) * .072]; }); for (const f of [0, PI]) s.limb(cord.map(([x, y, z], i) => [x + .008 * cos(i * 1.5 + f), y + .004 * sin(i * 1.5 + f), z + .004 * sin(i * 1.5 + f), .0088]), { k: .003 });
  s.block([.075, .375, .775], [.034, .010, .070], { turn: [.1, -.25, -.18], round: .009, k: .003 });
  return s;
}
export const all = () => [...woman(), knitted(), bag()];

export function build(s) {
  const pt = place(at.x, at.y, .81, -.58), g = s.height([at.x, at.y]), z = (h) => g + h, box = (d, u0, u1, v0, v1, h0, h1, style, lean = 0) => { const q = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], P = ([u, v], h, o) => pt(u, v - o, z(h)); for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; d.panel(P(a, h0, 0), P(b, h0, 0), P(b, h1, lean), P(a, h1, lean), style); } d.panel(...q.map((p) => P(p, h1, lean)), style); d.panel(...[...q].reverse().map((p) => P(p, h0, 0)), style); };
  s.solid([[-1.2, -.3], [1.2, -.3], [1.2, .24], [-1.2, .24]].map(([u, v]) => pt(u, v)), z(.45));
  visited(s, [at.x, at.y], 160, [(d) => {
    for (let i = 0; i < 5; i++) box(d, -1.2, 1.2, -.20 + i * .085, -.13 + i * .085, .405, .435, wood); for (const h of [.58, .74]) box(d, -1.2, 1.2, -.262 - (h - .5) * .22, -.236 - (h - .5) * .22, h, h + .09, wood, .02);
    for (const u of [-1.08, 1.08]) { const w = .022, leg = (a, b, r = .024) => { const [v0, h0] = a, [v1, h1] = b, l = Math.hypot(v1 - v0, h1 - h0), x = -(h1 - h0) / l * r, y = (v1 - v0) / l * r, q = [[v0 - x, h0 - y], [v1 - x, h1 - y], [v1 + x, h1 + y], [v0 + x, h0 + y]], L = q.map(([v, h]) => pt(u - w, v, z(h))), R = q.map(([v, h]) => pt(u + w, v, z(h))); d.panel(L[3], L[2], L[1], L[0], iron); d.panel(...R, iron); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; d.panel(R[n], R[k], L[k], L[n], iron); } };
      for (const line of [[[-.22, .385], [.20, .385], [.235, .34], [.215, .20], [.27, .03], [.32, .0]], [[-.32, .86], [-.255, .52], [-.215, .36], [-.20, .20], [-.27, .03], [-.33, .0]]]) for (let i = 0; i + 1 < line.length; i++) leg(line[i], line[i + 1]); }
  }]);
  // the paving under the bench, and behind it a bed of flowers with an edge of split granite
  const L = (u, v) => { const p = pt(u, v); return [...p, s.height(p) + .05]; }; for (let i = -3; i < 3; i++) for (let j = 0; j < 3; j++) { const q = [L(i * .95, j * 1.05 - .62), L((i + 1) * .95, j * 1.05 - .62), L((i + 1) * .95, j * 1.05 + .43), L(i * .95, j * 1.05 + .43)]; for (const k of [[0, 1, 2], [0, 2, 3]]) s.tri(...k.map((n) => q[n]), paving); }
  for (let i = 0; i < 26; i++) { const u = -2.5 + (i % 9) * .62 + rnd(i, 1) * .3, v = -1.12 - Math.floor(i / 9) * .42 - rnd(i, 2) * .15, p = pt(u, v), low = i < 9; s.shrub(p[0], p[1], s.height(p) - .05, low ? .24 : .34 + rnd(i, 3) * .12, low ? .28 : .5 + rnd(i, 4) * .4, i % 3 ? [[.30, .34, .72, 1], [.62, .30, .42, 1], [.80, .70, .30, 1]][i % 5 % 3] : undefined); }
  visited(s, [at.x, at.y], 110, [(d) => { for (let i = 0, u = -2.85; u < 2.8; i++) { const w = .55 + rnd(i, 7) * .4; hewn(d, pt, u + w / 2, -.80 + (rnd(i, 8) - .5) * .05, z(-.2), z(.15 + rnd(i, 9) * .05), [w - .02, .34], [w - .06, .28], granite, { seed: i + 3, deep: .022, solid: false }); u += w; } }]);
  visited(s, [at.x, at.y], 60, [(d) => { const P = plates(d, (p) => p); [[0, 0, 0], [.045, .02, -.012], [-.04, .025, -.008], [.01, .05, -.02], [-.02, -.035, -.014], [.04, -.03, -.02]].forEach(([u, v, h], i) => { const p = [-.690 + u, .275 + v, .865 + h]; P.cap(pt(p[0], p[1], z(p[2])), [.027, .027, .022], roses[i % 3], { m: 9, n: 5 }); P.cap(pt(p[0], p[1], z(p[2] + .012)), [.014, .014, .014], roses[(i + 1) % 3], { m: 7, n: 4 }); P.plate([[p[0] + u * .5, p[1] + v * .5, p[2] - .02], [p[0] + u + .01, p[1] + v, p[2] - .012], [p[0] + u * 1.7 + .01, p[1] + v * 1.7, p[2] - .03]].map(([a, b, c]) => pt(a, b, z(c))), [.012, .03, .004], [0, 0, 1], leaf, { m: 2 }); }); }]);
  if (PLAIN.includes('search')) { stack(s, pt, -.62, .0, [[z(.44), .4, .3], [z(1.3), .3, .25]], { c: '#8f8c86', r: .9 }); return; }
  statues(s, [at.x, at.y], [[woman(), tint], [knitted(), wool], [bag(), yarn]].map(([parts, tint]) => ({ parts, at: pt(-.62, -.10, g), a: pt.angle, s: 1, style: bronze, tint })), { reach: 150, fine: 22, coarse: 2.8 });
}
