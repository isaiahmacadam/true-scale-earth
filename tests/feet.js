// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Measures how far the feet of people slide while they stand on the ground. Used by footwork.test.js; works for any walk and any body that keeps the bones of life/gait.js.
import { BONES, CLIPS, JOINT, bones } from '../src/life/gait.js';

const FEET = ['footL', 'footR'].map((n) => BONES.indexOf(n)), { hypot, cos, sin } = Math;
// where a point of the resting figure is now, in the figure's own frame: with feet that hold (p.live) or straight from the movement
export function place(p, bone, v) {
  if (p.live) return [0, 1, 2].map((k) => { const o = bone * 12 + k * 4; return p.live[o] * v[0] + p.live[o + 1] * v[1] + p.live[o + 2] * v[2] + p.live[o + 3]; });
  const { r, p: P } = bones(CLIPS[p.clip].pose(p.phase % 1))[bone], d = v.map((q, k) => q - JOINT[bone][k]); return [0, 1, 2].map((k) => r[k * 3] * d[0] + r[k * 3 + 1] * d[1] + r[k * 3 + 2] * d[2] + P[k]);
}
// heel and ball of both feet on the map: x, y, height
export function points(p) {
  const h = p.height, a = p.draw[0][3], c = cos(a), s = sin(a); return FEET.flatMap((b) => [-.072, .118].map((x) => { const q = place(p, b, [x, 0, JOINT[b][2]]); return [p.x + p.ox + h * (c * q[0] + s * q[2]), p.y + p.oy + h * (s * q[0] - c * q[2]), h * q[1] + p.z]; }));
}
export class Slides {
  constructor() { this.last = new Map(); this.time = this.moving = 0; this.worst = []; }
  see(p, dt, note = '') {
    const at = points(p), up = at.map((q, i) => q[2] - (p.feet ? p.feet.legs[i >> 1].z : p.z)), was = this.last.get(p), run = was?.run || [0, 0, 0, 0];
    if (was) for (let i = 0; i < 4; i++) { if (up[i] < .012 && was.up[i] < .012) { const d = hypot(at[i][0] - was.at[i][0], at[i][1] - was.at[i][1]); run[i] += d; this.time += dt; if (d > .12 * dt) this.moving += dt; } else { if (run[i] > .004) this.worst.push([run[i], `${p.clip} ${note}`]); run[i] = 0; } }
    this.last.set(p, { at, up, run });
  }
  // the farthest a foot slid while it stood, and how much of the time that a foot stands it moves faster than 12 cm a second
  get far() { for (const { run } of this.last.values()) for (const r of run) if (r > .004) this.worst.push([r, 'at the end']); this.worst.sort((a, b) => b[0] - a[0]); return this.worst[0] || [0, '']; }
  get share() { return this.moving / (this.time || 1); }
}
