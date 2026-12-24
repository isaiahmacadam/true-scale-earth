// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The eight-storey hotel in Carrall Street south of Hastings, 1913: plum brown front with cream bands and lintels, light side walls that stand high above
// the neighbours, and a painted wall on the roof that says what the house is. Its old cornice is gone. Front and sides compared with photos of 2007
// and 2010, sizes from the federal laser scan of 2016. No name is shown. 3D made with: Claude Opus 5.6
import { rows, letters, textWidth, st } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import { Front, frame } from '../../../src/world/front.js';
import data from './carrall-street-hotel.json' with { type: 'json' };

export const at = { x: 1230, y: -420, radius: 16 };

export function build(s) {
  rows(s, data.buildings); const F = new Front(s), wall = st('#cdb78d', { r: .92 }), ink = st('#5a2a2a', { r: .9 }), O = data.buildings[0].o;
  const f = frame(O[4], O[5]); F.block(f, 0, 34.6, 10.4, 36.9, -.4, 0, wall, { back: true, under: false }); letters(F, f, 'HOTEL', 5.2 - textWidth('HOTEL', 1.5) / 2, 35, 1.5, .03, ink, 1.7);
  const g = frame(O[2], O[3]), u = g.l - 7; letters(F, g, 'HOTEL', u, 33.35, 1.1, .03, st('#ded6c4', { r: .9 }), 1.6); F.done();
}
