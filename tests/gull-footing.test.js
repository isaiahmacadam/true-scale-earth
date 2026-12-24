// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The soft shade under a gull lies on something, everywhere: whole on open ground and on a roof, smaller at an edge, sloped on a pitched
// roof, and none on a head or a lamp, where it hung in the air like a plate.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { around } from './world.js';
import { Rider } from '../src/play/rider.js';
import { soar, perch, pose, footing } from '../src/play/wings.js';
import { Footing } from '../src/world/gullskin.js';
import { Gulls } from '../src/life/gulls.js';

const { cos, sin, abs, hypot, PI } = Math, w = await around({ x: -900, y: 900 }, [], 160), { T, city, sky } = w; city.near = () => [...city.tiles.values()]; city.version = 1; city.high = true;
const gull = (x, y, a, z) => { const r = new Rider(city, T); r.sky = sky; r.spec = { bird: true }; perch(r, x, y, a, z); r.kin = true; return r; };
const fresh = () => ({ size: 1, open: 0, legs: 1, tread: 1, power: 0, beat: 0, bank: 0, pitch: 0, stride: 0, neck: .5, head: 0, peck: 0 });
const sit = (r, spot) => { const g = fresh(); r.fl.spots = () => spot ? [spot] : []; Object.assign(r.fl, { up: true, since: 3, wet: null }); r.v = 5; for (let i = 0; i < 400 && r.fl.up; i++) { soar(r, 1 / 60, { go: -1, turn: 0, glance: [0, 0] }); pose(r, g, 1 / 60); } for (let i = 0; i < 30; i++) { soar(r, 1 / 60, { go: 0, turn: 0, glance: [0, 0] }); pose(r, g, 1 / 60); } return g; };
// how far the drawn patches hang over the edge of what is below them, for a gull that stands there
const spots = (r, g) => { const f = new Footing(new THREE.Scene(), 1), out = []; f.put = (...a) => out.push(a); f.under({ scale: { x: 1 }, position: { x: r.x, y: r.z, z: -r.y }, rotation: { y: g.a } }, [{ at: [0, 0, .03] }, { at: [0, 0, -.03] }], r.z, g.tilt || [0, 0], false, g.firm); return out; };

test('on a lamp and on a head there is no patch of shade, on open ground there is a whole one', () => {
  let x = -900, y = 900; for (let i = 0; i < 400 && (city.roof(x, y, 1e3) > -1e9 || footing(gull(x, y, 0)).firm < 1); i++) { x = -900 + (i % 20) * 7; y = 900 + Math.floor(i / 20) * 7; }
  const open = gull(x, y, 0), g = fresh(); pose(open, g, 1 / 60); assert.equal(g.firm, 1, 'on open ground'); assert.equal(spots(open, g).length, 3);
  for (const [name, h, more] of [['a lamp', 7, {}], ['a head', 1.75, { p: {} }]]) { const r = gull(x - 4, y, 0, open.z + h + 1.5), e = sit(r, { x, y, z: open.z + h, ...more }); assert.ok(r.fl.perch, `it sits on ${name}`); assert.equal(e.firm, 0, name); assert.equal(spots(r, e).length, 0, name); }
  const gone = gull(x, y, 0); pose(gone, g, 1 / 60); gone.fl.up = true; pose(gone, g, 1 / 60); assert.equal(g.firm, 1, 'in the air above the ground it is back');
});

test('at the edge of a roof the patch ends where the roof does', () => {
  let n = 0, small = 0; for (const s of new Set([...city.walls.values()].flat())) {
    if (n >= 60) break; const L = hypot(s.bx - s.ax, s.by - s.ay), g = T.ground(s.ax, s.ay); if (s.kind !== 0 || L < 4 || s.top < g + 5) continue; const x = (s.ax + s.bx) / 2, y = (s.ay + s.by) / 2, u = (s.bx - s.ax) / L, v = (s.by - s.ay) / L;
    for (const side of [1, -1]) { const X = x - v * .14 * side, Y = y + u * .14 * side, z = city.roof(X, Y, s.top + .5); if (!(z > g + 4)) continue; const r = gull(X, Y, 1, z), e = fresh(); if (abs(r.z - z) > .02) continue; pose(r, e, 1 / 60); n++; if (e.firm < 1) small++;
      for (const [px, py, pz, a, l, , b] of spots(r, e)) for (const [k, q] of [[.9, 0], [-.9, 0], [0, .9], [0, -.9]]) { const ex = px + cos(a) * l / 2 * k - sin(a) * b / 2 * q, ey = py + sin(a) * l / 2 * k + cos(a) * b / 2 * q; assert.ok(l < .2 || city.roof(ex, ey, r.z + 3) > r.z - .12, `${X.toFixed(1)} ${Y.toFixed(1)}: ${(l * 100).toFixed(0)} cm of shade over the edge`); } }
  }
  assert.ok(n > 40 && small > n * .5, `${n} places, ${small} with a smaller patch`);
});

test('on a pitched roof it lies on the slope', () => {
  let n = 0; for (const l of city.roofs.values()) for (const f of l) for (let i = 0; f.tri && i < f.tri.length && n < 30; i += 9) { const t = f.tri, x = (t[i] + t[i + 3] + t[i + 6]) / 3, y = (t[i + 1] + t[i + 4] + t[i + 7]) / 3, z = city.roof(x, y, 1e3), rise = [city.roof(x + .1, y, 1e3) - city.roof(x - .1, y, 1e3), city.roof(x, y + .1, 1e3) - city.roof(x, y - .1, 1e3)].map((v) => v / .2); if (hypot(...rise) < .1 || hypot(...rise) > .9) continue; const r = gull(x, y, 0, z), e = footing(r); if (abs(r.z - z) > .02) continue; n++; assert.ok(abs(e.tilt[0] - rise[0]) < .1 && abs(e.tilt[1] - rise[1]) < .1, `${e.tilt} instead of ${rise}`); }
  assert.ok(n > 3, `${n} places`);
});

test('the other gulls have none on a lamp either', () => {
  const l = new Gulls({ terrain: T, city, sky }), g = { size: 1, z: 5, spot: [0, 0, 4.6, 'perch'] }; l.land(g); assert.equal(g.firm, 0); g.spot = [0, 0, 4.6, 'land']; l.land(g); assert.equal(g.firm, 1);
});
