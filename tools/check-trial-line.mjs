// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// node tools/check-trial-line.mjs [city] [from] [to] measures how much room there is beside the line of every race: beside
// the one that steers you (guide) and the blue one that you see (painted), against everything that stops a rider in the game.
// Somebody who follows the line has to pass without steering around anything. It also measures the blue line against the
// ground as it is drawn: whether the ground covers it, whether it runs along a curb, and whether it breaks off or stays
// away. And it looks whether somebody who is put back lands on the path or on another level. From and to are metres along
// the full ride, for a part of it. SHOW=1 lists the room to either side as well, and where the blue line leaves a gap for
// the paint on the road. The city has to be built for this, a minute or two for 2 km, so npm test only looks at the places
// that were found so far.
import { readFileSync } from 'node:fs';
import { courses } from '../src/play/trial.js';
import { band, painted, HALF } from '../src/play/trial-signs.js';
import { Rider } from '../src/play/rider.js';
import { world } from './check-roam.mjs';

// m from the line to the nearest solid thing. A wheel reaches .36 m to each side, so somebody on a bike can be .34 m off the
// line and still pass. Where a line is moved, give it .9 m if the way is wide enough: half a metre to be off by.
export const ROOM = .7;
// Where the way itself is narrower: from m to m, the least room there, and why.
export const TIGHT = { seawall: [[178, 181, .6, 'two posts 1.51 m apart, so nobody can be more than .69 m from both']] };
const STEP = .25, FAR = 1.5;

// The blue line may dip this far below the drawn ground, m, for this long, m: a corner of a curb that it crosses.
export const COVER = [.005, .5];
// A step in the ground of more than this, m, within 10 cm across the line is a curb. The line may cross one, which takes up
// to so many metres, but not run along it.
export const CURB = [.05, 1.5];
// The line leaves a gap at a bike symbol or a crossing, up to so many metres. A longer one means that it lies on the yellow
// dashes in the middle of the way, and nobody sees it.
export const GAP = 8;

// How far the nearest thing is that would push a wheel at x, y, up to FAR. The same question that the game asks.
export function room(r, x, y) {
  const free = d => !r.collide(x, y, d).some(p => Math.abs(p) > 1e-4);
  if (free(FAR)) return FAR;
  let a = 0, b = FAR;
  while (b - a > .005) { const d = (a + b) / 2; if (free(d)) a = d; else b = d; }
  return a;
}

// Neighbouring places that are too narrow are one spot, with the narrowest of them.
export function spots(rows, tight = []) {
  const out = [];
  for (const q of rows) {
    if (Math.min(q.guide, q.painted) >= (tight.find(([a, b]) => q.m >= a && q.m <= b)?.[2] ?? ROOM)) continue;
    const last = out.at(-1);
    if (!last || q.m - last.to > 3) out.push({ ...q, from: q.m, to: q.m });
    else {
      const narrower = Math.min(q.guide, q.painted) < Math.min(last.guide, last.painted) ? { m: q.m, thing: q.thing, sides: q.sides } : {};
      Object.assign(last, narrower, { to: q.m, guide: Math.min(q.guide, last.guide), painted: Math.min(q.painted, last.painted) });
    }
  }
  return out;
}

// The ground as it is drawn: triangles by the square metre, only near the route. The wheels use a simpler ground, where a
// curb is as low as the street beside it.
function meshes(ride, from, to) {
  const cells = new Map(), key = (x, y) => Math.floor(x) + ',' + Math.floor(y);
  for (let m = Math.max(0, from - 3); m <= Math.min(ride.at.at(-1), to + 3); m++) {
    const g = ride.gate(m);
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) cells.set(key(g.x + i, g.y + j), []);
  }
  return {
    add(X, Y, { pos, idx }) {
      for (let q = 0; q < idx.length; q += 3) {
        const t = [0, 1, 2].map(k => { const v = idx[q + k] * 3; return [X + pos[v], Y - pos[v + 2], pos[v + 1]]; }), [a, b, c] = t;
        const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (Math.abs(area) < 1e-6) continue;
        const x = t.map(p => p[0]), y = t.map(p => p[1]);
        for (let i = Math.floor(Math.min(...x)); i <= Math.max(...x); i++) for (let j = Math.floor(Math.min(...y)); j <= Math.max(...y); j++) cells.get(key(i, j))?.push([...t, area]);
      }
    },
    // the highest one at x, y that isn't above somebody's knees
    at(x, y, z) {
      let best = -Infinity;
      for (const [a, b, c, area] of cells.get(key(x, y)) ?? []) {
        const u = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / area, v = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / area;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const h = u * a[2] + v * b[2] + (1 - u - v) * c[2];
        if (h < z + .7 && h > best) best = h;
      }
      return best;
    },
  };
}

// Stretches of the blue line that somebody can't follow: [what, from m, to m, how much].
export function breaks(rows) {
  const out = [];
  const run = (what, bad, much, least, gap) => {
    let last;
    for (const q of rows) {
      if (!bad(q)) continue;
      if (last && q.m - last[2] <= gap) { last[2] = q.m; last[3] = Math.max(last[3], much(q)); last[4] += STEP; }
      else out.push(last = [what, q.m, q.m, much(q), STEP]);
    }
    for (let i = out.length; i--;) if (out[i][0] === what && out[i][4] <= least) out.splice(i, 1);
  };
  run('covered by the ground', q => q.under > COVER[0], q => q.under, COVER[1], 2);
  run('along a curb', q => q.curb > CURB[0], q => q.curb, CURB[1], 1);
  run('breaks off', q => q.long, () => 0, 0, 1);
  run('left out for the paint on the road', q => q.gap, () => 0, process.env.SHOW ? 0 : GAP, 1);
  return out.map(a => a.slice(0, 4)).sort((a, b) => a[1] - b[1]);
}

function thing(r, W, x, y) {
  let best = 'something', d = Infinity;
  const near = (k, words) => { if (k < d) { d = k; best = words; } };
  for (const [a, b, top, bot, w] of r.trunks ?? []) if (bot < r.z + 1.6 && top > r.z) near(Math.hypot(a - x, b - y) - w, `tree, trunk ${(2 * w).toFixed(2)} m thick at ${a.toFixed(2)}, ${b.toFixed(2)}`);
  for (const b of r.boxes ?? []) {
    const c = Math.cos(b.a), s = Math.sin(b.a), u = Math.abs(c * (x - b.x) + s * (y - b.y)) - b.l, v = Math.abs(c * (y - b.y) - s * (x - b.x)) - b.w;
    if (b.z < r.z + 1.6) near(Math.hypot(Math.max(0, u), Math.max(0, v)), `object ${(2 * b.l).toFixed(2)} by ${(2 * b.w).toFixed(2)} m around ${b.x.toFixed(2)}, ${b.y.toFixed(2)}, turned ${b.a.toFixed(2)}`);
  }
  for (const w of W.wallsNear(x, y, true)) {
    if (w.top < r.z + .35 || w.bot > r.z + 1.6) continue;
    const dx = w.bx - w.ax, dy = w.by - w.ay, t = Math.max(0, Math.min(1, ((x - w.ax) * dx + (y - w.ay) * dy) / (dx * dx + dy * dy || 1)));
    near(Math.hypot(x - w.ax - dx * t, y - w.ay - dy * t), `${w.column ? 'column' : 'wall'} ${w.id ?? ''} ${Math.hypot(dx, dy).toFixed(2)} m long, ${(w.top - r.z).toFixed(1)} m high, at ${(w.ax + dx * t).toFixed(2)}, ${(w.ay + dy * t).toFixed(2)}`);
  }
  return best;
}

export async function measure(city, source, from = 0, to = Infinity) {
  const all = courses(source), ride = all.at(-1), drawn = meshes(ride, from, Math.min(to, ride.finish.m));
  const marks = new Map(), { man, T, W, need } = await world(city, (id, d) => {
    const [i, j] = id.split('_').map(Number);
    marks.set(id, { group: { userData: { ground: { drawing: d.paint?.strokes } } } });
    drawn.add(man.grid[0] + i * man.tile, man.grid[1] + j * man.tile, d.ground);
  });
  W.parked = 0;
  const r = new Rider(W, T), rows = [], painting = { man, tiles: marks };
  let z, ends;
  for (let m = Math.max(ride.start.m, from); m <= Math.min(ride.finish.m, to); m += STEP) {
    const g = ride.gate(m), d = ride.offset(m), x = g.x + g.dy * d, y = g.y - g.dx * d;
    await need(x - 40, y - 40, x + 40, y + 40);
    const p = ride.place(g); r.place(x, y, [x + g.dx, y + g.dy], z ?? p.z); z = r.z;
    r.place(p.x, p.y, [p.x + p.dx, p.y + p.dy], p.z); const level = Math.abs(r.z - z);
    r.place(x, y, [x + g.dx, y + g.dy], z);
    // The blue line runs straight from one whole metre to the next, and moves over to the middle of a painted lane.
    const whole = Math.floor(m), t = m - whole;
    if (!ends || ends[0].m !== whole) {
      const a = ends?.[1].m === whole ? ends[1] : { m: whole, ...band(painting, T, ride, whole, z) };
      ends = [a, { m: whole + 1, ...band(painting, T, ride, whole + 1, a.z) }];
    }
    const [a, b] = ends, mix = k => a[k] + t * (b[k] - a[k]), u = mix('x'), v = mix('y'), across = [];
    for (let i = -5; i <= 5; i++) {
      const s = HALF * i / 5, X = u + s * mix('dy'), Y = v - s * mix('dx'), ground = Math.max(T.surface(X, Y, z + .7), drawn.at(X, Y, z));
      across.push([ground, ground - mix('z') - s * mix('tilt')]);
    }
    const q = { m, level, guide: room(r, x, y), painted: room(r, u, v), under: Math.max(...across.map(p => p[1])) };
    q.curb = Math.max(...across.slice(2).map((p, i) => Math.abs(p[0] - across[i][0])));
    q.long = Math.hypot(b.x - a.x, b.y - a.y) >= 1.25; q.gap = painted(painting, a, b, HALF);
    if (Math.min(q.guide, q.painted) < 1) q.thing = q.guide <= q.painted ? thing(r, W, x, y) : thing(r, W, u, v);
    if (process.env.SHOW && Math.min(q.guide, q.painted) < ROOM) q.sides = Array.from({ length: 25 }, (_, i) => { const s = (i - 12) * .3; return [s, room(r, g.x + g.dy * s, g.y - g.dx * s)]; });
    rows.push(q);
  }
  return { rows, all };
}

export async function check(city, from, to) {
  for (const source of JSON.parse(readFileSync(new URL(`../cities/${city}/trials.json`, import.meta.url)))) {
    const { rows, all } = await measure(city, source, from, to), found = spots(rows, TIGHT[source.id]), legs = all.length > 1 ? all.slice(0, -1) : all;
    for (const s of found) {
      const leg = legs.findIndex(c => s.m <= c.finish.m);
      console.log(`${legs[leg].title}, ${s.m.toFixed(1)} m: ${s.guide.toFixed(2)} m beside the guide, ${s.painted.toFixed(2)} m beside the painted line. ${s.thing}`);
      if (s.sides) console.log('   room m to the right of the route: ' + s.sides.map(([a, b]) => `${a.toFixed(1)}: ${b.toFixed(2)}`).join('  '));
    }
    console.log(`${source.title}: ${found.length} places with less than ${ROOM} m beside the line on ${legs.length} legs, ${((rows.at(-1).m - rows[0].m) / 1000).toFixed(1)} km, ${rows.length} points measured`);
    const broken = breaks(rows), gaps = rows.filter(q => q.gap).length * STEP;
    for (const [what, a, b, much] of broken) console.log(`${legs[legs.findIndex(c => a <= c.finish.m)].title}, ${a} to ${b} m: the blue line ${what}${much ? ', ' + (much * 100).toFixed(0) + ' cm' : ''}`);
    console.log(`${broken.length} places where the blue line is covered, runs along a curb, breaks off or stays away. It leaves ${gaps.toFixed(0)} m free for the paint on the road`);
    const lost = rows.filter(q => q.level > .5);
    if (lost.length) console.log(`${lost.length} points from ${lost[0].m} m to ${lost.at(-1).m} m where somebody who is put back lands on another level. They need an entry in levels`);
    if (found.length || broken.length || lost.length) process.exitCode = 1;
  }
}
if (import.meta.main) await check(process.argv[2] || 'vancouver', ...process.argv.slice(3, 5).map(Number));
