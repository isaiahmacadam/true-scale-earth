// Streets of hand-made buildings in two versions. A simple shape of every building is always there. The detailed ones are put
// together only when the camera comes near, one building on every frame (or all at once after a jump to another place), and given back when it is far away again. So another
// street costs memory and drawing time only for those who are in it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Site, surfaced } from './site.js';
import { U } from '../core/shared.js';

const NEAR = 150, FINE = 80, GONE = 60;                 // metres from the camera to a group: detailed, with its small parts, and how much further until it is given back

// parts: [{ at: [x, y, z], r, far(site), near(site), fine(site) }], one for each building; r is how far it reaches from its middle
export function later(s, parts, { size = 8, spread = 38 } = {}) {
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), groups = [];
  for (const p of parts) { let g = groups.findLast((q) => q.list.length < size && apart(q.at, p.at) < spread); if (!g) groups.push(g = { list: [], made: null, work: null }); g.list.push(p); g.at = [0, 1, 2].map((k) => g.list.reduce((n, q) => n + q.at[k], 0) / g.list.length); }
  const all = new THREE.Group(), shapes = groups.map((g) => { g.r = Math.max(...g.list.map((p) => apart(p.at, g.at) + p.r)); const one = new Site(s.terrain); for (const p of g.list) p.far(one); return one.kit.build(); });
  let end = 0; shapes.forEach((q, i) => { groups[i].from = end; groups[i].to = end += q.index.count; });
  const joined = mergeGeometries(shapes, false), index = joined.index.array.slice(); joined.computeBoundingSphere(); const mesh = surfaced(joined); all.add(mesh); s.extra.push(all);
  // the simple shape leaves out the groups that stand there in detail
  const refresh = () => { let n = 0; const to = mesh.geometry.index.array; for (const g of groups) if (!g.made) { to.set(index.subarray(g.from, g.to), n); n += g.to - g.from; } mesh.geometry.index.needsUpdate = true; mesh.geometry.setDrawRange(0, n); mesh.visible = n > 0; };
  function* build(g) {
    const near = new Site(s.terrain), fine = new Site(s.terrain); for (const p of g.list) { p.near(near); yield; p.fine(fine); yield; }
    const a = near.finish(); yield; const b = fine.finish(); yield; g.made = new THREE.Group().add(a, b); g.fine = b; g.work = null; all.add(g.made); refresh();
  }
  const drop = (g) => { all.remove(g.made); g.made.traverse((o) => o.geometry?.dispose()); g.made = g.fine = null; refresh(); };
  const was = new THREE.Vector3(1e6, 0, 0);
  const step = all.userData.settle = () => {
    const e = U.uEye.value, jump = was.distanceTo(e) > 60; was.copy(e); let next = null;
    for (const g of groups) { g.d = Math.max(0, Math.hypot(e.x - g.at[0], -e.z - g.at[1], e.y - g.at[2]) - g.r); if (g.made) { g.fine.visible = g.d < FINE; if (g.d > NEAR + GONE) drop(g); } else if (g.d < NEAR) { if (jump) { for (const _ of g.work || build(g)); g.fine.visible = g.d < FINE; } else if (!next || g.d < next.d) next = g; } else if (g.d > NEAR + GONE) g.work = null; }
    if (next) (next.work ||= build(next)).next();
  };
  s.moving.push(step);
  (s.later ||= []).push((site) => { for (const p of parts) { p.near(site); p.fine(site); } }); return groups;
}

// Small parts round one place that are put together when the camera comes within `reach` metres, one of `makes` on every frame (or all
// at once after a jump), and given back further away. What has to be there from the start, walls to run into and lamps, goes
// to `s` straight away with `solid`.
export function visited(s, [x, y], reach, makes, { solid = false } = {}) {
  if (solid) { const d = new Site(s.terrain); for (const make of makes) make(d); for (const k of ['walls', 'rails', 'roofs', 'floors', 'lamps']) s[k].push(...d[k]); }
  const all = new THREE.Group(), was = new THREE.Vector3(1e6, 0, 0); let work = null, made = null; s.extra.push(all);
  function* build() { const d = new Site(s.terrain); for (const make of makes) { make(d); yield; } all.add(made = d.finish()); work = null; }
  const step = all.userData.settle = () => {
    const e = U.uEye.value, jump = was.distanceTo(e) > 60, far = Math.hypot(e.x - x, -e.z - y); was.copy(e); all.visible = far < reach;
    if (all.visible && !made) { work ||= build(); if (jump) for (const _ of work); else work.next(); } else if (far > reach + 200) { if (made) { all.remove(made); made.traverse((o) => o.geometry?.dispose()); } made = work = null; }
  };
  s.moving.push(step); (s.later ||= []).push((site) => { for (const make of makes) make(site); }); return all;
}

// Everything in detail at once, for the checks.
export function whole(s) { for (const make of s.later || []) make(s); s.later = null; return s; }
