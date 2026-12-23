// Harbour Centre (1977): a plain concrete office tower with a round lookout on a shaft, the best landmark of the skyline.
// Measured in the 2016 federal laser scan: tower walls and parapet (126.8 m above sea level), podium roofs, the lookout's
// centre, radius (19.4 m) and top (150.7 m), its upper drum (158.5 m) and the top ring of the mast (181.6 m). Outlines:
// OpenStreetMap. Tip of the mast: 177 m above Cordova Street, published. From a photo of 2022: eight windows to a side, the
// blank top band, the lookout's two dark window bands, three white rings on the mast, the flag. Estimated: the shape under
// the lookout, the tracks of the glass lifts on the Hastings Street side, and the podium's walls. No signs of any company.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, pick, rnd } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { canopy, room } from '../../../src/world/lobby.js';

// at night the top, the underside and the mast of the lookout are lit (strength estimated)
const up = (x, y, z) => z > 150 ? .05 : z > 136 ? .018 : 0;
const wall = { c: '#aaa193', r: .88, finish: FINISH.concrete }, plain = { c: '#a79e90', r: .85 }, joint = { c: '#7f776b', r: .9 }, sill = { c: '#c2b8a8', r: .85 }, blind = { c: '#a8a294', r: .9 }, sign = { c: '#2a3034', r: .5 }, poster = ['#2f6f7f', '#c5763c', '#e0d3b4'].map((c) => ({ c, r: .4, glow: .3 })), word = { c: '#f0e6d2', r: .5, glow: .6 }, rim = { c: '#cbbdb0', r: .6, glow: up }, rimLow = { c: '#c0b2a5', r: .65, glow: up }, belly = { c: '#b9ac9f', r: .7, glow: (x, y, z) => .034 + .05 * Math.max(0, 1 - Math.abs(z - 133.5) / 6) }, dark = { c: '#23272a', r: .6, m: .3 }, frameC = { c: '#3a3d3f', r: .45, m: .5 }, gravel = { c: '#8e8a83', r: 1 }, white = { c: '#eceeee', r: .45, glow: (x, y, z) => z > 158 ? .1 : .03 }, lamp = { c: '#ffe7c4', r: .5, glow: 1.6 }, red = { c: '#c8202c', r: .7 }, beacon = { c: '#ff3a24', r: .5, glow: 3 };
const panes = [{ c: '#57534a', r: .1, m: .4, glow: 1.0 }, { c: '#2b343a', r: .08, m: .5 }, { c: '#333d44', r: .08, m: .5 }, { c: '#262e33', r: .08, m: .5 }], look = [{ c: '#4a3d2e', r: .06, m: .5, glow: 1.1 }, { c: '#1f272b', r: .05, m: .6 }, { c: '#283237', r: .05, m: .6 }], shop = [{ c: '#6b5f4e', r: .12, m: .2, glow: .55 }, { c: '#2c3639', r: .08, m: .4 }, { c: '#364144', r: .08, m: .4 }], sky = [{ c: '#4e5d60', r: .06, m: .5, glow: .3 }, { c: '#4c6066', r: .05, m: .55 }, { c: '#56696f', r: .05, m: .55 }];

// plan: a runs north-east towards Cordova Street, b south-east along Hastings Street, from the middle of the tower
const K = Math.SQRT1_2, pt = (a, b) => [649.4 + (a + b) * K, 18.1 + (a - b) * K], A = 17.55, TOP = 126.8, ROOF = 125.5, C = [640.4, 8.8], TIP = 190.6;
const rect = (a0, a1, b0, b1) => [pt(a0, b1), pt(a1, b1), pt(a1, b0), pt(a0, b0)];        // counter-clockwise, its walls face south-east, north-east, north-west, south-west

export const at = { x: 649, y: 18, radius: 45 };

export function build(s) {
  const F = new Front(s), wallsOf = (r) => r.map((p, i) => frame(p, r[(i + 1) % 4])), tower = rect(-A, A, -A, A), faces = wallsOf(tower), low = 11;

  // the office tower: 21 rows of square windows, eight to a side, set deep into concrete
  const W = 2 * A / 8, H = 3.8, HEAD = 121.9, ROWS = 21, FOOT = HEAD - ROWS * H + .6, SHAFT = 4.7;
  faces.forEach((f, k) => {
    for (let i = 0; i < 8; i++) { if (k === 3 && (i === 3 || i === 4)) continue; for (let r = 0; r < ROWS; r++) { const z = HEAD - r * H; F.hole(f, i * W, z - H + .6, i * W + W, z + .6, [i * W + .72, z - 2.5, i * W + W - .72, z], .5, { wall, side: plain, pane: pick(panes, .3, k, i, r) }); } }
    F.rect(f, 0, HEAD + .6, f.l, TOP, 0, wall).rect(f, 0, 33, f.l, FOOT, 0, wall);
  });
  F.cornice(tower, [[0, TOP], [-.45, TOP], [-.45, ROOF]], plain); F.flat(tower.map((p) => [...p, ROOF]), gravel);
  for (const [a0, a1, b0, b1, z] of [[4, 11, -10, -2, 126.7], [6, 10, 3, 11, 128], [12, 15.5, -4, 4, 126.6]]) F.prism(rect(a0, a1, b0, b1), ROOF, z, plain, gravel);

  // two tracks for the glass lifts up the Hastings Street side, and the shaft that carries on above the roof
  const f = frame(pt(-A, -SHAFT), pt(-A, SHAFT)), mid = SHAFT; const cut = [[mid - 3.75, mid - .75], [mid + .75, mid + 3.75]];
  for (const [u0, u1] of [[0, cut[0][0]], [cut[0][1], cut[1][0]], [cut[1][1], 2 * SHAFT]]) F.block(f, u0, 33, u1, 133, -1.3, .35, plain, { under: false });
  for (const [u0, u1] of cut) { F.rect(f, u0, 33, u1, 133, -1.3, dark); for (const u of [u0 + .5, u1 - .6]) F.bar(f, u, 33, u + .1, 133, -1.3, -1.1, frameC); }
  F.prism(rect(-A + 1.3, -A + 2 * SHAFT + .3, -SHAFT, SHAFT), ROOF - .5, 133, plain);

  // the lookout, turned from its outline: [radius, height] from the drum on top down to the shaft
  const N = 40, ring = (r, z, i, n = N) => { const a = i / n * Math.PI * 2 + .04; return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, z]; };
  const turn = (r0, z0, r1, z1, st, n = N) => { for (let i = 0; i < n; i++) F.quad(ring(r1, z1, i, n), ring(r1, z1, i + 1, n), ring(r0, z0, i + 1, n), ring(r0, z0, i, n), typeof st === 'function' ? st(i) : st); };
  turn(.01, 158.6, 9.2, 158.4, gravel); turn(9.4, 158.8, 9.4, 153.2, rim); turn(9.2, 158.4, 9.4, 158.8, rim); turn(9.4, 153.3, 19.1, 150.5, rimLow); turn(19.1, 150.7, 19.4, 150.7, rim);
  turn(19.4, 150.7, 19.4, 147.7, rim); turn(19.4, 147.7, 18.7, 147.6, belly); turn(18.7, 147.6, 17.8, 144.4, (i) => pick(look, .45, 1, i), 80); turn(17.8, 144.4, 18.3, 144.4, rimLow); turn(18.3, 144.4, 18.1, 142.3, rim);
  turn(18.1, 142.3, 17.4, 142.2, belly); turn(17.4, 142.2, 16.4, 139.2, (i) => pick(look, .5, 2, i), 80); turn(16.4, 139.2, 16.9, 139.2, rimLow); turn(16.9, 139.2, 16.5, 136.7, rim); turn(16.5, 136.7, 14.9, 136.2, belly); turn(14.9, 136.2, 7, 130.4, belly); turn(7, 130.4, 4, 130.4, belly);
  for (const [r0, z0, r1, z1, g] of [[18.8, 147.7, 17.9, 144.4, .06], [17.5, 142.3, 16.5, 139.2, .06]]) for (let i = 0; i < 80; i++) { const a = ring(r1, z1, i, 80), b = ring(r0, z0, i, 80), t = i / 80 * Math.PI * 2 + .04, x = -Math.sin(t) * g, y = Math.cos(t) * g; F.quad([a[0] - x, a[1] - y, a[2]], [a[0] + x, a[1] + y, a[2]], [b[0] + x, b[1] + y, b[2]], [b[0] - x, b[1] - y, b[2]], frameC); }
  for (let i = 0; i < N; i++) for (const [r, z] of [[19.05, 147.62], [17.75, 142.22]]) { const [x, y] = ring(r, z, i + .5); s.box(x, y, z - .08, .3, .3, .08, lamp); }

  // lamps along the outer edge of both decks; the real ones change colour for holidays and causes, white here
  for (const [r, z] of [[19.55, 149.2], [18.4, 143.3]]) s.sparks(Array.from({ length: 72 }, (_, i) => [C[0] + Math.cos(i / 36 * Math.PI) * r, C[1] + Math.sin(i / 36 * Math.PI) * r, z]), { c: '#dfe8ff', size: .55 });
  // the mast: a white ladder of steel with three rings, then a pole with the flag
  const leg = (x, y, z0, z1, r) => s.rod([C[0] + x, C[1] + y, z0], [C[0] + x, C[1] + y, z1], r, white, 6);
  for (const [x, y] of [[.55, .55], [-.55, .55], [-.55, -.55], [.55, -.55]]) leg(x, y, 158.4, 181.4, .13); leg(0, 0, 158.4, 181.6, .28); leg(0, 0, 181.6, TIP, .11);
  for (const z of [165.2, 173.4, 181.6]) { const R = (r, h, i) => ring(r, z + h, i, 20); for (let i = 0; i < 20; i++) F.quad(R(1.95, -1, i), R(1.95, -1, i + 1), R(1.95, 0, i + 1), R(1.95, 0, i), white).quad(R(1.95, 0, i), R(1.95, 0, i + 1), R(1.45, 0, i + 1), R(1.45, 0, i), white).quad(R(1.45, -1, i), R(1.45, -1, i + 1), R(1.95, -1, i + 1), R(1.95, -1, i), white).quad(R(1.45, 0, i), R(1.45, 0, i + 1), R(1.45, -1, i + 1), R(1.45, -1, i), white); for (let i = 0; i < 20; i += 5) s.rod(R(1.6, -.5, i), [...C, z - .5], .08, white, 5); }
  s.box(...C, TIP, .35, .35, .4, beacon);

  // Street level: shops and a hall behind clear glass, a sign band above, doors to the sidewalk. Which shop is where is a guess, the words only say what is sold
  const land = (x, y) => s.terrain.ground(x, y), WHAT = { 71: ['BOOKS', 'BOOKS', 'FLOWERS', 'FOOD HALL', 'FOOD HALL', 'COFFEE', 'TAILOR', 'SHOES'], 72: ['TRAVEL', 'KEYS', 'TEA', 'NEWS'] };
  const shops = (g, a, w, lo, hi, i, id) => {
    const say = WHAT[id]?.[i], [x, y] = g(a + w / 2, 0, 1), foot = land(x, y) + .05, head = hi - 1.05; if (!say || head - foot < 2.7) return false; const hall = say === 'FOOD HALL', h = .42, u = a + w / 2, b = a + (id === 72 && !i ? 2.2 : .35);        // the room round the corner needs its place
    F.rect(g, a, lo - 2, b, hi, 0, wall).rect(g, a + w - .35, lo - 2, a + w, hi, 0, wall).rect(g, b, head, a + w - .35, hi, 0, wall).quad(g(b, lo - 2, 0), g(b, lo - 2, -.5), g(b, hi, -.5), g(b, hi, 0), plain).quad(g(a + w - .35, lo - 2, -.5), g(a + w - .35, lo - 2, 0), g(a + w - .35, hi, 0), g(a + w - .35, hi, -.5), plain).quad(g(b, head, -.5), g(a + w - .35, head, -.5), g(a + w - .35, head, 0), g(b, head, 0), plain);
    room(F, s, g, b, a + w - .35, foot, head, { d: -.45, deep: i === (id === 71 ? 7 : 0) ? 1.5 : 4.2, kind: hall ? 'lobby' : 'shop', id: id + i, doors: hall ? [u - 2.35, u + .05] : [i % 2 ? a + .8 : a + w - 3.1], bar: frameC, land }); if (hall && i === 3) return true;
    F.block(g, a + .5, head + .12, a + w - .5, head + .82, 0, .08, sign, { back: false }); letters(F, g, say, u - textWidth(say, h) / 2, head + .26, h, .1, word, 1.1); return true;
  };

  // podium: four floors of offices and shops, higher towards Cordova Street, with a leaning glass front to Hastings Street
  const P1 = 38.7, main = rect(-20.6, 41.3, -23.8, 23.4), bands = (g, z0, z1, id, floor = 4.9) => {
    const n = Math.max(1, Math.round((z1 - z0 - 1) / floor)), h = (z1 - z0 - 1) / n, m = Math.max(1, Math.round(g.l / 6.2)), w = g.l / m; F.rect(g, 0, z1 - 1, g.l, z1, 0, wall);
    for (let k = 0; k < n; k++) for (let i = 0; i < m; i++) {
      const lo = z0 + k * h, a = i * w, box = [a + .45, lo + 1.5, a + w - .45, lo + h - .9]; if (!k) { if (!shops(g, a, w, lo, lo + h, i, id)) F.hole(g, a, lo, a + w, lo + h, [a + .45, lo + .3, a + w - .45, lo + h - .9], .6, { wall, side: plain, pane: pick(shop, .8, id, i, k) }); continue; }
      // three panes to an office window, a pale sill, and here and there a blind let down
      F.hole(g, a, lo, a + w, lo + h, box, .6, { wall, side: plain, pane: pick(panes, .35, id, i, k) }).bars(g, box, 3, 1, -.6, .07, frameC).block(g, box[0] - .06, box[1] - .14, box[2] + .06, box[1], -.5, .07, sill, { back: false }); for (let j = 0; j < 3; j++) if (rnd(id, i, k, j) < .2) { const x = box[0] + j * (box[2] - box[0]) / 3; F.rect(g, x + .05, box[3] - (box[3] - box[1]) * (.25 + .5 * rnd(i, k, j)), x + (box[2] - box[0]) / 3 - .05, box[3], -.57, blind); }
    }
  };
  const [SE, NE, NW, SW] = wallsOf(main); bands(NE, 12.9, P1, 71); bands(NW, 14.6, P1, 72); F.rect(SE, 0, low, SE.l, P1, 0, wall).rect(SW, 0, low, SW.l, P1, 0, wall).rect(NE, 0, low, NE.l, 12.9, 0, plain).rect(NW, 0, low, NW.l, 14.6, 0, plain);
  F.cornice(main, [[0, P1], [-.4, P1], [-.4, P1 - .5]], plain); F.flat(main.map((p) => [...p, P1 - .4]), gravel);
  F.prism(rect(24.5, 38.5, -20, 20), P1 - .5, 43.1, wall, gravel); for (const [u0, u1] of [[.5, 17], [17.4, 29.6], [30, 46.4]]) canopy(F, s, NE, u0, u1, 18.05, 3.2, frameC, { thick: .28 });
  // the glass front: upright to 33 m, then sloping back to the tower
  const front = frame(pt(-30.4, -17.5), pt(-30.4, 23.4)), n = 14, w = front.l / n;
  F.glazing(front, 0, front.l, 25.2, 33.2, { bay: w, floor: 2.7, list: sky, lit: .5, id: 81, line: frameC, w: .09 });
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const q = (u, t) => front(u, 33.2 + 3 * t, -9.8 * t); F.quad(q(i * w, k / 3), q(i * w + w, k / 3), q(i * w + w, k / 3 + 1 / 3), q(i * w, k / 3 + 1 / 3), pick(sky, .4, 82, i, k)); if (!k) s.rod(q(i * w, 0), q(i * w, 1), .07, frameC, 4); }
  for (const [b, turned] of [[-17.5, true], [23.4, false]]) { const p = [pt(-30.4, b), pt(-20.6, b)], g = turned ? frame(p[1], p[0]) : frame(p[0], p[1]), hi = turned ? 0 : 9.8, lo = 9.8 - hi; F.rect(g, 0, 25.2, 9.8, 33.2, 0, wall).tri(g(0, 33.2), g(9.8, 33.2), g(hi, 36.2), wall); if (lo < 0) break; }
  const base = rect(-38.2, -30.4, -17.3, 23.4), street = frame(base[3], base[0]); F.flat(rect(-38.2, -20.6, -17.3, 23.4).map((p) => [...p, 25.2]), gravel);
  F.glazing(street, 0, street.l, 19, 24, { bay: 2.9, floor: 5, list: shop, lit: .85, id: 83, line: frameC, foot: 5, d: -.9, out: -.7 }); F.block(street, 0, 23.9, street.l, 25.3, -1, 0, plain); for (let i = 0; i <= 7; i++) F.block(street, i * street.l / 7 - .35, 14, i * street.l / 7 + .35, 23.9, -.9, -.05, plain, { top: false });
  for (const [g, z] of [[frame(pt(-20.6, -17.3), pt(-38.2, -17.3)), 25.3], [frame(pt(-38.2, 23.4), pt(-20.6, 23.4)), 25.3]]) {
    F.rect(g, 0, low, g.l, z, 0, wall); const [x, y] = g(g.l / 2, 0, 1), foot = land(x, y); for (let u = 4.4; u < g.l - 1; u += 4.4) F.rect(g, u - .03, low, u + .03, z, .012, joint); F.rect(g, 0, foot + 4.2, g.l, foot + 4.26, .012, joint);
    // posters behind glass and a service door on the blank side walls (guessed)
    for (let i = 0; i < 3; i++) { const u = 1 + i * 4.4, c = foot + 1; F.block(g, u, c, u + 2.4, c + 2.6, 0, .12, frameC, { back: false }).rect(g, u + .1, c + .1, u + 2.3, c + 2.5, .13, poster[i]).rect(g, u + .3, c + .5, u + 2.1, c + 1.1 + i * .3, .14, poster[(i + 1) % 3]).rect(g, u + .3, c + 2, u + 1.5, c + 2.15, .14, word); }
    F.block(g, 14.4, foot - .5, 15.7, foot + 2.3, 0, .06, frameC, { back: false }).rect(g, 14.5, foot - .5, 15.6, foot + 2.2, .07, plain);
  }
  F.done();

  // what stops a rider or a plane
  s.solid(main, P1); s.solid(tower, TOP); s.solid(rect(-38.2, -20.6, -17.3, 23.4), 25.2); for (const r of [7, 17.5]) s.solid(Array.from({ length: 20 }, (_, i) => ring(r, 0, i, 20).slice(0, 2)), r === 7 ? 158.4 : TOP);

  // panel joints, only close by
  near(s, C, 380, (d) => { const E = new Front(d); faces.forEach((g, k) => { for (let i = 0; i <= 8; i++) if (k !== 3 || i < 4 || i > 5) { if (k === 3 && i === 4) continue; E.rect(g, i * W - .04, FOOT, i * W + .04, TOP, .012, joint); } for (let r = 0; r <= ROWS + 1; r++) { const z = r > ROWS ? TOP - .9 : HEAD + .6 - r * H; for (const [u0, u1] of k === 3 ? [[0, A - SHAFT], [A + SHAFT, g.l]] : [[0, g.l]]) E.rect(g, u0, z - .035, u1, z + .035, .012, joint); } }); E.done(); });

  // the lifts take about 40 seconds up and stop a while at both ends
  const cabin = (k) => { k.box(2.3, .16, 2.1, white, 0, 0, 0); k.box(2.3, .16, 2.1, white, 0, 2.7, 0); k.box(2.1, 2.5, 1.9, { c: '#8a7a5e', r: .1, m: .3, glow: .8 }, 0, 1.35, 0); for (const [x, z] of [[-1.1, 1], [1.1, 1], [0, 1.02], [-1.1, -1], [1.1, -1]]) k.box(.09, 2.7, .09, white, x, 1.35, z); };
  const lifts = [-2.25, 2.25].map((b, i) => { const m = s.part(cabin), [x, y] = pt(-A - .1, b); m.position.set(x, 37, -y); m.rotation.y = -Math.PI * .75; m.userData.t = i * 40; return m; });
  const flag = s.part((k) => { const q = (pos, st) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.add(g, st); }, sheet = (u0, u1, st) => { for (let i = 0; i < 4; i++) { const a = u0 + (u1 - u0) * i / 4, b = u0 + (u1 - u0) * (i + 1) / 4, z = (u) => Math.sin(u * 1.5) * .22 * Math.min(1, u); for (const d of [.012, -.012]) { const p = [[a, 0, z(a) + d], [b, 0, z(b) + d], [b, 3, z(b) + d], [a, 0, z(a) + d], [b, 3, z(b) + d], [a, 3, z(a) + d]]; q((d > 0 ? p : p.reverse()).flat(), st); } } };
    sheet(0, 1.5, red); sheet(1.5, 4.5, white); sheet(4.5, 6, red);
    const half = [[0, 2.62], [.24, 2.2], [.46, 2.3], [.36, 1.72], [.64, 1.98], [.72, 1.84], [1.02, 1.88], [.92, 1.62], [1.06, 1.52], [.6, 1.12], [.66, .94], [.06, 1.02], [.08, .42]], leaf = [...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y)), t = THREE.ShapeUtils.triangulateShape(leaf, []), z = (u) => Math.sin(u * 1.5) * .22;
    for (const d of [.05, -.05]) q(t.flatMap((v) => (d > 0 ? v : [...v].reverse()).flatMap((i) => [3 + leaf[i].x, leaf[i].y, z(3 + leaf[i].x) + d])), red); });
  flag.position.set(C[0], TIP - 3.4, -C[1]); let time = 0;
  s.moving.push((dt, v) => { const d = Math.hypot(v.x - C[0], v.y - C[1]), show = d < 1500; flag.visible = show; for (const m of lifts) m.visible = d < 900; if (!show) return; time += dt; flag.rotation.y = .5 + Math.sin(time * .5) * .18 + Math.sin(time * 1.7) * .05; for (const m of lifts) { const t = (m.userData.t + time) % 110, up = t < 40 ? t / 40 : t < 55 ? 1 : t < 95 ? 1 - (t - 55) / 40 : 0; m.position.y = 36.5 + (up * up * (3 - 2 * up)) * 95; } });
}
