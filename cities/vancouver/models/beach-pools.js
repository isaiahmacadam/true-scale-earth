// The two saltwater pools on the shore and what stands around them: Kits Beach with its pool, stage and posts for
// volleyball, and the pool at Second Beach. Outlines of the pools: OpenStreetMap, 2026. Water and deck levels, the
// posts and the stage: federal laser scan, August 2018. Looks: photos on Wikimedia Commons, 2008 to 2026. Guesses: depth of
// the water, and that the pools stay full in winter.
const deck = { c: '#a9a69e', r: .92 }, rim = { c: '#c9c6bd', r: .85 }, bed = null, picket = { c: '#e4dcc3', r: .7 }, brown = { c: '#5a4636', r: .7 }, line = { c: '#e9ebe8', r: .8 }, lane = { c: '#2f6f86', r: .15 };
const blue = { c: '#5b8fb4', r: .8 }, trim = { c: '#eef0ea', r: .75 }, floor = { c: '#8d8f8e', r: .9 }, black = { c: '#26282b', r: .6 }, red = { c: '#a8322b', r: .7 }, timber = { c: '#8a8175', r: .95 }, steel = { c: '#b9bec0', r: .35, m: .7 }, wood = { c: '#7d6c58', r: .9 };
const slide = { c: '#2f7fc4', r: .4 };

export const at = { x: -2480, y: -1090, radius: 1500 };

const KITS = { top: [[-2774.4, -1208.8], [-2736.9, -1201.1], [-2716.8, -1199], [-2693.7, -1198.6], [-2673.4, -1200.2], [-2654.3, -1202.6], [-2638, -1206.1]], foot: [[-2774.4, -1228.2], [-2735.5, -1237.8], [-2726.3, -1230.4], [-2719, -1228], [-2710.9, -1228.5], [-2702.3, -1231.3], [-2697.1, -1235.7], [-2691.4, -1244.5], [-2659.8, -1242.6], [-2638, -1239.4]], water: 2.5, deck: 2.7 };
const SECOND = [[-2270.2, 1184], [-2223.2, 1164.5], [-2219.7, 1172.8], [-2211.1, 1169.2], [-2203.8, 1167], [-2197.8, 1166.7], [-2193.3, 1167.4], [-2188.8, 1168.7], [-2183.6, 1171.2], [-2184.2, 1174.3], [-2175.7, 1184], [-2173.6, 1189.2], [-2182.8, 1192.5], [-2181.5, 1199.3], [-2182.5, 1204.4], [-2185.6, 1206.1], [-2187.9, 1211.9], [-2193.3, 1214.9], [-2203.1, 1216.2], [-2223.8, 1213.5], [-2226.1, 1209.4], [-2229.4, 1210.4], [-2230.7, 1214.9], [-2248.7, 1212.9], [-2251, 1210], [-2253.6, 1210.8], [-2259.9, 1203.6], [-2265.4, 1195]];

const mix = (a, b, t) => a + (b - a) * t, on = (l, x) => { for (let i = 1; i < l.length; i++) if (x <= l[i][0]) return mix(l[i - 1][1], l[i][1], (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return l.at(-1)[1]; };
const flat = (p) => p.flatMap(([x, y, z]) => [x, z, -y]), hex = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');

function kits(s) {
  const { top, foot, water, deck: z } = KITS, xs = [...new Set([...top, ...foot].map((p) => p[0]).concat(Array.from({ length: 24 }, (_, i) => -2774.4 + i * 5.93)))].filter((x) => x >= -2774.4 && x <= -2638).sort((a, b) => a - b);
  const deep = (x) => Math.min(1, Math.max(.06, (x + 2774.4) / 55)), up = (x) => on(top, x), lo = (x) => on(foot, x), land = (x, y) => [x, y, null];
  // pale and shallow at the west end, turquoise further out
  xs.slice(1).forEach((b, i) => { const a = xs[i]; s.raw(flat([[a, lo(a), water], [b, lo(b), water], [b, up(b), water], [a, lo(a), water], [b, up(b), water], [a, up(a), water]]), { c: hex('#cfeeea', '#4fb9c9', Math.sqrt(deep((a + b) / 2))), r: .07 }); });
  s.run(xs.map((x) => [[x, lo(x), water - deep(x)], [x, up(x), water - deep(x)]]), bed);
  s.run(xs.map((x) => [land(x, lo(x) - 3), [x, lo(x), z]]), deck).run(xs.map((x) => [[x, up(x), z], [x, up(x) + 4.2, z]]), deck);
  for (const [a, b] of [[-2774.4, -2779], [-2638, -2633.5]]) s.run([[land(b, lo(a) - 3), land(b, up(a) + 4.2)], [[a, lo(a) - 3, null], [a, up(a) + 4.2, z]]], deck);
  s.ledges(rim);
  for (const f of [.35, .6, .8]) { const p = xs.filter((x) => x > -2735 && x < -2645).map((x) => [x, mix(lo(x), up(x), f)]); for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; s.raw(flat([[a[0], a[1] - .12, water + .015], [b[0], b[1] - .12, water + .015], [b[0], b[1] + .12, water + .015], [a[0], a[1] - .12, water + .015], [b[0], b[1] + .12, water + .015], [a[0], a[1] + .12, water + .015]]), lane); } }
  const edge = xs.filter((_, i) => i % 3 === 0 || i === xs.length - 1).map((x) => [x, up(x) + 4.1, z]); s.railing(edge, 1.15, picket, 2.4);
  for (let i = 1; i < edge.length; i++) { const [a, b] = [edge[i - 1], edge[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / .3); for (let k = 0; k < n; k++) { const t = k / n, u = (b[0] - a[0]) / L * .05, v = (b[1] - a[1]) / L * .05, x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), q = [[x - u, y - v, z + .1], [x + u, y + v, z + .1], [x + u, y + v, z + 1.1], [x - u, y - v, z + 1.1]]; s.panel(...q, picket).panel(q[1], q[0], q[3], q[2], picket); } }
  for (const x of [-2745, -2700, -2655]) { const y = up(x) + 2.6; for (const [a, b] of [[-.6, -.5], [.6, -.5], [.6, .5], [-.6, .5]]) s.rod([x + a, y + b, z], [x + a * .6, y + b * .6, z + 2], .03, trim, 5); s.box(x, y, z + 1.9, .8, .7, .08, trim).box(x, y + .35, z + 2, .8, .06, .6, trim); }
  s.box(-2683, -1197, z, .9, .9, 2.2, slide); s.panel([-2683.4, -1197.4, z + 2.2], [-2682.6, -1197.4, z + 2.2], [-2682.6, -1200.6, water + .5], [-2683.4, -1200.6, water + .5], slide).panel([-2682.6, -1197.4, z + 2.2], [-2683.4, -1197.4, z + 2.2], [-2683.4, -1200.6, water + .5], [-2682.6, -1200.6, water + .5], slide);
  for (const [x, y] of [[-2728, -1233.5], [-2694.5, -1243], [-2705, -1196], [-2755, -1202]]) { s.rod([x, y, z - .2], [x, y, z + 13], .13, brown, 8); for (const d of [-1, 1]) s.rod([x, y, z + 12.7], [x + d * .9, y, z + 13.2], .05, brown, 5).box(x + d * 1.1, y, z + 13.1, .6, .4, .25, steel); s.lamp(x, y, z + 13, 13, { reach: 26, power: 1.5 }); s.solid([[x - .15, y - .15], [x + .15, y - .15], [x + .15, y + .15], [x - .15, y + .15]], z + 13); }
}

// the open-air stage behind the pool, painted like a river boat: u runs along its back wall, v towards the benches
function stage(s) {
  const P = (u, v, z) => [-2722.6 + .9898 * u - .1426 * v, -1233.4 - .1426 * u - .9898 * v, z], z0 = 2.6, z = 3.2, roof = 5.6, a = -.1431, block = (u0, u1, v0, v1, b, t, st, o) => s.prism([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], b, t, st, o);
  const bow = [P(1, 4.6), P(22, 4.6), P(22, 10.5), ...Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 10; return P(22 - 21 * t, 10.5 + 1.8 * Math.sin(t * Math.PI)); }), P(1, 10.5)]; s.prism(bow, z0 - .3, z, blue, { solid: true, top: floor });
  block(0, 23, 1.4, 4.6, z0 - .3, roof, blue, { solid: true, top: floor }); block(8.6, 14.4, 1.8, 4.2, roof, roof + 2.2, blue); block(8.1, 14.9, 1.5, 4.5, roof + 2.2, roof + 2.45, trim);
  for (const u of [-4.2, 23.4]) { block(u, u + 3.8, 2.6, 6.6, z0 - .3, 5.1, blue, { solid: true }); block(u - .3, u + 4.1, 2.3, 6.9, 5.1, 5.35, floor); }
  for (let u = .4; u < 23; u += 2.22) { const q = P(u, 4.68, 0); s.box(q[0], q[1], z, .16, .12, roof - z, trim, a); if (u < 21) { const w = P(u + 1.11, 4.62, 0); s.box(w[0], w[1], z + .75, .8, .06, 1.1, trim, a).rod([w[0] + .0143, w[1] + .099, z + 1.85], [w[0] - .0043, w[1] - .03, z + 1.85], .4, trim, 14).box(w[0], w[1] - .02, z + .82, .62, .07, 1.0, { c: '#3f6d8f', r: .6 }, a); } }
  s.railing([P(.2, 4.5, roof), P(22.8, 4.5, roof)], 1, trim, 1.5); for (let u = .4; u < 22.8; u += .28) { const q = P(u, 4.5, 0); s.box(q[0], q[1], roof, .09, .04, .95, trim, a); }
  for (const u of [6.4, 16.6]) { const q = P(u, 2.6); s.rod([q[0], q[1], roof], [q[0], q[1], roof + 3.4], .28, black, 12).rod([q[0], q[1], roof + 2.5], [q[0], q[1], roof + 2.9], .3, red, 12); }
  for (const [u, d] of [[1.4, 1], [21.6, -1]]) for (let k = 0; k < 12; k++) { const q = P(u + d * k * .26, 5.3, 0); s.box(q[0], q[1], roof - .2 * (k + 1), .3, 1.1, .06, trim, a); }
  for (let r = 0; r < 7; r++) { const v = 16.5 + r * 1.25; if (v > 21.5) break; const q = P(11.5, v, 0), h = s.terrain.ground(q[0], q[1]) + .15; for (const e of [-8, 0, 8]) { const w = P(11.5 + e, v, 0), g = s.terrain.ground(w[0], w[1]) + .15; s.box(w[0], w[1], g + .42, 7.2, .36, .07, wood, a); for (const o of [-3, 3]) { const f = P(11.5 + e + o, v, 0); s.box(f[0], f[1], g - .1, .12, .3, .52, black, a); } } }
}

// The tennis and basketball courts here come from parks.json, like all others in the city.
function courts(s) {
  const g = (p) => s.terrain.ground(p[0], p[1]) + .15;
  // seven permanent sand courts: the posts stand all year, the nets only from May to September
  for (const [x, y] of [[-2371.8, -1020.3], [-2361.6, -1026.4], [-2350.7, -1006.3], [-2360.8, -1000.2], [-2330.8, -994.3], [-2339.8, -989.4], [-2349.8, -983.3], [-2307.8, -937.3], [-2317.8, -931.4], [-2297.8, -943.3], [-2341.6, -1012]]) { const z = s.terrain.surface(x, y, 20); s.box(x, y, z - .3, .16, .16, 2.85, timber, -.54).solid([[x - .1, y - .1], [x + .1, y - .1], [x + .1, y + .1], [x - .1, y + .1]], z + 2.5); }
  // the outdoor shower on its concrete pad
  { const [x, y] = [-2398, -1106], z = g([x, y]); s.box(x, y, z - .15, 2.6, 2.6, .19, deck, .5).box(x, y, z, .16, .16, 2.4, steel, .5); for (const k of [-1, 1]) s.rod([x, y, z + 2.2], [x + k * .4, y + k * .2, z + 2.15], .03, steel, 6); }
}

function second(s) {
  const water = 3.35, z = 3.5; s.face(SECOND.map(([x, y]) => [x, y, water]), { c: '#62c0cf', r: .07 }); s.ground(SECOND.map(([x, y]) => [x, y, water - .7]), bed); s.ledges(rim); const ring = [...SECOND, SECOND[0]].map(([x, y]) => [x, y, z]); s.coping(ring, .12, .5, rim, { solid: false, sink: .9 });
}

export function build(site) { kits(site); stage(site); courts(site); second(site); }
