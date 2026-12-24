// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The historic churches of the inner city, each in a file of its own beside this one, where its sources (laser scan, OpenStreetMap, heritage register, photos) are listed.
// From far away all of them together are one simple shape; whoever comes near gets the one in detail.
// 3D made with: Claude Opus 5.6
import { later } from '../../../src/world/later.js';
import * as christ from './christ-church.js';
import * as wesley from './st-andrews-wesley.js';
import * as rosary from './holy-rosary.js';

export const at = { x: 469, y: -297, radius: 40 }, overQuay = true;      // their steps and terraces lie on the mapped ground, which stays whole below them
export function build(s) { const list = [rosary, christ, wesley]; for (const c of list) c.base(s); later(s, list.map((c) => c.part), { size: 1 }); }
