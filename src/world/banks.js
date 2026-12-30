// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where a lawn or a wood runs down to a pond: its bank, a slope of the same ground that goes on under the water, so that land and water meet in one
// smooth line. Where such banks are comes from `bank` in city.json (pipeline/ponds.py). Only those near the eye are drawn, all as one shape.
// Source: own design. How steep a bank is, is a guess: ground that wet doesn't stand much steeper than one in one and a half.
// 3D made with: Claude Opus 5.6
import { range } from './approach.js';
import * as THREE from 'three';
import { LIFT } from './ponds.js'; import { shore } from './marsh.js';

const EACH = 2, STEP = 14, REACH = 110, TURN = 2.2;      // m: between two places along a bank, how far one goes before they are chosen anew, how far they are seen, the stretch over which a bend is evened out
const RUN = 1.4, LEAST = .7, MOST = 2.8, UNDER = .9, DEEP = .4, KERB = .15;      // m across for each metre down, the least and the most of it; how far the bank goes on below the water, and how deep; a lawn lies this much above the land
const hash = (i) => { const v = Math.sin(i * 91.7 + 4.1) * 43758.5453; return v - Math.floor(v); }, wave = (u) => { const i = Math.floor(u), f = u - i, k = f * f * (3 - 2 * f); return hash(i) * (1 - k) + hash(i + 1) * k; };

// { p, z, bank } of a city -> one entry per piece of bank: the surface, and places along it, the water on the left: [x, y, direction to the water, metres along the whole outline]
export function banksOf(man) {
  const out = []; for (const { p, z, bank } of man.lakes || []) {
    if (!bank?.length) continue; const n = p.length / 2, ring = [], first = []; let u = 0;
    for (let i = 0; i < n; i++) { const k = (i + 1) % n, x = p[i * 2], y = p[i * 2 + 1], a = p[k * 2] - x, b = p[k * 2 + 1] - y, L = Math.hypot(a, b), m = Math.max(1, Math.round(L / EACH)); first.push(ring.length); for (let j = 0; j < m; j++) ring.push([x + a * j / m, y + b * j / m, u + L * j / m]); u += L; }
    // the way to the water: across the line between two places a little before and after, so that no corner folds the bank
    const N = ring.length, at = (i) => ring[(i % N + N) % N], along = (i) => at(i)[2] + Math.floor(i / N) * u, q = ring.map((o, i) => { let a = i, b = i; while (o[2] - along(a) < TURN) a--; while (along(b) - o[2] < TURN) b++; const x = at(b)[0] - at(a)[0], y = at(b)[1] - at(a)[1], l = Math.hypot(x, y) || 1; return [o[0], o[1], -y / l, x / l, o[2]]; });
    const place = (i) => first[i % n] + Math.floor(i / n) * N, meets = (i, k) => { for (let b = 0; b < bank.length; b += 3) if (bank[b + k] % n === i % n) return true; return false; };
    for (let b = 0; b < bank.length; b += 3) { const from = place(bank[b + 1]), to = place(bank[b + 2]), c = []; for (let i = from; i <= to; i++) c.push(q[i % N]); out.push({ m: bank[b], z: z + LIFT, p, ends: [meets(bank[b + 1], 2) ? -1e9 : along(from) % u, meets(bank[b + 2], 1) ? -1e9 : along(to) % u], long: u, q: c }); }
  }
  return out;
}

// How far out the bank reaches the water at one place, and how high it starts. top: the height of the lawn there
export function slope({ z, p, ends, long }, [x, y, nx, ny, u], top) {
  const down = Math.max(.05, top - z); let out = Math.min(MOST, Math.max(LEAST, down * RUN)) * (.75 + .5 * wave(u * .23)); for (const e of ends) { const d = Math.abs(u - e); out *= Math.min(1, .05 + Math.min(d, Math.abs(long - d)) / 2.5); }      // it ends where stone begins
  for (let k = 0; k < 4 && shore(p, x + nx * (out + UNDER), y + ny * (out + UNDER)) < (out + UNDER) * .6; k++) out *= .55; return { down, out };      // a brook has a bank on either side
}

// How far out from the outline of a lake the land goes on above the water, near a place: as far as its bank reaches, 0 where it has none.
// land(x, y): height of the ground there. Whatever stands in the water has to keep off that much
export function* reach(man, land) {
  const G = 4, near = new Map(); let n = 0; for (const w of banksOf(man)) for (const s of w.q) { const k = `${Math.floor(s[0] / G)},${Math.floor(s[1] / G)}`; if (!near.has(k)) near.set(k, []); near.get(k).push([s[0], s[1], slope(w, s, land(s[0], s[1]) + KERB).out]); if (!(++n % 100)) yield; }
  return (x, y) => { let out = 0, d = G * G; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const [a, b, o] of near.get(`${Math.floor(x / G) + i},${Math.floor(y / G) + j}`) || []) { const e = (a - x) ** 2 + (b - y) ** 2; if (e < d) { d = e; out = o; } } return out; };
}

// rows across the bank: part of the way to the water, part of the way down. The first lies under the lawn, whose edge is only as exact as the map (IN, SINK)
const ROWS = [[0, 0], [.42, .24], [1, 1]], IN = .25, SINK = .02;
export function bankShape(list, land, o, previous, next) {
  const pos = [], nor = [], mat = [], idx = [];
  for (const { w, from, to } of list) {
    const n = ROWS.length + 2, first = pos.length / 3; for (let i = from; i <= to; i++) {
      const s = w.q[i], [x, y, nx, ny] = s, top = land(x, y) + KERB;
      // Neighbouring views share most of the bank. Keep only this view's slopes, never the whole route.
      let bank = previous?.get(s);
      if (!bank || bank.top !== top || bank.ends !== w.ends) { bank = slope(w, s, top); bank.top = top; bank.ends = w.ends; }
      next?.set(s, bank);
      const { down, out } = bank, far = Math.min(1, out / LEAST);
      const at = [[-IN, land(x - nx * IN, y - ny * IN) + KERB - SINK], ...ROWS.map(([a, d]) => [a * out, top - d * down]), [out + UNDER * far, w.z - DEEP]];
      at.forEach(([a, h], k) => { const b = at[Math.max(0, k - 1)], c = at[Math.min(n - 1, k + 1)], t = Math.min(1, (b[1] - c[1]) / Math.max(.01, c[0] - b[0])) * (k > 1 ? 1 : .5), l = Math.hypot(t, 1); pos.push(x + nx * a - o[0], h, o[1] - y - ny * a); nor.push(Math.round(nx * t / l * 127), Math.round(127 / l), Math.round(-ny * t / l * 127), 0); mat.push(w.m, 0, 0, 0); });
      if (i > from) for (let k = 0; k < n - 1; k++) { const b = first + (i - from) * n + k, a = b - n; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    }
  }
  return { pos: new Float32Array(pos), nor: new Int8Array(nor), mat: new Uint8Array(mat), idx: pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx) };
}

export class Banks {
  constructor(scene, man, { city, terrain }) {
    this.all = banksOf(man);
    for (const w of this.all) {
      const xs = w.q.map(s => s[0]), ys = w.q.map(s => s[1]);
      w.left = Math.min(...xs); w.right = Math.max(...xs); w.bottom = Math.min(...ys); w.top = Math.max(...ys);
    }
    this.at = [1e9, 1e9, 0]; this.city = city; this.land = (x, y) => terrain.ground(x, y); this.mesh = null; this.scene = scene;
  }
  update(x, y, up = 0, reach = 1) {
    if (!this.all.length || Math.hypot(x - this.at[0], y - this.at[1], up - this.at[2]) < STEP && reach === this.reach && this.floors === this.city.floors) return;
    this.at = [x, y, up]; this.reach = reach; this.floors = this.city.floors;
    // Leave enough bank for the whole next step, whichever way the camera turns.
    const above = up - this.land(x, y), R = range(this.city, REACH * Math.min(1, reach), above, STEP), list = [];
    for (const w of this.all) {
      if (x < w.left - R || x > w.right + R || y < w.bottom - R || y > w.top + R) continue;
      const r2 = R * R - (up - w.z) ** 2; if (r2 <= 0) continue;
      let from = -1;
      for (let i = 0; i < w.q.length; i++) {
        const a = w.q[i], near = (a[0] - x) ** 2 + (a[1] - y) ** 2 < r2;
        if (near && from < 0) from = Math.max(0, i - 1);
        if (from >= 0 && (!near || i === w.q.length - 1)) { if (i > from) list.push({ w, from, to: i }); from = -1; }
      }
    }
    if (this.mesh) { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; }
    if (!list.length) { this.slopes = null; return; }
    const next = new Map(), s = bankShape(list, this.land, this.at, this.slopes, next); this.slopes = next;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(s.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(s.nor, 4, true)); g.setAttribute('mat', new THREE.BufferAttribute(s.mat, 4)); g.setIndex(new THREE.BufferAttribute(s.idx, 1)); g.computeBoundingSphere();
    const m = this.mesh = new THREE.Mesh(g, this.city.mats.ground); m.position.set(x, 0, -y); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); this.scene.add(m);
  }
}
