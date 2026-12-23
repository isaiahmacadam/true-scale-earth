// What stands along a race course: arches, distance flags, arrows, water tables, music tents, barriers and notice boards.
// All of it is our own design. Each thing is built when somebody comes near, on the ground that is really there, and finds
// itself a free spot beside the street. The courses come from pipeline/10_races.py.
import * as THREE from 'three';
import { Kit, kitMaterial } from './kit.js';
import { patch } from '../core/shared.js';
import { showing, raceDay } from '../life/races.js';
import { dateOf } from '../life/calendar.js';

const SHOW = 420, DROP = 520;                           // m, built inside the first distance and taken away beyond the second
const METAL = { c: '#c9cdd0', r: .38, m: .75 }, DARK = { c: '#23282c', r: .7 }, WHITE = { c: '#f3f1ea', r: .75 }, TABLE = { c: '#dfe3e4', r: .5 };
const FONT = '"Barlow Condensed", sans-serif', DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const FLAG = [.86, 2.5];                                // width and height of the cloth of a flag, m
const clock = (h) => `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;

// one picture per race with everything that is written on its signs
function lettering(race, year) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), at = {}, ink = '#fbf7ec', deep = '#1b2329', d = dateOf(year, raceDay(year, race)); let x = 0, y = 0, row = 0;
  const cell = (key, w, h, draw) => { if (x + w > S) { x = 0; y += row; row = 0; } at[key] = [x / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(w, h); g.restore(); x += w; row = Math.max(row, h); };
  const text = (t, px, X, Y, col = ink, wide = 1e9) => { g.fillStyle = col; let s = px; do g.font = `600 ${s}px ${FONT}`; while (g.measureText(t).width > wide && --s > 8); g.fillText(t, X, Y); };
  const field = (w, h) => { g.fillStyle = race.colour; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.13)'; for (let i = -h; i < w + h; i += h * .9) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h * .28, h); g.lineTo(i + h * .78, 0); g.lineTo(i + h * .5, 0); g.closePath(); g.fill(); } };
  const checks = (X, Y, w, h, s) => { for (let j = 0; j * s < h; j++) for (let i = 0; i * s < w; i++) { g.fillStyle = (i + j) % 2 ? ink : deep; g.fillRect(X + i * s, Y + j * s, s, s); } };
  cell('start', 1024, 128, (w, h) => { field(w, h); text('START', 118, w * .5, h * .54); text(race.name, 46, w * .17, h * .53, ink, 270); text(race.name, 46, w * .83, h * .53, ink, 270); });
  cell('finish', 1024, 128, (w, h) => { field(w, h); checks(0, 0, 144, h, 16); checks(w - 144, 0, 144, h, 16); text('FINISH', 118, w * .5, h * .54); });
  const flag = (key, big, small) => cell(key, 88, 256, (w, h) => { field(w, h); g.fillStyle = deep; g.fillRect(0, h - 58, w, 58); text(big, big.length > 2 ? 40 : 84, w / 2, h * .36, ink, w - 10); text(small, 34, w / 2, h - 28, ink, w - 8); });
  for (const k of new Set(race.spots.filter((s) => s[0] === 'km').map((s) => s[1]))) flag('km' + k, String(k), 'km'); flag('half', 'HALF', 'way'); flag('water', 'WATER', 'ahead');
  for (const k of ['left', 'right']) cell(k, 192, 128, (w, h) => { g.fillStyle = deep; g.fillRect(0, 0, w, h); g.fillStyle = race.colour; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = ink; g.translate(w / 2, h / 2); if (k === 'right') g.scale(-1, 1); g.beginPath(); for (const [a, b] of [[-68, 0], [-14, -44], [-14, -18], [66, -18], [66, 18], [-14, 18], [-14, 44]]) g.lineTo(a, b); g.closePath(); g.fill(); });
  cell('board', 256, 384, (w, h) => { g.fillStyle = ink; g.fillRect(0, 0, w, h); g.fillStyle = race.colour; g.fillRect(0, 0, w, 112); text(race.name, 52, w / 2, 58, ink, w - 24); text(DAYS[d.weekday], 56, w / 2, 160, deep, w - 24); text(`${MONTHS[d.month - 1]} ${d.date}`, 56, w / 2, 218, deep, w - 24); if (race.at) text(`from ${clock(race.at)}`, 44, w / 2, 276, deep); text('Runners on this street', 27, w / 2, 338, deep, w - 16); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { map: t, at };
}

// flat pieces with a part of the picture on them, readable from the front; `back` adds the same on the other side
class Print {
  constructor(at) { this.at = at; this.p = []; this.n = []; this.u = []; }
  // corners from bottom left, counter-clockwise as the reader sees it
  quad(key, a, b, c, d, back = true) {
    const [u0, v0, u1, v1] = this.at[key], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], n = new THREE.Vector3(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx).normalize();
    const side = (q, s) => { for (const i of [0, 1, 2, 0, 2, 3]) { const o = q[i]; this.p.push(o[0] + n.x * .012 * s, o[1] + n.y * .012 * s, o[2] + n.z * .012 * s); this.n.push(n.x * s, n.y * s, n.z * s); this.u.push(i === 0 || i === 3 ? u0 : u1, i < 2 ? v0 : v1); } };
    side([a, b, c, d], 1); if (back) side([b, a, d, c], -1); return this;
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.computeBoundingSphere(); return g; }
}

// The things themselves, in a frame of their own: x the way the runners go, y up, z to their right. `low(x, z)` is the ground there.
const THINGS = {
  arch(kit, print, { half, low, key, solid }) {
    const H = 5.1, B = Math.min(2.3, Math.max(1.35, half * .2)), s = .62;             // a wide street gets a taller banner
    for (const z of [-half, half]) {
      const y = low(0, z); kit.box(1.5, .18, 1.5, DARK, 0, y + .09, z); solid([[-s, z - s], [s, z - s], [s, z + s], [-s, z + s]], y + H + B);
      for (const a of [-s / 2, s / 2]) for (const b of [-s / 2, s / 2]) kit.rod([a, y + .1, z + b], [a, H + B, z + b], .035, METAL, 6);
      for (let k = 0, h = (H + B - y - .2) / 8; k < 8; k++) { const y0 = y + .15 + k * h, f = k % 2 ? 1 : -1; for (const b of [-s / 2, s / 2]) { kit.rod([-s / 2 * f, y0, z + b], [s / 2 * f, y0 + h, z + b], .018, METAL, 4); kit.rod([b, y0, z - s / 2 * f], [b, y0 + h, z + s / 2 * f], .018, METAL, 4); } }
    }
    for (const y of [H, H + B]) for (const a of [-s / 2, s / 2]) kit.rod([a, y, -half - s / 2], [a, y, half + s / 2], .035, METAL, 6);
    kit.box(.1, B - .1, half * 2 - s, WHITE, 0, H + B / 2, 0);
    // the lettering keeps its shape: eight times as wide as high, with plain cloth beside it on a wide street
    const w = Math.min(half - s / 2, (B - .16) * 4), y0 = H + .08, y1 = H + B - .08; print.quad(key, [-.055, y0, -w], [-.055, y0, w], [-.055, y1, w], [-.055, y1, -w], false).quad(key, [.055, y0, w], [.055, y0, -w], [.055, y1, -w], [.055, y1, w], false);
  },
  flag(kit, print, { key, solid }) {
    const [w, h] = FLAG, y = .75; kit.cyl(.34, .30, .09, 14, DARK, 0, .045, 0); kit.rod([0, .05, 0], [0, y + h + .1, 0], .017, METAL, 6); kit.rod([0, y + h + .1, 0], [0, y + h + .1, w], .012, METAL, 5);
    // the cloth hangs from the pole and bellies a little
    const n = 4, at = (i) => [.05 * Math.sin(i / n * 3), i / n * w]; print.at.part = null; for (let i = 0; i < n; i++) { const [u0, v0, u1, v1] = print.at[key], [a, z0] = at(i), [b, z1] = at(i + 1); print.at.part = [u0 + (u1 - u0) * i / n, v0, u0 + (u1 - u0) * (i + 1) / n, v1]; print.quad('part', [-a, y, z0], [-b, y, z1], [-b, y + h, z1], [-a, y + h, z0]); }
    solid([[-.12, -.12], [.12, -.12], [.12, .12], [-.12, .12]], 1.2);
  },
  arrow(kit, print, { key, solid }) {
    for (const z of [-.55, .55]) { kit.rod([0, 0, z], [0, 2.02, z], .025, METAL, 6); kit.box(.7, .05, .06, DARK, 0, .03, z); } kit.box(.03, .84, 1.24, DARK, 0, 1.62, 0); print.quad(key, [-.016, 1.22, -.6], [-.016, 1.22, .6], [-.016, 2.02, .6], [-.016, 2.02, -.6], false);
    solid([[-.1, -.6], [.1, -.6], [.1, .6], [-.1, .6]], 1.2);
  },
  board(kit, print, { solid }) {
    for (const s of [-1, 1]) { const foot = s * .3, top = s * .035, H = 1.12; for (const z of [-.36, .36]) kit.rod([foot, 0, z], [top, H, z], .016, METAL, 5); const a = [foot * .88, .1], b = [top, H - .02]; print.quad('board', [a[0], a[1], s * .34], [a[0], a[1], -s * .34], [b[0], b[1], -s * .34], [b[0], b[1], s * .34]); }
    solid([[-.3, -.36], [.3, -.36], [.3, .36], [-.3, .36]], 1.05);
  },
  tables(kit, print, { rnd, solid }) {
    for (let t = -1; t <= 1; t++) { const x = t * 2.1; kit.box(1.8, .035, .76, TABLE, x, .74, 0); for (const a of [-.8, .8]) for (const b of [-.3, .3]) kit.rod([x + a, 0, b], [x + a * .94, .73, b * .9], .014, METAL, 5); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if (rnd() > .18) kit.cyl(.028, .037, .095, 7, WHITE, x - .74 + i * .185 + rnd() * .03, .805, -.28 + j * .17); }
    for (let i = 0; i < 26; i++) kit.cyl(.028, .037, .095, 6, WHITE, -4 + rnd() * 9, .035, -1.7 + rnd() * 1.1, 1.571, 0, rnd() * 3); kit.cyl(.24, .28, .8, 12, { c: '#3f6b52', r: .6 }, 3.7, .4, 0); kit.cyl(.24, .28, .8, 12, { c: '#3f6b52', r: .6 }, 4.4, .4, 0);
    solid([[-3, -.38], [3, -.38], [3, .38], [-3, .38]], .75);
  },
  tent(kit, print, { colour, solid }) {
    const cloth = { c: colour, r: .8 }, e = 1.5, y = 2.25, top = 3.3; for (const x of [-e, e]) for (const z of [-e, e]) kit.rod([x, 0, z], [x, y, z], .03, METAL, 6);
    for (const f of [0, 1]) { const P = [[-e, y, -e], [e, y, -e], [e, y, e], [-e, y, e]]; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], q = f ? [a, b] : [b, a], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...q[0], ...q[1], 0, top, 0], 3)); g.computeVertexNormals(); kit.add(g, cloth); if (!f) kit.box(i % 2 ? .02 : 3, .24, i % 2 ? 3 : .02, WHITE, i % 2 ? (i === 1 ? e : -e) : 0, y - .1, i % 2 ? 0 : (i === 0 ? -e : e)); } }
    kit.box(2.6, .3, 2.6, DARK, 0, .15, 0); for (const x of [-1.05, 1.05]) { kit.box(.5, 1.1, .45, DARK, x, .85, -.95); for (const h of [.6, 1.05]) kit.cyl(.17, .17, .02, 16, { c: '#4b5358', r: .5 }, x, h, -1.18, 1.571); } kit.rod([0, .3, -.6], [0, 1.75, -.6], .012, METAL, 5); kit.ball(.035, DARK, 0, 1.78, -.6, 8); kit.cyl(.3, .3, .32, 16, { c: colour, r: .4 }, .1, .48, .5, 1.571); kit.cyl(.18, .18, .2, 14, WHITE, -.45, .85, .35); kit.rod([-.45, .3, .35], [-.45, .75, .35], .012, METAL, 5);
    solid([[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]], 1.4);
  },
  // steel barriers along both sides, with a gap every fourth one to step through
  fence(kit, print, { half, low, span, rail }) {
    for (const z of [-half, half]) for (let x = span[0], k = 0; x < span[1]; x += 2.3, k++) { if (k % 4 === 3) continue; const a = x + .05, b = x + 2.2, ya = low(a, z), yb = low(b, z); if (Math.abs(ya - yb) > .35) continue; for (const h of [.18, 1.05]) kit.rod([a, ya + h, z], [b, yb + h, z], .019, METAL, 5); for (let i = 0; i <= 10; i++) { const t = i / 10, X = a + (b - a) * t, y = ya + (yb - ya) * t; kit.rod([X, y + (i % 10 ? .18 : .03), z], [X, y + 1.05, z], i % 10 ? .007 : .019, METAL, i % 10 ? 3 : 5); } for (const X of [a + .25, b - .25]) kit.box(.05, .03, .55, METAL, X, ya + (yb - ya) * (X - a) / 2.15 + .02, z); rail(a, b, z, Math.min(ya, yb), Math.max(ya, yb) + 1.05); }
  },
};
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
    for (const i of this.items) { const d = Math.hypot(i.x - x, i.y - y); if (i.on && d > DROP) this.drop(i); else if (!i.on && d < SHOW && this.city.ready(i.x, i.y, 40) === 1) { this.build(i); return; } }      // one at a time, so that no frame waits long
  }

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
    const { race } = i; i.id = `race ${race.id} ${i.kind} ${i.x}`; i.on = { group: null, keys: [] }; race.look ||= lettering(race, i.year);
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
