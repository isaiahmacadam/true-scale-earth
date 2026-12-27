// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { read } from './shops-read.js';
import '../src/city/terrain.js';
import { pieces, tuck } from '../src/city/tuck.js';
import { Shell, FRONT } from '../tools/building-rays.mjs';

test('the plain front closes the room at the wall, and gives way exactly where a real front arrives', async () => {
  const base = new URL('../public/data/vancouver/', import.meta.url), man = JSON.parse(readFileSync(new URL('city.json', base)));
  const was = { postMessage: globalThis.postMessage, fetch: globalThis.fetch };
  let tile, slope;
  try {
    globalThis.postMessage = (o) => { tile = o; }; globalThis.fetch = async (url) => new Response(readFileSync(new URL(url)));
    await import('../src/city/tile.worker.js');
    await globalThis.onmessage({ data: { init: { terrain: read(new URL('terrain.bin', base)), extent: man.extent, sea: man.seaLevel, shops: read(new URL('shops.bin', base)), rooms: man.rooms } } });
    const id = '7_3'; await globalThis.onmessage({ data: { id, near: false, url: new URL('tiles/' + id + '.bin', base).href } });
    assert.ok(!tile.error, tile.error);
    globalThis.postMessage = (o) => { slope = o; };
    await globalThis.onmessage({ data: { id: '5_5', near: false, url: new URL('tiles/5_5.bin', base).href } });
    assert.ok(!slope.error, slope.error);
  } finally { Object.assign(globalThis, was); }
  const s = tile.shops.find((s) => Math.hypot(s.x - 233.8, s.y + 522.9) < 1), at = [s.x - s.o[0] * .5, s.y - s.o[1] * .5, s.z + 1.7];
  const { pos, idx, nor } = tile.build, wall = new Shell(), near = new Shell(), v = (i) => [pos[i * 3] + tile.x, tile.y - pos[i * 3 + 2], pos[i * 3 + 1]];
  for (let i = 0; i < idx.length; i += 3) {
    const tri = [v(idx[i]), v(idx[i + 1]), v(idx[i + 2])]; const mark = nor[idx[i] * 4 + 3];
    if (mark !== 2) wall.add(...tri, FRONT);
    if (mark !== 1) near.add(...tri, FRONT);
  }
  wall.index(); near.index();
  for (const h of [-.2, 0, .8]) {
    const d = [...s.o, h];
    assert.ok(wall.ray(at, d, 2, true), 'a backed opening from afar');
    assert.equal(near.ray(at, d, 2, true), 0, 'nothing stands across the real glass');
  }
  // A downhill back door. Below the door both distances need the wall at the street,
  // even where the old back of the recess is a metre away.
  const fixed = new Shell(), g = slope.build, point = (i) => [g.pos[i * 3] + slope.x, slope.y - g.pos[i * 3 + 2], g.pos[i * 3 + 1]];
  for (let k = 0; k < g.idx.length; k += 3) if (!g.nor[g.idx[k] * 4 + 3]) fixed.add(point(g.idx[k]), point(g.idx[k + 1]), point(g.idx[k + 2]), FRONT);
  const origin = [-602.12077, 126.27921, 43.86], out = [-.69938, -.71475, 0];
  fixed.index();
  for (const u of [.1, .9, 1.6, 2.5]) {
    const p = [origin[0] + .71475 * u - .2 * out[0], origin[1] - .69938 * u - .2 * out[1], origin[2]];
    assert.ok(fixed.ray(p, out, .25, true), 'permanent wall below the door');
  }
  let total = 0, backs = 0;
  for (const part of pieces(tile.build)) {
    const baked = tuck(part);
    total += baked.plain; backs += baked.backs;
    assert.ok(baked.plain + baked.backs <= baked.idx.length);
  }
  assert.ok(backs >= total, 'a recessed wall stays behind each detailed front');
  assert.equal(total, tile.shops.length * 6, 'each front has one removable rectangle');
});
