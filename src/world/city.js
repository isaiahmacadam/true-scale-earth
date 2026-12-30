// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Streams the city in 400 m tiles around the viewer. Trees, boxes for the buildings and a light copy of the ground stay, the real buildings and the exact
// ground come and go with distance.
import { joined } from '../city/markings.js';
import { ramps } from '../city/ramps.js';
import * as THREE from 'three';
import { EXT, columnOf, mark, news } from '../city/format.js';
import { lost as missingParts } from '../core/patient.js';
import { Solid } from './solid.js';
import { soon, shadeNear } from './small.js';
import { Batch, Pieces, boxAt } from './batch.js';
import { Groves } from './groves.js';
import { FULL, SLACK, Boxes } from './blocks.js';
import TileWorker from '../city/tile.worker.js?worker';
import { groundMaterial, paintMaterial, facadeMaterial, railingMaterial } from '../core/materials.js'; import { firstCorner } from '../core/corner.js';
import { SHELLS, coverShops, shopMaterial, shopMesh } from './shops.js';

const index = (d, idx) => new THREE.BufferAttribute(d.pos.length / 3 < 65535 ? new Uint16Array(idx) : idx, 1);
const geometry = (d, attrs) => { const g = new THREE.BufferGeometry(); for (const [k, src, n, norm] of attrs) g.setAttribute(k, new THREE.BufferAttribute(d[src], n, !!norm)); g.setIndex(index(d, d.idx)); g.computeBoundingSphere(); g.computeBoundingBox(); return soon(g); };

const GROUND = [['place', 'place', 4], ['mat', 'mat', 4]], FACADE = [['place', 'place', 4], ['fac', 'fac', 4], ['sty', 'sty', 4], ['tint', 'col', 4]];

const UNSEEN = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });      // for a shape that only casts a shadow
const NEAR = 80, LIGHT = 650;                           // m, up to here the ground is exact, then right to within 10 cm, and then a light copy
const FIRST = 1200, PAVED = 450, CLOSE = 300, RING = 1.3, NEWS = 1100;  // m, up to here the nearest tile comes first: a new one (the start waits for these), the exact ground of one that is there lightly (after a jump it shows lawn where the sidewalk is), and the walls of one that is there. Beyond it each ring ends this many times as far away as it begins. How near something has to change to be news
const SILENT = 120000, LONGEST = 120000, STRANDED = 8000;                  // ms, and for ground that holds up the rider: twice as long the second time and four times from then on, so that a slow phone or connection still gets it
const stalled = (t) => t.age >= STRANDED * 2 ** Math.min(2, t.slow || 0);
const BESIDE = 1;                                        // m, land that ends this close to a tile counts as reaching it
const COMES = 750, SPARE = 100;                          // m, the exact ground of a tile is fetched at this distance, and given back that much further off

export class City extends Solid {
  constructor(scene, man, base, terrainRaw, trees, shops, gl, most = 3, fineGrass = true) {      // most: threads that build tiles. Each needs up to 170 MB
    super(man); this.fineGrass = fineGrass; this.scene = scene; this.base = base; this.trees = trees; this.version = this.came = this.floors = 0; this.bytes = 0; this.radius = 1e9; this.distance = 1; this.busy = this.spent = 0; this.each = 2; this.failed = 0; this.planted = {}; this.potted = new Set();
    this.index = man.tiles.map(([i, j]) => ({ i, j, id: `${i}_${j}`, cx: man.grid[0] + (i + .5) * man.tile, cy: man.grid[1] + (j + .5) * man.tile, state: 0 }));
    this.mats = { ground: groundMaterial(), paint: paintMaterial(), railing: railingMaterial(), facade: facadeMaterial(), shops: shopMaterial() };
    this.light = new Batch(gl, scene, GROUND, this.mats.ground, { order: 1, each: 4.9, reach: 1500 }); this.facades = new Batch(gl, scene, FACADE, this.mats.facade, { cast: true, each: 2.2, keep: true, rim: fineGrass ? 450 : 200 }); this.groves = new Groves(scene, trees); this.boxes = new Boxes(scene, facadeMaterial(true));
    const n = Math.min(most, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)); this.workers = [];
    this.lost = this.hiring = 0; const init = { terrain: terrainRaw, extent: man.extent, sea: man.seaLevel, own: man.ownDecks, shops, rooms: man.rooms, tuck: true, first: firstCorner(gl), mark, distant: globalThis.document?.querySelector?.('meta[name="distant"]')?.content || '' };
    this.hire = () => {
      let w;
      try { w = new TileWorker(); w.postMessage({ init }); }
      catch (e) { w?.terminate(); console.error('tile worker', e); this.replace(); return; }
      w.has = 0; w.jobs = []; w.quiet = 0;
      w.onmessage = ({ data }) => {
        w.quiet = 0; w.spoke = true;
        if (data.alive) {
          globalThis.loading?.beat();
          if (data.open) { globalThis.loading?.open(data.open); w.open = (w.open || 0) + data.open; }
          // Only bytes of this tile, its column or the shared homes file count.
          else for (const t of w.jobs) if (data.id === t.id || data.id === 'homes' || data.id === columnOf(t.i, data.shops)) { t.age = 0; t.received = performance.now(); }
          return;
        }
        if (data.news) { news.date = Math.max(news.date, data.news.date); news.missed += data.news.missed; return; }
        if (data.detail) this.onDetail?.(data.detail, data.mesh, data.what); else this.done(w, data);
      };
      w.onerror = (e) => this.lose(w, e.message || 'its file did not come');
      w.onmessageerror = () => this.lose(w, 'unreadable answer');
      this.workers.push(w);
    };
    for (let k = 0; k < n; k++) this.hire();
  }

  // A thread that died (one that never spoke, or that lacks a part of its program, is not the tile's fault), or that has said nothing for two minutes: another one takes its place and its tile. The start can reopen the page. During play we have to recover here.
  lose(w, why, lame = false, stuck) {
    if (!this.workers.includes(w)) return;
    console.error('tile worker', why); w.terminate(); w.onmessage = w.onerror = w.onmessageerror = null;
    this.workers.splice(this.workers.indexOf(w), 1); if (w.open) globalThis.loading?.open(-w.open);
    // The descriptions of the shop fronts lived on this worker. Keep what is already drawn.
    for (const t of this.tiles.values()) if (t.worker === w) {
      t.worker = null;
      for (const k of ['shell', 'fine']) if (t[k] === 'asked') { t[k] = null; t.ref.fronts = true; }
    }
    for (const t of w.jobs) {
      this.busy--;
      if (w.spoke && !lame && (!stuck || stuck === t)) this.miss(t);
      else t.state = this.tiles.has(t.id) ? 2 : 0;
    }
    this.replace(!w.spoke || lame);
  }
  replace(missing = true) {
    // The worker's own file can disappear in a release, before it can report a failed tile.
    news.missed++;
    if (++this.lost <= 6) {
      this.hiring++;
      setTimeout(() => { this.hiring--; this.hire(); this.pump(); }, 500 * this.lost);
    } else if (!this.workers.length) {
      globalThis.loading?.stale();
      // A release of code alone keeps the map's mark. Use the same single retry as for a missing import.
      if (missing && this.blocked && !this.hiring && !this.reported && navigator.onLine !== false) {
        this.reported = true; missingParts.add(new Error('tile worker'));
      }
    }
  }
  // Three times in a row, then it is lost, and nobody waits for it. It is still asked for now and then, after one minute, two, and then every four: a visit can last an hour, and a connection comes back
  miss(ref) { ref.tries = (ref.tries || 0) + 1; const lost = ref.tries >= 3; ref.state = lost ? 3 : this.tiles.has(ref.id) ? 2 : 0; if (lost) { ref.next = performance.now() + 60000 * Math.min(4, 2 ** (ref.tries - 3)); this.failed += !ref.lost; ref.lost = true; ref.slow = 0; } news.missed++; }
  found(ref) { ref.tries = ref.slow = 0; if (ref.lost) { ref.lost = false; this.failed--; } }
  // A rider without a worker can be stranded even before a tile has had three tries.
  bare(x, y, r) { return this.index.some((t) => (t.lost || t === this.blocked && !t.near && !this.workers.length) && this.dist(t, x, y) < r); }
  listen() {
    const now = performance.now(), gap = Math.min(2000, now - (this.heard ?? now)); this.heard = now;
    for (const w of [...this.workers]) {
      for (const t of w.jobs) t.age += Math.min(gap, now - (t.received ?? 0));
      if (!w.has) w.quiet = 0; else if ((w.quiet += gap) > SILENT) this.lose(w, 'no answer');
    }
    // A worker can answer for its other tile all day. Time the job that holds up travel,
    // or free one place if every job ahead of it has stalled. Don't count a sleeping tab.
    const t = this.blocked; if (!t || t.near) return;      // nobody has asked again since it came, as with the map open
    if (!this.told && this.waited >= 500) { this.told = true; this.onWait?.(true); }
    if (!this.workers.length && !this.hiring && this.lost > 6 && this.waited >= this.retryAt) {
      this.retryAt = this.waited + STRANDED; this.hire();
    }
    if (this.waited < 2000) return;
    const w = t.state === 1 ? this.workers.find(w => w.jobs.includes(t) && stalled(t))
      : this.workers.every(w => w.has === this.each) && this.workers.find(w => w.jobs.every(stalled));
    if (w) { for (const j of w.jobs) if (stalled(j)) j.slow = (j.slow || 0) + 1; this.lose(w, 'waiting for ground', false, t); }
  }

  // Something has changed: at one tile, or everywhere. `version` is for all that looks around the eye, and nothing of that looks further than NEWS metres: for a tile that comes or
  // goes behind the horizon nobody has to begin anew, and while the city fills up there is one every moment. `came` counts all of them.
  news(t) { this.came++; const near = (p) => !p || this.dist(t.ref, p[0], p[1]) < NEWS; if (!t || near(this.eye) || this.watch && near(this.watch)) this.version++; }
  dist(t, x, y) { const h = this.man.tile / 2; return Math.hypot(Math.max(0, Math.abs(x - t.cx) - h), Math.max(0, Math.abs(y - t.cy) - h)); }

  // within r metres of the eye, of where it will be soon, or of the place that the title screen shows
  // When a tile's turn is: the nearest first. Further off they come ring by ring, and once around in each ring, so that neighbours come one after another and share a buffer of
  // batch.js. A picture then needs fewer buffers: before, each of them held a ring around the rider, and some of that is always in sight. The rings are narrow near the rider: with
  // wide ones a wall 1.2 km away waited for others at 2.8, and could be seen to come.
  rank(t, x, y, px, py) { if (t === this.blocked) return [-1, 0, 0]; const d = Math.min(this.dist(t, x, y), this.dist(t, px, py)), ring = d < (!t.state ? FIRST : t.near ? CLOSE : PAVED) ? 0 : t.state ? .5 : 1 + Math.floor(Math.log(d / FIRST) / Math.log(RING)); return [ring, ring ? Math.atan2(t.cy - y, t.cx - x) : d, Math.hypot(t.cx - x, t.cy - y)]; }
  // From up in the air the lines on the road, which come with the exact ground, can be made out from further away than from a street
  set distance(factor) { this.groundFetch = COMES * factor; this.buildings = FULL * factor; this.groundRange = LIGHT * factor; }
  comes() { return this.groundFetch + Math.min(150, Math.max(0, ((this.eye || this.watch)?.[2] || 0) - 40) * 2); }
  close(t, r) { const [x, y, up] = this.eye || [0, 0, 0], [px, py] = this.lead || [x, y], w = this.watch; return Math.hypot(Math.min(this.dist(t, x, y), this.dist(t, px, py)), up) < r || !!w && Math.hypot(this.dist(t, w[0], w[1]), w[2]) < r; }

  // ask for tiles nearest first, with a lead in the direction of travel so 60 km/h never outruns loading
  update(x, y, vx = 0, vy = 0, up = 0) {
    this.listen(); const px = x + vx * 6, py = y + vy * 6; this.eye = [x, y, up]; this.lead = [px, py]; for (const t of this.tiles.values()) { if (t.ref.near && !this.close(t.ref, this.comes() + SPARE)) this.thin(t); if (t.ref.full && !this.close(t.ref, this.buildings + SLACK)) this.lower(t); this.detail(t); } this.groves.update(); this.boxes.update(); this.beside?.(x, y, up);
    if (this.failed) for (const t of this.index) if (t.state === 3 && performance.now() > t.next) t.state = this.tiles.has(t.id) ? 2 : 0;
    this.queue = this.index.filter((t) => t.state === 0 ? this.dist(t, x, y) < this.radius : t.state === 2 && (t.fronts || !t.near && this.close(t, this.comes()) || !t.full && this.close(t, this.buildings))).map((t) => [t, ...this.rank(t, x, y, px, py)]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3]).map(([t]) => t); this.pump();
    // one that a worker is still building walls or ground for waits for them, and goes the next time: what comes for a tile that is gone finds nothing to join
    if (this.radius < 1e8) for (const t of this.tiles.values()) if (t.ref.state !== 1 && this.dist(t.ref, x, y) > this.radius + 500 && (!this.watch || this.dist(t.ref, this.watch[0], this.watch[1]) > this.radius + 500)) this.drop(t);
  }
  // the title screen looks at other places near the start: the exact ground is fetched and shown there, while the start stays loaded
  look(at) { this.watch = at; for (const t of this.tiles.values()) this.detail(t); }
  // Exact ground close by, simpler versions further off, with a little slack so that nothing flickers at the line. The markings travel
  // with the ground, even where two neighbouring squares show different levels.
  detail(t) {
    const { ground, paint, level = 0 } = t.group.userData; if (!ground) return; if (!ground.near) { ground.light.visible = true; t.group.userData.level = 2; return; } const [x, y, up] = this.watch || this.eye || [0, 0, 0], d = Math.hypot(this.dist(t.ref, x, y), up), now = d > this.groundRange - 60 * (level > 1) ? 2 : d > NEAR - 25 * (level > 0) ? 1 : 0;
    const ink = now === 2 && d < 1500 ? ground.strokes : null;
    if (ink !== ground.shared) { ground.light.markings(ink); ground.shared = ink; }
    ground.near.visible = now < 2; ground.light.visible = now === 2; const [all, ...squares] = ground.parts; all.visible = now === 1;
    for (let k = 0; k < 32; k += 2) { const p = squares[k], { min, max } = p.box, exact = !now && Math.hypot(Math.max(min.x - x, 0, x - max.x), Math.max(min.z + y, 0, -y - max.z), up) < NEAR + 15 * p.visible; p.visible = exact; squares[k + 1].visible = !now && !exact; }
    if (paint) { paint.visible = d < 1500; if (now !== level) { paint.position.y = now ? .1 : 0; paint.updateMatrix(); paint.matrixWorldNeedsUpdate = true; } } t.group.userData.level = now;
  }
  // The ground of a nearby tile, in one order: all of it in the simpler version, or sixteen squares that each have an exact and a simpler one.
  floor(t, d) {
    const { place, mat, idx, mid, part, box, table, span } = d.ground, all = new Uint32Array(idx.buffer), Num = place.length < 4 * 65536 ? Uint16Array : Uint32Array, g = new THREE.BufferGeometry(), a = g.attributes, at = (from, to, b) => ({ box: b, from, count: to - from, visible: false, away: 0 }), parts = [at(idx.length, idx.length + mid.length, boxAt(span, 0, d.x, d.y))];
    for (let k = 0; k < 16; k++) { const b = boxAt(box, k * 6, d.x, d.y); parts.push(at(part[k * 4], part[k * 4 + 1], b), at(part[k * 4 + 2], part[k * 4 + 3], b)); }
    a.position = a.normal = a.place = new THREE.BufferAttribute(place, 4); a.mat = new THREE.BufferAttribute(mat, 4); g.setIndex(new THREE.BufferAttribute(new Num(all), 1)); g.boundingSphere = boxAt(span, 0, 0, 0).getBoundingSphere(new THREE.Sphere());
    const near = this.put(t.group, d, Object.assign(new Pieces(soon(g), this.mats.ground, table, [...parts]), { Num }), false);
    Object.assign(t.group.userData.ground, { near, parts, drawing: d.paint.strokes, shared: null });
    this.roadEdges(t, true);
  }
  // A symbol can straddle a tile edge. Refresh only the neighbours it actually reaches.
  roadEdges(t, arriving) {
    const ground = t.group.userData.ground;
    const beside = (t, k) => this.tiles.get(`${t.ref.i + k % 3 - 1}_${t.ref.j + Math.floor(k / 3) - 1}`);
    const refresh = (tile) => {
      const g = tile?.group.userData.ground; if (!g?.near) return;
      const edges = [];
      for (let k = 0; k < 9; k++) if (k !== 4) {
        const e = beside(tile, k)?.group.userData.ground?.drawing?.edges[8 - k];
        if (e) edges.push(e);
      }
      const data = joined(g.drawing?.data, edges);
      if (data || g.strokes) g.strokes = g.near.markings(0, g.near.table.length / 4, ...tile.at, data);
      if (g.shared) g.light.markings(g.shared = g.strokes);
    };
    const edges = ground.drawing?.edges;
    if (arriving) refresh(t); else ground.drawing = null;
    for (const k in edges) refresh(beside(t, +k));
  }
  // each worker has two: while it builds one, the other is on its way. On a phone only one, because memory is short there
  pump() {
    for (let k = 0; k < this.each; k++) for (const w of this.workers) if (w.has === k && this.queue?.length) {
      const t = this.queue.shift(); t.state = 1; t.age = 0; t.received = null; w.has++; w.jobs.push(t); this.busy++;
      const body = !this.tiles.has(t.id), full = !t.full && this.close(t, this.buildings);
      try {
        w.postMessage({ id: t.id, direct: t.slow >= 2, fineGrass: this.fineGrass, near: !t.near && this.close(t, this.comes()), body, full: body && full, walls: !body && (full || !!t.fronts), shells: this.close(t, SHELLS), url: new URL(`${this.base}tiles/${t.id}.${EXT}`, location.href).href });
      } catch (e) { this.lose(w, e.message, true); }
    }
  }

  // spent: ms of the page's own time that parts of the city took since the last picture
  done(w, d) { const t = performance.now(); this.come(w, d); this.spent += performance.now() - t; }
  come(w, d) {
    if (d.lame) return this.lose(w, d.error, true);
    w.has--; w.jobs = w.jobs.filter((t) => t.id !== d.id); this.busy--; const ref = this.index.find((t) => t.id === d.id);
    if (d.error) { console.error('tile', d.id, d.error); this.miss(ref); this.pump(); return; }
    ref.state = 2; this.found(ref);
    if (d.light) { ref.fronts = false; this.body(ref, d, w); }
    else if (d.build) {
      const tile = this.tiles.get(d.id);
      // Building the walls also restores the fronts on the new worker. Wake Shops even if the rider never moved.
      if (!tile.worker) { tile.worker = w; ref.fronts = false; if (tile.shops?.length) this.version++; }
      if (!ref.full) this.raise(tile, d);
    }
    if (d.ground) this.exact(this.tiles.get(d.id), d); this.pump();
  }
  mesh(g, d, geo, mat, cast) { return this.put(g, d, new THREE.Mesh(geo, mat), cast); }
  put(g, d, m, cast) { m.position.set(d.x, 0, -d.y); m.receiveShadow = true; m.castShadow = cast; m.matrixAutoUpdate = false; m.updateMatrix(); g.add(m); return m; }
  body(ref, d, w) {
    this.terrain?.crags?.add(d.x, d.y, d.crag); this.terrain?.joints?.add(d.x, d.y, d.joints); const g = new THREE.Group(); this.bytes += d.bytes; const lies = [], into = (batch, shape) => { const p = batch.add(shape, d.x, d.y, this.index.length - this.tiles.size - 1); lies.push(p); return p; };
    if (d.light.idx.length) g.userData.ground = { light: into(this.light, d.light) };
    const shell = d.shells && [shadeNear(shopMesh(d.shells, this.mats.shops, [d.x, d.y]))]; if (shell) g.add(shell[0]);
    if (this.swaps) d.trees = this.swap(d.trees); if (this.planted[d.id]) d.trees = new Float32Array([...d.trees, ...this.planted[d.id]]); this.settle(d); this.groves.set(ref, d.trees);
    this.scene.add(g); this.stand?.(d.id, false); const t = { ref, id: d.id, group: g, trees: d.trees, lies, boxes: d.blocks, shine: d.shine, objs: d.objs, scales: d.scales, high: d.high, cars: d.cars, balc: d.balc, signs: d.signs, shops: d.shops, shell, worker: w, at: [d.x, d.y], pier: d.pier, docks: d.docks }; this.wait(t, d);
    this.tiles.set(d.id, t); this.onRock?.(d.id); if (d.build) this.raise(t, d); else this.boxes.put(t, true); this.detail(t); this.news(t); this.onTile?.(t);
  }
  // the real buildings of a tile take the place of its boxes, and the other way round
  raise(t, d) { t.ref.full = true; this.boxes.put(t, false); this.onWalls?.(d); t.stone = d.build.filter((p) => p.idx.length || p.edge).map((p) => Object.assign(this.facades.add(p, d.x, d.y), { all: p.idx.length, plain: p.plain, backs: p.backs })); coverShops(t); }
  lower(t) { t.ref.full = false; this.boxes.put(t, true); t.stone?.forEach((p) => p.remove()); t.stone = null; }
  exact(t, d) {
    const u = t.group.userData; t.ref.near = true; Object.assign(t, { road: d.road, streets: d.streets, rough: d.rough, soft: d.soft, wood: d.wood, foot: d.foot, rise: d.rise, rim: d.rim, masks: d.masks, fore: d.fore, ramps: ramps(d.ramp) }); u.level = 0; this.floors++;
    if (d.ground.idx.length) this.floor(t, d);
    if (d.under?.idx.length) u.under = this.mesh(t.group, d, geometry(d.under, [['position', 'pos', 3]]), UNSEEN, true);      // all bridges of the tile as one, so that it is dim below them
    if (d.paint.idx.length) { const geo = geometry(d.paint, [['position', 'pos', 3], ['mat', 'mat', 4]]); u.paint = this.mesh(t.group, d, soon(geo), this.mats.paint, false); }
    if (d.bars?.idx.length) u.bars = this.mesh(t.group, d, geometry(d.bars, [['position', 'pos', 3], ['normal', 'nor', 4, true], ['at', 'at', 2]]), this.mats.railing, false);
    this.detail(t);
  }
  thin(t) {
    const u = t.group.userData; for (const m of [u.ground?.near, u.paint, u.under, u.bars]) if (m) { t.group.remove(m); m.geometry.dispose(); m._matricesTexture?.dispose(); }
    if (u.ground?.drawing) this.roadEdges(t, false);
    if (u.ground?.shared) u.ground.light.markings(null);
    if (u.ground) u.ground = { light: u.ground.light }; u.paint = u.under = u.bars = null; t.ref.near = false; t.road = t.streets = t.rough = t.soft = t.wood = t.foot = t.rise = t.rim = t.masks = t.fore = t.ramps = null;
  }
  // Trees that landmark models bring along join those of their tile. One with a seventh number takes the place of the mapped trees within that many metres.
  swap(trees) { const l = this.swaps, out = []; for (let i = 0; i < trees.length; i += 6) if (!l.some(([x, y, r]) => Math.hypot(x - trees[i], y - trees[i + 1]) < r)) out.push(...trees.subarray(i, i + 6)); return out.length === trees.length ? trees : new Float32Array(out); }
  plant(list) {
    const gone = list.filter((p) => p[6]).map((p) => [p[0], p[1], p[6]]); if (gone.length) { this.swaps = [...this.swaps || [], ...gone]; for (const t of this.tiles.values()) { const left = this.swap(t.trees); if (left !== t.trees) { t.trees = left; this.regrow(t); } } }
    const [a, b] = this.man.grid || this.man.extent, added = new Map();
    for (const p of list) {
      const id = `${Math.floor((p[0] - a) / this.man.tile)}_${Math.floor((p[1] - b) / this.man.tile)}`, q = [Math.fround(p[0]), p[1], p[5] ?? this.terrain.ground(p[0], p[1]), ...p.slice(2, 5)];
      if (p[5] != null) this.potted.add(q[0]); const all = this.planted[id] ||= []; if (!added.has(id)) added.set(id, all.length); all.push(...q);
    }
    for (const [id, from] of added) {
      const t = this.tiles.get(id); if (!t) continue;
      const all = this.planted[id], n = t.trees.length, trees = new Float32Array(n + all.length - from); trees.set(t.trees); trees.set(all.slice(from), n); t.trees = trees; this.regrow(t);
    }
  }
  // Trees and street furniture stand on built ground where a landmark model has laid some. A mapped tree on a raised terrace
  // keeps its top where it was measured.
  settle(d) { const l = this.terrain?.land; if (!l) return false; let n = 0; for (const [a, k] of [[d.trees, 6], [d.objs, 5], [d.cars, 5]]) for (let i = 0; i < a.length; i += k) { if (a === d.objs && d.high?.[i / k] || a === d.trees && this.potted.has(a[i])) continue; const h = l.at(a[i], a[i + 1]); if (h !== null) { const up = h - a[i + 2]; if (a === d.trees && up > 1 && !this.planted[d.id]?.includes(a[i])) a[i + 3] = Math.max(a[i + 3] - up, a[i + 3] * .4); a[i + 2] = h; n++; } } return n > 0; }
  // A landmark has just laid this land of its own, triangles. That concerns the tiles it reaches and nobody else: a landmark comes every few moments
  // while somebody rides, and to draw up all the trees of the city for each of them held up the picture
  resettle(land) {
    const [w, s] = this.man.grid || this.man.extent, T = this.man.tile, near = new Set(), of = (v, o) => Math.floor((v - o) / T);
    for (const [a, b, c] of land) for (let i = of(Math.min(a[0], b[0], c[0]) - BESIDE, w); i <= of(Math.max(a[0], b[0], c[0]) + BESIDE, w); i++) for (let j = of(Math.min(a[1], b[1], c[1]) - BESIDE, s); j <= of(Math.max(a[1], b[1], c[1]) + BESIDE, s); j++) near.add(`${i}_${j}`);
    for (const id of near) { const t = this.tiles.get(id); if (t) { if (this.settle(t)) t.tilt = null; this.regrow(t); } }
  }
  redrawTrees() { for (const t of this.tiles.values()) this.groves.set(t.ref, t.trees); this.groves.update(); this.news(); }      // all of them at once, when the setting for every tree changes
  regrow(t) { this.groves.set(t.ref, t.trees); this.news(t); }      // its distant trees are drawn up again with the next update()
  drop(t) { t.ref.slow = 0; this.thin(t); this.stand?.(t.id, true); t.blocks?.m.dispose(); for (const p of [...t.lies, ...t.stone || []]) p.remove(); this.boxes.put(t, false); this.groves.set(t.ref, []); this.upper.delete(t.id); if (!this.asleep.delete(t.id)) this.dropRoofs(t.id); this.scene.remove(t.group); t.group.traverse((m) => m.geometry?.dispose()); this.tiles.delete(t.id); t.ref.state = 0; t.ref.near = t.ref.full = false; this.dropWalls(t.segs, t.id); this.news(t); }

  near(x, y, r) { const o = []; for (const t of this.tiles.values()) if (this.dist(t.ref, x, y) < r) o.push(t); return o; }
  // ready to start when everything within r metres is in place
  ready(x, y, r) { const far = Math.min(r, this.radius), need = this.index.filter((t) => this.dist(t, x, y) < far); return need.length ? need.filter((t) => t.lost || t.state === 2 && (t.near || !this.close(t, this.comes()))).length / need.length : 1; }
  // whether the houses at a place are there, or none will come
  there(x, y) { const g = this.man.grid || this.man.extent, s = this.man.tile; if (this.tiles.has(`${Math.floor((x - g[0]) / s)}_${Math.floor((y - g[1]) / s)}`)) return true; const t = this.index.find((t) => t.i === Math.floor((x - g[0]) / s) && t.j === Math.floor((y - g[1]) / s)); return !t || !!t.lost; }
  // whether the ground right here has arrived: after a jump across the map nobody moves before it has
  here(x, y, up) {
    if (!this.eye || Math.hypot(x - this.eye[0], y - this.eye[1]) > 60) this.update(x, y, 0, 0, up);
    // A wall can still be on its way after the exact ground is in place.
    const far = Math.min(20, this.radius), missing = t => !t.near && !t.lost && this.dist(t, x, y) < far && (!this.tiles.has(t.id) || this.close(t, this.comes()));
    let t = this.index.find(missing);
    // Time the rider's requests, not the work that goes on while the map is open. A jump
    // starts a new stop even within one tile. Four tiles underfoot still share one deadline.
    if (t) {
      const now = performance.now();
      if (!this.blocked || Math.hypot(x - this.stopX, y - this.stopY) > 60) {
        this.stopX = x; this.stopY = y; this.waited = 0; this.retryAt = 1000;
      } else if (now - this.asked <= 2000) this.waited += now - this.asked;
      this.asked = now;
    }
    if (t && this.waited >= LONGEST) {
      const left = this.index.filter(missing);
      this.queue = this.queue.filter(j => !left.includes(j));
      for (const w of [...this.workers]) if (w.jobs.some(j => left.includes(j)) && !w.jobs.some(j => j.received != null && !stalled(j))) this.lose(w, 'waiting for ground', true);
      for (const j of left) {
        if (j.state === 1) { j.lost = true; this.failed++; }      // no longer blocking, but still coming: found() clears it
        else { j.tries = 2; this.miss(j); }
      }
      t = undefined;
    }
    this.blocked = t;
    if (!t && this.told) { this.told = false; this.onWait?.(false); }
    return !t;
  }
}
