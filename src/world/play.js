// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The things people play with, drawn where life/scenes.js says: a guitar with its open case, a frisbee, a volleyball, towels and a sandcastle. 3D made with: Claude Opus 5.6. Own designs, no makes.
import { BufferGeometry, Float32BufferAttribute, MeshBasicMaterial } from 'three';
import { Kit, kitMaterial } from './kit.js';
import { Pool } from './scatter.js';

// both stand in the measures of a figure that looks along +x with its right hand towards +z
function guitar() {
  const k = new Kit(), top = { c: '#c98d4e', r: .4 }, side = { c: '#5d3418', r: .45 }, dark = { c: '#1d1411', r: .5 };
  // the outline of the body, from the lower to the upper bout, in its own plane: along the neck, across it
  const N = 22, out = Array.from({ length: N }, (_, i) => { const t = i / N * Math.PI * 2, u = Math.cos(t), w = .19 - .028 * u - .052 * Math.exp(-((u - .18) ** 2) / .07); return [u * .245, Math.sin(t) * w]; });
  const n = Math.hypot(.62, .34), e = [-.02 / n, .34 / n, -.62 / n], up = [0, .877, .481], face = [1, 0, 0], at = [.185, 1.06, .10], P = (u, v, d) => [0, 1, 2].map((i) => at[i] + e[i] * u + up[i] * v + face[i] * d);
  k.loft([out.map(([u, v]) => P(u, v, -.045)), out.map(([u, v]) => P(u, v, .045))], side, { closed: true, caps: true }).loft([out.map(([u, v]) => P(u * .985, v * .985, .040)), out.map(([u, v]) => P(u * .985, v * .985, .047))], top, { closed: true, caps: true });
  const disc = (u, r, d, s) => k.loft([Array.from({ length: 14 }, (_, i) => P(u + Math.cos(i / 14 * 6.2832) * r, Math.sin(i / 14 * 6.2832) * r, d - .004)), Array.from({ length: 14 }, (_, i) => P(u + Math.cos(i / 14 * 6.2832) * r, Math.sin(i / 14 * 6.2832) * r, d))], s, { closed: true, caps: true }); disc(.07, .048, .050, dark);
  const bar = (a, b, w, d0, d1, s) => k.loft([[P(a, -w, d0), P(a, w, d0), P(a, w, d1), P(a, -w, d1)], [P(b, -w * .85, d0), P(b, w * .85, d0), P(b, w * .85, d1), P(b, -w * .85, d1)]], s, { closed: true, caps: true });
  bar(.12, .60, .027, .030, .058, dark); bar(.60, .75, .036, .022, .046, side); bar(-.135, -.115, .07, .046, .060, dark); bar(-.12, .60, .013, .060, .062, { c: '#cfc8b8', r: .3 }); return k.build();
}
function box() {             // the open case on the ground in front, with a few coins
  const k = new Kit(), skin = { c: '#22201f', r: .7 }, plush = { c: '#5c1f2a', r: .95 }, x = 1.05; k.box(.42, .11, 1.06, skin, x, .055, 0).box(.37, .02, 1.0, plush, x, .105, 0).box(.05, .42, 1.06, skin, x + .30, .25, 0, 0, 0, -.5).box(.02, .37, 1.0, plush, x + .272, .26, 0, 0, 0, -.5);
  for (let i = 0; i < 9; i++) k.cyl(.013, .013, .004, 8, { c: i % 3 ? '#c9c6bd' : '#c79a4a', r: .3, m: .8 }, x + Math.sin(i * 2.4) * .12, .118, Math.cos(i * 1.7) * .30); return k.build();
}
function disc() { const k = new Kit(), s = { c: '#ffffff', r: .4, paint: 1 }, ring = (r, y) => Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * Math.PI * 2) * r, y, Math.sin(i / 20 * Math.PI * 2) * r]); k.loft([ring(.136, -.012), ring(.137, .004), ring(.120, .016), ring(.05, .019)], s, { closed: true, caps: true }); return k.build(); }
function ball() { const k = new Kit(); k.ball(.105, { c: '#f3efe2', r: .55 }, 0, 0, 0, 14); for (const [x, z] of [[1, 0], [0, 1], [.7, .7]]) k.torus(.1035, .0032, { c: '#2f5f9e', r: .6 }, 0, 0, 0, 0, Math.atan2(x, z), Math.PI * 2, 20); return k.build(); }
// a net one metre long, stretched to its court when it is drawn: dark cord, red tapes, its top at 2.43 m
function net() {
  const k = new Kit(), cord = { c: '#23262a', r: .9 }, tape = { c: '#b3332c', r: .8 }, N = 66; for (let i = 0; i <= N; i++) k.box(.0006, .88, .006, cord, i / N - .5, 1.93, 0); for (let i = 1; i < 6; i++) k.box(1, .006, .006, cord, 0, 1.49 + i * .147, 0);
  return k.box(1, .07, .012, tape, 0, 2.395, 0).box(1, .05, .012, tape, 0, 1.465, 0).build();
}
function towel() { const k = new Kit(); k.box(1.9, .018, .92, { c: '#ffffff', r: .95, paint: 1 }, 0, 0, 0); for (const x of [-.78, -.68, .68, .78]) k.box(.05, .020, .921, { c: '#efe9da', r: .95 }, x, .0005, 0); return k.build(); }
function parasol() {         // eight panels in two colours, a scalloped rim, and a pole in the sand
  const k = new Kit(), N = 16, at = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r]; k.cyl(.018, .018, 2.05, 8, { c: '#d9d6cc', r: .4 }, 0, .95, 0).ball(.03, { c: '#d9d6cc', r: .4 }, 0, 2.0, 0, 8);
  for (let i = 0; i < N; i += 2) { const s = i % 4 ? { c: '#f2ecdd', r: .9 } : { c: '#ffffff', r: .9, paint: 1 }, row = (r, y, sag, d) => [0, 1, 2].map((j) => at((i + j) / N * Math.PI * 2, r, y - (j === 1 ? sag : 0) + d)); const rows = [[.02, 1.99, 0], [.45, 1.90, .01], [.85, 1.72, .02], [1.05, 1.56, .035]]; k.loft(rows.map(([r, y, g]) => [...row(r, y, g, 0), ...row(r * .995, y, g, -.012).reverse()]), s, { closed: true, caps: true }); }
  return k.build();
}
// a paperback, open and face up
function book() { const k = new Kit(), cover = { c: '#ffffff', r: .7, paint: 1 }, page = { c: '#f1ead9', r: .95 }; for (const s of [-1, 1]) k.box(.185, .004, .125, cover, 0, .006, s * .062, s * .07).box(.176, .010, .116, page, 0, .013, s * .060, s * .07); return k.build(); }
function castle() {          // four towers and a wall of wet sand, a red bucket and a spade
  const k = new Kit(), wet = { c: '#8f7850', r: .98 }, red = { c: '#c8362b', r: .4 }; k.cyl(.34, .27, .10, 14, wet, 0, .04, 0); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.cyl(.075, .055, .17, 10, wet, x * .17, .15, z * .17); k.cyl(.09, .065, .24, 10, wet, 0, .19, 0).box(.30, .10, .04, wet, 0, .12, .17).box(.30, .10, .04, wet, 0, .12, -.17).box(.04, .10, .30, wet, .17, .12, 0).box(.04, .10, .30, wet, -.17, .12, 0);
  k.cyl(.065, .09, .16, 12, red, .52, .08, .10).cyl(.078, .078, .01, 12, { c: '#5a1a15', r: .8 }, .52, .158, .10).box(.018, .018, .34, { c: '#2f6fb0', r: .5 }, .30, .05, .48, .25, .5, 0).box(.09, .012, .12, { c: '#2f6fb0', r: .5 }, .40, .02, .66, .1, .5, 0); return k.build();
}
// The soft dark under somebody who sits or lies on the sand. The sun's shadow starts a hand's width away from such low shapes.
function under() {
  const g = new BufferGeometry(), pos = [0, 0, 0], col = [0, 0, 0, .42], idx = [], N = 20; for (const [r, a] of [[.45, .34], [1, 0]]) for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2; pos.push(Math.cos(t) * r, 0, -Math.sin(t) * r); col.push(0, 0, 0, a); }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = 1 + i, b = 1 + j; idx.push(0, a, b, a, a + N, b + N, a, b + N, b); } g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3)); g.setAttribute('color', new Float32BufferAttribute(col, 4)); g.setIndex(idx); return g;
}
export class Play {
  constructor(scene) { const mat = kitMaterial(); this.pools = { guitar: new Pool(scene, guitar(), mat, 3), box: new Pool(scene, box(), mat, 3), disc: new Pool(scene, disc(), mat, 4), ball: new Pool(scene, ball(), mat, 6), net: new Pool(scene, net(), mat, 8), towel: new Pool(scene, towel(), mat, 32), parasol: new Pool(scene, parasol(), mat, 12), castle: new Pool(scene, castle(), mat, 3), book: new Pool(scene, book(), mat, 8), under: new Pool(scene, under(), new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 40, { cast: false }) }; }
  draw(things, me) {
    const P = this.pools; for (const k in P) P[k].begin();
    for (const t of things) { if (!P[t.kind]) continue; const p = t.of, near = Math.hypot((p || t).x - me.x, (p || t).y - me.y) < 36; if (t.kind === 'guitar') { P.guitar.put(p.x + p.ox, p.y + p.oy, p.z, p.a, p.height, p.height, p.height, undefined, 0, near); P.box.put(p.x, p.y, p.z, t.a, 1, 1, 1, undefined, 0, near); } else if (t.kind === 'net') P.net.put(t.x, t.y, t.z, t.a, t.long, 1, 1, undefined, 0, near); else if (t.kind === 'under') P.under.put(t.x, t.y, t.z, t.a, t.long, 1, t.wide, undefined, t.tilt || 0, false, -(t.rise || 0)); else if (P[t.kind].lay) P[t.kind].lay(t, near); else P[t.kind].put(t.x, t.y, t.z, t.a || 0, t.size || 1, t.size || 1, t.size || 1, t.tone, t.tilt || 0, near, -(t.rise || 0)); }
    for (const k in P) P[k].end();
  }
}
