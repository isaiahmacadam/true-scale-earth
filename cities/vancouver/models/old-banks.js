// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The old banks and offices round Granville and West Hastings Street, each in a file of its own beside this one, where its sources (laser
// scan, OpenStreetMap, heritage records, photos) are listed. From far away all of them together are one simple shape; whoever comes near
// gets the one in detail.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as pender from './pender-bank.js';
import * as temple from './temple-bank.js';
import * as block from './terra-cotta-block.js';

export const at = { x: 480, y: 6, radius: 90 };
export function build(s) { const list = [temple, pender, block]; for (const c of list) c.base(s); later(s, list.map((c) => c.part), { size: 1 }); }
