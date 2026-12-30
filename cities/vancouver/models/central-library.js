// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Central Library (1995): a free-standing wall of paired columns round a square library, a glass-roofed passage, and an
// office tower with a hollow curved front. Measured: an ellipse and two arcs were fitted to the OpenStreetMap outline (largest
// error 0.7 m), every height is from the 2016 federal laser scan. From photos: paired columns, tall windows with small square
// ones between them, brown-pink stone. Estimated: number of bays, shops in the passage and their signs, the doors, how wide the
// passage is at its south end, the glass walls at its ends, the back faces of the tower.
// Its inside, floor by floor, is ../rooms/central-library.js. Until somebody is near enough to need it, plain panes close the building (`cover`).
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit } from '../../../src/world/kit.js';
import { FINISH, Site } from '../../../src/world/site.js';
import { Front, ccw, frame, near, pick, len } from '../../../src/world/front.js';
import { glassFront, room as lobby } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { BAYS, CROWN, EIGHT, FIRST, FLOOR, FOOT, FRONTS, GARDEN, HUB as O, IN, NINE, OPEN, OUT as R, PORTALS, RING as ring, ROOF, SHELF, SIDE, SKY, WEST, arc as arcAt, bend, level, openings, oval, own, rim, sill, spot, TURNED, well } from '../rooms/parts/central-library-plan.js';
import { crown, garden } from '../rooms/parts/central-library-garden.js';
import { square } from '../rooms/parts/central-library-square.js';
import { pylon, terraces } from '../rooms/parts/central-library-terraces.js';
import { bay as thin, lantern } from '../rooms/parts/central-library-wall.js';

const sand = (c) => ({ c, r: .93, finish: FINISH.sandstone }), stone = sand('#b18d73'), dark = sand('#a3806a'), trim = sand('#b8957b'), cap = sand('#97765f'), roof = { c: '#8f8a82', r: .95, finish: FINISH.slabs, run: TURNED }, green = { c: '#5f6b38', r: 1, finish: FINISH.meadow };
const lit = { c: '#3a3224', r: .1, m: .45, glow: 1.5 }, panes = [lit, { c: '#26343c', r: .07, m: .5 }, { c: '#2f3f47', r: .1, m: .5 }, { c: '#1f2a31', r: .06, m: .45 }], sky = [{ c: '#56707c', r: .07, m: .6, glow: .4 }, { c: '#3f6480', r: .06, m: .6 }, { c: '#4a7490', r: .05, m: .6 }, { c: '#365a75', r: .07, m: .6 }];
const hall = [{ c: '#8d9088', r: .12, m: .1, glow: .3 }, { c: '#6f8286', r: .1, m: .15 }, { c: '#7d8f90', r: .1, m: .15 }, { c: '#647a80', r: .08, m: .15 }], steel = { c: '#4f6f66', r: .45, m: .3 }, brick = { c: '#b99a85', r: .85, finish: FINISH.herring }, iron = { c: '#2c2f30', r: .5, m: .5 }, clear = { c: '#8fb0b4' }, roofing = { c: '#c4d6d4', thin: true }, floor = { c: '#b7a08e', r: .8, glow: .12, finish: FINISH.slabs }, lamp = { c: '#ffe2b4', glow: 1.6 };

const Q = [361.37, -517.74], RT = 75.38, T0 = 27.5, TIER = 9.3, TOP = 64.7;
const on = (c, r, deg) => [c[0] + Math.cos(deg * Math.PI / 180) * r, c[1] + Math.sin(deg * Math.PI / 180) * r];

export const at = { x: 405, y: -545, radius: 80 };

export function build(s) {
  s.indoors((x, y, z) => level(...own(x, y), z) > 0);      // the upper storeys only: at street level the plan takes in some open pavement outside the curved wall
  // what gives way to the real inside: panes, and the wall between the passage and the library
  const shut = new Site(s.terrain), V = new Front(shut).glass(clear), F = new Front(s).glass(clear, roofing), posts = [], g = (p) => s.terrain.ground(...p);
  const outer = ring.map((p) => oval(p)), fine = [];
  colonnade(outer, 4, true); const ang = Array.from({ length: BAYS + 1 }, (_, i) => bend(i)), arc = ang.map((a) => on(O, R, a)); colonnade(arc, 3, false);

  // One curved wall: every bay has an opening on each level, and a pair of columns stands at every joint.
  function colonnade(p, tiers, open) {
    const n = p.length - 1, tangent = (i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n, i + 1)], l = len(a, b), x = (b[0] - a[0]) / l * 1.45, y = (b[1] - a[1]) / l * 1.45; return frame([p[i][0] - x, p[i][1] - y], [p[i][0] + x, p[i][1] + y]); };
    for (let i = 0; i < n; i++) {
      const f = frame(p[i], p[i + 1]), l = f.l, low = Math.min(g(p[i]), g(p[i + 1]), open ? Math.min(FOOT[i], FOOT[i + 1]) : 99), x0 = 1.3, x1 = l - 1.3, free = !open && i < FIRST;
      if (!open) { F.rect(f, 0, low - 1, l, T0, .12, dark); if (T0 - low > 2.2) { const h = [x0, low + .45, x1, T0 - .45]; F.hole(f, 0, low - 1, l, T0, h, .5, { wall: dark, pane: pick(panes, .7, i, 3), d: .125 }); fine.push([f, h, -.375, 3, 2]); } }
      for (let k = 0; k < tiers; k++) {
        const z = T0 + k * TIER, deep = open && !k, z0 = deep ? low - 1 : z, h = [x0, deep ? sill(i) : z + .35, x1, z + TIER - 2.05], sky_ = open && k === 3, pane = sky_ || (free && k === 2) ? null : pick(panes, k ? .55 : .8, i, k, open ? 1 : 2);
        F.hole(f, 0, z0, l, z + TIER, h, sky_ ? 1.5 : .85, { wall: stone, side: dark, pane: open ? null : pane }); if (open && pane) V.rect(f, ...h, -.85, pane); if (sky_) F.hole(f, 0, z, l, z + TIER, h, 0, { wall: stone, d: -1.5 }); else if (pane) fine.push([f, h, -.85]);
      }
    }
    for (let i = 0; i <= n; i++) {
      const f = tangent(i), L = f.l, z0 = Math.min(g(p[i]), open ? FOOT[i] : 99) - 1; if (!open) F.block(f, .1, z0, L - .1, T0, 0, .3, dark, { under: false });
      // the columns of the lowest storey stand on the ground round the library, on the foot of the wall elsewhere
      for (let k = 0; k < tiers; k++) { const z = T0 + k * TIER, b = open && !k ? FOOT[i] + .1 : z, H = z + TIER - 2.6 - b - .65; F.block(f, .15, open && !k ? z0 : z, L - .15, z + TIER - 2.05, -.2, .22, dark, { top: false, under: false }); F.block(f, 0, open && !k ? z0 : b + .1, L, b + .65, 0, .86, trim); F.block(f, 0, z + TIER - 2.6, L, z + TIER - 2.05, 0, .86, trim); for (const u of [.74, L - .74]) { const q = f(u, b + .65, .3); posts.push({ x: q[0], y: q[1], z: q[2], s: [1, H, 1] }); } }
    }
    for (let k = open ? 1 : 0; k <= tiers; k++) { const z = T0 + k * TIER, last = k === tiers; F.cornice(p, last ? [[0, z - .55], [.35, z - .4], [.35, z], [-1.6, z]] : [[.1, z - .5], [.42, z - .3], [.42, z + .08], [0, z + .1]], last ? trim : cap, { closed: false }); }
    s.solid(p.map((q) => q), T0 + tiers * TIER, false);
  }

  // top gallery of the ring: an inner ring of posts, tied to the wall by arches
  const inner = ring.map((p) => oval(p, -5.2)), z3 = T0 + 3 * TIER;
  ring.forEach((p, i) => { const a = oval(p, -1.4), f = frame(a, inner[i]), h = [.35, z3, f.l - .8, 60.7]; for (const d of [0, .55]) F.arch(f, 0, z3, f.l, TOP, h, d ? 0 : -.55, { wall: stone, side: dark, d, n: 7 }); F.flat([f(0, TOP, 0), f(f.l, TOP, 0), f(f.l, TOP, .55), f(0, TOP, .55)], trim); });
  for (let i = 0; i < 28; i++) { const f = frame(inner[i], inner[i + 1]); for (const d of [0, -.7]) F.rect(f, 0, 62.6, f.l, TOP, d, stone); F.flat([[...inner[i], TOP], [...inner[i + 1], TOP], f(f.l, TOP, -.7), f(0, TOP, -.7)], trim).flat([[...inner[i], 62.6], [...inner[i + 1], 62.6], f(f.l, 62.6, -.7), f(0, 62.6, -.7)], dark, false); }
  for (const [i, e] of [[0, -1], [28, 1]]) { const a = outer[i], b = inner[i], f = e < 0 ? frame(b, a) : frame(a, b); F.rect(f, 0, g(a) - 1, f.l, z3, 0, stone); }
  // the roof of the galleries, open over the block and the light well. The glass over the well lies on beams like those of the passage
  const over = well().map((q) => spot(...q)), block = EIGHT.map((q) => spot(...q));
  pierced(F, outer, [OPEN.map((q) => spot(...q))], ROOF, roof); s.roofs.push(ROOF, 1, outer.length, ...outer.flat(), 0);
  F.flat(over.map((q) => [...q, ROOF + .34]), roofing); V.flat(over.map((q) => [...q, ROOF]), dark); over.forEach((a, i) => { const f = frame(a, over[(i + 1) % over.length]); if (f.l > .1) F.block(f, 0, ROOF - .7, f.l, ROOF + .4, -.1, .1, trim, { back: true }); });
  for (let u = 7.4; u < 53; u += 4.15) { s.rod([...spot(u, WEST), ROOF - .1], [...spot(u, rim(u)), ROOF - .1], .15, steel, 5); } for (const k of [.33, .66]) for (let u = 7.4; u < 48; u += 4.15) s.rod([...spot(u, WEST + (rim(u) - WEST) * k), ROOF + .2], [...spot(u + 4.15, WEST + (rim(u + 4.15) - WEST) * k), ROOF + .2], .05, steel, 4);

  // the two top floors of the library itself, a square block, with a garden on the passage side of level 9 and planted roofs
  F.roof(SHELF.map((q) => [...spot(...q), GARDEN]), roof); { const top = NINE.map((q) => spot(...q)), sky = SKY.map(([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]].map((q) => spot(...q))); pierced(F, top, sky, CROWN, roof); F.stand(top, CROWN, sky); for (const q of sky) q.forEach((a, i) => s.rails.push(...a, ...q[(i + 1) % 4], CROWN + .6, CROWN)); }      // the glass stops whoever walks against it
  FRONTS.forEach((walls, k) => { const z = k ? GARDEN : ROOF + .05, z1 = k ? CROWN : GARDEN, low = k ? [[0, 63], [.12, 63.1], [.12, CROWN + .3], [-.35, CROWN + .3], [-.35, CROWN]] : [[0, 58.8], [.12, 58.9], [.12, GARDEN + .3], [-.35, GARDEN + .3], [-.35, GARDEN]];
    walls.forEach((w, i) => { const f = frame(spot(...w[0]), spot(...w[1])), l = f.l, b = l / w[2], glazed = w[4];
      openings(w, l).forEach(([x0, y0, x1, y1, door], j) => { const h = [x0, z + y0, x1, z + y1]; F.hole(f, j * b, z - .05, j * b + b, z1, h, .2, { wall: glazed ? steel : stone, side: glazed ? steel : dark }); V.rect(f, ...h, -.2, pick(panes, .5, i, j, 9 + k)); if (!glazed) fine.push([f, [x0, door ? z + 2.6 : h[1], x1, h[3]], -.2, 3, 2]); }); });
    F.cornice((k ? NINE : EIGHT).map((q) => spot(...q)), low, trim); });
  shut.solid(block, GARDEN).solid(NINE.map((q) => spot(...q)), CROWN); crown(s, F, { roof, green, stone, trim, steel, roofing }); garden(s, F, { steel, clear });

  // --- the passage ---------------------------------------------------------------------------------------------------
  // library side: a tall glass wall with white floor edges; street side: shops and offices behind the curved wall; glass roof
  const lib = frame([381.6, -578.6], [425, -535.4]), back = ang.map((_, i) => arcAt(IN, i));
  { const n = 12, w = lib.l / n; for (let k = 0; k < n; k++) for (let j = 0; j < 7; j++) { if (j < 2 && (k === 5 || k === 6)) continue; const z = j ? 27.2 + (j - 1) * 4.65 : 22, z1 = 27.2 + j * 4.65; V.rect(lib, k * w, z, k * w + w, z1, -.3, pick(hall, .75, k, j, 21)); } for (let j = 0; j < 7; j++) for (const [a, b] of j ? [[0, lib.l]] : [[0, 5 * w], [7 * w, lib.l]]) V.block(lib, a, 26.7 + j * 4.65, b, 27.2 + j * 4.65, -.3, .12, trim, { ends: false });
    entrance(shut, V, lib, 5 * w + .3, 7 * w - .3); for (let k = 0; k <= n; k++) if (k !== 6) V.block(lib, Math.max(0, k * w - .3), 22, Math.min(lib.l, k * w + .3), ROOF, -.3, .3, stone, { top: false, under: false }); }
  F.quad([379.3, -583.3, 22], [381.6, -578.6, 22], [381.6, -578.6, ROOF], [379.3, -583.3, ROOF], stone).quad([425, -535.4, 22], [429.2, -532.7, 22], [429.2, -532.7, ROOF], [425, -535.4, ROOF], stone); s.solid([[380, -583.5], [381.6, -578.6]], ROOF, false).solid([[425, -535.4], [429.2, -532.7]], ROOF, false); shut.solid([[381.6, -578.6], [425, -535.4]], ROOF, false);
  // the thin curved wall, seen from the passage. Under the glass roof this is only the closed state, the inside brings its own (rooms/parts/central-library-passage.js)
  const lamps = [], closed = pick(hall, 0, 5); for (let i = 0; i < BAYS; i++) {
    const f = frame(back[i + 1], back[i]), in_ = i >= FIRST, G = in_ ? V : F, z0 = FLOOR; thin(G, f, z0, Math.min(g(back[i]), g(back[i + 1]), z0) - 1, { stone, side: stone, pane: in_ ? closed : pick(panes, .8, i, 31), sill: stone, free: !in_ }); if (!in_) fine.push([f, [.8, z0, f.l - .8, z0 + 4.33], -.7, 3, 2]); F.flat([[...arc[i], ROOF], [...arc[i + 1], ROOF], [...back[i + 1], ROOF], [...back[i], ROOF]], roof); (in_ ? shut : s).solid([back[i], back[i + 1]], ROOF, false); s.roofs.push(ROOF, 1, 4, ...arc[i], ...arc[i + 1], ...back[i + 1], ...back[i], 0);
    if (i <= FIRST && i > 0) { const q = f(f.l, z0 + 5.05, 1.7); lamps.push({ x: q[0], y: q[1], z: q[2], a: f.a - Math.PI / 2, arm: 1 }); s.lamp(q[0], q[1], q[2] - .2, 5, { reach: 13, power: .9 }); }
  }
  // roof of the passage: glass on deep steel beams, one at every pier, with thin bars between them and slim ties below; it slopes a little to the library
  const beam = { c: '#3f5a52', r: .5, m: .25 }, eave = (i) => lib(Math.max(0, Math.min(1, (i - FIRST) / (BAYS - FIRST))) * lib.l, ROOF, .2);
  for (let i = FIRST; i < BAYS; i++) {
    const a = back[i], b = back[i + 1], c = eave(i), d = eave(i + 1), z = ROOF - .1; F.quad([...a, ROOF + .3], [...b, ROOF + .3], [d[0], d[1], z], [c[0], c[1], z], roofing); const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], at = (t, k, h = 0) => { const p = m(m(a, b, t), m(c, d, t), k); return [...p, ROOF + .24 - .4 * k + h]; };
    const w = frame(a, [c[0], c[1]]); F.block(w, 0, ROOF - .62, w.l, ROOF - .12, -.09, .09, beam, { ends: false, back: true }).block(w, 0, ROOF - .66, w.l, ROOF - .6, -.17, .17, beam, { ends: false, back: true }); if (i > FIRST) s.rod([...a, ROOF - 2.2], [...m(a, c, .34), ROOF - .6], .035, beam, 4).rod([...m(a, c, .34), ROOF - .62], [...m(back[i - 1], eave(i - 1), .66), ROOF - .62], .03, beam, 4);
    for (const t of [.25, .5, .75]) s.rod(at(t, 0), at(t, 1), .035, beam, 4); for (const k of [.12, .24, .36, .48, .6, .72, .84]) s.rod(at(0, k), at(1, k), .03, beam, 4);
  }

  // its floor of brick, level inside, with a gentle slope from the street at both ends
  const ends = PORTALS.map((p) => frame(...p)), flat = [PORTALS[0][0], ...back.slice(FIRST), PORTALS[1][1], [425, -535.4], [381.6, -578.6]].map((q) => [...q, FLOOR]); s.ground(flat, null); V.flat(flat, brick);
  // sound only: what is said under the passage's roof echoes between its walls
  s.halls.push({ atrium: flat.map(([x, y]) => [x, y]), z: ROOF });
  for (let i = 0; i < 7; i++) s.lamp(...spot(5.4 + i * 8.6, -11), FLOOR + 5, 5, { reach: 13, power: .8, glow: false }); s.roofs.push(ROOF + .3, 1, flat.length, ...flat.flatMap(([x, y]) => [x, y]), 0);
  // the hill under the library and the curved wall is dug away as far as the lowest floor
  s.clear(ring.map((p) => oval(p, -.7)), FLOOR - .06).clear([...back.slice(FIRST), ...ang.slice(FIRST).reverse().map((a) => on(O, R - .7, a))], FLOOR - .06);
  square(s, F, (x, y, z) => { s.rod([x, y, z - .2], [x, y, z + 3.6], .06, iron, 8).rod([x, y, z - .1], [x, y, z + .35], .13, iron, 8); lamps.push({ x, y, z: z + 4.05, a: 0 }); s.lamp(x, y, z + 3.8, 3.8, { reach: 14, power: 1 }); });
  { const k = new Kit(); lantern({ iron, bulb: lamp, arm: 0 })(k); s.instances(k.build(), lamps); for (const { x, y, z, a, arm } of lamps) if (arm) s.rod([x, y, z + .12], [x - Math.cos(a) * 1.7, y - Math.sin(a) * 1.7, z + .12], .035, iron, 6); }
  for (const f of ends) portal(s, F, f, FLOOR);

  terraces(s, F, fine, { stone, dark, trim, panes, roof, green }); pylon(s, F, fine, { stone, dark, trim, panes, glass: clear, rail: steel });
  tower(s, F, fine); F.done(); V.done(); const skin = shut.finish(); skin.name = 'shut central-library'; s.extra.push(skin); s.walls.push(...shut.walls); s.lamps.push(...shut.lamps); s.moving.push(...shut.moving);
  const shaft = new THREE.CylinderGeometry(.5, .56, 1, 12, 1, true).translate(0, .5, 0), k = new Kit(); k.add(shaft, sand('#ad8a71')); s.instances(k.build(), posts, { finish: true });
  near(s, [405, -540], 230, (d) => { const E = new Front(d); for (const [f, h, e, cols = 4, rows = 4] of fine) E.bars(f, h, cols, rows, e, .07, iron); ring.concat(ang).forEach((_, i) => { const p = i <= 28 ? outer : arc, j = i <= 28 ? i : i - 29, a = p[Math.max(0, j - 1)], b = p[Math.min(p.length - 1, j + 1)], l = len(a, b), x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l, f = frame([p[j][0] - x, p[j][1] - y], [p[j][0] + x, p[j][1] + y]); for (let t = 1; t <= (i <= 28 ? 4 : 3); t++) { const z = T0 + t * TIER - 1.75; F2(E, f, z); } }); E.done(); });
  function F2(E, f, z) { E.hole(f, .4, z - .1, 1.6, z + 1.1, [.55, z + .05, 1.45, z + .95], .08, { wall: stone, side: cap, pane: dark, d: .1 }); }
  s.hem();
}

// ---- street level: shops along the passage, the library's own entrance, the glass ends of the passage ----
const ink = { c: '#23292b', r: .5 }, pale = { c: '#f1e8d6', r: .4, glow: .7 };
const middle = (f, z = 0, d = .5) => f(f.l / 2, z, d).slice(0, 2);
function entrance(s, F, f, a, b) {
  const z = FLOOR, t = 'CENTRAL LIBRARY', m = (a + b) / 2, top = 31.3, land = () => FLOOR;
  lobby(F, s, f, a, b, z, top, { kind: 'lobby', id: 7, d: -.2, deep: 6, doors: [m - 2.7, m + .4], bar: iron, land }); F.block(f, a - .1, z + 3, b + .1, z + 3.8, -.1, 1.5, ink); letters(F, f, t, m - textWidth(t, .5) / 2, z + 3.15, .5, 1.55, pale);
}
// a glass wall as high as the passage with a wide opening in its foot
function portal(s, F, f, z0) {
  const z = z0 ?? s.height(middle(f)), n = Math.round(f.l / 1.7), m = f.l / 2, h = z + 3; for (const [a, b, c, d] of [[0, m - 1.7, z, h], [m + 1.7, f.l, z, h], [0, f.l, h, ROOF]]) { s.panel(f(a, c), f(b, c), f(b, d), f(a, d), clear, s.glass); if (c === z) s.solid([f(a, 0).slice(0, 2), f(b, 0).slice(0, 2)], h, false); }
  for (let i = 0; i <= n; i++) { const u = Math.max(.06, Math.min(f.l - .06, i * f.l / n)); F.block(f, u - .06, Math.abs(u - m) < 1.7 ? h : z, u + .06, ROOF, -.14, .06, steel, { back: true }); } for (let k = h; k < ROOF; k += 4.65) F.block(f, 0, k, f.l, k + .14, -.16, .08, steel, { back: true }); for (const u of [m - 1.76, m + 1.7]) F.block(f, u, z - .2, u + .12, h, -.12, .12, iron, { back: true });
}
// doors below a glass awning in the foot of a tall window
function doorway(s, F, f, m, o) {
  const z = s.height(f(m, 0, .8).slice(0, 2)), land = (x, y) => s.height([x, y]); F.rect(f, m - o, z - .5, m + o, z + 2.75, -.42, ink); glassFront(F, s, f, m - o, m + o, z, z + 2.75, { doors: [m - 1.13], d: -.28, bar: iron, land });
}
function awning(s, F, f, a, b, z) { s.panel(f(a, z + .35, .05), f(a, z, 1.7), f(b, z, 1.7), f(b, z + .35, .05), clear, s.glass); F.block(f, a, z - .06, b, z + .06, 1.66, 1.74, steel, { back: true }); for (const u of [a + .1, b - .1]) s.rod(f(u, z, 1.65), f(u, z + 1.5, 0), .025, steel, 5).rod(f(u, z + .33, .05), f(u, z, 1.68), .035, steel, 5); }

// a level plate with one opening
function pierced(F, poly, holes, z, st) { const P = ccw(poly), H = holes.map((h) => ccw(h).reverse()), all = [P, ...H].flat(), V = (l) => l.map((q) => new THREE.Vector2(...q)); for (const t of THREE.ShapeUtils.triangulateShape(V(P), H.map(V))) F.tri(...t.map((i) => [...all[i], z]), st); }

// The office tower: tall windows three to a height, a row of small square ones between them, glass at the ends.
function tower(s, F, fine) {
  const Z = 26.4, M = 11.65, west = Array.from({ length: 12 }, (_, i) => on(Q, RT, 17.4 - i / 11 * 35.1)), N = [444.7, -487.4], E = [475.2, -517.3], S = [444.7, -547.7], a = [438, -493.6], b = west[0], c = west[11], d = [438.5, -541.2];
  const bay = (f, u0, u1, top, id, street = false) => {                // one bay, from the ground to its roof
    const w = u1 - u0, m = (u0 + u1) / 2, o = Math.min(1.25, w * .3), n = Math.round((top - Z) / M);
    for (let k = 0; k < n; k++) { const z = Z + k * M, z1 = k === n - 1 ? top : z + M, h = [m - o, z + (k ? .3 : -2.5), m + o, z + 7.7], q = z1 - 2.6; if (!k && street) { const g = s.height(f(m, 0, .8).slice(0, 2)); if (id % 7 === 3) doorway(s, F, f, m, o); awning(s, F, f, u0 + .15, u1 - .15, g + 3.2); } F.hole(f, u0, k ? z : z - 5, u1, z + 8.1, h, .45, { wall: stone, side: dark, pane: pick(panes, .45, id, k) }); fine.push([f, h, -.45, 2, 8]);
      if (z1 - z > 10) { F.hole(f, u0, z + 8.1, m, z1, [u0 + w / 4 - .5, q - 1, u0 + w / 4 + .5, q], .4, { wall: stone, side: dark, pane: pick(panes, .3, id, k, 1) }).hole(f, m, z + 8.1, u1, z1, [m + w / 4 - .5, q - 1, m + w / 4 + .5, q], .4, { wall: stone, side: dark, pane: pick(panes, .3, id, k, 2) }); } else F.rect(f, u0, z + 8.1, u1, z1, 0, stone); }
  };
  const glass = (f, u0, u1, top, id) => F.glazing(f, u0, u1, Z, top, { bay: 1.55, floor: 3.88, list: sky, id, line: steel, every: 2, foot: 5 });
  for (let i = 0; i < 11; i++) bay(frame(west[i], west[i + 1]), 0, len(west[i], west[i + 1]), i < 3 ? 96.8 : 105, i);
  const side = (p, q, cuts, id) => { const f = frame(p, q); for (const [u0, u1, top, kind] of cuts) { if (kind) { glass(f, u0, u1, top, id); continue; } const n = Math.max(1, Math.round((u1 - u0) / 4.1)); for (let i = 0; i < n; i++) bay(f, u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n, top, id * 20 + i, id > 4); } };
  side(N, a, [[0, len(N, a), 110.2]], 2); side(a, b, [[0, len(a, b), 96.8, 1]], 3); side(c, d, [[0, len(c, d), 105, 1]], 4); side(d, S, [[0, len(d, S), 110.2]], 5); side(S, E, [[0, 28, 110.2], [28, 43.1, 100.8, 1]], 6); side(E, N, [[0, 15, 100.8, 1], [15, 42.7, 110.2]], 7);
  const all = [N, a, ...west, d, S, E]; F.flat(all.map((p) => [...p, 96.8]), roof); const e = (f, u, w) => f(u, 0, w).slice(0, 2), se = frame(S, E), ne = frame(E, N);
  F.box([...west.slice(3), d, e(se, 5, -9), [444, -512]], 96.8, 105, stone, roof); F.box([N, a, [446.9, -502.7], [441.6, -512.2], [446.7, -517.7], [441.3, -523.2], [447.1, -532.4], d, S, e(se, 28, 0), [460.4, -524.1], [460.2, -511.2], e(ne, 15, 0)], 96.8, 110.2, stone, roof); F.prism([e(se, 28, 0), E, e(ne, 15, 0), [460.2, -511.2], [460.4, -524.1]], 96.8, 100.8, stone, roof);
  F.box([[449, -513], [458, -513], [458, -524], [449, -524]], 110.2, 113, { c: '#8d9294', r: .6, finish: FINISH.ribs }, roof); F.cornice(west.slice(0, 4), [[0, 96.2], [.3, 96.3], [.3, 97.1], [-.4, 97.1]], trim, { closed: false }); F.cornice(west.slice(3), [[0, 104.4], [.3, 104.5], [.3, 105.4], [-.4, 105.4]], trim, { closed: false });
  F.prism([[435.3, -546.8], [436.9, -541.8], [433.1, -540.6], [431.4, -545.5]], 20, 82.6, stone, roof); s.solid(all, 100.8);
}
