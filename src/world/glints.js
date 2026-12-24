// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The lights a wet street mirrors. Every frame the ones that count most from where the camera is: street lamps, headlights, tail
// lights and traffic lights. The ground asks them one by one (core/glass.js), so each draws its own long streak in its own colour.
import * as THREE from 'three';
import { U } from '../core/shared.js';
import { GLINTS } from '../core/glass.js';

const REACH = 190, LAMP = [11, 7.6, 4.2], HEAD = 3.2, TAIL = 2.4, SIGNAL = 1.6, FEW = 6;      // metres; how strong each kind shines; how many on phones and Low

export class Glints {
  constructor(lamps, drive) {
    this.lamps = lamps; this.drive = drive; this.near = []; this.at = [1e9, 0]; this.wait = 0; this.dir = new THREE.Vector3(); this.best = [];
    U.uGlint.value = Array.from({ length: GLINTS }, () => new THREE.Vector4()); U.uGlintCol.value = Array.from({ length: GLINTS }, () => new THREE.Vector3());
  }

  update(dt, camera) {
    if (U.uNight.value < .02 || U.uWet.value < .05 ) { U.uGlints.value = 0; return; }
    const e = camera.position, dir = camera.getWorldDirection(this.dir), all = this.best; let n = 0;
    if ((this.wait -= dt) < 0 || Math.hypot(e.x - this.at[0], e.z - this.at[1]) > 20) {
      this.wait = 1; this.at = [e.x, e.z]; this.near.length = 0;
      for (const [group, p] of this.lamps.bulbs) if (group.visible) for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i] - e.x, p[i + 2] - e.z) < REACH) this.near.push(p[i], p[i + 1], p[i + 2]);
    }
    const put = (x, y, z, r, g, b) => {
      const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (d > REACH || dx * dir.x + dz * dir.z < -12) return;
      const o = all[n] ||= {}; n++; o.x = x; o.y = y; o.z = z; o.r = r; o.g = g; o.b = b; o.s = (r + g + b) / (d * d + 220) * Math.min((REACH - d) / 40, 1);
    };
    for (let i = 0, p = this.near; i < p.length; i += 3) put(p[i], p[i + 1], p[i + 2], ...LAMP);
    const { position: p, tint: t } = this.drive.dots.attributes, m = this.drive.halo.visible ? Math.min(this.drive.dots.drawRange.count, t.count) : 0;       // lamps of cars come in pairs
    for (let i = 0; i + 1 < m; i += 2) { const r = t.getX(i), k = t.getY(i) > .5 ? HEAD : TAIL; put((p.getX(i) + p.getX(i + 1)) / 2, p.getY(i), (p.getZ(i) + p.getZ(i + 1)) / 2, r * k, t.getY(i) * k, t.getZ(i) * k); }
    for (const { x, y, z, dx, dy, tone: [r, g, b] } of this.drive.shining || []) if ((e.x - x) * dx + (-e.z - y) * dy > 0) put(x, z, -y, r * SIGNAL, g * SIGNAL, b * SIGNAL);
    for (let i = n; i < all.length; i++) all[i].s = 0;
    all.sort((a, b) => b.s - a.s); const most = U.uLevel.value < 1 ? FEW : GLINTS, last = all[most]?.s || 0, count = Math.min(n, most);       // the weakest fade out before another takes their place
    for (let i = 0; i < count; i++) { const o = all[i], d = Math.hypot(o.x - e.x, o.z - e.z), k = Math.min((o.s / Math.max(last, 1e-9) - 1) * 1.5, 1) * Math.min((REACH - d) / 40, 1); U.uGlint.value[i].set(o.x, o.y, o.z, 1); U.uGlintCol.value[i].set(o.r * k, o.g * k, o.b * k); }
    U.uGlints.value = count;
  }
}
