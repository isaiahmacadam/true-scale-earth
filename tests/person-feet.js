// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Measures how far the feet of the new people slide while they stand, as tests/feet.js does for the drawn figures: from the finished pose, whatever made it.
import { LEGS, PARENT } from '../src/world/person-rig.js';

const { hypot, cos, sin } = Math;
// a point of the resting body in the pose of a row, forward, to the right and up, in metres
export const place = (out, row, bone, v) => { const o = row * 428 + bone * 12, at = [0, 4, 8].map((k) => out[o + k] * v[0] + out[o + k + 1] * v[1] + out[o + k + 2] * v[2] + out[o + k + 3]); return [at[2], -at[0], at[1]]; };
export class Slides {
  constructor() { this.last = new Map(); this.time = this.moving = 0; this.worst = []; this.gap = 0; }
  // heel and ball of both feet on the map: x, y, height above the ground they stand on
  points(out, row, R, p, z) { const [X, h, Z, a] = p.draw[0], c = cos(a), s = sin(a); return LEGS.flatMap((g, i) => [[g + 2, R.joint[g + 2][2] - .05], [g + 2, R.joint[g + 3][2]]].map(([b, f]) => { const [x, r, up] = place(out, row, b, [R.joint[g + 2][0], 0, f]); return [X + p.height * (c * x + s * r), -Z + p.height * (s * x - c * r), p.height * up + h - (z?.[i] ?? h)]; })); }
  see(out, row, R, p, dt, note = '', z) {
    const at = this.points(out, row, R, p, z), was = this.last.get(p), run = was?.run || [0, 0, 0, 0];
    if (was) at.forEach((q, i) => { if (q[2] < .012 && was.at[i][2] < .012) { const d = hypot(q[0] - was.at[i][0], q[1] - was.at[i][1]); run[i] += d; this.time += dt; if (d > .12 * dt) this.moving += dt; } else { if (run[i] > .004) this.worst.push([run[i], note]); run[i] = 0; } });
    this.last.set(p, { at, run, note }); for (const g of LEGS) for (const j of [g, g + 1, g + 2, g + 3]) { const a = place(out, row, j, R.joint[j]), b = place(out, row, PARENT[j], R.joint[j]); this.gap = Math.max(this.gap, hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
  }
  get far() { for (const { run, note } of this.last.values()) for (const r of run) if (r > .004) this.worst.push([r, note]); this.worst.sort((a, b) => b[0] - a[0]); return this.worst[0] || [0, '']; }
  get share() { return this.moving / (this.time || 1); }
}
