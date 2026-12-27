// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The map gives us something a hand model often can't: the intended inside, even where an entire roof
// or wall has vanished. Sample it just inside each face. Test the emitted triangles, including the
// seams made by apart(), not the polygon that we expect the worker to have drawn.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import earcut from '../src/city/earcut.js';
import { FINE } from '../src/city/tuck.js';
import { Boxes, FULL } from '../src/world/blocks.js';
import { shopMesh, SHELLS } from '../src/world/shops.js';
import { Room, Rooms } from '../src/world/rooms.js';
import { append } from './building-models.mjs';
import { Shell, FRONT, GLASS, ROOM } from './building-rays.mjs';

const height = (v) => v / 100 - 20, grid = (v) => Math.round(v / FINE) * FINE;
function* parts(d, x, y) {
  let q = 0, o = 0;
  for (let p = 0; p < d.pb.length; p++) {
    const rings = [], b = d.pb[p];
    for (let r = 0; r < d.pr[p]; r++) {
      const ring = []; for (let n = d.rn[q++]; n > 0; n--, o += 2) ring.push([x + d.xy[o] / 50, y + d.xy[o + 1] / 50]);
      rings.push(ring);
    }
    const z0 = height(d.pz[p * 2]), z1 = height(d.pz[p * 2 + 1]);
    yield { b, rings, z0, top: z1 - (z1 - height(d.bz[b * 4]) > 7 ? .55 : .05) };
  }
  for (let m = 0, r = 0; m < d.mb.length; m += 5) {
    const ring = []; let top = Infinity;
    for (let i = 0; i < d.mb[m + 3]; i++, r += 3) { ring.push([x + d.mr[r], y + d.mr[r + 1]]); top = Math.min(top, d.mr[r + 2]); }
    yield { b: d.mb[m], rings: [ring], z0: height(d.mb[m + 4]), top };
  }
}

// Use the same unit box as the draw call, including any missing faces, with the rotation in facadeMaterial.
function boxes(tile, list) {
  const shell = new Shell(), far = [];
  if (!tile.blocks.at.length) return { shell, far };
  const g = new Boxes(new THREE.Scene()).mesh([{ boxes: tile.blocks, at: [tile.x, tile.y] }]).geometry;
  const { position, at, dim } = g.attributes;
  if (g.instanceCount !== list.length) throw Error(tile.id + ': missing distant buildings');
  for (let i = 0; i < g.instanceCount; i++) {
    const c = Math.cos(at.getW(i)), s = Math.sin(at.getW(i)), z0 = at.getY(i), w = dim.getX(i), l = dim.getZ(i);
    const xy = (u, v) => [at.getX(i) + c * u - s * v, -at.getZ(i) + s * u + c * v];
    const v = (k, below = false) => { const j = g.index.getX(k); return [...xy(position.getX(j) * w * (below ? -1 : 1), -position.getZ(j) * l), below ? z0 : z0 + position.getY(j) * dim.getY(i)]; };
    // The vertex shader reuses the roof with opposite winding for an eye below the box.
    // Both caps here are one-sided. Only the one facing the eye can stop a ray.
    for (let j = 0; j < g.index.count; j += 3) {
      shell.add(v(j), v(j + 1), v(j + 2), FRONT);
      if (g.attributes.normal.getY(g.index.getX(j)) > .5) shell.add(v(j, true), v(j + 1, true), v(j + 2, true), FRONT);
    }
    far.push({ b: list[i].b, z0, top: z0 + dim.getY(i), rings: [[xy(-w / 2, -l / 2), xy(w / 2, -l / 2), xy(w / 2, l / 2), xy(-w / 2, l / 2)]] });
  }
  g.dispose(); return { shell, far };
}

function inPlan(rings, x, y) {
  let inside = false;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [a, b] = r[i], [c, d] = r[j];
    if (b > y !== d > y && x < a + (c - a) * (y - b) / (d - b)) inside = !inside;
  }
  return inside;
}

const sky = [[0, 0, 1], ...Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4), i % 2 ? 4 : 1])];
export function probe(survey, mesh, name, { rings, z0, top }, distant, shops = []) {
  const range = distant ? FULL + 200 : 50;
  function test(p, d, kind, area, view) {
    survey.samples++;
    // A blocked sight line stays blocked as the shop fronts come in.
    if (mesh.ray(p, d, range, true)) return;
    if (kind === 'underside' && !mesh.ray(p, [0, 0, 1])) return;
    const eye = survey.visible(mesh, p, d, range); if (!eye) return;
    if (!shops.length) return survey.record(name, distant ? 'boxes' : 'near', kind, p, area, eye, view);
    for (const [level, front] of shops) {
      const far = level === 'plain' ? (SHELLS + 150) / Math.hypot(...d) : range;
      if (front.ray(p, d, far, true)) continue;
      const at = far === range ? eye : survey.visible(mesh, p, d, far);
      if (at) survey.record(name, level, kind, p, area, at, view);
    }
  }
  const flat = rings.flat(), holes = []; for (let i = 1, n = rings[0].length; i < rings.length; n += rings[i++].length) holes.push(n);
  const tri = earcut(flat.flat(), holes), thick = Math.min(.6, (top - z0) / 3);
  for (let k = 0; k < tri.length; k += 3) {
    const a = flat[tri[k]], b = flat[tri[k + 1]], c = flat[tri[k + 2]];
    const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3;
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    if (top - thick > survey.ground(x, y)) for (let i = 0; i < sky.length; i++) test([x, y, top - thick], sky[i], 'roof', area, i);
    if (z0 > survey.ground(x, y)) for (let i = 1; i < sky.length; i++) {
      const [u, v] = sky[i], dz = (survey.ground(x + range * u, y + range * v) + 1.7 - z0 - thick) / range;
      if (dz < 0) test([x, y, z0 + Math.min(.02, thick)], [u, v, dz], 'underside', area * Math.abs(dz) / Math.hypot(1, dz), i);
    }
  }
  for (const r of rings) for (let i = 0; i < r.length; i++) {
    const [a, b] = r[i], [c, d] = r[(i + 1) % r.length], length = Math.hypot(c - a, d - b); if (!length) continue;
    const u = (d - b) / length, v = (a - c) / length, n = Math.ceil(length / 8), inset = distant ? .15 : 1.2;
    for (let j = 0; j < n; j++) {
      const t = (j + .5) / n, x = a + t * (c - a) - inset * u, y = b + t * (d - b) - inset * v;
      if (!inPlan(rings, x, y)) continue;
      const ground = survey.ground(x, y), low = Math.max(ground, z0), foot = Math.min(top - thick, low + 1.7);
      if (foot <= ground) continue;
      const z = (foot + top - thick) / 2, area = length / n * (top - low) / 3;
      for (const h of [foot, z, top - thick]) {
        const p = [x, y, h], dz = (survey.ground(x + range * u, y + range * v) + 1.7 - h) / range;
        for (const [i, dir] of [[u, v, dz], [u, v, 0], [u, v, .7], [u - v, v + u, 0], [u + v, v - u, 0]].entries()) test(p, dir, 'wall', area / Math.hypot(...dir), i);
      }
    }
  }
}

async function shopRoom(data, shop, spec, front, shell) {
  const state = Object.create(Rooms.prototype), block = { group: new THREE.Group().add(front) }, top = state.shell(block, shop);
  if (!top) throw Error('Missing shop front for ' + spec.file);
  const { t, o, W, z } = shop, f = { x: shop.x - t[0] * W / 2, y: shop.y - t[1] * W / 2, t, o, W, z, top };
  const room = new Room(f, spec);
  (await import(new URL('rooms/' + spec.file + '.js', data.root))).build(room);
  state.trim({ tile: block, done: new Map(), room });
  append(shell, front, 0);
  const body = new THREE.Mesh(room.kit.build());
  body.matrix.makeBasis(new THREE.Vector3(t[0], 0, -t[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(o[0], 0, -o[1])).setPosition(f.x, f.z, -f.y);
  body.matrixAutoUpdate = false; append(shell, body, 0, ROOM);
  const world = ([u, h, q]) => [...room.map(u, -q), z + h];
  for (const glass of room.glass) { const [a, b, c, d] = glass.map(world); shell.add(a, b, c, GLASS); shell.add(a, c, d, GLASS); }
  const { u0, u1, q, high } = room.door;
  shell.opening({ name: spec.file, why: 'Walkable shop entrance specified by rooms.json and Room.door', a: [...room.map(u0, q), z], b: [...room.map(u1, q), z], high });
}

export async function tileWorker(data) {
  const { base, raw, man, specs } = data;
  const was = { postMessage: globalThis.postMessage, fetch: globalThis.fetch, onmessage: globalThis.onmessage };
  await import('../src/city/tile.worker.js');
  let reply;
  globalThis.postMessage = (msg) => { reply = msg; };
  globalThis.fetch = async (url) => new Response(readFileSync(new URL(url)));
  const send = async (msg) => { reply = null; await globalThis.onmessage({ data: msg }); if (reply?.error) throw Error(reply.error); return reply; };
  await send({ init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel, shops: raw('shops.bin'), rooms: specs.rooms } });
  return {
    close() { Object.assign(globalThis, was); },
    async check(survey, id) {
      const file = 'tiles/' + id + '.bin', d = raw(file);
      if (!d.bstyle.length) return 0;
      const tile = await send({ id, near: false, url: new URL(file, base).href });
      const { build: { pos, idx, nor }, x, y } = tile, list = [...parts(d, x, y)], mesh = new Shell(), plain = new Shell();
      const at = (k) => { const a = idx[k] * 3; return [x + grid(pos[a]), y - grid(pos[a + 2]), grid(pos[a + 1])]; };
      for (let i = 0; i < idx.length; i += 3) (nor[idx[i] * 4 + 3] ? plain : mesh).add(at(i), at(i + 1), at(i + 2), FRONT);
      const shops = [], detail = tile.shops.length && (await send({ fronts: id, what: 'detail' })).mesh;
      let fine;
      if (detail) {
        for (const [level, source] of [['near', detail], ['shell', tile.shells || (await send({ fronts: id, what: 'shell' })).mesh]]) if (source) {
          const front = shopMesh(source, undefined, [x, y]), shell = new Shell(); append(shell, front, 0); shops.push([level, shell.index()]);
          if (level === 'near') fine = front;
        }
        shops.push(['plain', plain.index()]);
      }
      mesh.index();
      for (const p of list) probe(survey, mesh, id + ':' + p.b, p, false, shops);
      const { shell, far } = boxes(tile, list); shell.index();
      for (const p of far) probe(survey, shell, id + ':' + p.b, p, true);
      for (const spec of specs.rooms || []) {
        const shop = tile.shops.find((s) => Math.hypot(s.x - spec.at[0], s.y - spec.at[1]) < 1); if (!shop) continue;
        const end = mesh.end;
        await shopRoom(data, shop, spec, fine, mesh);
        survey.hand(mesh, spec.file, 'near/inside', true);
        mesh.end = end;
      }
      return d.bstyle.length;
    },
  };
}
