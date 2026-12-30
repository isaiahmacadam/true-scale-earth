// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { BOATS } from '../src/world/boats.js';
import { PLAIN } from '../src/world/fleet.js';
import { without } from '../src/world/small.js';
import { KINDS, littleFerry } from '../src/world/little-ferries.js';
import { SHIPS, ship } from '../src/world/ships.js';
import { rowboat, raft } from '../src/world/shoreside.js';
import { plain } from '../src/world/motorboat.js';
import { boat } from '../cities/vancouver/models/seabus.js';
import { build as port } from '../cities/vancouver/models/port.js';
import { build as cruise } from '../cities/vancouver/models/cruise-ship.js';
import { Site, FACING_RANK } from '../src/world/site.js';

export function* boats() {
  // .42 to 1.5 times 110 m, plus the 15 m between fleet updates.
  // Include all the low and cut-down hulls, even those only drawn beyond 600 m.
  for (const [make] of BOATS) {
    yield [make.name, make(false), { to: 180 }];
    yield [make.name + ' simple', make(true), { from: 31 }];
  }
  for (const i of PLAIN) for (const size of [.7, 1.6]) {
    const [make] = BOATS[i];
    yield [make.name + ' distant ' + size, without(make(true), size), { from: 237 }];
  }
  for (const kind in KINDS) {
    yield [kind, littleFerry(kind, false), { to: 110 }];
    yield [kind + ' simple', littleFerry(kind, true), { from: 110 }];
  }
  for (const kind in SHIPS) for (const low of [false, true]) yield [kind + (low ? ' simple' : ''), ship(kind, low)];
  yield ['SeaBus', boat()];
  yield ['rowboat', rowboat()];
  yield ['raft', raft()];
  yield ['motorboat simple', plain(), { from: 120 }];
  const quay = new Site({ ground: () => 0 });
  port(quay);
  yield ['container ship', quay.kit.build(), { both: true, facing: FACING_RANK }];
  const s = new Site({});
  cruise(s);
  yield ['cruise ship', s.kit.build(), { both: true, facing: FACING_RANK }];
}
