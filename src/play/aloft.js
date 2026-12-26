// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Trees under the drone, see drone.js. A tree further off is a picture that turns to the viewer. On the ground few are far and in the open; from
// the air nearly all of them are, and as the drone flies past they turn with it like signs. So while it flies, models go on much further out: there
// the drone goes past slowly enough that no turning shows. Only so many of them, the nearest first, as in the forest of Ultra, which has its own.
// 3D made with: Claude Opus 5.6
const FAR = 280, STEP = 10, OFTEN = .12, ROOM = 4, OWN = 48;      // m up to which trees are models, by how much that changes from one list to the next, seconds from list to list until that is reached, how many times more room the lists need, and up to where a model throws its own shadow
const CHANGE = 30, SPARE = 5;      // m/s of change in the visible range, metres for movement before the next list
const MOST = { phone: 40, low: 700, medium: 900, high: 1200 };      // models at most. A phone draws close to all it can already, so it gets the nearest few

export class Aloft {
  constructor(trees, start) { this.trees = trees; this.R = this.shown = start; this.want = FAR; this.wait = 0; this.cast = OWN; this.most = MOST.low; }
  // Ultra brings a forest of its own: then this one stays away
  on(level, dt = 0) {
    const { trees } = this, most = MOST[level] || MOST.low;
    if (this.live && trees.full === this) {
      // The lists are several pictures apart. Move the boundary in every picture, only through trees already prepared.
      const by = Math.min(1.5, CHANGE * dt);
      this.shown += Math.max(-by, Math.min(by, Math.min(this.R, this.want) - this.shown));
      if (trees.reachU) trees.reachU.value = this.shown;
      if (most !== this.most || this.R !== this.want && (this.wait -= dt) <= 0) { this.wait = OFTEN; trees.version = -1; }
    }
    this.most = most;
    if (trees.full || level === 'ultra') return;
    if (!this.live) { this.own = trees.near.flat(); this.room(ROOM); }
    this.R = this.shown = trees.reachU?.value ?? this.R;      // from where the trees are models now: Ultra may have come and gone since the drone took off
    this.live = true; trees.full = this; trees.version = -1;
  }
  off() { if (!this.live) return; this.live = false; this.room(1 / ROOM); if (this.trees.full === this) { this.trees.full = null; this.trees.version = -1; } }
  room(k) { for (const p of this.own) p.cap = Math.round(p.cap * k); }
  // how far to look for trees: as far as the models may reach next time
  get far() { return Math.max(this.R, this.shown) + STEP; }
  // list: [distance, tree], the nearest first. In a forest the models end closer
  fit(list) {
    const limit = Math.max(0, (list[this.most]?.[0] ?? Infinity) - SPARE);
    this.shown = Math.min(this.shown, limit);      // a jump straight into a forest must never leave a hole in the pictures
    this.want = Math.min(FAR, Math.max(0, limit - SPARE));
    return this.R = Math.max(this.R - STEP, Math.min(this.R + STEP, this.want));
  }
  plant(list, R) {
    const far = Math.max(R, this.shown + SPARE);      // and how far out none is missing, for Trees.within
    for (let i = 0; i < list.length && i < this.most; i++) { const [d, tree] = list[i]; if (d > far) break; this.trees.plant(tree, 0, d < OWN); }
    return Math.min(far, list[this.most]?.[0] ?? Infinity);
  }
}
