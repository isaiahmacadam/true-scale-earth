// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: Claude Opus 5.6. Loaded by the tile worker as a part of its own.
export { rims, underfoot } from './treads.js';
//
// The outlines of a lawn and of the path beside it were rounded to centimetres each on its own, so that hair-thin cracks are left
// between them, with the sea or the sky shining through. A strip of 5 cm runs on from the lawn to just below its neighbour and closes
// them, up or down a small step too. Where there is no crack, no neighbour, or a wall between the two, there is no strip.
const HEM = .05, TUCKED = .008, STEPS = .15, CRACK = .0015;      // m: how wide the strip is, how far below the neighbour it ends, over which step it goes, and from which width on a crack counts
export function seams(P, N, A, I, lawns) {
  const end = I.n, pos = P.a, own = new Map(), flat = new Uint8Array(end / 3), grid = new Int32Array(160000), inTile = (v) => Math.min(399.999, Math.max(0, v));
  const at = (v) => Math.round(pos[v * 3] * 200) * 131072 + Math.round(-pos[v * 3 + 2] * 200), name = (a, b) => { const p = at(a), q = at(b); return (Math.min(p, q) % 67108859) * 134217689 + Math.max(p, q) % 134217689; };
  // the edges of lawns that no other piece shares
  for (const lawn of [true, false]) for (let q = 0; q < end; q += 3) {
    if (Math.abs(N.a[I.a[q] * 4 + 1]) < 40 || lawns.has(A.a[I.a[q] * 4]) !== lawn) continue; flat[q / 3] = 1;      // not on walls
    for (let e = 0; e < 3; e++) { const a = I.a[q + e], b = I.a[q + (e + 1) % 3], k = name(a, b); if (own.has(k)) own.set(k, null); else if (lawn) own.set(k, [a, b]); }
  }
  // how much higher or lower the ground lies at each of these spots
  const look = (spots) => {
    grid.fill(0); const cells = [[]]; for (const s of spots) { const k = (-s.z | 0) * 400 + (s.x | 0); if (!grid[k]) { grid[k] = cells.length; cells.push([]); } cells[grid[k]].push(s); }
    for (let q = 0; q < end; q += 3) {
      if (!flat[q / 3]) continue; const a = I.a[q] * 3, b = I.a[q + 1] * 3, c = I.a[q + 2] * 3, ax = pos[a], az = pos[a + 2], bx = pos[b] - ax, bz = pos[b + 2] - az, cx = pos[c] - ax, cz = pos[c + 2] - az, w = bx * cz - cx * bz; if (Math.abs(w) < 1e-6) continue;
      const i0 = ax + Math.min(0, bx, cx) | 0, i1 = Math.min(399, ax + Math.max(0, bx, cx)), j1 = Math.min(399, -az - Math.min(0, bz, cz));
      for (let j = -az - Math.max(0, bz, cz) | 0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const g = grid[j * 400 + i]; if (g) for (const s of cells[g]) {
        const x = s.x - ax, z = s.z - az, u = (x * cz - cx * z) / w, v = (bx * z - x * bz) / w; if (u < 0 || v < 0 || u + v > 1) continue;
        const d = pos[a + 1] * (1 - u - v) + pos[b + 1] * u + pos[c + 1] * v - s.y; if (s.d === null || Math.abs(d) < Math.abs(s.d)) s.d = d;
      } }
    }
  };
  let hems = []; for (const h of own.values()) if (h) {      // the triangle lies to the left of a to b, seen from above
    const a = h[0] * 3, b = h[1] * 3, ax = pos[a], ay = pos[a + 1], az = pos[a + 2], dx = pos[b] - ax, dy = pos[b + 1] - ay, dz = pos[b + 2] - az, l = Math.hypot(dx, dz), n = Math.ceil(l / .9) * 2;
    if (l < .02 || [2 * ax + dx, -2 * az - dz].some((v) => v < .1 || v > 799.9)) continue;      // not along the border of the tile
    const spot = (t, off) => ({ x: inTile(ax + dx * t - dz / l * off), y: ay + dy * t, z: -inTile(-az - dz * t - dx / l * off), d: null }), row = (off) => Array.from({ length: n + 1 }, (_, i) => spot(off === HEM ? i / n : (i + .5) / (n + 1), off)); hems.push({ h, row, beside: row(CRACK) });
  }
  look(hems.flatMap((o) => o.beside)); hems = hems.filter((o) => o.beside.some((s) => s.d === null)); for (const o of hems) o.all = o.row(HEM); look(hems.flatMap((o) => o.all));
  for (const { h: [a, b], all } of hems) {      // the strip bends every 90 cm where the neighbour doesn't run as straight as the lawn
    const n = all.length - 1, p = all[0].d, r = all[n].d, step = all.every((s, i) => s.d !== null && Math.abs(s.d - p - (r - p) * i / n) < .008) ? n : 2; let last = 0;
    for (let i = 0; i < n; i += step) {
      const three = [all[i], all[i + step / 2], all[i + step]], near = three.find((s) => s.d !== null), bent = last; last = 0; if (!near || three.some((s) => Math.abs(s.d) > STEPS)) continue; last = P.n / 3 + (bent ? 0 : 1);
      for (const [v, s] of bent ? [[b, three[2]]] : [[a, three[0]], [b, three[2]]]) { P.push(s.x, s.y + (s.d ?? near.d) - TUCKED, s.z); N.push(N.a[v * 4], N.a[v * 4 + 1], N.a[v * 4 + 2], 0); A.push(A.a[v * 4], A.a[v * 4 + 1], 0, 0); } I.push(a, bent || last - 1, last);
    }
    if (last) I.push(a, last, b);
  }
}
