// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Street furniture. Origin is on the ground; +x faces the street.
import { CylinderGeometry } from 'three';
import { Kit } from './kit.js';
import { edgeModels } from './edges.js';

const steel = { c: '#8d9296', r: .42, m: .75 }, dark = { c: '#23272a', r: .5, m: .3 }, green = { c: '#24443a', r: .5, m: .2 }, wood = { c: '#7a5638', r: .8 }, conc = { c: '#a09d96', r: .92 }, white = { c: '#e6e6e2', r: .5 };
const warm = { c: '#ffd9a0', r: .4, glow: 1 };

const lamp = (h, reach) => {
  const k = new Kit(); k.cyl(.13, .11, .5, 8, steel, 0, .25, 0).cyl(.085, .055, h - .4, 8, steel, 0, h / 2 + .2, 0);
  k.tube([[0, h - .05, 0], [reach * .4, h + .32, 0], [reach, h + .38, 0]], .04, steel, 6, 5).box(.62, .09, .24, steel, reach + .2, h + .38, 0).box(.5, .03, .18, warm, reach + .2, h + .325, 0); return k.build();
};

// where the heads of a traffic light hang (their middle), and how far in front of that the lenses are
export const SIGNAL = { heads: [[-.02, 5.75, -4.5], [-.22, 2.9, 0]], face: .17 };
// the same for the small light that bikes obey: one head, its three lenses closer together
export const BIKE_SIGNAL = { head: [-.13, 2.72, 0], face: .1, step: .2 };

// the clear panes of a bus shelter: see-through, so they are drawn apart from everything else (scatter.js)
export const shelterPanes = () => { const c = { c: '#8fa8a0', r: .06 }, k = new Kit(); for (const z of [-1.24, 0, 1.24]) k.box(.012, 1.9, 1.2, c, -.65, 1.3, z); return k.box(1.1, 1.9, .012, c, -.08, 1.3, -1.9).build(); };

export function propModels() {
  const g = edgeModels();
  // The standard bench of Vancouver's parks: boards of cedar on two frames of galvanized steel. How it is built and its proportions come from two photos on Wikimedia Commons, measured on 2026-12-27: "Bench near
  // English Bay.jpg" (Patrick Doheny, 2009) and "Everett Crowley Park bench (12554646224).jpg" (Richard Eriksson, 2014), both CC BY 2.0. The scale is a guess: boards of two by four inches, 8 feet long. That makes the seat 40 to 43 cm high and
  // 40 cm deep, and the whole 76 to 80 cm high. The Park Board's own drawing (standard drawing 2-01) would settle it
  const slat = { ...wood, paint: 1 }, zinc = { c: '#8f9698', r: .5, m: .55 }, LEAN = .18, up = (t, out) => [-.153 - t * Math.sin(LEAN) + out * Math.cos(LEAN), .47 + t * Math.cos(LEAN) + out * Math.sin(LEAN)];      // t: along the back from its lowest edge, out: in front of its face
  let k = new Kit(); for (let i = 0; i < 4; i++) k.box(.089, .038, 2.44, slat, .1705 - i * .102, .411, 0); for (let i = 0; i < 3; i++) k.box(.038, .089, 2.44, slat, ...up(.0445 + i * .118, -.019), 0, 0, 0, LEAN);
  k.box(.006, .05, .15, { c: '#a08a55', r: .4, m: .6 }, ...up(.2805, .001), 0, 0, 0, LEAN);      // the small plate for the person whom a bench remembers, without a name
  // the boards of the back are screwed to the front of a post that leans with them. It ends just below their upper edge, and they go on 30 cm past it. The front leg bends back under the seat
  for (const z of [-.91, .91]) k.box(.03, .37, .065, zinc, ...up(.125, -.053), z, 0, 0, LEAN).box(.03, .42, .065, zinc, -.194, .21, z).box(.4, .02, .065, zinc, -.005, .382, z).box(.03, .15, .065, zinc, .15, .322, z, 0, 0, -.36).box(.03, .27, .065, zinc, .125, .13, z); g.bench = k.build();
  k = new Kit(); const red = { c: '#b3261e', r: .45 }; k.cyl(.17, .17, .06, 14, red, 0, .03, 0).cyl(.12, .11, .5, 14, red, 0, .3, 0).cyl(.15, .15, .05, 14, red, 0, .56, 0).ball(.115, red, 0, .58, 0, 12).cyl(.03, .03, .08, 6, steel, 0, .72, 0).cyl(.055, .055, .36, 10, steel, 0, .42, 0, Math.PI / 2, 0, 0).cyl(.075, .075, .18, 10, steel, .12, .38, 0, 0, 0, Math.PI / 2); g.hydrant = k.build();
  k = new Kit(); k.cyl(.28, .3, .95, 16, dark, 0, .5, 0).cyl(.31, .31, .06, 16, steel, 0, .98, 0).cyl(.2, .2, .02, 16, { c: '#080808', r: 1 }, 0, 1.015, 0); g.waste = k.build();
  k = new Kit(); for (const z of [-1.9, 1.9]) for (const x of [-.65, .55]) k.box(.07, 2.5, .07, dark, x, 1.25, z);
  k.box(1.6, .08, 4.1, dark, 0, 2.53, 0).box(.04, .05, 3.8, dark, -.65, .33, 0).box(.04, .05, 3.8, dark, -.65, 2.27, 0).box(1.2, .05, .04, dark, -.05, .33, -1.9).box(1.2, .05, .04, dark, -.05, 2.27, -1.9).box(.4, .05, 2.4, wood, -.4, .43, .3).box(.05, .42, .05, dark, -.4, .21, -.7).box(.05, .42, .05, dark, -.4, .21, 1.3).box(1.1, 1.9, .1, dark, .55, 1.3, 1.9);
  // its poster, the same on both sides: evening over the mountains and the water. Each layer is a little thicker than the one below it
  const poster = (c) => ({ c, r: .5, glow: .3 }); k.box(.98, 1.76, .11, poster('#c98a5a'), .55, 1.3, 1.9).box(.98, .62, .114, poster('#b8624a'), .55, 1.87, 1.9).cyl(.15, .15, .118, 20, poster('#e8cf9a'), .72, 1.52, 1.9, Math.PI / 2, 0, 0);
  for (const [x, y, r, c, d] of [[.36, 1.14, .34, '#5d5570', .122], [.74, 1.1, .33, '#4b4a68', .126], [.5, 1.02, .28, '#33405c', .13]]) k.cyl(r, r, d, 3, poster(c), x, y, 1.9, -Math.PI / 2, 0, 0);
  k.box(.98, .5, .134, poster('#27506a'), .55, .69, 1.9).box(.5, .035, .138, poster('#c98a5a'), .66, .84, 1.9).box(.3, .03, .138, poster('#c98a5a'), .72, .74, 1.9).box(.56, .07, .138, poster('#e8dcc0'), .4, .52, 1.9); g.shelter = k.build();
  k = new Kit(); k.tube([[0, 0, -.35], [0, .7, -.35], [0, .85, -.2], [0, .85, .2], [0, .7, .35], [0, 0, .35]], .028, steel, 18, 7); g.rack = k.build();
  k = new Kit(); const bike = '#5fb947';   // share bikes at a dock, plain green, no brand marks
  for (let i = -3; i <= 3; i++) { const z = i * .72; k.box(.5, .75, .14, { c: '#d9dcdc', r: .5 }, -.9, .38, z).box(.4, .03, .1, { c: bike, r: .5 }, -.88, .77, z); if (i % 3 === 2 || i === -3) continue;
    for (const x of [-.42, .66]) k.torus(.31, .025, { c: '#17181a', r: .9 }, x, .34, z, 0, 0, Math.PI * 2, 18); k.rod([-.38, .4, z], [.12, .3, z], .04, { c: bike, r: .35 }).rod([.12, .3, z], [.04, .85, z], .03, { c: bike, r: .35 }).rod([.12, .3, z], [.66, .34, z], .03, { c: bike, r: .35 }).rod([-.42, .34, z], [-.28, 1.02, z], .03, { c: bike, r: .35 }).rod([-.3, 1.04, z - .28], [-.3, 1.04, z + .28], .018, dark).box(.26, .06, .17, dark, .04, .9, z).box(.3, .22, .32, dark, -.55, .86, z).box(.5, .06, .1, { c: bike, r: .35 }, .66, .67, z); }
  k.box(.35, 1.9, .5, { c: '#e2e6e6', r: .4 }, -.9, .95, 3.1).box(.02, .5, .34, { c: '#bfe3d2', r: .3, glow: .4 }, -.72, 1.45, 3.1); g.dock = k.build();
  k = new Kit(); k.box(.5, 1.05, .55, { c: '#a9201f', r: .45 }, 0, .65, 0).cyl(.25, .25, .55, 16, { c: '#a9201f', r: .45 }, 0, 1.17, 0, Math.PI / 2).box(.42, .13, .48, dark, 0, .07, 0); g.post = k.build();
  k = new Kit(); k.cyl(.075, .07, .9, 12, dark, 0, .45, 0).ball(.072, dark, 0, .9, 0, 10); g.bollard = k.build();
  g.lamp = lamp(8.2, 1.9); g.lampLow = lamp(5.2, .7);
  k = new Kit(); k.cyl(.17, .11, 10.5, 10, { c: '#5b4634', r: .95 }, 0, 5.25, 0).box(.12, .12, 2.4, { c: '#5b4634', r: .95 }, .1, 9.7, 0).box(.12, .12, 1.9, { c: '#5b4634', r: .95 }, .1, 8.8, 0); for (const z of [-1.1, -.6, .6, 1.1]) k.cyl(.05, .04, .18, 8, { c: '#6d767a', r: .3 }, .1, 9.85, z); k.cyl(.24, .24, .8, 12, { c: '#8b9092', r: .6 }, -.38, 8.2, 0); g.pole = k.build();
  // traffic signal: yellow housings as in Vancouver, over-road arm. +x is the way the traffic goes that obeys it, so the arm reaches
  // to the left over the lanes and the lenses look back at the drivers. The lit lens is drawn in drive.js.
  k = new Kit(); const y = { c: '#d9a514', r: .5 }; k.cyl(.14, .09, 6.2, 10, steel, 0, 3.1, 0).tube([[0, 5.7, 0], [0, 6.1, -2], [0, 6.2, -4.6]], .055, steel, 8, 6);
  for (const [x, h, z] of SIGNAL.heads) { k.box(.3, .95, .24, y, x, h, z).box(.03, 1.1, .46, dark, x + .14, h, z); for (const [i, c] of [[1, '#3c0d0a'], [0, '#3a2a08'], [-1, '#0a3a26']]) k.cyl(.1, .1, .04, 12, { c, r: .3 }, x - SIGNAL.face, h + i * .3, z, 0, 0, Math.PI / 2); }
  k.box(.1, .26, .22, y, -.12, 2.4, -.2); g.signal = k.build();
  // the light for bikes where a track crosses a road: one small yellow housing on a thin post, its lit lens shows a bike (drive.js)
  k = new Kit(); k.cyl(.045, .04, 3.1, 6, steel, 0, 1.55, 0); { const { head: [x, h, z], face, step } = BIKE_SIGNAL; k.box(.18, .66, .2, y, x, h, z).box(.02, .76, .32, dark, x + .09, h, z); for (const [i, c] of [[1, '#3c0d0a'], [0, '#3a2a08'], [-1, '#0a3a26']]) k.cyl(.078, .078, .03, 8, { c, r: .3 }, x - face, h + i * step, z, 0, 0, Math.PI / 2); } g.bikeSignal = k.build();
  k = new Kit(); k.box(1.1, .5, 1.1, conc, 0, .25, 0).box(.94, .04, .94, { c: '#2b2118', r: 1 }, 0, .5, 0); for (let i = 0; i < 14; i++) k.ball(.2 + (i % 3) * .05, { c: ['#46663a', '#5a7c40', '#3b5a35'][i % 3], r: .9 }, Math.sin(i * 2.4) * .32, .62 + (i % 4) * .05, Math.cos(i * 2.4) * .32, 7); g.planter = k.build();
  k = new Kit(); k.cyl(.15, .1, .85, 10, steel, 0, .42, 0).cyl(.2, .14, .12, 14, steel, 0, .9, 0); g.fountain = k.build();
  // an artwork nobody has modelled yet: a plain cut stone on a base, so that something stands there without pretending to be it.
  // Carved poles belong to First Nations: only a bare cedar trunk of a usual height marks where one stands
  k = new Kit(); k.box(1, .16, 1, conc, 0, .08, 0).box(.42, 1.5, .66, { c: '#8f8d87', r: .72 }, 0, .91, 0); g.art = k.build();
  k = new Kit(); k.cyl(.62, .66, .14, 16, conc, 0, .07, 0).cyl(.27, .37, 7.2, 14, { c: '#7d6a55', r: .9 }, 0, 3.74, 0); g.trunk = k.build();
  // stop sign: red, eight sides, white edge, facing the drivers who come towards it
  k = new Kit(); k.cyl(.035, .035, 2.75, 8, steel, 0, 1.375, 0); for (const [r, t, c, x] of [[.39, .02, '#e9e9e4', -.05], [.36, .008, '#b3151b', -.064]]) k.add(new CylinderGeometry(r, r, t, 8).rotateY(Math.PI / 8), { c, r: .45 }, x, 2.42, 0, 0, 0, Math.PI / 2); g.stop = k.build();
  return g;
}
// object kind in the tile data -> model, draw distance
export const KINDS = [['bench', 110], ['hydrant', 90], ['waste', 100], ['shelter', 220], ['rack', 90], ['dock', 160], ['post', 100], ['bollard', 80], ['lamp', 300], ['pole', 300], ['signal', 260], ['lamp', 300], ['planter', 110], ['fountain', 80], ['art', 160], ['stop', 150],
  ['railBlack', 170], ['railWhite', 170], ['railGrey', 170], ['railCable', 170], ['blocks', 170], ['lowWall', 170], ['lantern', 260], ['globe', 260], ['disc', 260], ['boxlamp', 260], ['gastown', 260], ['chain', 120], ['stub', 120], ['benchIron', 130], ['coping', 210],
  ['logShort', 320], ['log', 320], ['logLong', 320], ['rockSmall', 150], ['rock', 260], ['rockBig', 380], ['riprap', 200], ['redLamp', 300], ['trunk', 300], ['lightTubes', 300], ['trough', 130], ['bikeSignal', 150], ['benchSteel', 130], ['tallGrass', 150], ['hook', 260], ['lightPost', 90]];
export const PIECES = new Set([16, 17, 18, 19, 20, 21, 27, 30]);      // pieces that join end to end
// lamps: object kind -> how far the light hangs over the street, its height, and how wide a pool it makes (metres)
export const LIGHTS = { 8: [2, 8.45, 25], 11: [2, 8.45, 25], 22: [0, 3.5, 13], 23: [0, 3.9, 13], 24: [0, 4.9, 16], 25: [0, 3.8, 13], 26: [0, 3.8, 14], 38: [2, 7.6, 18], 40: [.4, 5.4, 19], 45: [.78, 4.15, 14], 46: [0, .88, 5] };
