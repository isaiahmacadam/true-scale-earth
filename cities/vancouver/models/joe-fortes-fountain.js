// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The drinking fountain for Joe Fortes in Alexandra Park: he taught the children of English Bay to swim and saved many of them. Low, so that children
// reach it. Charles Marega, 1927; he died in 1939, his copyright has ended. Place and height: federal laser scan. Shape: photo on Wikimedia Commons,
// 2005. Guessed: the back, and which way it looks (to the beach). 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { place, stack } from '../../../src/world/plinth.js';
import { visited } from '../../../src/world/later.js';

export const at = { x: -1556.7, y: 109, radius: 4 };
const { PI, cos, sin, sqrt, max, abs, hypot } = Math, granite = { c: '#6d6f6f', r: .82 }, light = { c: '#777979', r: .8 }, tiles = { c: '#6f8f80', r: .3 }, chrome = { c: '#c9cccd', r: .22, m: .7 };
const bronze = { c: '#6b665a', r: .48, m: .45 }, tint = aged('#5d594e', '#7f8a7e', '#2a2822', .7);

// The bronze plate: x to its right when it looks at you, y out of the plate, z up; the middle of its lower edge is the origin
function relief() {
  const s = new Sculpt({ k: .008, cell: .0085 }), h = new Sculpt({ k: .004, cell: .0046 }), flat = (n) => ({ flat: [[0, 1, 0], n] }), B = { both: true };
  s.part((x, y, z) => { const top = .985 + .07 * (1 - (x / .285) ** 2), a = max(abs(x) - .285, z - top, -z), b = max(abs(x) - .258, z - top + .030, .024 - z), t = Math.min(1, max(0, b / .008)); return max(a, y - .004 - .016 * t, -.02 - y) * .5; }, [-.29, -.02, 0], [.29, .024, 1.06]);
  // three children up to their knees in the water. t: the way each leans, arms: right and left, [elbow, hand] from the shoulder, look: where the face turns
  const child = (x, z, k, t, look, arms) => {
    const at = (u, h, y) => [x + (u + t * h) * k, y, z + h * k];
    s.ball(at(0, -.105, .008), [.052 * k, .034, .050 * k], { k: .02 }).ball(at(0, -.185, .012), [.044 * k, .036, .052 * k], { k: .025 }).ball(at(0, -.245, .008), [.052 * k, .032, .040 * k], { k: .025 }).limb([[...at(0, -.05, .008), .018 * k], [...at(0, -.08, .008), .024 * k]]);
    for (const e of [-1, 1]) s.limb([[...at(e * .024, -.26, .010), .030 * k], [...at(e * .034 + .01, -.37, .018), .024 * k]], { k: .012 });
    arms.forEach(([[p, q], [m, n]], i) => { const e = i ? 1 : -1, y = .024; s.limb([[...at(e * .050, -.078, .014), .022 * k], [...at(p * .75 + e * .0125, q * .75 - .0195, y), .0195 * k], [...at(p, q, y), .0145 * k], [...at(p * .55 + m * .45, q * .55 + n * .45, y + .004), .0165 * k], [...at(m, n, y + .006), .0095 * k]], { k: .014 }).ball(at(m + (m - p) * .12, n + (n - q) * .12, y + .008), [.0135 * k, .008, .0135 * k], { k: .006 }); });
    h.ball(at(0, 0, .014), [.036 * k, .034, .043 * k]).ball(at(look * .012, -.014, .032), [.027 * k, .018, .023 * k], { k: .01 }).ball(at(look * .017, -.003, .0525), [.0032, .0026, .0055], { k: .007 }); for (const e of [-1, 1]) h.ball(at(look * .015 + e * .013, .006, .0505), [.0085, .0022, .0035], { cut: true, k: .005 });
    h.press([at(look * .016 - .008, -.021, .05), at(look * .016 + .008, -.021, .05)], .004, .0025, { on: true }); for (let i = 0; i < 9; i++) { const c = -.35 + i / 8 * 3.84; h.ball(at(cos(c) * .036, .012 + sin(c) * .034, .018 + .008 * sin(i * 2.3)), [.0115 * k, .015, .0115 * k], { k: .006 }); }
  };
  child(-.185, .46, 1.12, .10, 1, [[[-.092, -.155], [-.045, -.215]], [[.088, -.030], [.045, .040]]]); child(-.01, .455, .92, -.06, 1, [[[-.075, -.165], [-.01, -.150]], [[.078, -.160], [.105, -.235]]]); child(.18, .47, 1.12, -.08, -1, [[[-.080, -.165], [-.084, -.250]], [[.090, -.020], [.040, .045]]]);
  s.part((x, y, z) => { const f = .105 + .014 * sin(x * 31 + 1) + .008 * sin(x * 67); return max(z - f, abs(x) - .262, -z, y - .024 - .007 * sin(z * 230 + 2.4 * sin(x * 19)), -y - .015) * .8; }, [-.27, -.015, 0], [.27, .035, .135], { k: .01 });
  // his portrait in a round frame, with collar and tie
  const Z = .775; s.part((x, y, z) => hypot(hypot(x, z - Z) - .122, y - .006) - .0065, [-.13, 0, Z - .13], [.13, .014, Z + .13]).limb([[-.075, .006, Z - .115, .035], [0, .008, Z - .085, .045], [.075, .006, Z - .115, .035]], flat(.5)).part((x, y, z) => max(z - Z + .131 - (x * x) * 1.8, .007 - y), [-.13, .005, Z - .2], [.13, .06, Z - .09], { k: .003, cut: true });
  h.ball([0, .016, Z + .018], [.049, .034, .064]).ball([0, .022, Z - .025], [.043, .032, .040], { k: .012 }).limb([[0, .046, Z + .02, .006], [0, .056, Z - .002, .010]]).limb([[-.022, .046, Z - .024, .005], [0, .054, Z - .017, .007], [.022, .046, Z - .024, .005]]).ball([.024, .042, Z - .008], [.016, .012, .014], B).ball([.019, .050, Z + .014], [.010, .007, .006], { ...B, cut: true, k: .004 }).limb([[.008, .049, Z + .024, .004], [.032, .042, Z + .024, .004]], B).ball([.05, .008, Z + .004], [.007, .008, .015], B).press([[-.016, .055, Z - .033], [.016, .055, Z - .033]], .005, .004, { on: true });
  h.limb([[-.03, .020, Z - .058, .008], [0, .030, Z - .078, .008], [.03, .020, Z - .058, .008]]).limb([[0, .030, Z - .080, .010], [0, .028, Z - .118, .007]]);
  return { parts: [s, h], style: bronze, tint };
}

export function build(s) {
  const pt = place(at.x, at.y, -1, .04), g = s.height([at.x, at.y]) + .02, z = (h) => g + h, back = -.06;
  // the base with its foot, shoulders with a hollow curve, the slab with its bow
  stack(s, pt, 0, back, [[z(-.3), 1.18, .62], [z(.24), 1.17, .61], [z(.255), 1.13, .57], [z(.60), 1.12, .56], [z(.615), 1.10, .54], [z(.72), 1.10, .54]], granite);
  stack(s, pt, 0, back - .03, [[z(.70), 1.08, .40], [z(.80), 1.08, .40], [z(.835), 1.02, .39], [z(.89), .98, .38], [z(.98), .965, .37], [z(1.28), .95, .36], [z(1.32), .90, .33]], granite, { solid: false });
  stack(s, pt, 0, back + .015, [[z(0), .84, .60], [z(.25), .83, .59], [z(.265), .80, .555], [z(.72), .80, .55], [z(.74), .79, .50], [z(2.03), .73, .44]], light, { solid: false, top: false });
  { const n = 10, f = (e) => Array.from({ length: n + 1 }, (_, i) => { const u = -.365 + .073 * i; return pt(u, back + .015 + e * .22, z(2.03 + .115 * (1 - (u / .365) ** 2))); }), a = f(1), b = f(-1), c = [-.365, .365].map((u) => pt(u, back + .235, z(2.03))), d = [-.365, .365].map((u) => pt(u, back - .205, z(2.03))); for (let i = 0; i < n; i++) { const low = (q, k) => [q[0][0] + (q[1][0] - q[0][0]) * k / n, q[0][1] + (q[1][1] - q[0][1]) * k / n, q[0][2]]; s.panel(low(c, i), low(c, i + 1), a[i + 1], a[i], light); s.panel(low(d, i + 1), low(d, i), b[i], b[i + 1], light); s.panel(a[i], a[i + 1], b[i + 1], b[i], light); } }
  // the half-round basin on its short column
  const V = back + .24, lathe = (rows, half, style, v = V) => { const n = half ? 20 : 24, P = rows.map(([h, r]) => Array.from({ length: n + 1 }, (_, i) => { const t = half ? i / n * PI : i / n * 2 * PI; return pt(cos(t) * r, v + sin(t) * r, z(h)); })); for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) s.panel(P[j][i + 1], P[j][i], P[j + 1][i], P[j + 1][i + 1], style); };
  lathe([[.40, .10], [.425, .20], [.455, .30], [.50, .365], [.53, .378], [.545, .372], [.55, .362], [.56, .372], [.675, .385], [.685, .378]], true, granite); lathe([[.685, .378], [.685, .30]], true, light); lathe([[.685, .30], [.60, .27], [.585, .0]], true, tiles);
  lathe([[-.2, .155], [.125, .155], [.135, .148], [.15, .125], [.17, .118], [.41, .115]], false, granite, V + .13); s.solid(Array.from({ length: 9 }, (_, i) => pt(cos(i / 8 * PI) * .38, V + sin(i / 8 * PI) * .38)), z(.68));
  { const tap = (u, v, h) => pt(u, V + v, z(h)); s.rod(tap(0, .10, .58), tap(0, .10, .72), .012, chrome, 8); s.rod(tap(0, .10, .72), tap(.012, .14, .755), .010, chrome, 8); s.rod(tap(.05, .10, .59), tap(.055, .10, .66), .008, chrome, 6); s.rod(tap(.055, .10, .66), tap(.085, .12, .675), .009, chrome, 6); }
  statues(s, [at.x, at.y], [{ ...relief(), at: pt(0, back + .262, z(.88)), a: pt.angle }], { reach: 160, fine: 16, coarse: 2.4 });
}
export { relief };
