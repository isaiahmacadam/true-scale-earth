// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The brick and glass blocks of 2009 where the old department store stood, with the tower at Abbott and Cordova and the footbridge to the
// parking garage. A tower is a building of its own that starts on the roof below it. Outlines, steps and heights from the federal laser
// scan of 2016. Colours, windows, shops and the look of the bridge are guesses. Shop names are invented. 3D made with: Claude Opus 5.6
import { Front, frame } from '../../../src/world/front.js';
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import data from './abbott-and-cordova.json' with { type: 'json' };

export const at = { x: 954, y: -221, radius: 74 };

const PALE = { c: '#b9b2a5', r: .8 }, STEEL = { c: '#8a4333', r: .7 }, PANE = { c: '#24303a', r: .06, m: .6 };
// closed on both sides with glass, four and a half metres above the street
function bridge(s) {
  const F = new Front(s), { o, z: [lo, hi] } = data.bridge, at = (z) => o.map(([x, y]) => [x, y, z]);
  F.flat(at(lo), PALE, false).flat(at(hi), { c: '#8f8d87', r: .95 });
  o.forEach((p, i) => { const f = frame(p, o[(i + 1) % o.length]), n = Math.round(f.l / 2.4); F.rect(f, 0, lo, f.l, lo + .7, 0, PALE).rect(f, 0, hi - .5, f.l, hi, 0, PALE).rect(f, 0, lo + .7, f.l, hi - .5, 0, PANE); for (let k = 0; k <= n; k++) F.rect(f, Math.max(0, f.l * k / n - .08), lo + .7, Math.min(f.l, f.l * k / n + .08), hi - .5, .03, STEEL); });
  F.done();
}

export const build = (s) => { bridge(s); return rows(s, data.buildings); };
