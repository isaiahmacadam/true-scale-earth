// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Trees under the drone, see drone.js. A tree further off is a picture that turns to the viewer. On the ground few are far and in the open; from
// the air nearly all of them are, and as the drone flies past they turn with it like signs. So while it flies, models go on much further out: there
// the drone goes past slowly enough that no turning shows. Only so many of them, the nearest first, as in the forest of Ultra, which has its own.
// 3D made with: Claude Opus 5.6
const FAR = 280, STEP = 10, OFTEN = .12, ROOM = 4, OWN = 48;      // m up to which trees are models, by how much that changes from one list to the next, seconds from list to list until that is reached, how many times more room the lists need, and up to where a model throws its own shadow
const MOST = { phone: 40, low: 700, medium: 900, high: 1200 };      // models at most. A phone draws close to all it can already, so it gets the nearest few

export class Aloft {
  constructor(trees, start) { this.trees = trees; this.R = start; this.want = FAR; this.wait = 0; this.cast = OWN; this.most = MOST.low; }
  // Ultra brings a forest of its own: then this one stays away
  on(level, dt = 0) {
    const { trees } = this; this.most = MOST[level] || MOST.low; if (this.live && this.R !== this.want && (this.wait -= dt) <= 0) { this.wait = OFTEN; trees.version = -1; } if (this.live || trees.full || level === 'ultra') return; this.live = true; trees.full = this; trees.version = -1; this.room(ROOM);
  }
  off() { if (!this.live) return; this.live = false; this.room(1 / ROOM); if (this.trees.full === this) { this.trees.full = null; this.trees.version = -1; } }
  room(k) { for (const p of this.trees.near.flat()) p.cap = Math.round(p.cap * k); }
  // how far to look for trees: as far as the models may reach next time
  get far() { return this.R + STEP; }
  // list: [distance, tree], the nearest first. In a forest the models end closer
  fit(list) { const want = this.want = Math.min(FAR, (list[this.most]?.[0] ?? 1e9) - 5); return this.R = Math.max(this.R - STEP, Math.min(this.R + STEP, want)); }
  plant(list, R) { for (const [d, tree] of list) { if (d > R) break; this.trees.plant(tree, 0, d < OWN); } }
}
