// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The round plaza where the seawall reaches Stanley Park, in Devonian Harbour Park: two broad steps, each as high as a seat, that go down to
// the pond in long arcs, and one that curves around the side towards the harbour, with a lower strip of paving behind it.
// Arcs, heights and widths: federal laser scan 2016, whose points lie within 4 cm of these levels. Its echo also shows that the edges of the steps
// are paler than the paving, and that a thin pale arc is laid into the plaza. That the seawall's walks here are paved with cement pavers: City of Vancouver, waterfront inventory, 2011.
// A black locust stands on the first step to the pond and a fig on the harbour side, both on the City's list of trees; the scan sees their crowns there, and no paving below.
// Guessed: the size of the openings around them, the colours, the pattern of the pavers, that the pale edges are stone, and the low walls at both ends of the steps. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';

export const at = { x: -1069, y: 1154, radius: 32 };

const paver = { c: '#786e65', r: .92, finish: FINISH.herring }, edge = { c: '#a9a499', r: .86, finish: FINISH.concrete }, soil = { c: '#4b3f33', r: .97 }, wall = { c: '#8f8a80', r: .92, finish: FINISH.concrete };
const EDGE = .46, FACE = .02;      // the pale stone along the edge of a step, and how far its foot stands out, so that no two corners share one place
const arc = ([x, y], from, to, every) => { const n = Math.ceil((to - from) / every); return Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return (r, z = null) => [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }); };
// towards the pond: the middle that all three edges share, where the steps begin and end in degrees, and the way out from the plaza to the bank
const POND = arc([-1075.98, 1180.43], -93.8, -70.8, 2.2), TOP = 37.13, MIDDLE = 40.56, BANK = 44.8;      // the last edge reaches the pond as the map draws it

const HARBOUR = arc([-1074.17, 1159.73], -9, 79, 6), RIM = 12.99, BACK = 16.4;

export function build(s) {
  s.run(POND.map((p) => [p(34), p(35.6, 3.43), p(TOP - EDGE, 3.41), p(TOP, 3.41)]), [paver, paver, edge]);
  s.run(POND.map((p) => [p(TOP + FACE, 2.94), p(MIDDLE - EDGE, 2.86), p(MIDDLE, 2.86)]), [paver, edge]);
  s.run(POND.map((p) => [p(MIDDLE + FACE, 2.4), p(43, 2.36), p(BANK - EDGE, 2.36), p(BANK, 2.36)]), [paver, paver, edge]);
  s.run(HARBOUR.map((p) => [p(9.4), p(11.4, 3.5), p(RIM - EDGE, 3.48), p(RIM, 3.48)]), [paver, paver, edge]);
  s.run(HARBOUR.map((p) => [p(RIM + FACE, 3), p(BACK - 1.2, 2.97), p(BACK)]), paver);
  s.ledges(edge, 1.4);
  // the ground beside the steps is higher than they are: a low wall holds it back
  for (const [p, turn] of [[POND[0], 1], [POND.at(-1), 1], [HARBOUR[0], 0], [HARBOUR.at(-1), 0]]) for (const [from, to, high, low] of turn ? [[TOP - .3, MIDDLE - .3, 3.5, 3.42], [MIDDLE - .3, BANK, 3.42, 2.75]] : [[RIM - .3, BACK, 3.56, 3.4]]) s.coping([p(from, high - .4), p(to, low - .4)], .4, .42, wall, { sink: 1.1 });
  s.overlay([[-1079.2, 1153.6], [-1077.6, 1152.5], [-1075.4, 1151.6], [-1072.6, 1151.2], [-1070, 1151.4], [-1067.9, 1152.2], [-1066.2, 1153.6]].map(([x, y]) => [x, y]), .34, edge);
  for (const [x, y, z] of [[-1074.11, 1141.83, 2.9], [-1070.75, 1174.05, 2.97]]) { s.overlay([[x - .8, y, z], [x + .8, y, z]], 1.6, edge); s.overlay([[x - .65, y, z], [x + .65, y, z]], 1.3, soil, .02); }
}
