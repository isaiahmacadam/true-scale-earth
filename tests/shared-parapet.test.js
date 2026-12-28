// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// From the lower roof one should see the inside of its parapet. Without it
// the two exterior faces are a few mm apart, sometimes in different models.
// Stand at the overlap and look back towards the eye. The roof must have
// its own inner face before it can meet the neighbouring building.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Site } from '../src/world/site.js';
import { rows } from '../src/world/oldfront.js';
import '../src/world/market.js';
import '../src/world/worn.js';

// Building on the viewer's side, a point in the overlap and the way to the eye.
const views = [
  ['hastings-street-columbia', '17687fbb', 1247.246, -309.6969, 15.1895, 0.60047, 0.78373, 0.15875],
  ['hastings-street-main', '4482a82f', 1388.024, -339.1797, 16.905, 0.60492, 0.7803, 0.15875],
  ['cordova-street-columbia', '71a376fd', 1389.5826, -270.5074, 16.9194, 0.59258, 0.43711, 0.67659],
  ['pender-street-abbott', '28c6bf2b', 961.8669, -345.841, 30.384, 0.77803, 0.60783, 0.15875],
  ['pender-street-east', 'eda1ec09', 1414.9144, -446.592, 12.3401, -0.59128, -0.43887, 0.67659],
  ['cambie-and-cordova', '2997de31', 831.0482, -111.607, 18.6837, -0.97429, -0.15986, 0.15875],
  ['hastings-street-columbia', '17687fbb', 1246.6739, -333.1714, 15.5323, 0.56476, -0.69041, 0.45209],
  ['main-street-keefer', '29274853', 1508.6962, -496.5322, 23.1953, 0.78002, -0.60528, 0.15875],
  ['keefer-street-gore', '2a355af4', 1689.9691, -542.2528, 22.9768, 0.60256, 0.78212, 0.15875],
  ['hastings-street-gore', '5cae6cf6', 1640.0977, -408.3195, 24.6133, -0.56024, 0.69408, 0.45209],
];
const land = { ground: () => 0, map: () => 0, z: () => 0, level: () => 0 };

test('the inner wall closes the gap between a shared parapet cap and the lower roof', () => {
  const missing = [];
  for (const [name, id, x, y, z, dx, dy, dz] of views) {
    const file = new URL(`../cities/vancouver/models/${name}.json`, import.meta.url);
    const b = JSON.parse(readFileSync(file)).buildings.find(o => o.i === id);
    const [{ list: [house] }] = rows(new Site(land), [b]);
    const ray = new THREE.Raycaster(new THREE.Vector3(x, z, -y), new THREE.Vector3(dx, dz, -dy).normalize(), .05, 1);
    for (const shape of ['near', 'far']) {
      const s = new Site(land);
      house[shape](s);
      const mesh = new THREE.Mesh(s.kit.build(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      const hits = ray.intersectObject(mesh);
      if (!hits.some(h => Math.abs(h.face.normal.y) < .01 && h.face.normal.dot(ray.ray.direction) > .4)) missing.push([name, id, shape, x, y, z]);
    }
  }
  assert.deepEqual(missing, []);
});

test('a parapet lining ends at both adjoining walls of a sharp corner', () => {
  const b = { o: [[0, 0], [8, 0], [4, 4]], z: [0, 0, 5], e: ['q', 'q', 'q'], l: { c: '#846452', par: .9 } };
  const s = new Site(land);
  rows(new Site(land), [b])[0].list[0].near(s);
  const mesh = new THREE.Mesh(s.kit.build(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  // Cross the long wall perpendicular to it, halfway up the parapet.
  const lined = x => new THREE.Raycaster(new THREE.Vector3(x, 5.4, 0), new THREE.Vector3(0, 0, -1), .34, .36)
    .intersectObject(mesh).some(h => h.face.normal.z < -.99);
  assert.deepEqual([.3, .4, 7.6, 7.7].map(lined), [false, true, true, false]);
});
