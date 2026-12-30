// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the lifeguards bring to the beaches in summer: a chair, a rowboat and two flags, and the swimming rafts
// with their slides. And the low granite wall between path and sand that stands there all year.
// Source: own design. Places, days and what is a guess: cities/<city>/beaches.json
// 3D made with: Claude Opus 5.6, GPT Astra 6.3
import { Kit, kitMaterial } from './kit.js';

const white = { c: '#e6e6e0', r: .6 }, blue = { c: '#2f7fb8', r: .45 }, planks = { c: '#8d8272', r: .9 }, dark = { c: '#3c3f40', r: .8 }, red = { c: '#c0281f', r: .6 }, yellow = { c: '#e9c12c', r: .6 }, steel = { c: '#b9bec0', r: .4, m: .5 };

// 13 by 6 m, origin on the still water in the middle, +x along the long side. The slide runs down over the short side at +x
export function raft() {
  const k = new Kit(); k.box(12.7, .95, 5.7, dark, 0, -.175, 0); for (let i = 0; i < 20; i++) k.box(.6, .07, 6, planks, -6.18 + i * .65, .36, 0); for (const z of [-3, 3]) k.box(13, .16, .1, planks, 0, .3, z);
  const top = 3.1, x0 = -.6; for (const z of [-.75, .75]) { k.rod([-2.9, .4, z * 2.1], [x0, 5, z * .3], .065, white).rod([1.7, .4, z * 2.1], [x0, 5, z * .3], .065, white).rod([-1.9, top + .9, z], [.4, top + .9, z], .03, blue, 6); for (const x of [-1.9, .4]) k.rod([x, top, z], [x, top + .9, z], .03, blue, 6); }
  k.box(2.4, .08, 1.5, blue, -.75, top, 0); for (const z of [-.35, .35]) k.rod([-3.1, .4, z], [-1.85, top + .7, z], .035, steel, 6); for (let i = 1; i < 10; i++) { const t = i / 10; k.rod([-3.1 + t * 1.05, .4 + t * (top - .4), -.35], [-3.1 + t * 1.05, .4 + t * (top - .4), .35], .022, steel, 5); }
  const chute = Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = .4 + t * 6.7, y = top + .04 - (top - .95) * (t * t * (3 - 2 * t)) * 1.02 - .1 * t; return [[x, y + .28, -.42], [x, y, -.34], [x, y, .34], [x, y + .28, .42], [x, y + .22, .46], [x, y - .06, .38], [x, y - .06, -.38], [x, y + .22, -.46]]; });
  k.loft(chute, blue, { closed: true }); for (const x of [3.2, 5.2]) for (const z of [-.3, .3]) k.rod([x, .4, z * 2], [x, x < 4 ? 1.75 : 1.02, z], .04, white, 6);
  for (const z of [-.25, .25]) k.tube([[-6.5, -.7, z], [-6.55, .4, z], [-6.5, 1.1, z], [-6.05, 1.1, z], [-6, .4, z]], .025, steel, 10, 6); return k.build();
}
// looks along +x, over the water
export function chair() {
  const k = new Kit(); for (const z of [-.55, .55]) { k.rod([.62, 0, z * 1.25], [.32, 1.95, z * .85], .045, white, 6).rod([-.75, 0, z * 1.25], [-.35, 2.75, z * .85], .045, white, 6).box(.8, .05, .08, white, -.02, 2.2, z * .88).box(.05, .28, .05, white, .3, 2.06, z * .88); for (const y of [.55, 1.15]) k.rod([.62 - y * .15, y, z * (1.25 - y * .2)], [-.75 + y * .145, y, z * (1.25 - y * .2)], .025, white, 5); }
  for (let i = 0; i < 5; i++) k.box(.13, .03, .92, white, .27 - i * .14, 1.88, 0); for (let i = 0; i < 4; i++) k.box(.03, .12, .92, white, -.33 - i * .015, 2.05 + i * .16, 0); for (let i = 1; i < 6; i++) k.rod([.62 - i * .047, i * .31, -.62], [.62 - i * .047, i * .31, .62], .022, white, 5); k.box(.3, .03, .9, white, .5, 1.42, 0);
  return k.cyl(.09, .09, .75, 8, red, -.5, 1.25, .62).build();
}
// pulled up on the sand, the bow to the water at +x
export function rowboat() {
  const k = new Kit(), rib = (t, s = 1, low = 0) => { const x = (t - .5) * 4.3, w = .68 * Math.sin(Math.PI * Math.min(1, .3 + (1 - t) * .72)) * (1 - t ** 6 * .9) * s, y = .10 + t ** 3 * .16 + low, h = .56 + t * t * .16; return [[x, h, -w], [x - .02, y + .22, -w * .84], [x - .04, y, -w * .4], [x - .04, y, w * .4], [x - .02, y + .22, w * .84], [x, h, w]]; }, T = [0, .15, .35, .55, .75, .9, 1];
  k.loft(T.map((t) => rib(t)), white).loft([rib(0), rib(0).map(([x, y, z]) => [x, y, z * .02])], white); k.loft(T.map((t) => rib(t, .95, .03)), { c: '#cfd0ca', r: .8 }, { keep: true });
  for (const e of [0, 5]) k.tube(T.map((t) => rib(t)[e]), .028, red, 12, 6); for (const t of [.12, .42, .7]) k.box(.24, .035, rib(t)[5][2] * 1.75, planks, (t - .5) * 4.3, .44, 0); for (const z of [-.2, .2]) k.rod([-1.5, .52, z], [1.2, .56, z * 1.3], .022, planks, 6); return k.build();
}
// red above yellow: swim between them
export const flag = () => new Kit().cyl(.03, .022, 3, 8, steel, 0, 1.5, 0).box(.9, .32, .012, red, .47, 2.78, 0).box(.9, .32, .012, yellow, .47, 2.46, 0).build();
// two metres of a low wall of rough granite blocks, a metre high when its size is 1, along z
const rnd = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
export function stones() {
  const k = new Kit(); let z = -1; [.73, .56, .71].forEach((d, i) => {
    // A dressed top from -1 to 1. Keep the rough sides, with a little overlap below the joints.
    const w = .26 + rnd(i + 3) * .03, q = (n, x, y, e) => {
      const a = x * w * (.93 + rnd(i * 20 + n) * .1), b = z + e * d;
      return y === 1 ? [a, 1, b] : [a, y + (rnd(i * 20 + n + 7) - .5) * .03, b + (e ? .012 : -.012) + (rnd(i * 20 + n + 13) - .5) * .02];
    }, ring = (n, y, s) => [q(n, -s, y, 0), q(n + 1, s, y, 0), q(n + 2, s, y, 1), q(n + 3, -s, y, 1)];
    k.loft([ring(1, -.3, 1), ring(5, .5, 1.04), ring(9, .93, .99), ring(13, 1, .86)], { c: ['#b5a598', '#a79a90', '#bcae9f'][i], r: .95 }, { closed: true, caps: true, flat: true }); z += d;
  }); return k.build();
}
export const graniteMaterial = () => kitMaterial({ key: 'granite', slim: true, finish: 'float a_ = vnoise(vW.xz * 7. + vW.y * 9.), b_ = vnoise(vec2(vW.x + vW.z, vW.y - vW.z) * 70.); diffuseColor.rgb *= .56 + .36 * a_ + (b_ - .5) * .40 * (1. - smoothstep(6., 30., length(vW - cameraPosition)));' });
