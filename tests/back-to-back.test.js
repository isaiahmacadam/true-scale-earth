// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Hand-made buildings are drawn from both sides. Where two of their faces lie back to back in one place, the graphics card has to be told which one is seen.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { readFileSync } from 'node:fs';
import { Site, surfaced } from '../src/world/site.js'; import { Kit } from '../src/world/kit.js'; import { rows } from '../src/world/oldfront.js'; import { whole } from '../src/world/later.js'; import { gangway } from '../src/world/gangway.js'; import '../src/world/market.js'; import '../src/world/worn.js';

// what the material really adds to the depth of a corner, read from its finished text and worked out here: how much nearer it is drawn, in ranks
const nearer = (() => {
  const k = new Kit(); k.box(1, 1, 1, { c: '#999' }, 0, 0, 0); const m = surfaced(k.build()).material, s = { uniforms: {}, defines: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(s); assert.equal(m.side, THREE.DoubleSide);
  const all = [...s.vertexShader.matchAll(/gl_Position\.z \+= projectionMatrix\[3\]\[2\] \* \((.*)\) \* 1\.6e-4;/g)]; assert.equal(all.length, 1); const text = all[0][1].replaceAll('kit.x', 'kitx').replace('cameraPosition - vW)', 'sub(cameraPosition, vW))').replace('vW - cameraPosition)', 'sub(vW, cameraPosition))');
  const run = new Function('kitx', 'vW', 'vWN', 'cameraPosition', 'floor', 'step', 'dot', 'sub', `return ${text};`), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, i) => v - b[i]);
  return (kitx, at, normal, eye) => run(kitx, at, normal, eye, Math.floor, (e, x) => x < e ? 0 : 1, dot, sub);
})();
// triangles of a model with what the material reads at their corners
const faces = (parts) => parts.flatMap((g) => { const p = g.attributes.position.array, n = g.attributes.normal.array, k = g.attributes.kit.array, c = g.attributes.color.array, x = g.index.array; return Array.from({ length: x.length / 3 }, (_, i) => [0, 1, 2].map((j) => { const v = x[i * 3 + j]; return { p: [...p.slice(v * 3, v * 3 + 3)], n: [...n.slice(v * 3, v * 3 + 3)], k: k[v * 4], c: c[v * 3] }; })); });
const some = (t) => [0, 1, 2].map((i) => t[0].p[i] * .5 + t[1].p[i] * .3 + t[2].p[i] * .2), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const inside = (q, t) => { const n = t[0].n, e = t.map((v, i) => { const w = t[(i + 1) % 3], d = w.p.map((x, j) => x - v.p[j]), r = q.map((x, j) => x - v.p[j]); return dot([d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]], n); }); return e.every((x) => x > 1e-3) || e.every((x) => x < -1e-3); };
const pairs = (all) => { const out = []; for (const a of all) { const m = some(a); for (const b of all) if (dot(a[0].n, b[0].n) < -.9995 && Math.abs(dot(m.map((v, i) => v - b[0].p[i]), b[0].n)) < .012 && inside(m, b)) out.push([a, b, m]); } return out; };
const land = { ground: () => 0, map: () => 0, z: () => 0, level: () => 0 };
const settled = (list, eyes) => { for (const [a, b, m] of list) for (const eye of eyes) { const to = eye.map((v, i) => v - m[i]), front = dot(a[0].n, to) > 0 ? a : b; if (Math.abs(dot(front[0].n, to)) < .01) continue; const back = front === a ? b : a, far = (t) => t.map((v) => nearer(v.k, v.p, v.n, eye)); assert.ok(Math.min(...far(front)) > Math.max(...far(back)), `at ${m.map((v) => v.toFixed(1))}, seen from ${eye.map((v) => v.toFixed(0))}, the side that is seen is not in front`); } };

test('the roof of an old house behind a shop front is one sheet that shows from above and from below', () => {
  const { buildings } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/hastings-street-dunlevy.json', import.meta.url))), houses = buildings.filter((b) => b.gable); assert.ok(houses.length >= 2);
  for (const b of houses) {
    const s = new Site(land); rows(s, [b]); whole(s); const all = faces(s.kit.parts), slopes = all.filter((t) => t[0].n[1] > .3 && t[0].n[1] < .95 && Math.max(...t.map((v) => v.p[1])) > b.z[2] + 1.5); assert.ok(slopes.length >= 4, 'two slopes of two triangles each');
    for (const t of slopes) assert.equal(all.filter((o) => Math.abs(dot(o[0].n, t[0].n)) > .9995 && Math.abs(dot(some(t).map((v, i) => v - o[0].p[i]), o[0].n)) < .012 && inside(some(t), o)).length, 1, 'the material shows a face from both sides, so it is drawn once');
  }
});
test('the steel edge of a gangway is drawn once too, and looks outward', () => {
  const drawn = [], F = { quad: (...q) => { drawn.push(q); return F; }, rect: () => F, block: () => F, bar: () => F, tri: () => F, flat: () => F }; gangway(F, { rod: () => {} }, [0, 0, 5], [12, 0, 2], 1.6);
  const edge = drawn.filter((q) => q.slice(0, 4).every((p) => Math.abs(Math.abs(p[1]) - .83) < 1e-6)); assert.ok(edge.length >= 4); const n = (q) => { const [p, r] = [q[1], q[2]].map((c) => c.map((v, i) => v - q[0][i])); return p[2] * r[0] - p[0] * r[2]; }; for (const q of edge) assert.ok(n(q) * q[0][1] > 0);
  assert.equal(new Set(edge.map((q) => JSON.stringify(q.slice(0, 4).map((p) => p.map((v) => v.toFixed(3))).sort()))).size, edge.length);
});
test('a wall above the roofs that two neighbours share has the colour of the side it is seen from', () => {
  const k = new Kit(), wall = (c, back) => { const a = [0, 8, 0], b = [9, 8, 0], q = [9, 9, 0], d = [0, 9, 0]; k.loft(back ? [[b, a], [q, d]] : [[a, b], [d, q]], { c }, { keep: true, flat: true }); }; wall('#b57', false); wall('#eed', true);
  const list = pairs(faces(k.parts)); assert.ok(list.length); settled(list, [[4, 12, 20], [4, 12, -20], [-30, 9, 1], [80, 60, -3]]);
});
