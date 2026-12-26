// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Rooms you can walk into. Each one belongs to a real shop front, listed in cities/<city>/rooms.json, and is built in code by a file in
// cities/<city>/rooms/ when you come near. Then the drawn room behind that front's glass gives way to the real one, the wall opens at
// the door, and there are floors, walls and seats to use. When you leave, all of it goes. How to add one: docs/ROOMS.md.
// A room is measured from its front, seen from the street: u to the right along the wall, q into the room, h up from its floor, in metres.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { plan } from '../city/shopfronts.js';
import { SEAT } from '../life/gait.js';
import { LAMPS, PANES, ROOM, RUN, paneMaterial, roomMaterial } from './room-material.js';

const NEAR = 80, FAR = 100, CELL = .1, WIDE = 1024;       // metres from the door where a room is built and given back; the grid of its floor shadows; pixels of its writing
const { hypot, min, max, abs, round, exp, sqrt, PI } = Math, clamp = (v, a, b) => min(b, max(a, v));

// What a room file builds with. Nothing here needs a screen, so tests use it too.
export class Room {
  // f: the front as { x, y (left end), t (along), o (out to the street), W, z (floor), top }, spec: its entry in rooms.json
  constructor(f, spec) {
    Object.assign(this, { f, spec, W: f.W, D: spec.deep, H: spec.high, front: plan({ ...f, H: f.top - f.z, low: f.z - .3, high: f.z - .02, type: 0, name: spec.sign, no: spec.no, walk: 4 }) }); this.kit = new Kit(); this.lamps = []; this.panes = []; this.glass = []; this.walls = []; this.seats = []; this.people = []; this.plates = []; this.texts = []; this.tick = null;
    const p = this.front, z = f.z; this.door = { u0: p.side, u1: p.side + p.door, q: p.deep, high: min(2.35, p.head - z - .12) }; this.head = p.head - z; this.sill = p.rise; this.wall = '#c98f2e'; this.warm = [1, .77, .50];
  }
  // --- places: from the room's own metres to the map and back
  map(u, q) { const { x, y, t, o } = this.f; return [x + t[0] * u - o[0] * q, y + t[1] * u - o[1] * q]; }
  own(x, y) { const { f } = this, a = x - f.x, b = y - f.y; return [a * f.t[0] + b * f.t[1], -(a * f.o[0] + b * f.o[1])]; }
  // `way`: 0 looks along u, a quarter turn looks out to the street
  heading(way) { const { t } = this.f; return Math.atan2(t[1], t[0]) - way; }
  inside(x, y, z = this.f.z) { const [u, q] = this.own(x, y); return u > 0 && u < this.W && q > .3 && q < this.D && z > this.f.z - .8 && z < this.f.z + this.H; }

  // --- shapes. A block between two corners; wood and planks run along its longest side
  box(u0, q0, h0, u1, q1, h1, s) { const w = abs(u1 - u0), d = abs(q1 - q0), h = abs(h1 - h0), k = s.finish && s.run === undefined ? { ...s, run: w >= d && w >= h ? RUN.x : h >= d ? RUN.y : RUN.z } : s; this.kit.box(w, h, d, k, (u0 + u1) / 2, (h0 + h1) / 2, -(q0 + q1) / 2); return this; }
  // a square timber from one point to another, [u, q, h] each
  beam(a, b, w, d, s) { const A = new THREE.Vector3(a[0], a[2], -a[1]), B = new THREE.Vector3(b[0], b[2], -b[1]), v = B.clone().sub(A), L = v.length(), g = new THREE.BoxGeometry(L, d, w), m = A.add(B).multiplyScalar(.5), flat = hypot(v.x, v.z); this.kit.add(g, { run: abs(v.y) > flat ? RUN.y : abs(v.x) > abs(v.z) ? RUN.x : RUN.z, ...s }, m.x, m.y, m.z, 0, 0, 0); const p = this.kit.parts.at(-1), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), v.normalize()); p.translate(-m.x, -m.y, -m.z).applyQuaternion(q).translate(m.x, m.y, m.z); return this; }
  drum(u, q, h0, h1, r0, r1, s, n = 14) { this.kit.cyl(r0, r1, h1 - h0, n, s, u, (h0 + h1) / 2, -q); return this; }
  // a turned shape: rings of [radius, height], open at both ends, seen from both sides if `lined`
  turned(u, q, rings, s, n = 20, lined) { if (rings[0][1] > rings.at(-1)[1]) rings = [...rings].reverse(); for (const back of lined ? [false, true] : [false]) { const g = new THREE.LatheGeometry(rings.map(([r, h]) => new THREE.Vector2(r, h)), n); if (back) { g.index.array.reverse(); g.attributes.normal.array.forEach((v, i, a) => { a[i] = -v; }); } this.kit.add(g, back ? lined : s, u, 0, -q); } return this; }

  // --- what makes it a place
  lamp(u, q, h, seen = true) { if (this.lamps.length >= LAMPS) throw new Error('too many lamps'); this.lamps.push([u, h, -q]); return seen; }
  // something that throws a shadow on the floor: a table top, a seat. h: how high it is
  plate(u, q, h, a, b = a) { this.plates.push([u, q, h, a, b]); return this; }
  // what nobody can walk through, as a block; `h` is its height
  solid(u0, q0, u1, q1, h = 3) { for (const [a, b, c, d] of [[u0, q0, u1, q0], [u1, q0, u1, q1], [u1, q1, u0, q1], [u0, q1, u0, q0]]) this.stop(a, b, c, d, h); return this; }
  stop(u0, q0, u1, q1, h = 3) { this.walls.push([...this.map(u0, q0), ...this.map(u1, q1), this.f.z + h]); return this; }
  // a place to sit, looking along `way`; up: where you stand when you get up
  seat(u, q, high, way, up, back, table) { const [x, y] = this.map(u, q); this.seats.push({ x, y, z: this.f.z, a: this.heading(way), high, back, table, half: .4, up: this.map(...up), key: `${x.toFixed(1)},${y.toFixed(1)}` }); return this; }
  // somebody who belongs here: { u, q, way, clip, high (of the seat, for who sits), step (how high it is above what their feet stand on, if that isn't the floor), hours: [from, to], role, holds, lines }
  person(p) { this.people.push(p); return this; }
  // words on a flat place: centre, width, height, way they face, and how to draw them on a canvas of that shape
  text(u, q, h, w, t, way, draw, tilt = 0) { this.texts.push({ u, q, h, w, t, way, draw, tilt }); return this; }

  // the shell of the room: floor, walls with an opening for the real windows and door, and the panes in them
  shell({ floor, wall, front = wall, ceiling, frame }) {
    const { W, D, H, door: d, head, sill } = this, e = this.front.pier, G = .16, T = .10, i0 = G + .055, i1 = i0 + T; for (const [a, b, c] of [[0, d.u0, i0], [d.u0, d.u1, max(i0, d.q)], [d.u1, W, i0]]) this.box(a, c, -.12, b, D, 0, { ...floor, run: RUN.x }); this.box(0, i0, H, W, D, H + .1, { ...ceiling, run: ceiling.run ?? RUN.z });
    this.box(-.1, i0, 0, 0, D, H, wall); this.box(W, i0, 0, W + .1, D, H, wall); this.box(0, D, 0, W, D + .1, H, wall);
    // the front wall from inside: below the sills, above the heads, and at both ends
    this.box(0, i0, head, W, i1, H, front); for (const [a, b] of [[0, d.u0 - .03], [d.u1 + .03, W]]) this.box(a, i0, 0, b, i1, sill - .02, front); this.box(0, i0, sill - .02, e, i1, head, front).box(W - e, i0, sill - .02, W, i1, head, front);
    // sills and frames in the same places as the bars outside
    const r = this.front.r, L = [[e, d.u0], [d.u1, W - e]]; for (const [a, b] of L) { this.box(a, G - .02, sill - .02, b, i1 + .14, sill + .025, frame).box(a, G + .003, head - .07, b, i1 + .01, head + .03, frame); const n = max(1, round((b - a) / (r(21) < .5 ? 1.3 : 2.1))); for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; this.box(max(a, u - .032), G + .003, sill, min(b, u + .032), i1 - .02, head, frame); } if (r(20) < .55 && head > 2.9) this.box(a, G + .003, head - .56, b, i1 - .03, head - .49, frame); this.panes.push([a, sill, b, head, -G]); this.glass.push([[a, sill, -G], [b, sill, -G], [b, head, -G], [a, head, -G]]); this.stop(a, i1, b, i1); }
    // the recess of the door: two panes at its sides, a frame, and one pane above the opening
    if (d.q > .3) { for (const u of [d.u0, d.u1]) { const s = u === d.u0 ? -1 : 1; this.box(u - .03, i0, 0, u + .03, i0 + .06, head, frame).box(u - .035, d.q - .035, 0, u + .035, d.q + .035, head, frame).box(u - .03, i0, 0, u + .03, d.q, .16, frame).box(u - .03, i0, head - .06, u + .03, d.q, head + .02, frame); this.glass.push([[u, .16, -G], [u, .16, -d.q], [u, head, -d.q], [u, head, -G]]); this.stop(u + s * .03, 0, u + s * .03, d.q); } this.box(d.u0, i0, head, d.u1, d.q + .035, head + .04, { ...frame, run: RUN.x }).box(d.u0, i0, head + .04, d.u1, d.q + .035, H, front).box(d.u0 - .1, i0, head, d.u0, d.q + .035, H, front).box(d.u1, i0, head, d.u1 + .1, d.q + .035, H, front); this.panes.push([d.u0, 0, d.u1, head, -d.q]); }
    this.box(d.u0, d.q - .03, d.high, d.u1, d.q + .03, d.high + .09, frame); this.glass.push([[d.u0, d.high + .09, -d.q], [d.u1, d.high + .09, -d.q], [d.u1, head, -d.q], [d.u0, head, -d.q]]);
    // the door stands open, against whatever is on its right
    const [u, q, w] = [d.u1 - .02, d.q + .03, d.u1 - d.u0 - .04]; for (const [a, b, g, k] of [[0, .09, 0, d.high], [w - .09, w, 0, d.high], [.09, w - .09, 0, .24], [.09, w - .09, d.high - .1, d.high]]) this.box(u - .045, q + a, g + .012, u, q + b, k, frame); this.box(u - .10, q + w - .14, .85, u - .075, q + w - .115, 1.45, { c: '#c7a060', r: .3, m: .9 }); this.glass.push([[u - .022, .24, -q - .09], [u - .022, .24, -q - w + .09], [u - .022, d.high - .1, -q - w + .09], [u - .022, d.high - .1, -q - .09]]); this.stop(u, q, u, q + w);
    this.stop(0, i1, 0, D).stop(W, i1, W, D).stop(0, D, W, D); return this;
  }

  // --- how much light reaches each spot of the floor, past everything that stands on it. A little at a time.
  *shades() {
    const nx = round(this.W / CELL), ny = round(this.D / CELL), a = new Uint8Array(nx * ny * 4), J = [[-.05, -.03], [.05, -.05], [.03, .05], [-.03, .05]];
    for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) {
      const u = (i + .5) / nx * this.W, q = (j + .5) / ny * this.D; let got = 0, all = 0, open = 1; const near = this.plates.filter((p) => abs(p[0] - u) < p[3] + 2.6 && abs(p[1] - q) < p[4] + 2.6);
      for (const [lu, lh, lz] of this.lamps) { const du = lu - u, dq = -lz - q, d2 = du * du + dq * dq; if (d2 > 14) continue; const e = 1 / (1 + d2 / (lh * lh)) ** 2 / J.length; for (const [ju, jq] of J) { all += e; let hit = false; for (const [pu, pq, ph, pa, pb, round_] of near) { if (ph >= lh) continue; const k = ph / lh, x = u + (du + ju) * k - pu, y = q + (dq + jq) * k - pq; if (round_ ? (x / pa) ** 2 + (y / pb) ** 2 < 1 : abs(x) < pa && abs(y) < pb) { hit = true; break; } } if (!hit) got += e; } }
      for (const [pu, pq, ph, pa, pb] of near) { const d = hypot(max(0, abs(u - pu) - pa), max(0, abs(q - pq) - pb)), s = .10 + ph * .38; open *= 1 - .62 * exp(-(d * d) / (s * s)) * clamp(1.15 - ph * .55, .3, 1); }
      const k = (j * nx + i) * 4; a[k] = 255 * (all ? .10 + .90 * got / all : 1); a[k + 1] = 255 * open; a[k + 3] = 255; } if (j % 6 === 5) yield; }
    this.floor = { data: a, w: nx, h: ny };
  }
}

// One picture with all the words of a room, drawn by the browser
function writing(texts) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), at = []; cv.width = cv.height = WIDE; let x = 0, y = 0, row = 0; const pos = [], nor = [], uv = [], idx = [], col = [], kit = [];
  for (const t of [...texts].sort((a, b) => b.t * (b.fine || 260) - a.t * (a.fine || 260))) { const s = clamp(220 / max(t.w, t.t) ** .55, 60, 640), w = min(WIDE, round(t.w * s)), h = round(t.t * s); if (x + w > WIDE) { x = 0; y += row + 2; row = 0; } g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(w, w); t.draw(g, h / w); g.restore(); at.push([t, x, y, w, h]); x += w + 2; row = max(row, h); }
  if (y + row > WIDE) console.error('too many words for one room');
  for (const [t, X, Y, w, h] of at) { const c = Math.cos(t.way), s = Math.sin(t.way), n = pos.length / 3, along = [s, 0, -c], out = [c * Math.cos(t.tilt), Math.sin(t.tilt), s * Math.cos(t.tilt)], up = [-c * Math.sin(t.tilt), Math.cos(t.tilt), -s * Math.sin(t.tilt)]; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(...[t.u, t.h, -t.q].map((v, i) => v + along[i] * a * t.w / 2 + up[i] * b * t.t / 2)); nor.push(...out); uv.push((X + (a > 0 ? w - .5 : .5)) / WIDE, 1 - (Y + (b > 0 ? .5 : h - .5)) / WIDE); col.push(1, 1, 1); kit.push(.7, 0, 0, 0); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const map = new THREE.CanvasTexture(cv), geo = new THREE.BufferGeometry(); map.anisotropy = 8; for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['kit', kit, 4]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); geo.setIndex(idx); return [geo, map];
}
function panes(list) { const g = new THREE.BufferGeometry(), pos = [], nor = [], idx = [], a = new THREE.Vector3(), b = new THREE.Vector3(); for (const q of list) { const n = pos.length / 3; a.fromArray(q[1]).sub(b.fromArray(q[0])); const m = a.clone().cross(a.fromArray(q[3]).sub(b)).normalize(); for (const p of q) { pos.push(...p); nor.push(m.x, m.y, m.z); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; }

// The wall of a building gives way at the door. Returns how to close it again.
export function open(city, room, id) {
  const { door: d } = room, mid = room.map((d.u0 + d.u1) / 2, 0), cut = []; for (const s of new Set(city.wallsNear(...mid))) {
    if (s.kind || s.id === id) continue; const a = room.own(s.ax, s.ay), b = room.own(s.bx, s.by); if (max(abs(a[1]), abs(b[1])) > .12 || min(a[0], b[0]) > d.u0 || max(a[0], b[0]) < d.u1) continue;
    cut.push([s, s.bx, s.by]); const [near, far] = a[0] < b[0] ? [d.u0, d.u1] : [d.u1, d.u0]; room.walls.push([...room.map(far, 0), s.bx, s.by, s.top]); [s.bx, s.by] = room.map(near, 0);
  }
  const keys = city.addWalls(new Float64Array(room.walls.flat()), id, 0), gate = city.addWalls(new Float64Array([...room.map(d.u0, .02), ...room.map(d.u1, .02), room.f.z + 3]), id, 3);
  return () => { city.dropWalls([...keys, ...gate], id); for (const [s, x, y] of cut) { s.bx = x; s.by = y; } };
}

export class Rooms {
  // on: what the room works with: { scene, camera, renderer, city, terrain, lamps, seats, sound, hint, crowd(), rider, man (its rooms are the list in rooms.json, man.own loads their files) }
  constructor(on) {
    Object.assign(this, on); this.wait = 0; this.inside = null;
    this.list = this.man.rooms.map((spec) => ({ spec, state: 'away' })); if (this.man.insides?.length) import('./inside.js').then(({ Insides }) => { this.whole = new Insides(on); }).catch((e) => console.error('inside', e));
  }
  // the front of a room among the shops that are there now
  find({ at: [x, y] }) { for (const t of this.city.tiles.values()) for (const s of t.shops || []) if (hypot(s.x - x, s.y - y) < 1) return [t, s]; return null; }

  async build(r) {
    r.state = 'comes'; const [t, s] = this.find(r.spec) || []; if (!s) { r.state = 'away'; return; }
    try {
      const { build } = await this.man.own(`rooms/${r.spec.file}.js`)(), z = this.shell(t, s); if (!z) { r.state = 'away'; return; } const room = new Room({ x: s.x - s.t[0] * s.W / 2, y: s.y - s.t[1] * s.W / 2, t: s.t, o: s.o, W: s.W, z: s.z, top: z }, r.spec), rest = () => new Promise((go) => setTimeout(go));
      build(room); await rest(); for (const _ of room.shades()) await rest(); const { floor, f } = room, own = this.uniforms(room), geo = room.kit.build(); await rest(); const [words, map] = writing(room.texts), g = new THREE.Group();
      own.uFloor.value = Object.assign(new THREE.DataTexture(floor.data, floor.w, floor.h), { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, needsUpdate: true });
      g.add(new THREE.Mesh(geo, roomMaterial(own)), new THREE.Mesh(words, roomMaterial(own, map)), new THREE.Mesh(panes(room.glass), paneMaterial(own))); g.children[2].renderOrder = 6; g.matrix.makeBasis(new THREE.Vector3(f.t[0], 0, -f.t[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(f.o[0], 0, -f.o[1])).setPosition(f.x, f.z, -f.y); g.matrixAutoUpdate = false; g.updateMatrixWorld(true); for (const m of g.children) m.matrixAutoUpdate = false;
      await this.renderer.compileAsync(g, this.camera, this.scene).catch(() => {}); if (r.state !== 'comes') return this.free(g, map, own); Object.assign(r, { state: 'here', room, g, map, own, tile: t, done: new Map() }); this.enter(r);
    } catch (e) { console.error('room', r.spec.file, e); r.state = 'broken'; }
  }
  uniforms({ f, W, H, D, lamps, panes: p, wall, warm }) {
    const v = (n, l, make) => ({ value: Array.from({ length: n }, (_, i) => l[i] ? make(l[i]) : l.length ? make(l[0]) : 0) }), turn = new THREE.Matrix3().set(f.t[0], 0, -f.t[1], 0, 1, 0, f.o[0], 0, -f.o[1]);
    return { uLamp: v(LAMPS, lamps, (l) => new THREE.Vector3(...l)), uLamps_: { value: lamps.length }, uPane: v(PANES, p, (q) => new THREE.Vector4(...q)), uPaneAt: v(PANES, p, (q) => q[4]), uPanes: { value: p.length }, uRoom: { value: new THREE.Vector3(W, H, D) }, uWall: { value: new THREE.Color(wall) }, uWarm: { value: new THREE.Vector3(...warm) }, uFloor: { value: null }, uTurn: { value: turn }, uTurnBack: { value: turn.clone().transpose() }, uFrom: { value: new THREE.Vector3(f.x, f.z, -f.y) } };
  }
  // the meshes that hold the fronts of a tile, and the words on them, as far as they can be read here. They come and go
  fronts(t) { const fine = Array.isArray(t.fine) ? t.fine : []; return [...t.group.children.filter((m) => m.geometry?.attributes.loc && !fine.includes(m)), ...fine].filter(({ geometry: g }) => g.attributes.position.array.length && g.index?.array.length); }
  // where the front ends at the top: every corner of it knows its width and height, in whatever unit. Null while there is nothing to read yet
  shell(t, s) {
    for (const m of this.fronts(t)) { const { position: p, loc } = m.geometry.attributes; if (!loc) continue; const e = m.matrix.elements; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + e[12] - s.x, y = -(p.getZ(i) + e[14]) - s.y; if (abs(x * s.o[0] + y * s.o[1]) < .3 && abs(x * s.t[0] + y * s.t[1]) < s.W / 2 - .05) return s.z + loc.getW(i) / loc.getZ(i) * s.W; } }
    return null;
  }
  // takes shapes of the front out of the picture: a corner that `gone` accepts, in triangles made of such corners only
  hide({ room }, { geometry: { attributes: a, index: I }, matrix: { elements: e } }, gone) {
    const out = new Uint8Array(a.position.count), was = []; for (let i = 0; i < out.length; i++) { const [u, q] = room.own(a.position.getX(i) + e[12], -(a.position.getZ(i) + e[14])); if (u > -.02 && u < room.W + .02 && abs(q) < 1.6 && gone(u, q, a.position.getY(i) + e[13] - room.f.z, a.kind?.getX(i))) out[i] = 1; }
    for (let i = 0; i < I.count; i += 3) if (out[I.array[i]] && out[I.array[i + 1]] && out[I.array[i + 2]]) { was.push([i, I.array[i + 1], I.array[i + 2]]); I.array[i + 1] = I.array[i + 2] = I.array[i]; } if (was.length) I.needsUpdate = true;
    return () => { for (const [i, b, c] of was) { I.array[i + 1] = b; I.array[i + 2] = c; } if (was.length) I.needsUpdate = true; };
  }

  enter(r) {
    const { room, tile: t, g } = r, { f, door: d, W, D } = room; this.scene.add(g); r.close = open(this.city, room, `room ${r.spec.file}`); this.terrain.addFloor({ poly: [[0, 0], [W, 0], [W, D], [0, D]].map((p) => room.map(...p)), z: f.z }); r.floor = this.terrain.floors.at(-1);
    r.folk = null; this.trim(r);
    // its light on the sidewalk, on top of what every shop window gives
    if (!r.lit) { r.lit = true; this.lamps.add([.25, .5, .75].map((k) => { const [x, y] = room.map(W * k, 1); return { x, y, z: f.z + 2.4, h: 2.4, reach: 8, power: .14, glow: false }; }), g); }
    r.life = room.tick?.({ sound: this.sound, room, at: (u, q, h = 1.2) => { const [x, y] = room.map(u, q); return { x, y, z: f.z + h }; } });
  }
  // the front without its glass and its closed door. Its meshes come and go by themselves, so this looks again now and then
  trim(r) { const { door: d } = r.room; for (const m of this.fronts(r.tile)) if (!r.done.has(m)) r.done.set(m, this.hide(r, m, (u, q, h, kind) => kind === 1 || (u > d.u0 + .004 && u < d.u1 - .004 && q > d.q - .16 && h > .01 && h < d.high + .01))); }
  leave(r) {
    r.state = 'away'; if (!r.g) return; r.close(); for (const back of r.done.values()) back(); r.done.clear(); this.terrain.floors.splice(this.terrain.floors.indexOf(r.floor), 1); for (const p of r.folk || []) p.gone = true; r.life?.(null); this.free(r.g, r.map, r.own); r.g = r.room = r.map = r.own = null; if (this.inside === r) this.out();
  }
  free(g, map, own) { this.scene.remove(g); for (const m of g.children) { m.geometry.dispose(); m.material.dispose(); } map.dispose(); own.uFloor.value?.dispose(); }
  out() { this.inside = null; this.sound.around.room = 0; this.seats.extra = []; }

  update(dt, w) {
    this.whole?.update(dt, w);
    if ((this.wait -= dt) < 0) { this.wait = .25; for (const r of this.list) { const d = hypot(r.spec.at[0] - w.x, r.spec.at[1] - w.y); if (r.state === 'away' && d < NEAR && w.z < this.terrain.ground(...r.spec.at) + 60) this.build(r); else if (d > FAR && r.state !== 'away' && r.state !== 'broken') this.leave(r); if (r.state === 'here') { this.trim(r); this.host(r, w); } } }
    for (const r of this.list) {
      if (r.state !== 'here') continue; const { room } = r, c = this.camera.position, here = this.rider.walk && room.inside(w.x, w.y, w.z); if (here && this.inside !== r) { this.inside = r; this.sound.around.room = 1; this.seats.extra = room.seats; } else if (!here && this.inside === r) this.out(); r.life?.(dt, w, here, this.crowd()?.people);
      if (!w.playing || this.rider.walk || r.told || abs(this.rider.v) > 4) continue; const [u, q] = room.own(w.x, w.y); if (q < 0 && q > -4 && u > room.door.u0 - 3 && u < room.door.u1 + 3) { r.told = true; this.hint(`${r.spec.sign} is open. ${this.touch() ? 'Tap the round vehicle button to get off' : 'Press F to get off'} and walk in.`, 5000); }
    }
  }
  // the people who belong here, by the clock. They are drawn with everybody else on the street.
  host(r, w) {
    const P = this.crowd()?.people, { room } = r; if (!P || P.level === 'none' || !P.near) { r.folk = null; return; } const hour = w.hour, on = (p) => !p.hours || (hour >= p.hours[0] && hour < p.hours[1]); r.folk = (r.folk || []).filter((p) => P.list.includes(p));
    room.people.forEach((spec, i) => { const is = r.folk.find((p) => p.spec === i); if (is && !on(spec)) is.gone = true; if (is || !on(spec) || (spec.seat !== undefined && this.seats.on?.s.key === room.seats[spec.seat].key)) return; const [x, y] = room.map(spec.u, spec.q), p = P.settled(spec, x, y, room.f.z + (spec.high ? spec.high - SEAT : 0), room.heading(spec.way)); if (!p) return; p.spec = i; p.high = spec.step ?? spec.high; if (spec.seat !== undefined) { p.on = room.seats[spec.seat]; p.key = p.on.key; p.along = 0; } r.folk.push(p); });
  }
}
