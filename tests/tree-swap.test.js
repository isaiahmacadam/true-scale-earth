// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { model, SHAPES, VARIANTS } from '../src/world/trees.js';

// Spread of the crown as seen from one direction. Weight a spray by the area it presents to the eye:
// a spray seen edge on counts for almost nothing. These are the corners before the gaps between leaves are cut out.
function crown(g, height, tilt, turn) {
  const p = g.attributes.position, c = Math.cos(turn), s = Math.sin(turn), up = Math.sin(tilt), flat = Math.cos(tilt);
  let area = 0, x = 0, y = 0, xx = 0, yy = 0;
  const a = [], b = [];
  for (let i = 0; i < p.count; i += 4) {
    for (let j = 0; j < 4; j++) {
      const u = p.getX(i + j), w = p.getZ(i + j);
      a[j] = u * c + w * s;
      b[j] = (p.getY(i + j) - .53) * height * flat - (w * c - u * s) * up;
    }
    const weight = Math.abs((a[1] - a[0]) * (b[3] - b[0]) - (b[1] - b[0]) * (a[3] - a[0])) / 4;
    for (let j = 0; j < 4; j++) {
      area += weight; x += weight * a[j]; xx += weight * a[j] ** 2; y += weight * b[j]; yy += weight * b[j] ** 2;
    }
  }
  return [Math.sqrt(xx / area - (x / area) ** 2), Math.sqrt(yy / area - (y / area) ** 2), y / area];
}

// The card always faces the viewer. Compare it with the model, which can be turned any way on the map.
// At street level the picture is taken head on. Open conifers have a second picture taken at .7 radians.
function picture(g, shape, angle) {
  const { tall, pic, needles, dense } = shape, open = needles && !dense, bake = open && angle > .6 ? .7 : 0;
  const depth = Math.min(tall, (open ? 3 : 1.5) * pic), frame = Math.hypot(tall * Math.cos(bake), depth * Math.sin(bake));
  const [w, h, y] = crown(g, tall, bake, 0), flat = tall * Math.cos(angle), up = Math.sin(angle);
  const t = Math.max(0, 2 * up - 1), steep = t * t * (3 - 2 * t);
  const size = Math.hypot(flat, up * (depth + steep * (shape.depth * pic - depth)));
  return [w, h * size / frame, y * size / frame + steep * (flat - size) * shape.offset];
}

test('every tree shape has a model and a picture to compare', () => {
  for (const kind of SHAPES.keys()) assert.ok(VARIANTS.some(([k]) => k === kind), `missing shape ${kind}`);
});

for (const [kind, seed] of VARIANTS) test(`tree ${kind}/${seed} keeps its crown when the picture gives way to the model`, () => {
  const shape = SHAPES[kind], ordinary = model(kind, seed).leaf;
  for (const g of [ordinary, ...(!shape.needles && !shape.most ? [model(kind, seed, 900).leaf] : [])]) {
    if (g !== ordinary) {
      const n = ordinary.attributes.position.count;
      assert.ok(g.attributes.pick.count > n);
      for (const [key, a] of Object.entries(ordinary.attributes)) assert.deepEqual(g.attributes[key].array.subarray(0, a.array.length), a.array, key);
      assert.ok(g.attributes.pick.array.subarray(n).every(v => v < 0), 'only the extra sprays come later');
    }
    for (const degrees of [0, 40, 60, 80, 90]) {
      const angle = degrees * Math.PI / 180, [width, height, centre] = picture(ordinary, shape, angle);
      const sides = Array.from({ length: 8 }, (_, i) => crown(g, shape.tall, angle, i * Math.PI / 4));
      const mean = k => sides.reduce((sum, v) => sum + v[k], 0) / sides.length;
      const w = width / mean(0), h = height / mean(1), shift = (centre - mean(2)) / mean(1);
      assert.ok(Math.abs(w - 1) < .12 && Math.abs(h - 1) < .12 && Math.abs(shift) < .25,
        `${degrees}°, ${g === ordinary ? 'ordinary' : 'Ultra'}: width ×${w.toFixed(2)}, height ×${h.toFixed(2)}, centre off by ${shift.toFixed(2)} times the spread`);
    }
  }
});
