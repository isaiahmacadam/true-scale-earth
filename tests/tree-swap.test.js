// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferGeometry, MeshStandardMaterial } from 'three';
import { table } from '../src/life/season.js';
import { U } from '../src/core/shared.js';
import { Trees, model, SHAPES, VARIANTS } from '../src/world/trees.js';

// Spread of the crown as seen from one direction. Weight a spray by the area it presents to the eye:
// a spray seen edge on counts for almost nothing. These are the corners before the gaps between leaves are cut out.
function crown(g, height, tilt, turn) {
  const p = g.attributes.position, c = Math.cos(turn), s = Math.sin(turn), up = Math.sin(tilt), flat = Math.cos(tilt);
  let area = 0, x = 0, y = 0, xx = 0, yy = 0;
  let left = Infinity, right = -Infinity, top = -Infinity, bottom = Infinity;
  const a = [], b = [];
  for (let i = 0; i < p.count; i += 4) {
    for (let j = 0; j < 4; j++) {
      const u = p.getX(i + j), w = p.getZ(i + j);
      a[j] = u * c + w * s;
      b[j] = (p.getY(i + j) - .53) * height * flat - (w * c - u * s) * up;
    }
    const weight = Math.abs((a[1] - a[0]) * (b[3] - b[0]) - (b[1] - b[0]) * (a[3] - a[0])) / 4;
    for (let j = 0; j < 4; j++) {
      left = Math.min(left, a[j]); right = Math.max(right, a[j]); bottom = Math.min(bottom, b[j]); top = Math.max(top, b[j]);
      area += weight; x += weight * a[j]; xx += weight * a[j] ** 2; y += weight * b[j]; yy += weight * b[j] ** 2;
    }
  }
  return [Math.sqrt(xx / area - (x / area) ** 2), Math.sqrt(yy / area - (y / area) ** 2), y / area, right - left, top - bottom];
}

// The card always faces the viewer. Compare it with the model, which can be turned any way on the map.
// At street level the picture is taken head on. Open conifers have a second picture taken at .7 radians.
function picture(g, shape, angle) {
  const { tall, pic, needles, dense } = shape, open = needles && !dense, bake = open && angle > .6 ? .7 : 0;
  const depth = Math.min(tall, (open ? 3 : 1.5) * pic), frame = Math.hypot(tall * Math.cos(bake), depth * Math.sin(bake));
  const [w, h, y, across, high] = crown(g, tall, bake, 0), flat = tall * Math.cos(angle), up = Math.sin(angle);
  const t = Math.max(0, 2 * up - 1), steep = t * t * (3 - 2 * t);
  const size = Math.hypot(flat, up * (depth + steep * (shape.depth * pic - depth)));
  return [w, h * size / frame, y * size / frame + steep * (flat - size) * shape.offset, across, high * size / frame];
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
      const angle = degrees * Math.PI / 180, [width, height, centre, across, high] = picture(ordinary, shape, angle);
      const sides = Array.from({ length: 8 }, (_, i) => crown(g, shape.tall, angle, i * Math.PI / 4));
      const mean = k => sides.reduce((sum, v) => sum + v[k], 0) / sides.length;
      const w = width / mean(0), h = height / mean(1), shift = (centre - mean(2)) / mean(1);
      // A few outer sprays can reach too far even where the mass of the crown is in the right place.
      assert.ok(Math.abs(across / mean(3) - 1) < .2 && Math.abs(high / mean(4) - 1) < .2,
        `${degrees}°, outermost sprays: width ×${(across / mean(3)).toFixed(2)}, height ×${(high / mean(4)).toFixed(2)}`);
      assert.ok(Math.abs(w - 1) < .12 && Math.abs(h - 1) < .12 && Math.abs(shift) < .25,
        `${degrees}°, ${g === ordinary ? 'ordinary' : 'Ultra'}: width ×${w.toFixed(2)}, height ×${h.toFixed(2)}, centre off by ${shift.toFixed(2)} times the spread`);
    }
  }
});

// One drawing step as in the game, including a moving range and the next refresh after drawing.
function travel(speed, radius, change, fps) {
  const trees = Object.assign(Object.create(Trees.prototype), { reachU: { value: radius }, at: [0, 0], up: 0, back: 0, full: {}, near: [], ready: 1000, update(x) { this.at[0] = x; } });
  trees.stocked = trees.near;
  const widths = [];
  for (let i = 0; i <= 3 * fps; i++) {
    U.uTime.value = i / fps;
    trees.full.shown = radius + change * i / fps;
    const x = speed * i / fps;
    trees.within(x, 0, 0);
    assert.equal(trees.reachU.value, trees.full.shown);
    widths.push(trees.band.value);
    trees.at[0] = x;
  }
  return widths;
}

test('flight gives the whole tree time to change, inside the line of ready models', () => {
  const before = U.uTime.value;
  try {
    for (const fps of [10, 17, 30, 60]) {
      for (const speed of [6 / 3.6, 30 / 3.6, 45 / 3.6, 92 / 3.6, 100 / 3.6]) {
        assert.equal(travel(speed, 26.04, 0, fps).at(-1), 14);
      }
      assert.equal(travel(525 / 3.6, 165, 0, fps).at(-1), 64, 'at top speed a slow frame is still flight');
      assert.equal(travel(525 / 3.6, 62, 0, fps).at(-1), 43.4);
      for (const reach of [0, 4, 12, 26.04, 32.86, 49.6, 62, 165, 280]) {
        const width = travel(79, reach, 0, fps).at(-1);
        assert.ok(width > 0 && width <= Math.max(1, .7 * reach), 'the inner part remains fully modelled');
        if (!reach) continue;
        assert.ok(Math.abs(width - Math.min(39.5, Math.max(14, reach - 13), .7 * reach)) < .001);
      }
      for (const [speed, radius, change] of [[79, 62, 0], [79, 165, 0], [92 / 3.6, 62, 30], [92 / 3.6, 165, -30]]) {
        const widths = travel(speed, radius, change, fps);
        for (const [i, width] of widths.entries()) {
          assert.ok(width <= radius + change * i / fps - 12);
          if (i) assert.ok(Math.abs(width - widths[i - 1]) / widths[i - 1] <= 1.51 / fps, 'no sudden change of width');
        }
        assert.ok(widths.at(-1) / (speed + Math.abs(change)) >= .49, 'at least half a second on a direct approach');
      }
    }
  } finally { U.uTime.value = before; }
});

test('picture, leaves, wood and winter twigs agree on the root and colour, even between packing steps', () => {
  const tones = [], part = { put(x, y, z, a, r, h, w, tone) { tones.push(tone); } };
  const season = { image: { data: table(111) } };
  const trees = Object.assign(Object.create(Trees.prototype), { near: VARIANTS.map(() => [part, part, part]), season,
    card: new BufferGeometry(), lots: new Set(), every: true, farMat: new MeshStandardMaterial() });
  // Near a wrap in the brightness of leaves (17.3 repeats), then of bark (5.3 and 9.1 repeats).
  const list = new Float32Array([-68.74, -309.48, 2, 13, 4, 3 * 256, -66.76, -310.46, 5, 13, 4, 3 * 256,
    ...SHAPES.flatMap(({ tall }, i) => [1845.32 + i * 4.18, -542.19 - i * .75, 2.15 + i, tall * 3, 3, i + (i % 2 ? 8 : 0) + 3 * 256])]);
  trees.tileMesh(list);
  const [{ at, dim, X, Z, step }] = trees.lots;
  for (let i = 0; i < list.length / 6; i++) {
    tones.length = 0;
    trees.plant(list.subarray(i * 6, i * 6 + 6));
    assert.equal(tones.length, 3);
    const colour = Math.fround(Math.fround(dim[i * 4 + 2] / 65535) + Math.floor(dim[i * 4 + 1] / 16) * 2);
    assert.deepEqual(tones.map(v => Math.fround(v[0])), [colour, colour % 1, colour]);
    const root = [X + at[i * 4] * step, at[i * 4 + 1] * step, Z + at[i * 4 + 2] * step];
    for (const tone of tones) assert.ok(root.every((v, j) => Math.abs(tone[j + 1] - v) < 1e-5));
  }
});
