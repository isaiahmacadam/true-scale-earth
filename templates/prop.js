// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Read first what went wrong before: docs/COMMON_FAULTS.md#things-that-stand-somewhere
// TEMPLATE: a notice board, for something that stands in many places. In src/world/props.js:
// 1. build it once inside propModels(), as below, and add its name with a drawing distance at the end of KINDS;
// 2. write its places into the tiles with that number (pipeline/06_nature_props.py);
// 3. if people can bump into it, add its half depth, half width and height to LOW in src/play/rider.js;
// 4. add its normal size to tools/classes.json.
import { Kit } from '../src/world/kit.js';

const wood = { c: '#6b4a30', r: .85 }, paper = { c: '#e4e0d4', r: .95 };

// Kit joins all parts into one shape. The game then draws every copy near you in a single call.
export function noticeBoard() {
  const k = new Kit(); for (const z of [-.6, .6]) k.box(.09, 1.9, .09, wood, 0, .95, z);       // width x, height, depth z, style, then the middle of the box
  return k.box(.06, .9, 1.2, wood, 0, 1.35, 0).box(.07, .7, 1, paper, 0, 1.35, 0).build();      // the origin is on the ground, +x faces the street
}
