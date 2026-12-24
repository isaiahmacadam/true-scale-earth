// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Siwash Rock, Lumberman's Arch and plain stand-ins for the artworks along the Stanley Park seawall. Shape and height of the
// rock, the arch and the boulder: federal laser scan 2018. Positions of the artworks: OpenStreetMap. Looks: photos on
// Wikimedia Commons. The artworks, above all the poles, belong to their carvers, families and nations: they stay plain
// shapes of the right height until those people agree to more, see DECISIONS.md.
const plain = { c: '#a9acab', r: .8 }, cedar = { c: '#8a6a4c', r: .9 }, stone = { c: '#8b8c88', r: .9 }, log = { c: '#75614c', r: .95 }, cut = { c: '#a58a66', r: .9 };

export const at = { x: -1300, y: 2100, radius: 1700 };

const rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const ring = (x, y, r, n = 8) => Array.from({ length: n }, (_, k) => [x + Math.cos((k + .5) / n * 2 * Math.PI) * r, y + Math.sin((k + .5) / n * 2 * Math.PI) * r]);
const flat = (p) => p.flatMap(([x, y, z]) => [x, z, -y]);

// a stack of uneven outlines joined by broken faces: [height, middle x, y, radius east-west, north-south]
function crag(s, rows, seed, colours, { n = 15, rough = .16, solid = true } = {}) {
  const P = rows.map(([z, x, y, a, b], j) => Array.from({ length: n }, (_, k) => { const t = k / n * 2 * Math.PI, e = 1 + (rnd(k * 1.7 + seed) - .5) * rough * 1.6 + (rnd(k + j * 31 + seed) - .5) * rough; return [x + Math.cos(t) * a * e, y + Math.sin(t) * b * e, z + (rnd(k * 3 + j * 17 + seed) - .5) * rough * 4 * (j > 0 && j < rows.length - 1)]; }));
  for (let j = 0; j < P.length - 1; j++) for (let k = 0; k < n; k++) { const q = (k + 1) % n, c = colours[Math.floor(rnd(k * 5 + j * 13 + seed) * colours.length)]; s.raw(flat([P[j][k], P[j][q], P[j + 1][q]]), c); s.raw(flat([P[j][k], P[j + 1][q], P[j + 1][k]]), c); }
  const top = P.at(-1), [z, x, y] = rows.at(-1); for (let k = 0; k < n; k++) s.raw(flat([top[k], top[(k + 1) % n], [x, y, z + .3]]), colours[0]); if (solid) s.solid(P[1].map((p) => p.slice(0, 2)), z);
}
// a small wind-bent conifer
function bent(s, x, y, z, h, seed) {
  const lean = .5 + rnd(seed), a = [x, y, z], b = [x + lean * h * .16, y + h * .05, z + h]; s.rod(a, b, .09, { c: '#4b3d31', r: .95 }, 5);
  for (let l = 0; l < 7; l++) { const t = .22 + l / 7 * .74, R = h * .30 * (1.12 - t) + .15, c = [0, 1, 2].map((d) => a[d] + (b[d] - a[d]) * t), m = 7; for (let k = 0; k < m; k++) { const u = (k + rnd(seed + l)) / m * 6.283, w = u + .55, r = R * (.7 + rnd(k + l * 9 + seed) * .6); s.raw(flat([[c[0], c[1], c[2] + h * .11], [c[0] + Math.cos(u) * r, c[1] + Math.sin(u) * r, c[2] - .12], [c[0] + Math.cos(w) * r * .8, c[1] + Math.sin(w) * r * .8, c[2] - .05]]), { c: ['#2c4229', '#34502f', '#263a25'][(k + l) % 3], r: .95 }); } }
}

function siwash(s) {                                   // a lone stack 15 m high, sheer to the north, stepping down to the south-west
  const grey = [{ c: '#6d675c', r: .95 }, { c: '#7b7467', r: .95 }, { c: '#5b574e', r: .95 }, { c: '#867d6c', r: .95 }], weed = [{ c: '#3a3521', r: .9 }, { c: '#4a442c', r: .9 }, { c: '#57513a', r: .95 }];
  crag(s, [[-2, -2541.6, 2691.4, 8.2, 8.4], [.9, -2541.6, 2691.6, 6.2, 6.6], [2, -2541.7, 2691.8, 5.4, 5.9]], 3, weed, { n: 17 });
  crag(s, [[1.6, -2541.7, 2691.8, 5.5, 6], [4.5, -2541.8, 2692, 5, 5.6], [7.5, -2541.8, 2692.2, 4.8, 5.2], [10.5, -2541.6, 2692.4, 4.6, 4.9], [12, -2541, 2692.8, 3.9, 4.1], [14.2, -2540.8, 2693, 3.3, 3.3], [15.3, -2540.6, 2693.1, 2.1, 2.3]], 11, grey, { n: 17, rough: .2 });
  crag(s, [[-1.2, -2535.5, 2693.2, 6.5, 5.5], [1.2, -2535.8, 2693, 4.6, 4], [2.6, -2536.2, 2693, 2.6, 2.4]], 29, [...weed, grey[2]], { n: 13, solid: false });
  for (const [x, y, z, h] of [[-2540.6, 2693.6, 15.2, 3.4], [-2541.8, 2692.2, 14.4, 2.6], [-2539.2, 2692.4, 14.3, 2.9], [-2544.2, 2691.4, 11.4, 1.7], [-2541.6, 2688.8, 11, 1.4]]) bent(s, x, y, z, h, x);
}

function arch(s) {                                     // one huge log resting on two leaning ones
  const a = [-690.8, 1998.6], b = [-680.6, 1994.4], g = (p) => s.height(p), z = Math.min(g(a), g(b)), d = [(b[0] - a[0]) / 11, (b[1] - a[1]) / 11], n = [-d[1], d[0]];
  const over = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z + 5.5]; s.rod(over(-.14), over(1.14), .78, log, 14); for (const t of [-.141, 1.141]) s.rod(over(t), over(t + .001), .7, cut, 14);
  for (const [t, k] of [[.17, -1], [.83, 1]]) { const top = over(t), f = [top[0] - d[0] * k * -1.1 + n[0] * .2, top[1] - d[1] * k * -1.1 + n[1] * .2], z0 = g(f); s.rod([f[0], f[1], z0 - .4], [top[0], top[1], top[2] - .5], .62, log, 12); s.solid(ring(f[0], f[1], .75), z0 + 4); }
}

const stand = (s, x, y, h, r, style = plain, base = r * 1.6) => { const z = s.height([x, y]); s.prism(ring(x, y, base), z - .3, z + .25, stone); s.prism(ring(x, y, r), z + .25, z + h, style, { solid: true }); };

export function build(s) {
  siwash(s); arch(s);
  // a life-size seated figure on a boulder just off the wall: plain shape, Elek Imredy, 1972
  crag(s, [[-1.6, -353.4, 2004.6, 2.6, 2.2], [.5, -353.4, 2004.6, 2, 1.7], [1.6, -353.3, 2004.5, 1.2, 1.1]], 41, [{ c: '#8f8d84', r: .95 }, { c: '#a3a096', r: .95 }, { c: '#77756b', r: .95 }], { n: 11, solid: false }); s.prism(ring(-353.3, 2004.5, .32), 1.6, 2.75, plain);
  // the poles at Brockton Point, by height only
  for (const [x, y, h] of [[20, 1643, 12], [21, 1637, 9.5], [22, 1631, 12.5], [22, 1622, 5], [22, 1616, 9], [15, 1625, 4.5], [12, 1637, 9], [-14, 1611, 9]]) stand(s, x, y, h, .42, cedar);
  stand(s, 37, 1594, 4.3, .9); stand(s, 144, 1515, 2.7, .5); stand(s, 230.5, 1708.8, 3.4, .7);        // Shore to Shore 2015, Harry Jerome 1986, the figurehead 1960
}
