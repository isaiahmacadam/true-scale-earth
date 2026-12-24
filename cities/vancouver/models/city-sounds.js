// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Sounds that belong to Vancouver and to no other city. Only sound, nothing to see. The source of each, looked up on 2026-12-23:
// - The Nine O'Clock Gun near Brockton Point fires every day at 21:00: https://en.wikipedia.org/wiki/9_O%27Clock_Gun (place from there too)
// - Ten horns on the hotel roof at Canada Place play the first four notes of "O Canada" at noon, in about six seconds:
//   https://globalnews.ca/news/2513044/who-maintains-vancouvers-10-heritage-horns (2016). The anthem is from 1880. The key and the
//   exact spot on the roof are our guess.
// - Older crossing signals call "cuckoo" for walking north and south and "peep" for east and west: https://vancouver.ca/files/cov/2023-629-release.pdf
//   Which crossings have one is not known here, so about half of them do. That is a guess. Downtown, "north" is along Granville Street.
// How often a ship sounds its horn, and where, is our own design. Every sound is made in code, nothing is recorded.
const GUN = { x: 253.5, y: 1495, z: 4 }, HORNS = { x: 604, y: 330, z: 78 }, ROADS = [[900, 1150], [1500, 900], [300, 1700], [-1500, 2250]];
const F = { F3: 174.6, A3: 220, C4: 261.6, F4: 349.2, C3: 130.8 };

export const gun = { bus: 'city', level: -9, near: 120, reach: 7000, keep: 4, make: (k) => {
  const s = 3.2, d = k.empty(s); k.add(d, k.shape(k.filter(k.noise(.5), 'low', 900, .6), [[0, 0], [.003, 1], [.05, .35], [.5, 0]]), .01, 2.2); k.add(d, k.shape(k.tone(1.1, [[0, 78], [.3, 46], [1.1, 34]], [1, .4, .15]), [[0, 0], [.008, 1], [.35, .5], [1.1, 0]]), .01, .7);
  for (const [t, g] of [[.55, .5], [.95, .34], [1.4, .22]]) k.add(d, k.shape(k.filter(k.noise(1.5), 'low', 420, .6), [[0, 0], [.05, 1], [.5, .4], [1.5, 0]]), t, g); return d;      // the shot, then the city and the mountains give it back
} };
export const horns = { bus: 'city', level: -11, near: 90, reach: 6500, keep: 4, make: (k) => {
  const d = k.empty(6.4), parts = [1, .85, .75, .5, .32, .2, .1]; let t = .02;
  for (const [low, len] of [[F.A3, 1.7], [F.C4, 1.25], [F.C4, .5], [F.F3, 2.2]]) { for (const [m, g] of [[1, 1], [.5, .7], [1.26, .5], [1.5, .5]]) k.add(d, k.shape(k.tone(len, [[0, low * m * .975], [.12, low * m], [len, low * m]], parts, .2), [[0, 0], [.07, 1], [len - .16, .92], [len, 0]]), t, g); t += len + .05; } return d;
} };

export const at = { x: HORNS.x, y: HORNS.y, radius: 1 };

export function build(s) {
  let was = null, ship = 100, call = 0, here = -1;
  // the crossing nearest to you, as long as people may start to walk
  const crossing = (S, w, dt) => {
    if ((call -= dt) > 0 || !S.net || S.clock === undefined) return; call = 1.35; here = S.net.signalAt(w.x, w.y, 45); if (here < 0 || here * 7 % 11 > 5) return; const c = S.net.signals[here];
    for (const phase of [0, 1]) { const [now, left] = S.net.light(here, phase, S.clock); if (now || left < 7) continue; const a = c.axis + phase * Math.PI / 2, north = Math.abs(Math.cos(a - 1.18)) > .7071, side = Math.floor(S.clock / 1.35) % 2 ? 8 : -8; S.play(north ? 'cuckoo' : 'peep', { x: c.x + Math.cos(a + 1.571) * 8 + Math.cos(a) * side, y: c.y + Math.sin(a + 1.571) * 8 + Math.sin(a) * side, z: (w.z || 0) + 2.5, gain: w.night > .5 ? .35 : .6 }); }
  };
  s.moving.push((dt, w) => {
    const S = w.sound; if (!S?.learn) return; if (was === null) { S.learn('gun', gun); S.learn('noon-horns', horns); was = -1; } if (!w.playing) return; crossing(S, w, dt);
    const on = Math.floor(w.hour * 4); if (on !== was) { if (was >= 0 && on === 84) S.play('gun', GUN); if (was >= 0 && on === 48) S.play('noon-horns', HORNS); was = on; }       // also when you set the clock to that quarter of an hour
    if ((ship -= dt) < 0) { ship = 240 + Math.random() * 300; const [x, y] = ROADS[Math.random() * ROADS.length | 0]; S.play('ship-horn', { x, y, z: 12 }); }
  });
}
