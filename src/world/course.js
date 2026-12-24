// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stands along a race course: arches, distance flags, arrows, water tables, music tents, barriers and notice boards.
// All of it is our own design. Each thing is built when somebody comes near, on the ground that is really there, and finds
// itself a free spot beside the street. The courses come from pipeline/10_races.py.
import * as THREE from 'three';
import { Kit, kitMaterial } from './kit.js';
import { patch } from '../core/shared.js';
import { showing } from '../life/races.js';

const SHOW = 420, DROP = 520;                           // m, built inside the first distance and taken away beyond the second
// how much free room a thing needs around it, and how far it stands from the edge of the roadway
const ROOM = { flag: [.5, .7], arrow: [.8, 1], board: [.5, .8], tables: [1, 1.3, 3.6], tent: [1.9, 2.6] };

export class Course {
  constructor(scene, city, terrain, streets) {
    this.scene = scene; this.city = city; this.t = terrain; this.streets = streets; this.races = []; this.items = []; this.now = []; this.pick = ''; this.kit = null; this.key = '';
  }
  // things to stand at this date, or for the race picked on the map
  set(year, day, pick = this.pick) {
    this.pick = pick; const now = showing(this.races, year, day, pick), key = now.map(([r, s]) => r.id + s).join() + year; if (key === this.key) return; this.key = key; this.clear(); this.now = now.filter(([, s]) => s === 2).map(([r]) => r); const taken = [];
    for (const [race, stage] of now) for (const spot of race.spots) {
      const [kind, km, x, y, a] = spot; if (stage === 1 && kind !== 'notice') continue; if (kind === 'notice' && pick) continue;
      if (taken.some((o) => o[0] === kind && o[1] === km && Math.hypot(o[2] - x, o[3] - y) < 25)) continue; taken.push(spot);       // courses that share a street share its signs
      this.items.push({ race, kind, km, x, y, a, year, on: null });
    }
  }
  clear() { for (const i of this.items) this.drop(i); this.items = []; for (const r of this.races) { r.look?.map.dispose(); r.mat?.dispose(); r.look = r.mat = null; } }
  drop(i) { if (!i.on) return; if (i.on.group) { this.scene.remove(i.on.group); i.on.group.traverse((m) => m.geometry?.dispose()); } this.city.dropWalls(i.on.keys, i.id); i.on = null; }

  update(x, y) {
    for (const i of this.items) { const d = Math.hypot(i.x - x, i.y - y); if (i.on && d > DROP) this.drop(i); else if (!i.on && d < SHOW && this.city.ready(i.x, i.y, 40) === 1) { if (this.things) this.build(i); else this.fetch(); return; } }      // one at a time, so that no frame waits long
  }

  fetch() { this.asked ||= import('./raceway.js').then((m) => { this.things = m; }).catch(() => { this.asked = null; }); }

  // the street under a point that runs the same way as the course, or the width of a path
  lane({ x, y, a }) { const e = this.streets.near(x, y, 14).find((e) => Math.abs(Math.sin(e.a - a)) < .4); return e ? { x: e.x, y: e.y, half: e.s.half } : { x, y, half: 1.8 }; }
  // a free and level place beside the course: first to the runners' right, then to their left, then a little further on
  spot(i, [room, out, long = room]) {
    for (const on of [0, 4, -4, 8, -8, 13, -13, 19, -19, 27, -27, 36, -36]) {
      const at = this.lane({ ...i, x: i.x + Math.cos(i.a) * on, y: i.y + Math.sin(i.a) * on }), sea = (this.city.man.seaLevel ?? -1e9) + .4;
      for (const side of [1, -1]) for (const far of [0, .8, 1.8, 3]) {
        const f = (at.half + out + far) * side, x = at.x + Math.sin(i.a) * f, y = at.y - Math.cos(i.a) * f, base = this.t.surface(at.x, at.y, this.high(at.x, at.y)), z = this.t.surface(x, y, base + .6); if (z < sea || Math.abs(z - base) > .5) continue;
        if (this.free(x, y, z, room, long, i.a)) return { x, y, z, side };
      }
    }
    return null;
  }
  high(x, y) { return (this.t.rideable(x, y) && this.t.deck(x, y)) || this.t.ground(x, y) + 1; }
  free(x, y, z, room, long, a) {
    const c = Math.cos(a), s = Math.sin(a), hit = (X, Y, r) => { const dx = X - x, dy = Y - y, u = Math.max(0, Math.abs(dx * c + dy * s) - long + room), v = -dx * s + dy * c; return Math.hypot(u, v) < room + r; };
    for (const [u, v] of [[long, 0], [-long, 0], [0, room], [0, -room]]) { const X = x + c * u - s * v, Y = y + s * u + c * v; if (Math.abs(this.t.surface(X, Y, z + .5) - z) > .3) return false; if (this.city.roof(X, Y, z + 60) > z + 1) return false; }
    if (this.streets.near(x, y, 25).some((e) => e.d < e.s.half + .25 && Math.abs(this.high(e.x, e.y) - z) < 3)) return false;       // never on another roadway
    for (const w of this.city.wallsNear(x, y)) { if (w.top < z + .2 || w.bot > z + 2) continue; const dx = w.bx - w.ax, dy = w.by - w.ay, L = Math.hypot(dx, dy) || 1; for (let k = 0, n = Math.ceil(L / .4); k <= n; k++) if (hit(w.ax + dx * k / n, w.ay + dy * k / n, 0)) return false; }
    for (const t of this.city.near(x, y, 20)) for (const [l, k] of [[t.trees, 6], [t.objs, 5]]) for (let i = 0; i < l.length; i += k) if (Math.abs(l[i] - x) < 6 && Math.abs(l[i + 1] - y) < 6 && hit(l[i], l[i + 1], .3)) return false; return true;
  }

  build(i) {
    const { race } = i, { lettering, Print, THINGS } = this.things; i.id = `race ${race.id} ${i.kind} ${i.x}`; i.on = { group: null, keys: [] }; race.look ||= lettering(race, i.year);
    this.kit ||= kitMaterial({ key: 'course' }); race.mat ||= patch(new THREE.MeshStandardMaterial({ map: race.look.map, roughness: .8, metalness: 0 }), { key: 'print', shadowAt: 'vW + vec3(0., 1.2, 0.)', fColor: 'float ao = skyOpen(vW); occ = ambient(ao); occS = .4; rough_ = mix(.8, .45, uWet);' });
    const kit = new Kit(), print = new Print({ ...race.look.at }), arch = i.kind === 'start' || i.kind === 'finish', thing = { km: 'flag', half: 'flag', left: 'arrow', right: 'arrow', notice: 'board', water: 'tables', music: 'tent' }[i.kind]; let seed = Math.round(i.x * 7 + i.y); const rnd = () => (seed = Math.imul(seed, 48271) % 2147483647, Math.abs(seed) / 2147483647);
    let at; if (arch) { at = this.lane(i); at.z = this.t.surface(at.x, at.y, this.high(at.x, at.y)); } else at = this.spot(i, ROOM[thing]); if (!at) return;
    const c = Math.cos(i.a), s = Math.sin(i.a), world = (x, z) => [at.x + c * x + s * z, at.y + s * x - c * z], low = (x, z) => { const [X, Y] = world(x, z); return this.t.surface(X, Y, at.z + 1) - at.z; }, walls = [], rails = [];
    const o = { colour: race.colour, rnd, low, solid: (line, top) => line.forEach((p, k) => walls.push(...world(...p), ...world(...line[(k + 1) % line.length]), at.z + top)), rail: (a, b, z, y0, y1) => rails.push(...world(a, z), ...world(b, z), at.z + y1, at.z + y0) };
    if (arch) { const half = Math.max(2.6, at.half + .9), start = i.kind === 'start'; THINGS.arch(kit, print, { ...o, key: i.kind, half }); THINGS.fence(kit, print, { ...o, half, span: start ? [-46, -2] : [-46, 14] }); }
    else THINGS[thing](kit, print, { ...o, key: i.kind === 'km' ? 'km' + i.km : i.kind });
    if (thing === 'tables') { const p = new Kit(), at0 = print.p.length; THINGS.flag(p, print, { key: 'water', solid() {} }); for (const g of p.parts) kit.parts.push(g.translate(-4.4, 0, 0)); for (let k = at0; k < print.p.length; k += 3) print.p[k] -= 4.4; }
    const g = i.on.group = new THREE.Group(), add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); }; add(kit.build(), this.kit); if (print.p.length) add(print.build(), race.mat);
    // things to the left of the runners are turned round, so that a flag and a tent open towards the course
    g.position.set(at.x, at.z, -at.y); g.rotation.y = i.a; if (at.side === -1 && thing !== 'arrow') g.rotation.y = i.a + Math.PI; g.updateMatrixWorld(true); this.scene.add(g);
    i.on.keys = [...this.city.addWalls(new Float32Array(walls), i.id, 0), ...this.city.addWalls(new Float32Array(rails), i.id, 2)]; i.on.at = at;
  }
}
