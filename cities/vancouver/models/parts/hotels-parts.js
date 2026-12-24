// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the four hotels in the 1000 block of Granville Street share: the plan of the block, surfaces, windows with curtains, bodies in the shape of an H
// with their light wells, solid mouldings drawn from the side, signs with letters.
// Source: open photos of 2010 and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// Estimated: the windows in the light wells and towards the lane, the curtains, what stands on the roofs.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../../src/world/site.js';
import { Front, rnd } from '../../../../src/world/front.js';
import { flat, wall } from '../../../../src/world/gothic.js';
import { channel, GLYPHS } from '../../../../src/world/neon.js';
import { letters, textWidth } from '../../../../src/world/oldfront.js';

// x runs along Granville Street from the corner of Nelson Street towards Drake Street, d out over the sidewalk (negative: into the block), z metres above the sea.
// The lots are 50 feet wide and 120 feet deep
export const LANE = 36.6, WELL = [11.4, 26.6], O = [-145.7255, -608.1087], X = [-.704008, -.710192], pt = (x, d) => [O[0] + X[0] * x + X[1] * d, O[1] + X[1] * x - X[0] * d];
export const front = (d0 = 0) => Object.assign((x, z, d = 0) => [...pt(x, d0 + d), z], { l: 99, a: Math.atan2(X[1], X[0]) }), lane = (n = LANE) => (u, z, d = 0) => [...pt(-u, -n - d), z];      // lane: seen from behind, x to the other side
export const south = (x0) => (u, z, d = 0) => [...pt(x0 + d, -u), z], north = (x0) => Object.assign((u, z, d = 0) => [...pt(x0 - d, u), z], { l: LANE, a: Math.atan2(-X[0], X[1]) });      // walls that look along the street: south with u metres into the block, north with -u
export const NO = { back: false }, ground = (s, x, d = .3) => s.height(pt(x, d));

const paint = (c, r = .9) => ({ c, r, finish: FINISH.painted });
export const glazed = { c: '#d9d6cb', r: .38, finish: FINISH.ashlar, run: 3.1 }, cream = { ...glazed, c: '#cfccbd', r: .6 }, moss = { ...glazed, c: '#c3c8bd' }, red = paint('#8f4438'), brick = { c: '#3a1e1a', r: .92, finish: FINISH.brick }, sooty = { c: '#43302c', r: .92, finish: FINISH.tapestry }, grey = paint('#86827f'), well = paint('#a9a59a'), yellow = { c: '#c4b167', r: .85, finish: FINISH.boards }, coal = paint('#34353a'), slate = { c: '#4b4c50', r: .9 };
export const navy = { c: '#23252e', r: .5 }, black = { c: '#1a1b1d', r: .55 }, brown = { c: '#33251f', r: .6 }, white = { c: '#d6d7d5', r: .55 }, iron = { c: '#212326', r: .5, m: .4 }, steel = { c: '#a9aeb0', r: .4, m: .4 }, tar = { c: '#5d5c59', r: .97 }, pale = { c: '#8b8982', r: .95 }, metal = { c: '#8f9496', r: .5, m: .3 }, hole = { c: '#101113', r: .9 }, sill = { c: '#77736b', r: .7 };
const DARK = ['#1d2327', '#252c31', '#1a1f23', '#2b343a'].map((c) => ({ c, r: .08, m: .25 })), WARM = [{ c: '#3a2f26', r: .1, glow: .3 }, { c: '#43342a', r: .1, glow: .42 }], DRAPE = ['#8f918e', '#a19f97', '#7d8286', '#8d8578'].map((c) => ({ c, r: .22 })), LIT = ['#a98b66', '#9c8468'].map((c) => ({ c, r: .4, glow: .2 }));

// One building part: a simple shape for afar, the detailed one, and its small parts for close by
export const make = (place, r, draw) => ({ at: place, r, far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); }, near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); }, fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); } });
export const pane = (lit, ...k) => rnd(...k, 4) < lit ? WARM[rnd(...k, 6) < .5 ? 0 : 1] : DARK[Math.floor(rnd(...k, 7) * 3.999)];
// What one sees in a hotel window: dark glass, a curtain on one side or on both, a blind half way down
export function glass(F, f, x0, z0, x1, z1, d, lit, ...k) {
  const on = rnd(...k, 4) < lit, g = pane(lit, ...k), c = (on ? LIT : DRAPE)[Math.floor(rnd(...k, 9) * (on ? 1.999 : 3.999))], t = rnd(...k, 11), w = x1 - x0; if (F.far || t < .3) return F.rect(f, x0, z0, x1, z1, d, F.far && t > .8 ? c : g);
  const a = t < .75 ? x0 + w * (.16 + rnd(...k, 2) * .3) : x0, b = t > .5 && t < .9 ? x1 - w * (.16 + rnd(...k, 3) * .24) : x1, h = t < .9 ? z1 : z0 + (z1 - z0) * (.3 + rnd(...k, 5) * .4); return F.rect(f, x0, z0, a, z1, d, c).rect(f, b, z0, x1, z1, d, c).rect(f, a, z0, b, h, d, g).rect(f, a, h, b, z1, d, c);
}
// The frame of a window of about 1910 to 1912: two small lights over one large pane that swings out. head: the share of the small lights
export function chicago(F, f, [x0, z0, x1, z1], d, st, { head = .29, t = .075, open = 0 } = {}) {
  if (F.far) return F.rect(f, x0, z1 - (z1 - z0) * head - .05, x1, z1 - (z1 - z0) * head + .05, d + .05, st); const m = z1 - (z1 - z0) * head, o = d + .07;
  for (const [a, b, c, e] of [[x0, z0, x0 + t, z1], [x1 - t, z0, x1, z1], [x0 + t, z1 - t, x1 - t, z1], [x0 + t, z0, x1 - t, z0 + t], [x0 + t, m - .06, x1 - t, m + .06], [(x0 + x1) / 2 - .05, m, (x0 + x1) / 2 + .05, z1 - t]]) F.bar(f, a, b, c, e, d, o, st);
  if (!open) return F; const w = x1 - x0 - t * 2, c = Math.cos(open) * w, s = Math.abs(Math.sin(open)) * w, left = open > 0, a = left ? x0 + t : x1 - t, e = left ? 1 : -1, q = (u, z, k = 0) => f(a + e * (c * u - k * Math.sin(Math.abs(open))), z, o + s * u + k * c / w), lo = z0 + t, hi = m - .07;      // one pane stands open, hinged at its side
  for (const [p, r, y, z] of [[0, 1, lo, lo + .07], [0, 1, hi - .07, hi], [0, .035, lo, hi], [.965, 1, lo, hi]]) for (const k of [0, .05]) { const l = [q(p, y, k), q(r, y, k), q(r, z, k), q(p, z, k)]; F.quad(...(k > 0 === left ? l : l.reverse()), st); } if (F.part !== 'fine') F.s.panel(q(.035, lo + .07, .02), q(.965, lo + .07, .02), q(.965, hi - .07, .02), q(.035, hi - .07, .02), { c: '#a9bcbc' }, F.s.glass); return F;
}
// the four inner sides of an opening [x0, z0, x1, z1], from the wall back to the pane
export const reveal = (F, f, [a, z0, b, z1], d, st, foot = st, d0 = 0) => F.quad(f(a, z0, d0), f(a, z0, d), f(a, z1, d), f(a, z1, d0), st).quad(f(b, z0, d), f(b, z0, d0), f(b, z1, d0), f(b, z1, d), st).quad(f(a, z1, d), f(b, z1, d), f(b, z1, d0), f(a, z1, d0), st).quad(f(a, z0, d0), f(b, z0, d0), f(b, z0, d), f(a, z0, d), foot);
// A solid with the same outline all along the wall, seen from its side: points [out, z] from the foot at the wall over its face back to the wall
export function loaf(F, f, x0, x1, p, st, { ends = true, back = false } = {}) {
  for (let i = 1; i < p.length + (back ? 1 : 0); i++) { const a = p[i - 1], b = p[i % p.length]; F.quad(f(x0, a[1], a[0]), f(x1, a[1], a[0]), f(x1, b[1], b[0]), f(x0, b[1], b[0]), st); }
  if (ends) for (const t of THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), [])) { const q = t.map((i) => p[i]), up = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) > 0 ? q : [q[0], q[2], q[1]]; F.tri(...up.map(([d, z]) => f(x0, z, d)), st); F.tri(...[up[0], up[2], up[1]].map(([d, z]) => f(x1, z, d)), st); } return F;
}
// words on a wall, their middle at u
export const words = (F, f, t, u, z, h, d, st, bold = 1.6) => letters(F, f, t, u - textWidth(t, h) / 2, z, h, d, st, bold);

// Bold capitals cut from sheet metal, their middle at u, h high. w: width of a letter against its height, gap: between two of them; deep: how far they stand out
const wide = (c) => c === 'I' || c === "'" ? .5 : c === ' ' ? .6 : 1;
export const capsWidth = (t, h, { w = .66, gap = .16 } = {}) => [...t].reduce((n, c) => n + wide(c) * w * h, 0) + (t.length - 1) * gap * h;
export function caps(F, f, t, u, z, h, d, st, { w = .66, gap = .16, deep = .035, side = st } = {}) { const face = F.far ? { tri: (...a) => F.tri(...a), quad: () => face } : F; let x = u - capsWidth(t, h, { w, gap }) / 2; for (const c of t) { const l = wide(c) * w * h; if (c !== ' ') channel(face, f, GLYPHS.plain[c], x + (l - w * h) / 2, z, w * h, h, d, d + deep, st, side); x += l + gap * h; } return F; }

// A striped awning over a window: cloth in stripes across the wall, falling from z to the hem, open at its sides
export function stripes(F, f, a, b, z, out, drop, hem = .24, wide = .165) {
  if (F.far) return F.quad(f(a, z - drop, out), f(b, z - drop, out), f(b, z, .03), f(a, z, .03), metal); const n = Math.round((b - a) / wide / 2) * 2 + 1, w = (b - a) / n, back = .05;
  for (let i = 0; i < n; i++) { const p = a + i * w, q = p + w, st = i % 2 ? white : black; F.quad(f(p, z - drop, out), f(q, z - drop, out), f(q, z, .03), f(p, z, .03), st).rect(f, p, z - drop - hem, q, z - drop, out, st).quad(f(q, z - drop - back, out - back), f(p, z - drop - back, out - back), f(p, z - back, .03), f(q, z - back, .03), st).quad(f(q, z - drop - hem, out - back), f(p, z - drop - hem, out - back), f(p, z - drop, out - back), f(q, z - drop, out - back), st); }
  for (const [u, e] of [[a, 0], [b, 1]]) { const t = [f(u, z, .03), f(u, z - drop, .03), f(u, z - drop, out)]; F.tri(...(e ? [t[0], t[2], t[1]] : t), black); const v = (k) => f(u + (e ? -.05 : .05), k[0], k[1]), i = [v([z - .05, .03]), v([z - drop, .03]), v([z - drop, out - .05])]; F.tri(...(e ? i : [i[0], i[2], i[1]]), black); } return F;
}
// the same as a dome: gores that run together at the wall
export function dome(F, f, m, z, r, out, hem = .24) {
  const n = F.far ? 6 : 17, k = F.far ? 1 : 4, P = (i, j, o = 0) => { const a = i / n * Math.PI, b = j / k * Math.PI / 2; return f(m - Math.cos(a) * Math.cos(b) * (r - o), z + Math.sin(b) * (r * .72 - o), .03 + Math.sin(a) * Math.cos(b) * (out - o)); }, low = (i, o) => { const a = i / n * Math.PI; return f(m - Math.cos(a) * (r - o), z - hem, .03 + Math.sin(a) * (out - o)); };
  for (let i = 0; i < n; i++) { const st = i % 2 ? white : black; F.quad(low(i, 0), low(i + 1, 0), P(i + 1, 0), P(i, 0), st); for (let j = 0; j < k; j++) F.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), st); if (F.far) continue; F.quad(low(i + 1, .05), low(i, .05), P(i, 0, .05), P(i + 1, 0, .05), st); for (let j = 0; j < k; j++) F.quad(P(i + 1, j, .05), P(i, j, .05), P(i, j + 1, .05), P(i + 1, j + 1, .05), st); } return F;
}

// A house in the shape of an H above its ground floor: full width along the street and along the lane, with a light well on both sides between them.
// crest: the top of the side walls as [metres into the block, z]; roofs: its three roofs [z at the street side, z at the lane side]; sides: [north, south] surfaces of the closed side walls, null where a neighbour covers them
export function body(F, s, { x0, x1, wells = [2.4, 2.4], crest, roofs, sides, inside, back, low, foot, rows, id, cap = pale, rim = roofs[2][1] + .5 }) {
  const at = (n) => { for (let i = 1; i < crest.length; i++) if (n <= crest[i][0] + 1e-6) { const [a, b] = [crest[i - 1], crest[i]]; return a[1] + (b[1] - a[1]) * (n - a[0]) / (b[0] - a[0] || 1); } return crest.at(-1)[1]; }, [n1, n2] = WELL, B = [[0, n1], [n1, n2], [n2, LANE]], part = (a, b) => [[a, at(a + 1e-5)], ...crest.filter(([n]) => n > a + .01 && n < b - .01), [b, at(b - 1e-5)]];
  [[x0, -1, wells[0], sides[0]], [x1, 1, wells[1], sides[1]]].forEach(([x, e, w, st], k) => {
    const g = e < 0 ? north : south, U = (p) => e < 0 ? p.map(([n, z]) => [-n, z]).reverse() : p, line = (f, a, b, foot, st, holes = []) => { const t = U(part(a, b)); wall(F, f, t[0][0], t.at(-1)[0], foot, t, holes, st); }, mid = x - e * w;
    if (st) { for (const [a, b] of w ? [B[0], B[2]] : [[0, LANE]]) line(g(x), a, b, foot, st); if (w) { const t = U([[n1, low + .4], [n2, low + .4]]); wall(F, g(x), t[0][0], t[1][0], foot, t, [], st); } }
    if (w) {
      const holes = []; if (!F.far) for (const [z0, z1] of rows) for (const n of [13.4, 16.6, 18.1, 21.3, 24.4]) { const h = Math.min(z1 + .05, roofs[1][0] + (roofs[1][1] - roofs[1][0]) * (n - n1) / (n2 - n1) - .3); holes.push([flat(e < 0 ? -n : n, .5, Math.min(z0 + .15, h - 1.5), h), 0]); } line(g(mid), n1, n2, low, inside, holes); for (const [o] of holes) { const f = g(mid); glass(F, f, o.m - o.w, o.sill, o.m + o.w, o.spring, -.12, .28, id, k, o.m * 7, o.sill * 3); reveal(F, f, [o.m - o.w, o.sill, o.m + o.w, o.spring], -.12, inside, sill); for (const [a, b] of [[o.m - o.w, o.m - o.w + .07], [o.m + o.w - .07, o.m + o.w]]) F.bar(f, a, o.sill, b, o.spring, -.12, .03, brown); F.bar(f, o.m - o.w, (o.sill + o.spring) / 2 - .03, o.m + o.w, (o.sill + o.spring) / 2 + .03, -.12, -.06, brown).block(f, o.m - o.w - .06, o.sill - .1, o.m + o.w + .06, o.sill, 0, .07, sill, NO).bar(f, o.m - o.w, o.spring - .06, o.m + o.w, o.spring, -.12, .03, brown); }
      const [a, b] = e < 0 ? [x0, mid] : [mid, x1]; F.rect(lane(n1), -b, low, -a, at(n1 - .01), 0, inside).rect(front(-n2), a, low, b, at(n2 + .01), 0, inside); F.quad([...pt(b, -n1), low], [...pt(b, -n2), low - .2], [...pt(a, -n2), low - .2], [...pt(a, -n1), low], tar);
    }
    // the top of the walls and their inner side down to the roof
    B.forEach(([a, b], i) => { const y = i === 1 ? mid : x, c = part(a, b), t = .28, r = (n) => roofs[i][0] + (roofs[i][1] - roofs[i][0]) * (n - a) / (b - a); for (let j = 1; j < c.length; j++) { const [p, q] = [c[j - 1], c[j]], P = (n, z, d) => [...pt(y - e * d, -n), z], v = [P(p[0], p[1], 0), P(q[0], q[1], 0), P(q[0], q[1], t), P(p[0], p[1], t)], u = [P(p[0], p[1], t), P(q[0], q[1], t), P(q[0], r(q[0]) - .02, t), P(p[0], r(p[0]) - .02, t)]; F.quad(...(e > 0 ? v : v.reverse()), cap).quad(...(e > 0 ? u : u.reverse()), pale); } });
  });
  // roofs, with low steps between them where they meet
  B.forEach(([a, b], i) => { const [l, r] = i === 1 ? [x0 + wells[0], x1 - wells[1]] : [x0, x1], [p, q] = roofs[i]; F.quad([...pt(l, -a), p], [...pt(r, -a), p], [...pt(r, -b), q], [...pt(l, -b), q], tar); });
  const [L, R] = [x0 + wells[0], x1 - wells[1]], f = front(-n2), g = lane(n1); if (roofs[0][1] > roofs[1][0]) F.rect(g, -R, roofs[1][0] - .05, -L, roofs[0][1], 0, pale); if (roofs[1][1] > roofs[2][0]) F.rect(lane(n2), -R, roofs[2][0] - .05, -L, roofs[1][1], 0, pale); else F.rect(f, L, roofs[1][1] - .05, R, roofs[2][0], 0, pale);
  // the wall to the lane
  const top = rim, w = lane(), holes = []; if (!F.far) for (const [z0, z1] of rows) for (let i = 0; i < 5; i++) { const h = Math.min(z1, roofs[2][1] - .3); holes.push([flat(-(x0 + (x1 - x0) * (i + .5) / 5), .55, Math.min(z0 + .15, h - 1.5), h), 0]); } wall(F, w, -x1, -x0, 23.2, top, holes, back); for (const [o] of holes) { glass(F, w, o.m - o.w, o.sill, o.m + o.w, o.spring, -.14, .25, id, o.m * 5, o.sill); reveal(F, w, [o.m - o.w, o.sill, o.m + o.w, o.spring], -.14, back, sill); F.bar(w, o.m - o.w, (o.sill + o.spring) / 2 - .03, o.m + o.w, (o.sill + o.spring) / 2 + .03, -.14, -.08, brown).block(w, o.m - o.w - .07, o.sill - .12, o.m + o.w + .07, o.sill, 0, .08, sill, NO); }
  F.quad(w(-x1, top, 0), w(-x0, top, 0), w(-x0, top, -.28), w(-x1, top, -.28), cap).quad(w(-x0, roofs[2][1] - .02, -.28), w(-x1, roofs[2][1] - .02, -.28), w(-x1, top, -.28), w(-x0, top, -.28), pale);
  // doors at the lane, a fire escape, pipes and vents
  F.fine(() => {
    const g0 = s.height(pt((x0 + x1) / 2, -LANE - .4)); for (const [u, k, st] of [[x0 + 2.2, 1, iron], [x1 - 3.4, 2.6, metal]]) F.block(w, -u - k, g0 - .1, -u, g0 + 2.3, 0, .05, st, NO); const u = -(x0 + (x1 - x0) * .5), L = 3; if (F.mute) return;
    rows.slice(0, -1).forEach(([z0], i) => { const z = z0 - .3, zn = rows[i + 1][0] - .3; F.block(w, u - 2, z - .05, u + L, z, .02, 1.05, iron, { back: true }); for (const h of [.5, 1]) F.s.rod(w(u - 2, z + h, 1.03), w(u + L, z + h, 1.03), .02, iron, 4); for (const v of [u - 2, u - .4, u + 1.3, u + L]) F.s.rod(w(v, z, 1.03), w(v, z + 1, 1.03), .02, iron, 4); for (const d of [.45, .85]) F.s.rod(w(i % 2 ? u + L - .3 : u - .8, z, d), w(i % 2 ? u - .5 : u + L - .5, zn, d), .035, iron, 4); });
    for (const v of [x0 + .5, x1 - .6]) F.s.rod(w(-v, g0, .08), w(-v, top - .2, .08), .06, metal, 6);
    for (const [a, n, r, h] of [[.22, 3, .14, .8], [.7, 6.5, .2, .55], [.45, 14, .16, .9], [.55, 22, .22, .6], [.3, 31, .16, .8], [.8, 33, .2, .6]]) { const i = n < n1 ? 0 : n < n2 ? 1 : 2, z = roofs[i][0] + (roofs[i][1] - roofs[i][0]) * (n - B[i][0]) / (B[i][1] - B[i][0]), p = pt(x0 + (x1 - x0) * a, -n); F.s.rod([...p, z - .05], [...p, z + h], r, metal, 8); F.s.rod([...p, z + h], [...p, z + h + .1], r * 1.6, metal, 8); }
  }); return F;
}
