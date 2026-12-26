// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Ultra level: far more trees in their full shape with denser leaves, plants that go on further, shadows from trees far away, and to pay for
// it nothing is sent to the graphics card that lies outside the picture. All of it is loaded, built and kept only while somebody plays on Ultra; the other
// levels know nothing of it. The grass of Ultra is in lawn.js (LUSH), small loose things on the ground in crumbs.js.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Crumbs } from './crumbs.js';
import { Pool } from './scatter.js';
import { VARIANTS, model } from './trees.js';
import { Views, drop } from './views.js';

const FAR = 165, MOST = 850, LEAVES = 900, CAST = 42, SHADOWS = 250;      // m up to which trees are models, how many of them at most, sprays of leaves on one, up to where it casts its own shadow (further off that of a simpler tree, a little smaller, so that its own leaves stay in the light), and how far shadows reach
const MORE = 1.9;      // how much further ferns, bushes and beach grass go on
// how flat the grass lies under a gull: fully once it stands, not at all while it is a quarter of a metre up
export const pressed = ({ x, y, z }, terrain) => Math.min(1, Math.max(0, 1.3 - (z - terrain.surface(x, y, z + .3)) * 5));
const none = { put() {}, begin() {}, end() {} };

// The trees of Ultra take the place of the usual models, which stay as the shape of the shadows of trees further off.
class Forest {
  constructor(scene, trees) {
    this.scene = scene; this.trees = trees; this.old = trees.near; this.far = FAR; this.at = [1e9, 1e9]; this.R = FAR; this.inner = new Float32Array(6); this.dark = this.old.map(([leaf, wood, fine]) => [leaf, wood, fine && none]);
    this.near = this.old.map((row, i) => row.map((p, j) => { const q = new Pool(scene, j ? p.g : model(...VARIANTS[i], LEAVES).leaf, p.m.material, 700, { share: true, covers: p.covers }); q.m.customDepthMaterial = p.m.customDepthMaterial; q.m.renderOrder = p.m.renderOrder; return q; }));
  }
  range({ far = FAR, most = MOST, own = CAST } = {}) {
    if (this.far === far && this.most === most && this.own === own) return;
    this.far = far; this.most = most; this.own = own; this.at = [1e9, 1e9]; this.trees.version = -1;
    // A whole grove can be of one kind. Its simpler shadows need the same number of places.
    if (most !== MOST) this.caps ||= new Map(this.old.flat().map(p => [p, p.cap]));
    if (this.caps) for (const [p, cap] of this.caps) p.cap = most === MOST ? cap : Math.max(cap, most);
    for (const p of this.near.flat()) p.cap = most === MOST ? 700 : most;
  }
  on() { this.trees.full = this; this.trees.near = this.near; for (const p of this.old.flat()) { p.begin(); p.end(); p.shadow = p.m.onAfterShadow; p.m.onAfterShadow = () => { p.m.count = 0; }; p.cap *= 3; } this.trees.version = -1; }
  off(shown) {
    this.trees.full = null; this.trees.near = this.old; this.trees.version = -1; for (const p of this.old.flat()) { p.m.onAfterShadow = p.shadow; p.shadow = null; p.cap = (this.caps?.get(p) ?? p.cap) / 3; }
    for (const row of this.near) row.forEach((p, j) => { Pool.all.splice(Pool.all.indexOf(p), 1); shown.forget(p); drop(this.scene, p.m, j > 0); });
  }
  // In a forest there are far more trees than anybody could see one by one: then the models end closer, and that distance only changes little by little
  fit(list, x, y) { const want = Math.max(0, Math.min(this.far, (list[this.most]?.[0] ?? 1e9) - 5)), gone = Math.hypot(x - this.at[0], y - this.at[1]); this.at = [x, y]; return this.R = gone > 40 || this.most > MOST && list[this.most]?.[0] <= this.R + 5 ? want : Math.max(this.R - 3, Math.min(this.R + 3, want)); }
  plant(list, R) { for (const p of this.old.flat()) p.begin(); for (const [d, tree] of list) { if (d > R) break; this.trees.plant(tree, 0, d < this.own); if (d >= this.own) { this.inner.set(tree); this.inner[3] *= .95; this.inner[4] *= .84; this.trees.plant(this.inner, 0, true, this.dark); } } for (const p of this.old.flat()) p.end(); }
}

export class Ultra {
  constructor(game) { this.game = game; this.shown = game.shown || new Views(game.scene); this.views = this.shown.views; this.live = false; this.step = () => this.update(); }
  on() {
    if (this.live) return this.range(); this.live = true; const { trees, scene, moving, city, terrain } = this.game; this.forest = new Forest(scene, trees); this.forest.on(); this.range(); this.crumbs = new Crumbs(scene, city, terrain, trees, this.game.skyline.sea); moving.push(this.step);
  }
  range() {
    const q = this.game.detail;
    this.forest.range(q?.forest); this.more = q?.more ?? MORE; this.wide = q?.shadows ?? SHADOWS;
  }
  off() {
    this.live = false; const { moving, scene, sky } = this.game; moving.splice(moving.indexOf(this.step), 1); if (!this.game.shown) this.shown.end(); this.forest.off(this.shown); for (const p of this.crumbs.pools) { Pool.all.splice(Pool.all.indexOf(p), 1); this.shown.forget(p); drop(scene, p.m); } this.crumbs = null; sky.wide = 170; this.reach(1);
  }
  // what grows and lies around, further than on the other levels, with room for as many more
  reach(more) { for (const k of ['undergrowth', 'beach', 'rubble']) { const o = this.game[k]; if (!o || o.more === more) continue; const by = (more / o.more) ** 2; for (const p of [...o.pools, ...(o.tufts ? [o.tufts] : [])]) p.cap = Math.round(p.cap * by); o.more = more; o.at = [1e9, 1e9, 0]; } }
  update() {
    const { game: { camera, sky, pace } } = this; if (pace.name !== 'ultra') return this.off(); this.reach(this.more); sky.wide = this.wide;
    this.crumbs.update(camera.position.x, -camera.position.z, camera.position.y, sky.day);
    const { lawn, seagull, terrain } = this.game, g = seagull?.g; if (lawn && g) lawn.press.value.set(g.x, g.y, pressed(g, terrain));      // the gull that you can be, once it stands
    if (!this.game.shown) this.shown.update(camera);
  }
}

let one = null; export const ultra = (game) => { one ||= game.ultra = new Ultra(game); one.on(); };
