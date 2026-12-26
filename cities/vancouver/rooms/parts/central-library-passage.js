// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The passage of the Central Library, between its glass wall and the thin curved wall: a street under a glass roof with a row of small shops,
// each below a round balcony, lanterns on long arms, and tables on the brick floor.
// From photos (2008 to 2016, looked at on 2026-12-24): the wall with its galleries, balconies, lanterns, red chairs, banners in some openings.
// Guessed: what each shop sells and how it looks inside. The names are our own, all of them about books.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { OWN } from '../../../../src/world/inside.js';
import { frame, rnd } from '../../../../src/world/front.js';
import { FINISH } from '../../../../src/world/site.js';
import { BAYS, FIRST, FLOOR, IN, LEVELS, LONG, PORTALS, TURNED, arc, own } from './central-library-plan.js';
import { DECKS, HEADS, PIER, SHOP, THICK, bay, lantern } from './central-library-wall.js';

const { PI, cos, sin, hypot, max, min, floor } = Math, DEEP = 2.95, OPEN = [8, 21];      // how deep shops and galleries are, behind the face of the wall
const stone = { c: '#a88a70', r: .93, finish: FINISH.sandstone }, brick = { c: '#b39c88', r: .88, finish: FINISH.herring }, iron = { c: '#1f2526', r: .45, m: .35 }, tube = { c: '#33463f', r: .4, m: .3 }, clear = { c: '#8fb0b4' }, bulb = { c: '#ffe2b0', glow: 2 }, pale = { c: '#d8cfc0', r: .9 }, sky = { c: '#cfc6b4', r: .95, finish: OWN.ceiling }, slab = { c: '#a39a8c', r: .9, finish: FINISH.concrete }, wood = { c: '#a8774a', r: .5, finish: OWN.wood }, dark = { c: '#5a3f2b', r: .5, finish: OWN.wood }, tiles = { c: '#8c8478', r: .4, finish: OWN.tiles }, steel = { c: '#a9aeae', r: .3, m: .8 }, soil = { c: '#4a3b2e', r: 1 };
const red = { c: '#9c1e19', r: .45 }, grey = { c: '#8f897f', r: .5 };

// Every shop: how many bays it has, its name and what stands below it, the colour of its back wall, what it sells (see WARES), its menu
const SHOPS = [
  { n: 1, say: 'PAPER CUTS', sub: 'cards and pens', wall: '#3f6a73', sells: 'cards' },
  { n: 2, say: 'A TALE OF TWO CRUMBS', sub: 'It was the best of loaves', wall: '#c9a06a', sells: 'bread', menu: ['Best of loaves', 'Worst of scones', 'Far, far butter tart', 'Crumbs, by the bag'] },
  { n: 2, say: 'OVERDUE COFFEE', sub: 'no late fees, just lattes', wall: '#7d4a33', sells: 'coffee', menu: ['Short story  2 sips', 'Novel  a full mug', 'Trilogy  three shots', 'Epic  bring a friend', 'Hot chocolate, cold facts'] },
  { n: 1, say: 'WAR AND PEAS', sub: 'soups and salads', wall: '#6d8450', sells: 'soup', menu: ['Peas, first volume', 'Peas, with mint', 'Soup of the chapter', 'Epilogue: a roll'] },
  { n: 2, say: 'PRIDE AND PHO', sub: 'noodles, universally acknowledged', wall: '#a63a2c', sells: 'soup', menu: ['Pho, single', 'Pho, in want of beef', 'Pho, ten thousand a year', 'Spring rolls and sense'] },
  { n: 1, say: 'DEW DECIMAL', sub: '641.87, juices', wall: '#d08a35', sells: 'juice', menu: ['634.3  Orange', '634.11  Apple', '635.13  Carrot', '000  Water'] },
  { n: 1, say: 'PLOT TWIST', sub: 'pretzels', wall: '#8a5a3a', sells: 'bread', menu: ['Plain. Or is it?', 'Salt, to begin with', 'Cinnamon ending'] },
  { n: 1, say: 'THE FINE PRINT', sub: 'copies and bindings', wall: '#50647c', sells: 'cards' },
  { n: 1, say: 'PRESSED FLOWERS', sub: 'and fresh ones', wall: '#4d6a4a', sells: 'flowers' },
];
const paint = (c, r = .6, glow = 0) => ({ c, r, glow });
const WARES = { cards: ['#c7503f', '#e2c36a', '#4f8792', '#efe6d2', '#7a5f8c', '#6f9160'], bread: ['#c98c47', '#a9692f', '#dcae6c', '#8f5526'], coffee: ['#efe9dd', '#d9cbb4', '#7c4a2c', '#3b2a22'], soup: ['#efe9dd', '#c9d7c2', '#b3533b', '#e4d9c0'], juice: ['#e98f2a', '#d94f2b', '#9bbd4a', '#f0c948'], flowers: ['#d85a7a', '#e9b63e', '#f1ece1', '#9a5fb0', '#d9482f'] }, tones = Object.fromEntries(Object.entries(WARES).map(([k, l]) => [k, l.map((c) => paint(c))]));

// --- things, each one standing at 0, 0 and looking along x
const chair = (c) => (k) => { k.box(.42, .035, .42, c, 0, .455, 0).box(.03, .34, .40, c, -.205, .70, 0); for (const x of [-.18, .17]) for (const z of [-.17, .17]) k.rod([x, .44, z], [x * 1.18, 0, z * 1.18], .011, steel, 3); };
const table = (k) => { k.box(.74, .035, .74, dark, 0, .735, 0).box(.06, .70, .06, iron, 0, .37, 0).box(.5, .03, .07, iron, 0, .015, 0).box(.07, .03, .5, iron, 0, .015, 0); };
const pendant = (k) => { k.rod([0, .28, 0], [0, 1.2, 0], .008, iron, 3).cyl(.05, .17, .2, 10, iron, 0, .18, 0).cyl(.12, .12, .05, 8, bulb, 0, .09, 0); };
const cup = (c) => (k) => { k.cyl(.045, .034, .11, 7, c, 0, .055, 0); }, tray = (k) => { k.box(.30, .015, .40, steel, 0, .008, 0); };
const planter = (k) => { k.cyl(.36, .28, .62, 12, slab, 0, .31, 0).cyl(.33, .33, .02, 12, soil, 0, .61, 0).cyl(.035, .025, 1.5, 6, dark, 0, 1.3, 0); for (let i = 0; i < 46; i++) { const a = i * 2.4, t = i / 46, r = .14 + .55 * sin(PI * (.15 + .8 * t)) * (.6 + .4 * rnd(i)), g = new THREE.SphereGeometry(1, 4, 2).scale(.16, .03, .07); k.add(g, paint(i % 3 ? '#4b6d3c' : '#6a8a4b', .75), cos(a) * r, 1.35 + t * 1.35, sin(a) * r, 0, -a, .4 + rnd(i, 1) * .7); } };
const board = (k) => { for (const d of [-1, 1]) { const g = new THREE.BoxGeometry(.03, .95, .56).rotateZ(d * .2).translate(d * .16, .47, 0); k.add(g, paint('#2a2f2c', .8), 0, 0, 0); } };

export function passage(b) {
  const S = b.k[0], F = S.F, Z = FLOOR, bare = b.bare, put = (f, kind, make, u, d, turn = 0, h = 0, size) => { const [p, q] = own(...f(u, 0, d)); b.put(0, kind, make, p, q, f.a - TURNED - PI / 2 + turn, h, size); }, spot = (f, u, d) => own(...f(u, 0, d)), way = (f) => f.a - TURNED - PI / 2, stop = (f, u0, d0, u1, d1, high = 3) => b.stop(0, ...spot(f, u0, d0), ...spot(f, u1, d1), high);
  const wall = Array.from({ length: BAYS + 1 }, (_, i) => own(...arc(IN, i))), [south, north] = PORTALS.map((p) => p.map((q) => own(...q)));

  // --- the floor, level from end to end
  const line = [south[0], [0, 0], [LONG, 0], north[1], ...wall.slice(FIRST).reverse()]; b.deck(0, line, [], { top: brick });

  // --- the wall, bay by bay, with a gallery behind every tall opening
  const bays = []; for (let i = FIRST; i < BAYS; i++) {
    const f = frame(arc(IN, i + 1), arc(IN, i)); bays[i] = f; if (bare) continue; const l = f.l; bay(F, f, Z, Z - .3, { stone });
    DECKS.forEach((d, k) => {
      const z = Z + d, top = Z + [14, 23.3, 28.2][k], e = -DEEP, q = (u, h, o) => f(u, h, o), T = b.k[[1, 3, 5][k]].F; T.quad(q(0, z, -THICK), q(l, z, -THICK), q(l, z, e), q(0, z, e), slab).quad(q(0, top, e), q(l, top, e), q(l, top, -THICK), q(0, top, -THICK), sky).rect(f, 0, z, l, top, e, pale); for (const u of [.02, l - .02]) if ((i + k) % 4 === 0) T.quad(q(u, z, -THICK), q(u, z, e), q(u, top, e), q(u, top, -THICK), pale);
      const door = l / 2 + (rnd(i, k) - .5) * 1.2; if (rnd(i, k, 2) < .55) T.block(f, door - .5, z, door + .5, z + 2.15, e, e + .04, dark, { back: false }); else T.block(f, door - .8, z + 1, door + .8, z + 2.1, e, e + .04, paint(['#7a8f86', '#b58a56', '#6b7f95'][floor(rnd(i, k, 3) * 3)], .8), { back: false });
      const banner = k === 1 && i % 3 === 1, x = [PIER, l - PIER];
      if (banner) { const c = ['#8f2f2a', '#2f5a66', '#b5832f', '#4f6a3f'][floor(i / 3) % 4]; T.rect(f, x[0] + .2, z + .5, x[1] - .2, Z + HEADS[k] - .25, -.2, paint(c, .95)).rect(f, x[0] + .2, z + .5, x[1] - .2, z + .62, -.19, paint('#e9dfc8', .9)); b.text({ say: ['WONDER', 'LISTEN', 'WANDER', 'RETURN'][floor(i / 3) % 4], f, u: l / 2, z: z + (HEADS[k] - d + .3) / 2, h: 1.02, d: -.17, c: '#f3ead6', up: true, wide: HEADS[k] - d - 1.6, font: 7 }); }
      else if ((i > 15 || (i * 7 + k * 5) % 6 === 0)) { const y = [z, Z + HEADS[k]]; b.G.rect(f, x[0], y[0], x[1], y[1], -.55, clear); T.bars(f, [x[0], y[0], x[1], y[1]], 4, Math.round((y[1] - y[0]) / 1.05), -.55, .05, iron); }
      else if (k) { b.G.rect(f, x[0], z + .06, x[1], z + 1.0, -.3, clear); T.bar(f, x[0], z + 1.0, x[1], z + 1.05, -.33, -.27, tube); }
    });
    // the round balcony: a black band with the sign of the shop, a glass balustrade, and somewhere to look down from
    const out = [[.8, 0], [.95, .55], [1.35, .95], [1.95, 1.12], [l - 1.95, 1.12], [l - 1.35, .95], [l - .95, .55], [l - .8, 0]], Y = [Z + SHOP - .05, Z + 5.12]; F.flat([...out.map(([u, d]) => f(u, Y[0], d))], iron, false); b.k[1].F.flat(out.map(([u, d]) => f(u, Y[1], d)), slab);
    for (let j = 1; j < out.length; j++) { const [p, q] = [out[j - 1], out[j]], w = (z0, z1, st, T = F, o = 0) => T.quad(f(p[0], z0, p[1] + o), f(q[0], z0, q[1] + o), f(q[0], z1, q[1] + o), f(p[0], z1, p[1] + o), st); w(Y[0], Y[1], iron); w(Y[1] + .06, Y[1] + .98, clear, b.G); const [m, n] = [p, q].map((e) => [...own(...f(e[0], 0, e[1]))]); b.k[1].rod([...m, 1.05], [...n, 1.05], .03, tube, 5); if (j > 1) b.k[1].rod([...m, 0], [...m, 1.05], .016, tube, 4); }
  }
  shops(b, bays, { put, spot, way, stop });

  // --- lanterns at every pier, and lamps in the galleries that the ceiling doesn't show
  for (let i = FIRST; i <= BAYS; i++) { const f = bays[min(i, BAYS - 1)], u = i === BAYS ? .12 : f.l; if (i > FIRST) put(f, 'lantern', lantern({ iron, bulb }), u, 1.7, 0, 5.05); }

  // --- tables: rows along the shops, red chairs and grey ones, the way along the glass wall stays free
  const taken = []; for (let i = FIRST; i < BAYS; i++) { const f = bays[i]; for (let r = 0; r < 4; r++) for (const s of [.27, .77]) {
    const d = 3.5 + r * 2.45 + (rnd(i, r, s * 9) - .5) * .5, p = spot(f, f.l * s + (r % 2 ? .9 : 0) + (rnd(i, r, s * 7) - .5) * .5, d); if (p[1] > -5.4 || p[0] < 1 || p[0] > 62 || (i + r) % 5 === 4 || taken.some((o) => hypot(o[0] - p[0], o[1] - p[1]) < 2.1)) continue; taken.push(p); const turn = way(f) + (rnd(i, r, 3) - .5) * .25; b.put(0, 'passage table', table, ...p, turn); b.solid(0, p[0] - .36, p[1] - .36, p[0] + .36, p[1] + .36, .8); if (rnd(i, r, s, 8) < .5) b.put(0, 'cup0', cup(tones.coffee[0]), p[0] + .15, p[1] - .1, 0, .753);
    const n = 2 + floor(rnd(i, r, s * 5) * 2.6), about = []; for (let j = 0; j < n; j++) { const a = turn + [0, PI, PI / 2, -PI / 2][j], q = [p[0] + cos(a) * .70, p[1] + sin(a) * .70], look = a + PI + (rnd(i, r, j) - .5) * .4, c = rnd(i, r, s * 3, j) < .68; b.put(0, c ? 'red chair' : 'grey chair', chair(c ? red : grey), ...q, look); const t = b.seat(0, ...q, .47, look, [p[0] + cos(a) * 1.4, p[1] + sin(a) * 1.4], .19, .753); if (rnd(i, r, j, s * 11) < .46) about.push([q, look, t]); }
    about.forEach(([q, look, t], j) => b.person({ k: 0, u: q[0], v: q[1], way: look, seat: t, high: .47, clip: about.length > 1 ? 'sitTalk' : j % 2 ? 'sitPhone' : 'sit', hours: OPEN }));
  } }
  for (const [i, u, d] of [[8, .2, 1.3], [11, .2, 1.3], [14, .2, 1.3], [17, .2, 1.3]]) { const p = spot(bays[i], u, d); b.put(0, 'planter', planter, ...p, i); b.solid(0, p[0] - .3, p[1] - .3, p[0] + .3, p[1] + .3, .7); }
  for (const [i, u, d, n] of [[10, 5.2, 3.0, 3], [13, 3.0, 2.5, 2], [16, 3.4, 2.7, 2], [8, 1.2, 6.4, 3], [18, 2.0, 3.6, 2]]) for (let j = 0; j < n; j++) { const c = spot(bays[i], u, d), a = j / n * 2 * PI + i; if (taken.some((o) => hypot(o[0] - c[0], o[1] - c[1]) < 1.55)) continue; const p = [c[0] + cos(a) * .48, c[1] + sin(a) * .48]; b.person({ k: 0, u: p[0], v: p[1], way: a + PI, clip: ['talk', 'listen', 'listen'][j], hours: OPEN }); }
}

// The shops: a round front of glass with an open door in its flat middle, a counter, and behind it what they sell
function shops(b, bays, { put, spot, way, stop }) {
  const F = b.k[0].F, Z = FLOOR, bare = b.bare; let i = FIRST; SHOPS.forEach((s, id) => {
    const first = i, last = i + s.n - 1, back = paint(s.wall, .8), T = tones[s.sells]; for (let j = first; j <= last; j++) {
      const f = bays[j], l = f.l, open = j === last, e = -DEEP, top = Z + SHOP - .06, lo = .35, hi = l - .35, m = l / 2, left = j === last, right = j === first, gap = open ? [m - .85, m + .85] : null;
      // what you bump into: the round front, the counter, the walls beside it. A shop of two bays is one room
      const out = [[.8, -.05], [.95, .42], [1.35, .80], [1.95, .97], [l - 1.95, .97], [l - 1.35, .80], [l - .95, .42], [l - .8, -.05]]; for (let q = 1; q < out.length; q++) { const [p, r] = [out[q - 1], out[q]]; if (q === 4 && gap) { stop(f, p[0], p[1], gap[0], p[1]); stop(f, gap[1], r[1], r[0], r[1]); b.door(0, ...spot(f, gap[0], p[1]), ...spot(f, gap[1], p[1])); } else stop(f, ...p, ...r); } stop(f, 0, .02, .8, .02); stop(f, l - .8, .02, l, .02); if (left) stop(f, lo - .3, 0, lo - .3, e); if (right) stop(f, hi + .3, 0, hi + .3, e); stop(f, 0, -1.05, .8, -1.05); stop(f, l - .8, -1.05, l, -1.05); stop(f, .8, 0, .8, -1.05); stop(f, l - .8, 0, l - .8, -1.05); const goods = s.sells === 'cards' || s.sells === 'flowers'; stop(f, 0, goods ? -2.35 : -1.35, l, goods ? -2.35 : -1.35, 1.2);
      if (bare) continue;
      F.quad(f(0, Z + .012, .97), f(l, Z + .012, .97), f(l, Z + .012, e), f(0, Z + .012, e), goods ? wood : tiles).quad(f(0, top, e), f(l, top, e), f(l, top, 1), f(0, top, 1), paint('#c9bfae', .9)).rect(f, 0, Z, l, top, e, back); for (const [on, u] of [[left, lo - .32], [right, hi + .32]]) if (on) F.quad(f(u, Z, 0), f(u, Z, e), f(u, top, e), f(u, top, 0), back);
      for (let q = 1; q < out.length; q++) { const [p, r] = [out[q - 1], out[q]], parts = q === 4 && gap ? [[p, [gap[0], p[1]]], [[gap[1], r[1]], r]] : [[p, r]]; for (const [a, c] of parts) { b.G.quad(f(a[0], Z + .1, a[1]), f(c[0], Z + .1, c[1]), f(c[0], top, c[1]), f(a[0], top, a[1]), clear); F.quad(f(a[0], Z, a[1] + .02), f(c[0], Z, c[1] + .02), f(c[0], Z + .14, c[1] + .02), f(a[0], Z + .14, a[1] + .02), iron); } }
      const S = b.k[0], bar = (u, d, z0, z1, r = .035) => S.rod([...spot(f, u, d), z0], [...spot(f, u, d), z1], r, iron, 4); out.slice(1, -1).forEach(([u, d]) => bar(u, d, 0, SHOP - .1)); for (let q = 1; q < out.length; q++) S.rod([...spot(f, ...out[q - 1]), 2.72], [...spot(f, ...out[q]), 2.72], .035, iron, 4); if (gap) for (const u of gap) { bar(u, .97, 0, 2.72, .045); }
      if (gap) for (const [u, w] of [[gap[0], -1], [gap[1], 1]]) { b.G.quad(f(u, Z + .05, .92), f(u + w * .8, Z + .05, .92), f(u + w * .8, Z + 2.6, .92), f(u, Z + 2.6, .92), clear); bar(u + w * .06, 1.04, .85, 1.5, .016); }      // doors slid aside
      // sign and light
      b.text({ say: j === first ? s.say : s.sub, f, u: m, z: Z + SHOP + .20, h: j === first ? .27 : .19, d: 1.135, c: j === first ? '#ffe9c4' : '#d9c9a8', glow: j === first ? .9 : .45, wide: l - 3.7, font: [5, 4, 1, 8, 3, 0, 7, 4, 6][id] }); if (s.n === 1) b.text({ say: s.sub, f, u: m, z: Z + 2.84, h: .13, d: 1.02, c: '#efe3cb', glow: .3, wide: 2.0, font: 6 });
      for (const u of [l * .24, l * .5, l * .76]) put(f, 'pendant', pendant, u, -1.0, 0, 2.9); for (const u of [l * .3, l * .7]) b.lamp(0, ...spot(f, u, -1.2), 3.0, 1.1);
      const cabinet = (u0, u1, z0, z1, d0, d1, st) => F.block(f, u0, Z + z0, u1, Z + z1, d0, d1, st), things = (u0, u1, z, d, step, low, high, w = .75) => { for (let u = u0, n = 0; u < u1 - step * .5; u += step, n++) { const r = rnd(id, j, n, z * 20); if (r < .14) continue; F.block(f, u + step * (1 - w) / 2, Z + z, u + step * (1 + w) / 2, Z + z + low + (high - low) * rnd(n, id, z * 9), d, d + .18, T[floor(r * 977) % T.length], { back: false, under: false }); } };
      if (goods) {      // shelves and a table to look through
        for (const h of [.35, .85, 1.35, 1.85, 2.35]) { cabinet(.4, l - .4, h - .03, h, e, e + .42, wood); if (s.sells === 'cards') things(.45, l - .45, h, e + .1, .23, .16, .34); else if (h < 1.5) flowers(F, f, Z, .7, l - .6, h, e + .3, T, id + h * 7); }
        put(f, 'tray', tray, m - 1.1, -1.7, 0, .80); cabinet(1.0, 2.4, 0, .8, -2.0, -1.4, wood); if (s.sells === 'cards') things(1.05, 2.35, .8, -1.85, .2, .06, .22); else flowers(F, f, Z, 1.2, 2.4, .8, -1.7, T, 77); b.solid(0, ...box(spot(f, 1.0, -2.0), spot(f, 2.4, -1.4)), 1);
      } else {
        cabinet(j === last ? .4 : 0, j === first ? l - .4 : l, 0, 1.02, -1.75, -1.35, dark); cabinet(j === last ? .36 : 0, j === first ? l - .36 : l, 1.02, 1.07, -1.80, -1.28, slab);
        cabinet(.9, 2.5, 1.07, 1.10, -1.74, -1.38, steel); things(.95, 2.45, 1.10, -1.66, .2, .07, s.sells === 'bread' ? .13 : .2, .8); cabinet(.9, 2.5, 1.44, 1.46, -1.74, -1.38, steel); b.G.rect(f, .9, Z + 1.07, 2.5, Z + 1.46, -1.37, clear); for (const u of [.92, 2.48]) F.block(f, u - .012, Z + 1.07, u + .012, Z + 1.46, -1.74, -1.38, steel);
        for (const h of [1.25, 1.62]) { cabinet(.5, l - .5, h - .03, h, e, e + .26, wood); things(.55, l - .55, h, e + .04, .17, .1, .24, .7); } cabinet(.5, l - .5, 0, .92, e, e + .5, steel); if (s.sells === 'coffee' || s.sells === 'juice') { cabinet(l - 2.4, l - 1.55, .92, 1.42, e + .05, e + .5, steel); cabinet(l - 2.3, l - 1.65, 1.0, 1.2, e + .5, e + .505, iron); } if (s.sells === 'bread') cabinet(l - 2.5, l - 1.4, .92, 1.2, e + .05, e + .5, iron);
        cabinet(.7, l - .7, 2.15, 3.35, e, e + .05, paint('#20262a', .7)); b.text({ say: j === first ? s.say : s.sub, f, u: m, z: Z + 3.02, h: .17, d: e + .06, c: '#f0c987', glow: .8, wide: l - 1.9, font: 5 }); s.menu?.forEach((t, n) => b.text({ say: t, f, u: m, z: Z + 2.74 - n * .145, h: .085, d: e + .06, c: '#efe9da', glow: .7, wide: l - 2, font: 6 }));
        const p = spot(f, j === last ? l * .62 : l * .4, -2.2); b.person({ k: 0, u: p[0], v: p[1], way: way(f), clip: 'stand', hours: OPEN, role: 'gather', top: s.wall });
        if (j === last) { const q = spot(f, l * .55, -.75); b.person({ k: 0, u: q[0], v: q[1], way: way(f) + PI, clip: 'stand', hours: [9, 20] }); }
      }
      if (s.sells === 'coffee' && j === last) { put(f, 'board', board, .3, 2.0, .2); const g = frame(f(.02, 0, 2.16).slice(0, 2), f(.58, 0, 2.16).slice(0, 2)); for (const [t, h] of [['HOT', .62], ['CHOCOLATE', .47], ['COLD FACTS', .32]]) b.text({ say: t, f: g, u: .28, z: Z + h, h: .09, d: -(h - .47) * .2 + .025, c: '#f5e7c8', wide: .46, font: 5, glow: .1 }); }
    } i += s.n;
  });
}
const box = (a, c) => [min(a[0], c[0]), min(a[1], c[1]), max(a[0], c[0]), max(a[1], c[1])];
function flowers(F, f, Z, u0, u1, h, d, T, id) { for (let u = u0, n = 0; u < u1; u += .34, n++) { const c = T[floor(rnd(id, n) * T.length)]; F.block(f, u - .1, Z + h, u + .1, Z + h + .22, d - .1, d + .1, paint('#5f6a66', .5), { under: false }); for (let k = 0; k < 7; k++) { const a = k * 2.4 + n, r = .13 * Math.sqrt(k / 7), z = h + .3 + rnd(id, n, k) * .14, x = u + cos(a) * r, y = d + sin(a) * r; F.block(f, x - .035, Z + z, x + .035, Z + z + .06, y - .035, y + .035, c, { under: false }); F.rect(f, x - .008, Z + h + .2, x + .008, Z + z, y, paint('#55733f', .8)); } } }
