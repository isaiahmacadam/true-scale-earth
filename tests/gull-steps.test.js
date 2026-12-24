// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Gulls on the sand of English Bay, with the shape they are drawn with: they walk, stop, run and fly off and come down again, and
// nothing slides, jumps or goes into the ground, for a camera may be two metres away.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { around } from './world.js';
import { Gulls } from '../src/life/gulls.js';
import { GullBody, billOf } from '../src/world/gull.js';
import { middle, onGround, poseOf } from '../src/world/gullview.js';

const at = { x: -1612, y: 300 }, { T, city, sky } = await around(at, [], 250); city.near = () => [...city.tiles.values()]; city.version = 1;
const you = { ...at, z: T.surface(at.x, at.y, 9), v: 0 }, make = (o) => new Gulls({ city, terrain: T, sky, ...o }), body = new GullBody(new THREE.Scene(), new THREE.MeshBasicMaterial(), 0), DT = 1 / 60;
// where a point of the shape is in the city
const point = (g, i) => { const p = body.pos, k = g.size, c = Math.cos(g.a), s = Math.sin(g.a), x = p[i * 3] * k, y = p[i * 3 + 1] * k, z = p[i * 3 + 2] * k; return [g.x + c * x + s * z, g.y + s * x - c * z, middle(g) + y]; };
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('gulls come down on the sand, walk about, run and fly off, and always stay on dry open ground', () => {
  const G = make(), seen = new Set(), was = new Map(); let ran = 0, walked = 0, jump = 0, worst = '';
  for (let i = 0; i < 60 * 400; i++) {
    G.update(DT, you, { hour: 13 }); for (const g of G.list) {
      const m = [g.x, g.y, middle(g)], w = was.get(g), d = w ? apart(m, w.m) : 0; if (d > jump && g.state !== 'glide' && g.state !== 'swim') { jump = d; worst = `${w.state} to ${g.state}, ${g.spot?.[3]}, at ${g.v.toFixed(1)} m/s`; } was.set(g, { m, state: g.state }); seen.add(`${w?.state} ${g.state}`);
      if (g.state === 'walk') { walked++; if (g.v > 1) ran++; assert.notEqual(G.floor(g.x, g.y), null, `off the sand at ${g.x}, ${g.y}`); assert.ok(Math.abs(g.z - T.surface(g.x, g.y, g.z + .4)) < .06); }
    }
  }
  for (const s of ['stand walk', 'walk stand', 'walk rise', 'land walk']) assert.ok(seen.has(s), `never: ${s}`); assert.ok(walked > 2000 && ran > 40, `${walked} walked, ${ran} ran`); assert.ok(jump < .17, `${jump.toFixed(3)} m in one picture: ${worst}`);
});

test('no foot slides, no part jumps, and the wings stay out of the sand', () => {
  const G = make({ seed: 5 }), foot = body.legs.map((l) => l.shank + 4 * 5), tip = body.wings.map((w) => w.feathers[9] + 4 * 3 + 1), was = new Map(); let slide = 0, steps = 0, deep = 0, jerk = 0, what = '', seen = 0;
  for (let i = 0; i < 60 * 240; i++) {
    G.update(DT, you, { hour: 13 }); for (const g of G.list) {
      const soon = onGround(g) || ((g.state === 'land' || g.state === 'rise') && g.spot?.[3] !== 'water' && (g.legs > 0 || was.has(g))); if (!soon || (g.state === 'stand' && g.v === 0 && g.open === 0 && i % 9)) { was.delete(g); continue; }
      body.pose(poseOf(g)); seen++; const w = was.get(g), feet = foot.map((f) => point(g, f)), head = point(g, body.skin + (body.trunkRows + body.neckRows + body.turnRows) * body.across), wing = tip.map((f) => point(g, f)), now = { feet, head, wing, state: g.state, stride: g.stride, v: g.v, x: g.x, y: g.y, n: i };
      if (w && w.n === i - 1) {
        const by = apart([g.x, g.y, 0], [w.x, w.y, 0]); if (g.state === 'walk' && g.v > .3 && g.open < .05) feet.forEach((f, q) => { const u = (g.stride + q * .5) % 1; if (u > .06 && u < .55 && (w.stride + q * .5) % 1 < u) { steps += by; slide += Math.hypot(f[0] - w.feet[q][0], f[1] - w.feet[q][1]); } });
        const j = Math.max(apart(head, w.head), apart(feet[0], w.feet[0]) - .12, apart(wing[0], w.wing[0]) - .25) - by; if (j > jerk) { jerk = j; what = `${w.state} to ${g.state}, ${g.spot?.[3]}, open ${g.open.toFixed(2)}, legs ${g.legs.toFixed(2)}, head ${apart(head, w.head).toFixed(3)}, foot ${apart(feet[0], w.feet[0]).toFixed(3)}, wing ${apart(wing[0], w.wing[0]).toFixed(3)}, by ${by.toFixed(3)}`; }
      }
      if (onGround(g) && g.spot?.[3] === 'land') for (const p of wing) deep = Math.max(deep, g.z - p[2]); was.set(g, now);
    }
  }
  assert.ok(seen > 3000 && steps > 2, `${seen} looked at, ${steps} m walked`); assert.ok(slide / steps < .12, `feet slide ${(slide / steps * 100).toFixed(0)}% of the way`); assert.ok(deep < .01, `a wing ${deep} m in the sand`); assert.ok(jerk < .06, `${jerk.toFixed(3)} m more than the way in one picture: ${what}`);
});

test('the skin of the neck never folds, and the near shape stays inside its limits', () => {
  for (const fine of [0, 1]) {
    const b = new GullBody(new THREE.Scene(), new THREE.MeshBasicMaterial(), fine), W = b.across, top = W >> 2, low = W * 3 >> 2, y = (i, j) => { const k = (b.skin + i * W + j) * 3; return [b.pos[k], b.pos[k + 1]]; }; assert.ok(b.g.index.count / 3 <= (fine ? 11000 : 3000), `${b.g.index.count / 3} triangles`);
    // each ring of the neck lies ahead of the one before, at the nape and at the throat
    for (const neck of [0, .35, 1]) for (const o of [{}, { peck: 1 }, { open: .5, v: 2.2 }, { open: 1, legs: 0, ground: false }, { open: 1, legs: .5, pitch: .4, ground: false }]) for (let stride = 0; stride < 1; stride += .125) {
      const p = { v: .43, ...o, neck, stride }; b.pose(p); for (let i = b.trunkRows; i < b.trunkRows + b.neckRows + b.turnRows - 1; i++) { const a = y(i - 1, top), c = y(i - 1, low), d = y(i, top), e = y(i, low), ahead = [a[1] - c[1], c[0] - a[0]], l = Math.hypot(...ahead); for (const [u, w] of [[a, d], [c, e]]) assert.ok(((w[0] - u[0]) * ahead[0] + (w[1] - u[1]) * ahead[1]) / l > 0, `folds at ring ${i} of ${JSON.stringify(p)}`); }
    }
  }
});

test('in the air the legs go with the body and never show above it, however it is tilted and however far they are drawn in', () => {
  for (const fine of [0, 1]) {
    const b = new GullBody(new THREE.Scene(), new THREE.MeshBasicMaterial(), fine), W = b.across, at = (k) => [0, 1, 2].map((q) => b.pos[k * 3 + q]); let worst = -9, what = '';
    for (const pitch of [-.5, -.2, 0, .25, .5]) for (const bank of [-.75, 0, .75]) for (const legs of [0, .2, .4, .6, .8, 1]) for (const tread of [0, .5]) for (const open of [.5, 1]) {
      b.pose({ open, legs, tread, pitch, bank, ground: false, v: 9, power: .5, beat: .2 }); const rows = []; for (let i = 0; i < b.trunkRows; i++) { const t = at(b.skin + i * W + (W >> 2)), u = at(b.skin + i * W + Math.floor(W * 3 / 4)); rows.push([t.map((v, q) => (v + u[q]) / 2), t.map((v, q) => (v - u[q]) / 2)]); }
      // how far above the middle of the body, 1 is its back: the foot stays below, the heel may hide inside
      for (const l of b.legs) for (const [n, from, count, most] of [['foot', l.web, 4 * (fine ? 9 : 5), -.2], ['shank', l.shank, 5 * (fine ? 8 : 5), .8]]) for (let k = from; k < from + count; k++) { const p = at(k); let best = 1e9, up = 0; for (const [m, h] of rows) { const d = apart(p, m), L = Math.hypot(...h); if (d < best) { best = d; up = h.reduce((s, v, q) => s + (p[q] - m[q]) * v, 0) / (L * L); } } if (up - most > worst) { worst = up - most; what = `${n} at ${up.toFixed(2)}, pitch ${pitch}, bank ${bank}, legs ${legs}`; } }
    }
    assert.ok(worst < 0, `fine ${fine}: ${what}`);
  }
});

test('what it carries hangs in its bill, however it stands, bows, turns its head, swims or flies', () => {
  for (const o of [{ neck: 0 }, { neck: 1 }, { neck: .35, head: .9 }, { peck: 1 }, { peck: .5, neck: .2 }, { v: .42, neck: .35 }, { v: 2.2, neck: .1 }, { swim: 1, head: -.6 }, { open: 1, legs: 0, tread: 0, neck: 0 }, { open: 1, legs: 0, tread: 0, neck: 0, pitch: .4, head: .5 }]) {
    body.pose(o); const [d, l, h] = billOf(o), near = Math.min(...Array.from({ length: 13 * 6 }, (_, i) => { const k = (body.bill[0] + i) * 3; return Math.hypot(body.pos[k] - d, body.pos[k + 2] + l, body.pos[k + 1] - h); })); assert.ok(near < .02, `${(near * 100).toFixed(1)} cm from its bill: ${JSON.stringify(o)}`);
  }
});
