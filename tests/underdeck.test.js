// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Beams below a bridge follow it, and end where something holds them.
import test from 'node:test'; import assert from 'node:assert/strict';
import { across, course, crossings, underdeck, way } from '../src/world/underdeck.js'; import { Front } from '../src/world/front.js'; import { Site } from '../src/world/site.js';
import { beams, frames } from '../cities/vancouver/models/parts/granville-approaches.js'; import { pieces } from '../tools/check-below.mjs'; import { triangles } from '../tools/check-hanging.mjs';

const mid = (r) => [(r.l[0] + r.r[0]) / 2, (r.l[1] + r.r[1]) / 2], far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const bend = way(Array.from({ length: 30 }, (_, i) => [Math.sin(i / 20) * 80, 80 - Math.cos(i / 20) * 80]));

test('a beam keeps its distance from the middle of a bend, all the way', () => {
  for (const o of [-5, 5]) for (const r of course(bend, o, 5, 100)) assert.ok(Math.abs(far(mid(r), [0, 80]) - (80 + o)) < .2, 'a bend to the left: the right side is longer');
});
test('a beam that branches off starts at the side of the other one, cut to fit', () => {
  const off = ([x, y]) => y - 6, rows = course(bend, 0, 0, 100, off); assert.ok(Math.abs(off(rows[0].l)) < .01 && Math.abs(off(rows[0].r)) < .01); for (const r of rows.slice(1)) assert.ok(off(r.l) > -.01 && off(r.r) > -.01);
});
test('below the Granville Bridge every beam begins and ends at a frame, at another beam, or at the ground', () => {
  const main = beams.slice(0, 6); assert.equal(beams.length, 14);
  beams.forEach((rows, n) => {
    const met = crossings(rows, frames), held = (r) => met.some((q) => Math.abs(q.s - r.s) < .9), joined = (r) => main.some((m) => m.some((a, i) => i && [0, .25, .5, .75, 1].some((k) => far(mid(r), mid(a).map((v, j) => v + (mid(m[i - 1])[j] - v) * k)) < 1.2)));
    assert.ok(n < 6 || held(rows[0]) || joined(rows[0]), `beam ${n} begins in the air`); assert.ok(n < 6 || held(rows.at(-1)), `beam ${n} ends in the air`);
    for (let i = 1; i < met.length; i++) assert.ok(met[i].s - met[i - 1].s < 34, `beam ${n} runs ${(met[i].s - met[i - 1].s).toFixed(0)} m without a frame`);
  });
});
// the heights of a deck reach a little further than the deck that is drawn
test('the look from below finds a beam that runs on where the deck turns away, and none that follows it', () => {
  const T = { ground: () => 0, level: () => 0, deck: (x, y) => Math.abs(Math.hypot(x, y - 80) - 80) < 11 ? 20 : null }, S = .5, decks = new Set(); for (let i = -40; i < 240; i++) for (let j = -40; j < 340; j++) if (Math.abs(Math.hypot((i + .5) * S, (j + .5) * S - 80) - 80) < 7) decks.add((i + 32768) * 65536 + j + 32768);
  const look = (line) => { const s = new Site(T), F = new Front(s), st = { c: '#888', r: .9 }, on = line === bend ? 110 : 60; underdeck(F, s, [-4, 4].map((o) => course(line, o, 3, on)), [across(bend, 3, [0]), across(bend, 25, [0])], { concrete: st, patch: st, beam: st }); F.done(); return pieces(triangles(s.finish()), T, decks); };
  assert.equal(look(bend).length, 0); assert.ok(look(way([[0, 0], [100, 0]])).length > 0);
});
