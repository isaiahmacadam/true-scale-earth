// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// node tools/check-vehicle-depth.mjs [--survey] [--others]
// Newline-delimited JSON. Only the boat test is a gate. The other fleets are a survey.
import * as THREE from 'three';
import { boats } from './boat-depth.mjs';
import { vehicleDepth } from './vehicle-depth.mjs';
import { carModels, carBlock, CAR_KINDS, taxiSign, poles } from '../src/world/cars.js';
import { car } from '../src/world/railcar.js';
import { Site } from '../src/world/site.js';
import { build as yard } from '../cities/vancouver/models/rail-yard.js';
import { build as port } from '../cities/vancouver/models/port.js';
import { floatplane } from '../src/world/craft.js';
import { helicopter } from '../src/world/helicopter.js';

const any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : any(), apply: () => any(), set: () => true });
globalThis.document ??= { createElement: () => ({ getContext: any, width: 0, height: 0 }) };
const { Seaplane } = await import('../src/play/seaplane.js');
const { Helicopter } = await import('../src/play/helicopter.js');
const { Motorboat } = await import('../src/play/motorboat.js');

function* fleet() {
  if (!process.argv.includes('--others')) yield* boats();
  for (const Kind of [Motorboat, Seaplane, Helicopter]) {
    if (Kind === Motorboat && process.argv.includes('--others')) continue;
    const craft = new Kind(new THREE.Scene());
    craft.detail(true, true);
    for (const seat of [false, true]) {
      craft.view(seat);
      yield [Kind.name + (seat ? ' seat' : ' outside'), craft.g, { to: craft.simple }];
    }
  }
  yield ['floatplane', floatplane()];
  yield ['helicopter distant', helicopter()];
  for (const [i, list] of carModels().entries()) for (const [k, g] of list.entries()) yield [CAR_KINDS[i] + ' ' + k, g, k ? { from: 23, to: 330 } : { to: 54 }];
  yield ['distant traffic', carBlock(34, 1).geo];
  yield ['taxi sign', taxiSign()];
  yield ['trolley poles', poles()];
  for (const front of [1, 0, -1]) yield ['rail car ' + front, car({ front })];
  for (const build of [yard, port]) {
    const s = new Site({ level: () => 0, ground: () => 0 });
    build(s);
    for (const [i, m] of s.extra.entries()) if (m.isInstancedMesh) yield [(build === yard ? 'rail yard ' : 'port ') + i, m.geometry];
  }
}
const survey = process.argv.includes('--survey');
for (const [name, model, options] of fleet()) {
  const { triangles, thin, hits, reverse, exact } = vehicleDepth(model, { ...options, survey });
  const d24 = Object.groupBy(hits, h => h.distance);
  console.log(JSON.stringify({ name, triangles, thin, reverse, exact, d24: Object.fromEntries(Object.entries(d24).map(([d, list]) => [d, list.length])) }));
}
