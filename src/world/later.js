// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Streets of hand-made buildings in two versions. A simple shape of every building is always there. The detailed ones are put
// together only when the camera comes near, a few milliseconds on every frame (or all at once after a jump to another place), and given back when it is far away again. So another
// street costs memory and drawing time only for those who are in it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Site, surfaced } from './site.js';
import { giveBack, Lent, pack } from './slim.js';
import { away, handOver, onPhone, pixel, simplest } from './small.js';
import { aside } from './afar.js';
import { U } from '../core/shared.js';
import { little } from '../core/bits.js';

const NEAR = 150, FINE = 80, GONE = 30;                 // metres from the camera to a group: detailed, with its small parts, and how much further until it is given back
const reach = () => U.uLevel.value ? 1 : .5;            // phones and Low start later: on a small screen the simple shape does as well at 75 metres

// gives back what a detailed version holds, the written signs of its shops, the places of its copies and its own places in the list of colours too
export const clear = (group) => group.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.userData.lent) giveBack(o.userData.lent); o.userData.gone = true; if (o.userData.map) { o.userData.map.dispose(); o.material.dispose(); } });

// a Site that only stands for a while: what is put into it needs no loading of its own, and its colours are only lent to it (see slim.js). `clear` gives them back
export const passing = (terrain, lent = new Lent()) => Object.assign(new Site(terrain), { passing: true, lent });

// parts: [{ at: [x, y, z], r, far(site), near(site), fine(site) }], one for each building; r is how far it reaches from its middle.
// phones: the part of the usual distance from which a phone puts the details together, 0 for never. Below 1 they cast no shadow there: see shadowOnly.
// from: metres from which on the simple shape stands in, more than NEAR for a building that rises above its neighbours
// alone: the simple shape stays an object of its own instead of joining its neighbourhood (see together): as one object that is drawn whole as soon as any of it is in view
export function later(s, parts, { size = 8, spread = 38, phones = 1, alone = false, from = NEAR } = {}) {
  const { terrain } = s;                               // the functions below live on: they must not hold on to the whole site with its walls and tiles
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), groups = [];
  for (const p of parts) { let g = groups.findLast((q) => q.list.length < size && apart(q.at, p.at) < spread); if (!g) groups.push(g = { list: [], made: null, work: null }); g.list.push(p); g.at = [0, 1, 2].map((k) => g.list.reduce((n, q) => n + q.at[k], 0) / g.list.length); }
  const all = new THREE.Group(), shapes = groups.map((g) => { g.r = Math.max(...g.list.map((p) => apart(p.at, g.at) + p.r)); const one = new Site(terrain); for (const p of g.list) p.far(one); return one.kit.build(); });
  let end = 0; shapes.forEach((q, i) => { groups[i].from = end; groups[i].to = end += q.index.count; });
  const joined = mergeGeometries(shapes, false); joined.computeBoundingSphere(); joined.userData.rods = shapes.flatMap((q, i) => q.userData.rods.map((r) => r.map((n) => n + groups[i].from))); const mesh = surfaced(joined, s.lent); all.add(mesh); s.extra.push(all);
  // the simple shape leaves out the groups that stand there in detail: their corners all lie in one point
  const simple = { mesh, own: mesh.geometry.index.array.slice(), start: 0, groups }; if (!alone) all.userData.simple = simple;
  const refresh = (g) => { const to = simple.mesh.geometry.index, { own, start } = simple; if (g.made) to.array.fill(to.array[start + g.from], start + g.from, start + g.to); else to.array.set(own.subarray(g.from, g.to), start + g.from); to.addUpdateRange(start + g.from, g.to - g.from); to.needsUpdate = true; if (simple.mesh === mesh) mesh.visible = groups.some((q) => !q.made); };
  function* build(g) {
    const near = passing(terrain), { lent } = near, fine = passing(terrain, lent); let a, b;      // they come and go together, so they share their colours
    try {
      for (const p of g.list) { p.near(near); yield; p.fine(fine); yield; } a = yield* near.finishing(); yield; b = yield* fine.finishing(); yield; g.made = new THREE.Group().add(a, b); g.fine = b; g.work = null; shade(g); all.add(g.made); refresh(g);
    } finally { if (!g.made) { for (const q of [a, b]) if (q) clear(q); giveBack(lent); } }      // nobody waited for it
  }
  // Phones draw no shadows of the small parts: the shadow of a moulding is finer than what a small screen shows, and every part would be drawn twice
  const shade = (g) => { const want = phones < 1 && onPhone() ? 0 : U.uLevel.value ? 2 : 1; if (g.casts === want) return; g.casts = want; [g.made.children[0], g.fine].forEach((half, i) => half.traverse((o) => { if (o.userData.casts ??= o.castShadow) o.castShadow = want > i; })); };
  const drop = (g) => { all.remove(g.made); clear(g.made); g.made = g.fine = g.casts = null; refresh(g); };
  const was = new THREE.Vector3(1e6, 0, 0);
  const step = all.userData.settle = () => {
    const e = U.uEye.value, jump = was.distanceTo(e) > 60; was.copy(e); const k = reach() * (phones < 1 && onPhone() ? phones : 1); let next = null;
    for (const g of groups) { g.d = Math.max(0, Math.hypot(e.x - g.at[0], -e.z - g.at[1], e.y - g.at[2]) - g.r); if (g.made) { g.fine.visible = g.d < FINE * k; shade(g); if (g.d > from * k + GONE) drop(g); } else if (g.d < from * k) { if (jump) { little(g.work || build(g), true); g.fine.visible = g.d < FINE * k; } else if (!next || g.d < next.d) next = g; } else if (g.work && g.d > from * k + GONE) { g.work.return(); g.work = null; } }
    if (next) little(next.work ||= build(next));
  };
  s.moving.push(step);
  s.afterwards(function* (site) { for (const p of parts) { p.near(site); yield; p.fine(site); yield; } }); return groups;
}

// Small parts round one place that are put together when the camera comes within `reach` metres, a few milliseconds on every frame (or all
// at once after a jump), and given back further away. What has to be there from the start, walls to run into and lamps, goes
// to `s` straight away with `solid`.
export function visited(s, [x, y], reach, makes, { solid = false } = {}) {
  const { terrain } = s;
  if (solid) { const d = passing(terrain); for (const make of makes) make(d); for (const k of ['walls', 'rails', 'roofs', 'floors', 'lamps']) s[k].push(...d[k]); giveBack(d.lent); }
  const all = new THREE.Group(), was = new THREE.Vector3(1e6, 0, 0); all.userData.makes = makes; let work = null, made = null, moving = []; s.extra.push(all);
  function* build() { const d = passing(terrain); try { for (const make of makes) { make(d); yield; } made = yield* d.finishing(); all.add(made); ({ moving } = d); work = null; } finally { if (!made) giveBack(d.lent); } }
  const step = all.userData.settle = (...now) => {
    const e = U.uEye.value, jump = was.distanceTo(e) > 60, far = Math.hypot(e.x - x, -e.z - y); was.copy(e); all.visible = far < reach;
    if (all.visible && !made) little(work ||= build(), jump); else if (far > reach + 200) { work?.return(); if (made) { all.remove(made); clear(made); } made = work = null; moving = []; }
    if (all.visible && made && now.length) for (const move of moving) move(...now);
  };
  // what was put together is out of date: it is made anew at once, so nobody sees a gap
  all.userData.renew = () => { work?.return(); const old = made; made = work = null; if (!old) return; all.remove(old); clear(old); little(work = build(), true); };
  s.moving.push(step); s.afterwards(function* (site) { for (const make of makes) { make(site); yield; } }); return all;
}

// The same for the many small things of one building, such as what stands in its shops: everything within 40 metres is loaded and drawn as one.
export function inside(s, [x, y], reach, make) {
  if (s.passing) return make(s); const g = (s.rooms ||= []).find((q) => q.reach === reach && Math.hypot(q.x - x, q.y - y) < 40); if (g) return void g.makes.push(make);
  const makes = [make]; s.rooms.push({ x, y, reach, makes }); visited(s, [x, y], reach, makes);
}

// Everything in detail at once, for the checks.
export function whole(s) { for (const make of s.later || []) make(s); s.later = null; return s; }

// The simple shapes of all streets of one neighbourhood as a single object, once they are all there: from afar the whole old town is
// then drawn in one go instead of one for each street, and a phone can only draw some hundred things in time. Streets further apart
// than TOWN get an object of their own: that keeps the places in 8 bytes, in steps of 2.5 cm at most, and leaves out what is behind you.
// Far away an even simpler shape stands in for it, see afar.js. With fewer than 65,536 corners a corner is counted in 2 bytes instead of 4, which is worth a few objects more (`most`).
const TOWN = 1600, NONE = new THREE.BufferGeometry();
export function together(models, most = Infinity) {
  const towns = []; for (const s of models.flatMap((m) => m.children.map((o) => o.userData.simple).filter(Boolean))) {
    s.mesh.updateMatrix(); s.mesh.geometry.computeBoundingBox(); const box = s.mesh.geometry.boundingBox.clone().applyMatrix4(s.mesh.matrix), size = new THREE.Vector3(), n = s.mesh.geometry.attributes.position.count;
    const t = towns.find((q) => { if (q.n + n > most) return false; box.clone().union(q.box).getSize(size); return Math.max(size.x, size.z) <= TOWN; }); if (t) { t.list.push(s); t.box.union(box); t.n += n; } else towns.push({ list: [s], box, n });
  }
  return towns.filter((t) => t.list.length > 1).map((t) => join(t.list));
}
function join(list) {
  const rods = []; let n = 0, k = 0; for (const { mesh: m, own } of list) { n += m.geometry.attributes.position.count; k += own.length; }
  const pos = new Float32Array(n * 3), look = new Uint16Array(n * 2), Num = n < 65536 ? Uint16Array : Uint32Array, index = new Num(k), whole = new Num(k), geo = new THREE.BufferGeometry(), all = new THREE.Mesh(geo, list[0].mesh.material), v = new THREE.Vector3(); n = k = 0;
  for (const s of list) {
    const { mesh: m } = s, p = m.geometry.attributes.position; m.updateMatrix(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrix).toArray(pos, (n + i) * 3);
    look.set(m.geometry.attributes.look.array, n * 2); s.own = Num.from(s.own, (i) => i + n); s.start = k; index.set(s.own, k); whole.set(s.own, k); for (const r of m.geometry.userData.rods) rods.push(r.map((i) => i + k)); for (const g of s.groups) if (g.made) index.fill(index[k + g.from], k + g.from, k + g.to);
    n += p.count; k += s.own.length; m.removeFromParent(); m.geometry.dispose(); m.geometry = NONE; s.mesh = all;      // the streets still know their old object, but nothing in it
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('look', new THREE.BufferAttribute(look, 2)); geo.setIndex(new THREE.BufferAttribute(whole, 1)); geo.userData.rods = rods; const { far } = aside(geo).userData, both = geo.index.array; both.set(index); pack(all, TOWN, false); geo.computeBoundingSphere(); handOver(geo).setIndex(new THREE.BufferAttribute(both, 1)); all.receiveShadow = true;
  if (far) all.onBeforeRender = (r, s, camera, g) => { const less = simplest(far, away(all, camera) * pixel(r, camera)); g.setDrawRange(less ? less.start : 0, less ? less.count : far.start); }; return all;
}
