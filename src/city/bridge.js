// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: Claude Opus 5.6, GPT Astra 6.3
// Crossings, exposed edges and paint on a deck. Loaded with seams.js by the tile worker.
import { tops } from './tops.js';

export function depths(below, dz, deck) {
  // A bridge is drawn 1.5 m thick. Where people pass below, it leaves them their height, as real ones do: HEAD over the floor there, as far as SLIM allows. A low one is as thin as THIN, so that there is ROOM for a person
  const HEAD = 2.95, SLIM = .65, THIN = .45, ROOM = 2.3;
  // Set the maximum depth at the crossing, then carry it along the span. Choosing the nearest
  // floor point independently at each vertex put a step in the soffit at every change of sample.
  const depth = (h) => Math.max(Math.min(SLIM, Math.max(THIN, h - ROOM)), h - HEAD);
  const limits = below.map(([x, y, floor]) => [x, y, floor, depth((deck(x, y) ?? Infinity) - floor)]);
  return (x, y, thick) => {
    let allowed = thick, z;
    for (const [u, v, floor, limit] of limits) {
      const m = (u - x) ** 2 + (v - y) ** 2;
      if (m >= 196) continue;
      z ??= dz(x, y);
      const thin = Math.min(limit, depth(z - floor)), t = Math.max(0, (Math.sqrt(m) - 9) / 5);
      allowed = Math.min(allowed, thin + (thick - thin) * t * t * (3 - 2 * t));
    }
    return allowed;
  };
}

// Whether an edge needs a railing is decided on the original line. Add detail only to the
// visible faces where a straight chord misses the road or the underside by more than 2 cm.
export function profile(run, road, foot) {
  const out = [run[0]];
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1], b = run[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    for (let j = 1; j < n; j++) {
      const t = j / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      if ([road, foot].some((z) => Math.abs(z(...q) - (1 - t) * z(...a) - t * z(...b)) > .02)) out.push(q);
    }
    out.push(b);
  }
  return out;
}

function walls(caps, right, wall, strip, bed, turn) {
  // Paired faces and square ends. Keep heights on the centre line: a step sideways at a deck edge may read the bank below.
  return (p, half, bottom, top, material, cap = true, base = false) => {
    const l = right(p, -half), r = right(p, half), low = p.map((q) => bottom(...q)), high = p.map((q) => top(...q));
    // From afar one wall with a top is enough: nobody sees its thickness, its ends or the lip.
    if (!turn) { wall(p, (x, y, i) => low[i], (x, y, i) => high[i], material, true); if (cap) strip(l, r, (x, y, i) => high[i], material, 0); return; }
    // A way crossing below can split the line. Keep a common section there and only cap exposed ends.
    for (const i of [0, p.length - 1]) {
      const key = [...p[i], half, low[i], high[i]].map((v) => Math.round(v * 1000)).join(), other = caps.get(key);
      if (other) {
        const [a, b] = other.edge;
        if ((a[0] - b[0]) * (l[i][0] - r[i][0]) + (a[1] - b[1]) * (l[i][1] - r[i][1]) > 0) { l[i] = a; r[i] = b; }
        else { l[i] = b; r[i] = a; }
        caps.delete(key);
      } else caps.set(key, { edge: i ? [l[i], r[i]] : [r[i], l[i]], lo: low[i], hi: high[i], material });
    }
    const lo = (x, y, i) => low[i], hi = (x, y, i) => high[i];
    wall(l, lo, hi, material); wall(r.toReversed(), (x, y, i) => low.at(-1 - i), (x, y, i) => high.at(-1 - i), material);
    if (cap) strip(l, r, hi, material, 0);
    // Above open space the outside lip is visible from below. No bottom face inside the bank. Its joints run on from the underside of the deck.
    if (base) {
      const inside = right(p, .02);      // only the overlap needed to meet the deck
      const buried = low.map((z, i) => z < Math.min(bed(...l[i]), bed(...r[i])) - .2);
      let start = 0;
      for (let i = 1; i <= p.length; i++) {
        if (i < p.length && !(buried[i - 1] && buried[i] && (low[i - 1] + low[i]) / 2 < bed((p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2) - .2)) continue;
        if (i > start + 1) strip(inside.slice(start, i), l.slice(start, i), (x, y, k) => low[start + k], material, turn, -1);
        start = i;
      }
    }
  };
}

export function edges(d, tile) {
  const { T, M, KERB, RAILING, ox, oy, bed, gz, dz, girder, handmade, jump, lines, split, right, wall, strip, bars, railSeg, way, exact } = tile;
  // A cut at a gangway can land in the low part of a side. Continue its curb on the next piece in the same direction.
  const ends = d.dedgek?.some((k) => k & 128) ? new Map() : null;
  if (ends) lines('dedge', (p, k) => {
    if (!(k & 128)) return;
    for (const [a, b] of [[p[0], p[1]], [p.at(-1), p.at(-2)]]) {
      const x = a[0] - b[0], y = a[1] - b[1], l = Math.hypot(x, y); if (l) ends.set(a.join(), [x / l, y / l]);
    }
  });
  const caps = new Map(), solidWall = walls(caps, right, wall, strip, bed, exact && ((x, y) => way(M.deck, x, y)));
  lines('dedge', (p, kind) => {
    const gate = kind & 128, across = kind & 64; kind &= 63;      // 64: a way comes on to the deck here
    if (kind === 3) {      // the abutment: below the end of a bridge the room gets too low for a rider
      const pieces = [[]];
      for (const q of split(p, 3)) {
        if (handmade(q[0] + ox, q[1] + oy)) { if (pieces.at(-1).length) pieces.push([]); }
        else pieces.at(-1).push(q);
      }
      for (const line of pieces) if (line.length > 1) {
        solidWall(line, .18, (x, y) => bed(x, y) - .3, (x, y) => dz(x, y) - .3, M.concrete, false);
        for (let i = 1; i < line.length; i++) railSeg.push(line[i - 1][0] + ox, line[i - 1][1] + oy, line[i][0] + ox, line[i][1] + oy, dz(...line[i]) - .3, bed(...line[i]) - .3);
      }
      return;
    }
    if (kind === 5) {       // a low wall that holds the ground behind a quay, a seat for whoever comes by. The land is on its left
      const bank = ([x, y]) => T.level(ox + x, oy + y, true);
      p = split(p, 2); const l = right(p, -.23), r = right(p, .23), foot = right(p, .7).map(bank), up = right(p, -1.1).map((q, i) => Math.min(foot[i] + 1.3, Math.max(foot[i] + .42, bank(q) + .05))), tops = up.map((_, i) => { const w = up.slice(Math.max(0, i - 2), i + 3); return w.reduce((a, b) => a + b) / w.length; });
      const near = (x, y) => { let n = 0, m = 9e9; for (let i = 0; i < p.length; i++) { const e = Math.hypot(p[i][0] - x, p[i][1] - y); if (e < m) { m = e; n = i; } } return n; }, top = (x, y) => tops[near(x, y)], low = (x, y) => foot[near(x, y)] - .5;
      for (const q of [l, r.toReversed(), [r[0], l[0]], [l.at(-1), r.at(-1)]]) wall(q, low, top, M.concrete); strip(l, r, top, M.concrete, 0);
      for (let i = 1; i < p.length; i++) railSeg.push(p[i - 1][0] + ox, p[i - 1][1] + oy, p[i][0] + ox, p[i][1] + oy, tops[i], foot[i] - .5); return;
    }
    if (kind === 10) {      // two decks at different heights that touch share one wall: it holds the upper one and stands as a parapet above both
      p = split(p, 4); const sides = [right(p, -.9), right(p, .9)], at = p.map((_, i) => sides.map((q) => dz(...q[i]))), low = p.map((_, i) => Math.min(...at[i])), high = p.map((_, i) => Math.max(...at[i]) + .95), l = right(p, -.18), r = right(p, .18), end = p.length - 1;
      const near = (x, y) => { let n = 0, m = 9e9; for (let i = 0; i <= end; i++) { const e = Math.hypot(p[i][0] - x, p[i][1] - y); if (e < m) { m = e; n = i; } } return n; }, base = (x, y) => low[near(x, y)] - 1.5, top = (x, y) => high[near(x, y)];
      for (const q of [l, r.toReversed(), [r[0], l[0]], [l[end], r[end]]]) wall(q, base, top, M.concrete); strip(l, r, top, M.concrete, 0);
      for (let i = 1; i <= end; i++) railSeg.push(p[i - 1][0] + ox, p[i - 1][1] + oy, p[i][0] + ox, p[i][1] + oy, high[i], low[i] - 1.5); return;
    }
    const open = kind === 11; if (open) kind = 0;
    if (kind > 7) {         // on a bridge: 8 a concrete barrier beside a track for bikes, 9 a low curb
      p = split(p, 4); const w = kind === 8 ? .2 : .08, h = kind === 8 ? .8 : .12, l = right(p, -w), r = right(p, w), low = (x, y) => dz(x, y) - .05, top = (x, y) => dz(x, y) + h;
      for (const q of [l, r.toReversed(), [r[0], l[0]], [l.at(-1), r.at(-1)]]) wall(q, low, top, M.concrete); strip(l, r, top, M.concrete, 0);
      if (kind === 8) for (let i = 1; i < p.length; i++) railSeg.push(p[i - 1][0] + ox, p[i - 1][1] + oy, p[i][0] + ox, p[i][1] + oy, dz(...p[i]) + h, dz(...p[i]) - .3); return;
    }
    p = split(p, 6, .06); const stone = kind > 5 ? M.granite : M.concrete, up = open ? .16 : kind === 4 || kind === 7 ? .1 : kind ? .95 : .82; if (kind > 5) kind = 2; const rail = kind === 1, th = [1.5, 1.8, 90, 0, 1.5][kind], own = (x, y) => handmade(x + ox, y + oy);
    // kind 0: a bridge, 1: a railway bridge, 2: a terrace on its wall, 3: the abutment below the end of a bridge, 4: a footbridge, which only gets a kerb, for an open railing stands on it, 6: a terrace in a park, of rough stone, 7: the same where only lawn lies on top, without a parapet, 8 and 9: above
    // a railing stands where the ground, right there or a step outside, lies too low to step down to
    const low = (x, y, ux, uy) => Math.min(bed(x, y), ...[1, -1].map((k) => [x - uy * k, y + ux * k]).filter((q) => !T.rideable(q[0] + ox, q[1] + oy)).map((q) => bed(...q)));
    let run = [];
    const flush = () => { if (run.length > 1) {
      // Only the face below the walking surface survives across a gangway, with no rail or collision.
      if (gate) { wall(run, (x, y) => Math.max(dz(x, y) - girder(x, y, th), bed(x, y) - .2), (x, y) => dz(x, y) + .02, stone, true); run = []; return; }
      const want = run.map(([x, y]) => dz(x, y) + up), top = kind === 2 ? tops(run, want, up > .9 ? .6 : .25) : want, rim = (x, y) => { let n = 0, m = 9e9; for (let i = 0; i < run.length; i++) { const e = Math.hypot(run[i][0] - x, run[i][1] - y); if (e < m) { m = e; n = i; } } return top[n]; };      // a terrace has a straight top
      if (kind === 2) {
        wall(run, (x, y) => Math.max(dz(x, y) - th, bed(x, y) - .2), rim, stone, true);
        strip(right(run, -.12), right(run, .12), rim, stone, 0);
      } else {
        const foot = (x, y) => dz(x, y) - girder(x, y, th);
        const line = exact ? profile(run, dz, foot) : run, crest = (x, y) => dz(x, y) + up;
        solidWall(line, .12, foot, crest, stone, true, true);
        if (open) bars(line, crest);
      }
      // Collision segments have a level top. Follow a sloping terrace in short steps so the low end cannot let a wheel through the high end.
      if (!rail) for (let i = 1; i < run.length; i++) {
        const a = run[i - 1], b = run[i], base = kind === 2 ? bed(...b) - .3 : dz(...b) - Math.min(.8, girder(...b, th));
        const rise = kind === 2 ? top[i] - top[i - 1] : 0, n = Math.max(1, Math.ceil(Math.abs(rise) / .1));
        let x = a[0], y = a[1];
        for (let j = 1; j <= n; j++) {
          const u = a[0] + (b[0] - a[0]) * j / n, v = a[1] + (b[1] - a[1]) * j / n;
          railSeg.push(x + ox, y + oy, u + ox, v + oy, open ? dz(...b) + RAILING : top[i] + .05 - rise * (1 - (j - .5) / n), base);
          x = u; y = v;
        }
      } } run = []; };      // a terrace is solid down to the ground below
    // too low for a railing: a plain side closes the slit between the deck and the ground
    // and along the way, not across it, a curb goes on from where the railing ends
    let side = [], from = null, to = null; const way = (r, i) => { const a = r[i], b = r[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, curb = (q, u) => {
      let n = 1; while (n < q.length && Math.abs((q[n][0] - q[n - 1][0]) * u[0] + (q[n][1] - q[n - 1][1]) * u[1]) > .8 * Math.hypot(q[n][0] - q[n - 1][0], q[n][1] - q[n - 1][1])) n++;
      const c = q.slice(0, n), t = (x, y) => dz(x, y) + KERB; if (n < 2) return; solidWall(c, .12, (x, y) => dz(x, y) - .05, t, stone); return n === q.length;
    };
    const face = () => {
      if (side.length > 1) {
        const most = Math.max(...side.map((q) => dz(...q) - bed(...q))); if (most > .03) wall(side, (x, y) => Math.min(bed(x, y), dz(x, y)) - .3, dz, most < .2 ? M.deck : M.concrete, true);      // a joint in the asphalt, no pale line across the road
        if (ends && !gate) { from ||= ends.get(side[0].join()); to ||= ends.get(side.at(-1).join()); }
        // Parallel approaches can turn away from one another between their ends.
        if (kind === 0 && !across && !(from && curb(side, from)) && to) curb(side.toReversed(), to);
      }
      side = []; from = to = null;
    };
    let last = null; for (const [i, q] of p.entries()) {
      if (kind !== 2 && i && jump(...p[i - 1], ...q)) { flush(); face(); last = null; }      // from one deck to another at a different height there is no railing
      const [ax, ay] = p[Math.max(0, i - 1)], [bx, by] = p[i ? i : 1] || q, l = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / l, uy = (by - ay) / l, high = (x, y) => dz(x, y) - low(x, y, ux, uy) > [.7, .9, .2, 0, .7][kind] && !own(x, y), now = high(...q);
      if (last !== null && now !== last) { let u = 0, v = 1; for (let k = 0; k < 4; k++) { const m = (u + v) / 2; if (high(ax + (bx - ax) * m, ay + (by - ay) * m) === last) u = m; else v = m; } const m = last ? u : v; if (m > 0 && m < 1) run.push([ax + (bx - ax) * m, ay + (by - ay) * m]); }      // to the very end of the drop
      if (now) run.push(q); else { if (run.length > 1) from = way(run, run.length - 2), side.push(run.at(-1)); flush(); } last = now;
      if (now || own(...q)) { if (side.length && now) { side.push(run[0]); if (run.length > 1) to = way(run, 0); else to = [ux, uy]; } face(); } else side.push(q);
    }
    flush(); face();
  });
  for (const { edge, lo, hi, material } of caps.values()) wall(edge, () => lo, () => hi, material);
}
