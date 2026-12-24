// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Hastings Street from Columbia to Main: tall old hotels between low shops, the tan block at Main Street with its deep cornice, and the
// lot where a hotel came down in 2024, now a place for the neighbourhood behind a fence.
// Outlines from OpenStreetMap, heights from the federal laser scan of 2016. How the shops are closed follows the City's count of spring 2026,
// what lies on the sidewalk the research in docs/OLD-STREETS.md. Colours and windows are guesses that fit age and written sources, and so
// is the order of things on the lot. Shop and hotel names are invented. The descriptions are in the .json beside this file.
// 3D made with: Claude Opus 5.6
import { EXTRA, WAYS, rows } from '../../../src/world/oldfront.js';
import '../../../src/world/market.js';
import { tag } from '../../../src/world/worn.js';
import { Front, frame, rnd } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import data from './hastings-street-main.json' with { type: 'json' };

export const at = { x: 1450, y: -360, radius: 110 };

// The lot, from the west wall to the east wall: a blue hoarding, then a wire fence with an open gate, containers and planting boxes behind.
const A = [1457.2, -346.6], B = [1487.6, -347.3], f = frame(A, B), blue = { c: '#3b6f9c', r: .8 }, post = { c: '#8b9092', r: .5, m: .4 }, wire = { c: '#9aa0a2', r: .5, m: .4 }, wood = { c: '#8a6d4b', r: .95 }, leaf = [{ c: '#4c6a38', r: 1 }, { c: '#6d8344', r: 1 }], BOX = [{ c: '#a8482f', r: .75, m: .1 }, { c: '#2f6f78', r: .75, m: .1 }], TOILET = { c: '#3d7fa6', r: .6 }, white = { c: '#d9dcda', r: .6 };
function lot(s) {
  const F = new Front(s), z = (u, d) => { const [x, y] = f(u, 0, d); return s.height([x, y]); }, L = f.l, gate = [20.5, 23.5];
  for (let u = 0; u < 12.1; u += 1.22) { const g = z(u + .6, 0); F.block(f, u, g - .3, Math.min(12.2, u + 1.2), g + 2.42, -.06, 0, { ...blue, c: rnd(Math.round(u * 9)) < .25 ? '#4a7ba5' : blue.c }, { back: true, ends: true }); }
  // what lies along the fence, clear of the gate
  WAYS.length = 0; WAYS.push(f(21, 0, 0), f(23, 0, 0)); EXTRA.left(F, s, { o: [A, B], e: ['f', 'r'], walk: [5.5, .8] }, 977);
  // tags on the hoarding, and two that somebody has painted over
  for (const [u, w, h, c] of [[.5, 1.5, .8, '#17181a'], [3.1, 2, 1.2, '#d8dcdc'], [6.4, 1.2, .7, '#7a2130'], [8.9, 2.4, 1.1, '#17181a']]) tag(F, f, u, z(u, 0) + .8, w, h, .03, { c, r: .7 }, Math.round(u * 10)); for (const [u, w] of [[5.2, 1], [7.7, 1.1]]) F.rect(f, u, z(u, 0) + .6, u + w, z(u, 0) + 1.7, .02, { ...blue, c: '#66757c' });
  for (let u = 12.4; u < L; u += 2.4) { const e = Math.min(L, u + 2.4), g = z(u, 0); s.rod(f(u, g - .2, -.05), f(u, g + 2, -.05), .03, post, 6); if (u + .1 > gate[0] - 2.4 && u < gate[1] - .1) { if (u > gate[0] - .2) continue; } for (const h of [.08, 1.96]) s.rod(f(u, g + h, -.05), f(e, g + h, -.05), .02, post, 5); for (let k = 0; k < 12; k++) for (const t of [0, 1]) s.rod(f(u + (e - u) * k / 12, g + (t ? .08 : 1.96), -.05), f(Math.min(e, u + (e - u) * (k + 4) / 12), g + (t ? 1.96 : .08), -.05), .004, wire, 3); }
  // two containers with ribs, their doors to the street
  [[15, -13, 0], [18.2, -13.2, 1]].forEach(([u, d, k]) => { const g = z(u, d) - .02, w = 2.44, l = 6.06, h = 2.59; F.block(f, u, g, u + w, g + h, d - l, d, BOX[k], { back: true }); for (let i = 0; i < 20; i++) { const y = d - l + .2 + i * .29; F.block((a, b, c) => f(u + w + c, b, a), y, g + .15, y + .12, g + h - .15, 0, .035, BOX[k], { ends: true }); F.block((a, b, c) => f(u - c, b, -a), -y - .12, g + .15, -y, g + h - .15, 0, .035, BOX[k], { ends: true }); } for (const x of [.5, .95, 1.45, 1.9]) F.block(f, u + x, g + .1, u + x + .035, g + h - .1, d, d + .05, post); });
  for (let k = 0; k < 2; k++) { const u = 26.4 + k * 1.35, d = -9, g = z(u, d); F.block(f, u, g, u + 1.1, g + 2.1, d - 1.1, d, TOILET, { back: true }); F.rect(f, u + .16, g + .1, u + .94, g + 1.95, d + .06, white); F.block(f, u - .04, g + 2.1, u + 1.14, g + 2.28, d - 1.14, d + .04, white, { back: true }); }
  for (let k = 0; k < 5; k++) { const u = 13.5 + k * 2.6 + (k > 2 ? 2 : 0), d = -3.2 - (k % 2) * 2.4, g = z(u, d); F.block(f, u, g - .1, u + 1.9, g + .55, d - .9, d, wood, { back: true }); for (let j = 0; j < 9; j++) { const x = u + .12 + (j % 5) * .36, h = .2 + rnd(k, j) * .45, y = d - .22 - (j > 4) * .42; F.block(f, x, g + .5, x + .24, g + .55 + h, y - .22, y, leaf[j % 2], { back: true }); } }
  F.done();
}
export const build = (s) => { s.solid([f(0, 0, -.03), f(20, 0, -.03)].map(([x, y]) => [x, y]), s.height(A) + 2, false); visited(s, [1472, -340], 150, [lot]); return rows(s, data.buildings); };
