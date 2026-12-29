// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A face a few metres away is plainer than close by, and never disfigured. The simpler shapes are made by tools/people/harbour/levels.mjs. Before that knew where on the
// picture each corner lies, corners of lips, nostrils and the inside of the mouth had taken over whole cheeks: dark patches of picture and shade, on nearly every one of the 70.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decode } from '../src/world/person-library.js';
import { LIVE_HANDS, standingHands } from '../tools/people/harbour/levels.mjs';
import { around, holes, openings, sides } from '../tools/people/harbour/look.mjs';

const base = new URL('../public/characters/', import.meta.url), { abs, hypot, max, min } = Math, catalog = JSON.parse(readFileSync(new URL('catalog.json', base))), names = catalog.map((c) => c.name);
const load = (name, level) => { const b = gunzipSync(readFileSync(new URL(`${name}-${level}.bin`, base))); return decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), false); };
const at = (m, v) => [0, 1, 2].map((k) => m.position[3 * v + k] / 16000), picture = (m, v) => [m.uv[2 * v] / 125, m.uv[2 * v + 1] / 125], turned = (m, v) => [0, 1, 2].map((k) => m.normal[3 * v + k] / 127);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => a.map((v, k) => v - b[k]), blend = (w, l) => l[0].map((_, k) => w[0] * l[0][k] + w[1] * l[1][k] + w[2] * l[2][k]);
const SPOTS = [[.6, .2, .2], [.2, .6, .2], [.2, .2, .6], [.34, .33, .33]];

// How much of a face shows a part of the picture that belongs elsewhere, and how much is shaded as if it faced another way than it does: two shares of its area.
// near: the full shape, m: the one that is looked at. Points of the picture are counted as on a sheet of 512. The eyeballs and the inside of the mouth are left out, a scarf around the face is not
function smeared(near, m) {
  let high = 0, nose = -9; for (let v = 0; v < near.n; v++) { const [a, b] = picture(near, v), p = at(near, v); if (abs(a - 111.6) < 15 && abs(b - 79) < 18 && p[2] > nose) { nose = p[2]; high = p[1]; } }
  const skin = []; for (let v = 0; v < near.n; v++) { const u = picture(near, v), p = at(near, v); if (u[0] < 224 && (u[1] < 130 || u[0] > 64 && u[1] < 224) && hypot(p[0], (p[1] - high) * .8) < .09 && p[2] > nose - .09) skin.push([...p, ...u]); }
  let all = 0, off = 0, dark = 0; for (let t = 0; t < m.index.length; t += 3) {
    const v = [...m.index.subarray(t, t + 3)], p = v.map((q) => at(m, q)), u = v.map((q) => picture(m, q)), n = v.map((q) => turned(m, q));
    if (!p.every((q) => hypot(q[0], (q[1] - high) * .8) < .08 && q[2] > nose - .075) || !u.every((q) => q[0] < 224 && q[1] < 224) || u.every((q) => hypot(q[0] - 60, q[1] - 208) < 22)) continue;
    const c = cross(minus(p[1], p[0]), minus(p[2], p[0])), size = hypot(...c); if (c[2] / size < .2) continue;      // seen from the front
    for (const w of SPOTS) {
      const q = blend(w, p), [a, b] = blend(w, u), z = blend(w, n); const far = skin.map((r) => hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2])), least = min(...far);      // where a scarf or hair lies on the skin, either may show
      all += size; if (!skin.some((r, i) => far[i] < least + .008 && hypot(a - r[3], b - r[4]) < 16 + far[i] * 1000)) off += size; if ((z[0] * c[0] + z[1] * c[1] + z[2] * c[2]) / size / (hypot(...z) || 1) < .6) dark += size;
    }
  } return [off / all, dark / all];
}

test('nobody has a smeared face, close by or a few metres away', () => {
  const worst = [0, 0, 0]; for (const name of names) {
    const near = load(name, 'near'), [, own] = smeared(near, near), [off, dark] = smeared(near, load(name, 'mid')); worst.forEach((v, k) => { worst[k] = max(v, [own, off, dark][k]); });
    if (process.env.SHOW) console.log(name.padEnd(24), [own, off, dark].map((v) => (100 * v).toFixed(1)).join(' ')); const what = (v) => `${name}: ${(100 * v).toFixed(1)} % of the face`;
    assert.ok(own < .08, `${what(own)} is shaded the wrong way close by`); assert.ok(off < .05, `${what(off)} shows another part of the picture a few metres away`); assert.ok(dark < .09, `${what(dark)} is shaded the wrong way a few metres away`);
  } if (process.env.SHOW) console.log('worst', worst.map((v) => (100 * v).toFixed(1)).join(' '));
});

// The crown is where a simpler head saves triangles next: five people were cut off flat above the forehead, 4 to 6 cm lower, and their faces were fine
test('nobody loses the crown of the head a few metres away', () => {
  const from = []; for (let a = 0; a < 6.2; a += .52) for (const up of [.45, .8, 1.2]) from.push([Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)]);
  const reach = (m, low) => from.map((d) => { let far = -9; for (let v = 0; v < m.n; v++) { const p = at(m, v); if (p[1] > low) far = max(far, p[0] * d[0] + (p[1] - low) * d[1] + p[2] * d[2]); } return far; }); let worst = 0;
  for (const name of names) { const near = load(name, 'near'); let top = 0; for (let v = 0; v < near.n; v++) top = max(top, at(near, v)[1]); const a = reach(near, top - .2), b = reach(load(name, 'mid'), top - .2), less = max(...a.map((v, k) => v - b[k])); worst = max(worst, less); if (process.env.SHOW) console.log(name.padEnd(24), 'crown', (100 * less).toFixed(1)); assert.ok(less < .03, `${name}: ${(100 * less).toFixed(1)} cm of the head are missing`); }
});

// About twenty of the 70 had black notches in the hair and at the collar: holes, where the edge of the scalp or of the skin below something had been pulled back and the dark inside showed.
// Everything counts that lies more than 3 mm too deep, seen from around and from a little above. Before, the largest had 34 and 83 square centimetres
test('nobody has a hole in the hair or at the collar a few metres away', () => {
  const whole = new Uint8Array(512 * 512 * 4).fill(255), worst = [0, 0];
  for (const name of names) { const near = load(name, 'near'), mid = load(name, 'mid'); let top = 0; for (let v = 0; v < near.n; v++) top = max(top, at(near, v)[1]); const found = holes(sides(near, whole, top), mid, mid.index, whole).worst.slice(0, 2); found.forEach((v, k) => { worst[k] = max(worst[k], v); });
    if (process.env.SHOW) console.log(name.padEnd(24), 'holes', found.map((v) => v.toFixed(1)).join(' ')); assert.ok(found[0] < 3.5, `${name}: a hole of ${found[0].toFixed(1)} square centimetres in the head`); assert.ok(found[1] < 14, `${name}: a hole of ${found[1].toFixed(1)} square centimetres in the clothes`); }
  if (process.env.SHOW) console.log('worst', worst.map((v) => v.toFixed(1)).join(' '));
});

// A hole can also go right through: next to a strand of hair, or between collar and neck, the street behind showed. Those are not counted above, because there is nothing dark in them.
// Everything enclosed counts that the full shape fills, at least 4.5 mm wide, in the upper 78 cm. Before, the largest had 13 square centimetres in the middle shape and 34 in the far one
test('nobody has an opening to look right through, a few metres away or farther', () => {
  const most = { mid: 3.2, far: 1.6 }, worst = { mid: 0, far: 0 };
  for (const name of names) { const near = load(name, 'near'); let top = 0; for (let v = 0; v < near.n; v++) top = max(top, at(near, v)[1]); const all = around(near, null, top, 18, .0015);
    for (const level of ['mid', 'far']) { const m = load(name, level), { worst: size, where } = openings(all, m, m.index); worst[level] = max(worst[level], size); if (process.env.SHOW) console.log(name.padEnd(24), level, 'opening', size.toFixed(2), where ?? ''); assert.ok(size < most[level], `${name}, ${level}: an opening of ${size.toFixed(1)} square centimetres at ${where} (degrees, to the right, how high)`); } }
  if (process.env.SHOW) console.log('worst', worst);
});

// A small change at the head can cost a whole hand when the triangles run out. Check both sides after packing.
test('both hands of every far shape lose at most 32 mm of reach against the live shapes', () => {
  for (const person of catalog) {
    const m = load(person.name, 'far'), low = standingHands(person, m).reach(m.index);
    low.forEach((y, i) => {
      const what = `${person.name}, ${i ? 'right' : 'left'} hand`;
      assert.ok(Number.isFinite(y), what + ' is missing');
      const less = 1000 * y - LIVE_HANDS[person.name][i];
      assert.ok(less <= 32, `${what} is ${less.toFixed(2)} mm shorter`);
    });
  }
});
