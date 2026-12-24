// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The distant trees, joined over five by five tiles: as many trees as before with a twentieth of the orders.
const WIDE = 5;

export class Groves {
  constructor(scene, trees) { this.scene = scene; this.trees = trees; this.all = new Map(); this.late = new Set(); }
  set({ i, j }, list) { const k = `${Math.floor(i / WIDE)}_${Math.floor(j / WIDE)}`; let g = this.all.get(k); if (!g) this.all.set(k, g = { tiles: new Map(), mesh: null }); g.tiles.set(`${i}_${j}`, list); this.late.add(g); }
  // draws up again what has changed since the last time
  update() {
    for (const g of this.late) {
      if (g.mesh) { this.scene.remove(g.mesh); g.mesh.geometry.dispose(); g.mesh = null; } let n = 0; for (const l of g.tiles.values()) n += l.length; if (!n) continue;
      const all = new Float32Array(n); n = 0; for (const l of g.tiles.values()) { all.set(l, n); n += l.length; } this.scene.add(g.mesh = this.trees.tileMesh(all));
    }
    this.late.clear();
  }
}
