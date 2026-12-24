// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The two lions at the park end of Lions Gate Bridge, by Charles Marega (1871 to 1939), cast in concrete and unveiled in January
// 1939. Their copyright has ended in Canada: the artist died before 1972. Size and place: federal laser scan 2018. Shape: photos on
// Wikimedia Commons (Gordon 2012, Steve Voght 2008, Bobanny 2007). Guessed: the back half, which no photo shows.
// 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';

const { abs, hypot, max } = Math;
const style = { c: '#a19d90', r: .95 }, tint = aged('#8f897a', '#747663', '#2b2a25', .95);

// Seen from the front the lion is a stack of sheets with sharp edges, laid over a body like a bell: the mane round the face, a shawl, a shield
// for the chest. Outlines measured in the photo of 2012, one side of the middle, in metres [across, up].
const RIM = [[2.45, .49], [2.1, .565], [1.8, .61], [1.4, .665], [1.1, .665], [.6, .60], [0, .56]], wide = (z) => { if (z >= 2.45) return .49 * Math.sqrt(max(.001, 1 - ((z - 2.45) / .24) ** 2)); for (let i = 1; i < RIM.length; i++) if (z >= RIM[i][0]) { const [a, r] = RIM[i], [b, q] = RIM[i - 1]; return r + (q - r) * (z - a) / (b - a); } return .56; };
const bell = (x, y, z) => { const c = z > 1.4 ? -.14 + (z - 1.4) * .03 : -.14; return (hypot(x, (y - c) / (y > c ? 1 : 1.15)) - wide(z)) * .88; }, FAR = 1.3;
const COLLAR = [[0, 1.26], [0, 1.41], [.12, 1.47], [.22, 1.65], [.27, 1.92], [.31, 2.2], [.34, 2.5], [FAR, 2.5], [FAR, 1.95], [.45, 1.9], [.28, 1.5], [.1, 1.24]];
const MANE = [[.29, 2.52], [.38, 2.27], [.445, 1.98], [.35, 1.70], [.21, 1.48], [.07, 1.33], [.09, 1.255], [.22, 1.285], [.39, 1.43], [.52, 1.63], [.60, 1.79], [FAR, 1.77], [FAR, 2.62], [.4, 2.62]];
const SHAWL = [[.015, 1.34], [.015, .87], [.04, .80], [.165, .83], [.185, .97], [.27, 1.11], [.42, 1.21], [.58, 1.31], [.70, 1.36], [FAR, 1.36], [FAR, 1.95], [.5, 2]];
const SHIELD = [[0, 1.4], [0, 0], [.24, 0], [.285, .35], [.30, .62], [.35, .88], [.47, 1.03], [.66, 1.10], [FAR, 1.10], [FAR, 1.5]], SHEATH = [[0, 1.2], [0, 0], [.33, 0], [.36, .5], [.42, .74], [.54, .88], [FAR, .93], [FAR, 1.2]];

// the bridge runs the way (UX, UY); the lions sit s = 4.6 m along it, 8.55 m to either side, and look back at the park
const X0 = -1513.1, Y0 = 3027.9, UX = .5167363, UY = .8561446;
export const at = { x: X0 + UX * 3, y: Y0 + UY * 3, radius: 14 };

export function build(s) {
  const look = Math.atan2(-UY, -UX), one = lion(), deck = ([x, y]) => s.terrain.deck(x, y) ?? s.terrain.ground(x, y) + .15, z = deck([X0 + UX * 6, Y0 + UY * 6]);
  statues(s, [at.x, at.y], [1, -1].map((e) => ({ ...one, at: [X0 + UX * 2.95 - UY * e * 8.55, Y0 + UY * 2.95 + UX * e * 8.55, z + 1.05], a: look })), { reach: 300, fine: 38 });
}

export function lion() {
  const s = new Sculpt({ k: .05, cell: .05 }), B = { both: true };
  // body, haunches with their feet, forelegs lying on the block
  s.limb([[0, -.35, .92, .58], [0, -1.3, .72, .52], [0, -1.95, .60, .48]], { k: .15 }).limb([[0, -.45, .46, .50], [0, -1.9, .42, .44]], { k: .1 }).ball([.40, -1.72, .50], [.34, .62, .52], { ...B, k: .1 }).limb([[.60, -1.9, .13, .14], [.64, -1.0, .13, .13]], B);
  s.limb([[.50, -.25, .75, .24], [.56, -.1, .40, .25], [.585, .52, .36, .20]], { ...B, k: .08 }).ball([.585, .40, .50], [.19, .20, .20], { ...B, k: .08 });
  s.part(bell, [-.75, -.95, .02], [.75, .6, 2.66], { k: .03 }); const lo = [-.9, -1, 0], hi = [.9, .75, 2.75];
  s.sheet(bell, SHEATH, .028, lo, hi).sheet(bell, SHIELD, .06, lo, hi).sheet(bell, SHAWL, .095, lo, hi).sheet(bell, COLLAR, .075, lo, hi).sheet(bell, MANE, .135, lo, hi);
  s.press([[0, .60, 1.30], [0, .58, .7], [0, .52, .05]], .06, .035);
  // paws with four toes each, and long claws over the edge of the block
  s.ball([.60, .70, .27], [.25, .26, .19], { ...B, k: .05 }); for (const [i, u] of [-.185, -.065, .06, .18].entries()) { const f = .06 - abs(i - 1.5) * .035; s.limb([[.60 + u * .85, .78, .34, .076], [.60 + u, .93 + f, .25, .076], [.60 + u * 1.04, 1.0 + f, .13, .056]], { ...B, k: .015 }).limb([[.60 + u * 1.04, 1.03 + f, .15, .052], [.60 + u * 1.05, 1.07 + f, .02, .04]], { ...B, k: .008 }); }
  // the hollow round the throat, so that the chin stands free
  s.ball([0, .56, 1.80], [.27, .30, .36], { cut: true, k: .03 });
  return { parts: [s, head()], style, tint };
}

// the head by itself, with a finer skin: skull, cheeks, muzzle, nose, chin
function head() {
  const s = new Sculpt({ k: .05, cell: .0205 }), B = { both: true }, y = .38; s.ball([0, .14, 2.26], [.36, .46, .37], { k: .04 }).ball([.19, y + .06, 2.09], [.17, .20, .17], B); s.ball([.115, y + .24, 2.105], [.15, .13, .105], { ...B, k: .04 }).limb([[0, y + .02, 2.50, .10], [0, y + .17, 2.38, .10], [0, y + .33, 2.24, .078]], { k: .05, flat: [[0, .5, 1], .7] });
  s.limb([[-.075, y + .33, 2.235, .042], [0, y + .365, 2.225, .045], [.075, y + .33, 2.235, .042]], { k: .03 }).limb([[0, y + .36, 2.21, .04], [0, y + .355, 2.15, .02]], { k: .03 }).ball([.05, y + .425, 2.20], [.024, .03, .016], { ...B, cut: true, k: .01 }); s.press([[0, y + .40, 2.18], [0, y + .40, 2.07], [.09, y + .37, 2.015], [.20, y + .27, 1.99], [.29, y + .12, 2.04]], .035, .03, B);
  s.limb([[0, y + .16, 2.03, .165], [0, y + .17, 1.86, .175]], { k: .02, square: true, flat: [[0, .15, 1], .62] }).ball([0, y + .36, 1.93], [.12, .035, .07], { cut: true, k: .03 });
  // the brow is one soft ridge from the nose out and up; long wide eyes with heavy lids lie below it
  s.limb([[.04, y + .20, 2.36, .06], [.16, y + .15, 2.435, .075], [.30, y + .02, 2.44, .07]], { ...B, k: .09 }).ball([.19, y + .24, 2.315], [.115, .11, .068], { ...B, cut: true, k: .04, turn: [-.3, 0, -.16] }).ball([.185, y + .10, 2.31], [.10, .115, .078], { ...B, k: .012 });
  s.press([[.085, y + .20, 2.275], [.13, y + .21, 2.345], [.20, y + .19, 2.372], [.29, y + .10, 2.355]], .026, .022, B).press([[.085, y + .20, 2.275], [.15, y + .205, 2.245], [.22, y + .18, 2.255], [.29, y + .10, 2.35]], .024, .012, B);
  for (let i = 0; i < 3; i++) s.press([[.09, y + .39 - i * .01, 2.15 - i * .036], [.17, y + .35, 2.155 - i * .043], [.25, y + .24, 2.175 - i * .05]], .022, .012, B);
  // two steps over the forehead from ear to ear, and the ears behind them
  const arch = (R, z, w, yy, t, far = 2.1) => s.limb(Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - .5) * far; return [Math.sin(a) * R, yy - abs(a) * .07, z + Math.cos(a) * R * .92, w]; }), { flat: [[0, 1, 0], t], square: true, k: .012 });
  arch(.40, 2.20, .07, .30, 1.1, 1.35); arch(.44, 2.175, .07, .16, 2.0, 2.3); s.limb([[.40, .06, 2.42, .10], [.52, .04, 2.56, .055]], { ...B, k: .02, flat: [[-.3, 1, 0], .6] }).ball([.475, .11, 2.50], [.04, .05, .07], { ...B, turn: [0, 0, .6], cut: true, k: .015 });
  return s;
}
