// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import * as THREE from 'three';
import { createHash } from 'node:crypto';
import { Site } from '../src/world/site.js';
import { passing, clear } from '../src/world/later.js';
import { OFF, simplest, upTo } from '../src/world/small.js';
import { Shell, WALL, FRONT, GLASS, ROOM } from './building-rays.mjs';

// Use the packed corners and index ranges. Looking at the uncut Kit, or joining all the ranges,
// lets a nearby roof cover for one that has disappeared at a distance.
export function append(shell, group, dot, role) {
  group.updateMatrixWorld(true);
  const skip = new Set(), p = new THREE.Vector3(), m = new THREE.Matrix4();
  group.traverseVisible((o) => {
    const far = dot > OFF && o.userData.afar;
    if (far) {
      for (const part of far.meshes) skip.add(part);
      const at = (i) => [far.pos[i * 3], -far.pos[i * 3 + 2], far.pos[i * 3 + 1]];
      for (let k = 0; k < far.index.length; k += 3) shell.add(at(far.index[k]), at(far.index[k + 1]), at(far.index[k + 2]));
    }
    if (!o.isMesh || skip.has(o) || !o.geometry.attributes.position || o.geometry.isInstancedBufferGeometry) return;
    const g = o.geometry, a = g.attributes.position, ix = g.index, f = simplest(g.userData.far, dot);
    const start = f?.start || 0, count = f?.count ?? (g.userData.steps ? upTo(g.userData.steps, dot) : g.userData.far?.start ?? ix?.count ?? a.count);
    const kind = o.userData.roofing || o.material.transparent || g.attributes.kind ? GLASS : role ?? (o.material.side === THREE.FrontSide ? FRONT : WALL);
    const at = (i) => { p.fromBufferAttribute(a, ix ? ix.getX(i) : i).applyMatrix4(m); return [p.x, -p.z, p.y]; };
    for (let c = 0; c < (o.isInstancedMesh ? o.count : 1); c++) {
      if (o.isInstancedMesh) { o.getMatrixAt(c, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld);
      for (let i = start; i < start + count; i += 3) shell.add(at(i), at(i + 1), at(i + 2), kind);
    }
  });
}

// Build the same floors, furniture and panes as Inside, without baking the lights.
async function rooms(root, file) {
  const r = await (await import(new URL('rooms/' + file + '.js', root))).build(), group = new THREE.Group();
  for (const a of r.k) a.F.done(); r.G.done();
  for (const a of r.k) if (a.kit.parts.length) group.add(new THREE.Mesh(a.kit.build()));
  if (r.glass.parts.length) { const m = new THREE.Mesh(r.glass.build()); m.userData.roofing = true; group.add(m); }
  for (const { kit, place } of r.kinds.values()) {
    const m = new THREE.InstancedMesh(kit.build(), undefined, place.length);
    place.forEach(({ m: at }, i) => m.setMatrixAt(i, at)); group.add(m);
  }
  return group;
}

export async function model(survey, name, { root, terrain, specs, openings }) {
  const s = new Site(terrain), source = await import(new URL('models/' + name + '.js', root));
  source.build(s); s.afar = true;
  const simple = s.finish(), fine = passing(terrain);
  for (const make of s.later || []) make(fine);
  const detail = fine.finish(), room = specs.buildings?.find((r) => (r.model || r.file) === name);
  const inside = room && await rooms(root, room.file), door = room && simple.getObjectByName('shut ' + room.file);
  if (room && !door) throw Error('Missing shutter for ' + room.file);
  const seen = new Map();
  function look(mesh, level, removed) {
    // Whole models often use exactly the same triangle ranges for several distances. Reuse
    // their projections only when every packed coordinate, face and material role matches.
    const hash = createHash('sha256').update(Buffer.from(mesh.t.buffer, 0, mesh.end * 8));
    if (removed) hash.update(Buffer.from(removed.t.buffer, 0, removed.end * 8));
    const key = (removed ? 'in/' : 'out/') + mesh.end + '/' + hash.digest('hex'), copy = seen.get(key);
    if (copy) {
      survey.samples += copy.samples;
      for (const [where, spot] of copy.spots) survey.spots.set(where.replace('/' + copy.level + '/', '/' + level + '/'), { ...spot, level });
      return;
    }
    const start = survey.samples;
    survey.hand(mesh, name, level);
    if (removed) survey.replaced(removed, mesh, name, level);
    seen.set(key, { level, samples: survey.samples - start, spots: [...survey.spots].filter(([, spot]) => spot.level === level) });
  }
  for (const [level, dot] of [['near', 0], ['street', .085], ['middle', .65], ['far', .81], ['distant', 2.01]]) {
    const close = dot < .2;
    for (const o of s.extra) if (o.userData.settle) o.visible = !close;
    const shell = new Shell();
    if (door) door.visible = false;
    append(shell, simple, dot);
    if (close) append(shell, detail, dot);
    for (const q of openings[name] || []) shell.opening(q);
    const end = shell.end, removed = new Shell();
    if (door) { door.visible = true; append(removed, door, dot); shell.append(removed); }
    look(shell, level);
    if (inside) {
      shell.end = end; append(shell, inside, 0, ROOM);
      for (const q of openings[room.file + '/inside'] || []) shell.opening(q);
      look(shell, level + '/inside', removed);
    }
  }
  clear(simple); clear(detail); if (inside) clear(inside);
}
