// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Landmarks arrive one after the other, on a slow line long after the first people, and bring their own ground, stairs and walls with them.
// Whoever has measured a walk before that would keep its old height and stand in the air above the new ground, or below it. So a walk is
// measured again as soon as something is built on it, and the people there come along: walkers with their walk, whoever stands or sits with
// the ground below them, and a scene begins anew.
const { abs, min, max } = Math, Q = {}, WIDE = 3;      // m, how far beside a walk something new still counts

// the box round a list of points
export const box = (points) => { const b = [1e9, 1e9, -1e9, -1e9]; for (const [x, y] of points) { b[0] = min(b[0], x); b[1] = min(b[1], y); b[2] = max(b[2], x); b[3] = max(b[3], y); } return b; };
const apart = (a, b, e) => a[0] > b[2] + e || a[2] < b[0] - e || a[1] > b[3] + e || a[3] < b[1] - e;

export class Remeasure {
  constructor(people) { this.people = people; this.told = this.now; }
  // what was built so far, as boxes in the order they came: ground and floors, and walls
  get lists() { return [this.people.terrain.built || [], this.people.city.built || []]; }
  get now() { return this.lists.map((l) => l.length); }
  get count() { return this.now[0] + this.now[1]; }
  built(b, since, e) { return this.lists.some((l, k) => { for (let i = since[k]; i < l.length; i++) if (!apart(l[i], b, e)) return true; return false; }); }

  // is there something on this walk that was not there when it was measured?
  late(w) {
    if (!w.done || !w.knew) return false; w.box ||= box(Array.from({ length: w.line.n }, (_, i) => [w.line.p[i * 2], w.line.p[i * 2 + 1]])); if (this.built(w.box, w.knew, WIDE)) return true; w.knew = this.now; return false;
  }
  // measures a walk. If it runs differently now, nobody keeps to the old way
  walk(w) {
    const P = this.people, old = w.ok && w.knew ? w.z : null; P.survey(w); w.knew = this.now; if (!old || (w.ok && w.z.every((z, i) => abs(z - old[i]) < .05))) return;
    if (!w.ok) for (const p of P.list) if (p.w === w && !p.moves && !p.stay && !p.still) p.gone = true; const run = P.scenes.on.find((s) => s.way?.p?.some((o) => o.w === w)); if (run) this.anew(run);
  }
  // whoever stays in one place: up or down with the ground there. p.foot is its height when they came
  stand() {
    const P = this.people, since = this.told; this.told = this.now; const late = new Set(); for (const p of P.list) {
      if (p.foot === undefined || !(p.still || p.moves) || !this.built([p.x, p.y, p.x, p.y], since, .5)) continue; const z = P.terrain.surface(p.x, p.y, p.foot + .7), d = z - p.foot; if (abs(d) < .05) continue; if (p.stay) late.add(p); else { p.foot = z; p.z += d; }
    }
    if (!late.size) return; for (const s of [...P.scenes.on]) if (!s.way && s.cast.some((p) => late.has(p))) this.anew(s); if (P.scenes.neighbours?.groups.some((g) => g.cast.some((p) => late.has(p)))) { for (const g of P.scenes.neighbours.groups) for (const p of g.cast) p.gone = true; P.scenes.neighbours.clear(); }
  }
  // a scene ends and may begin again at once, for it was put on ground that is gone
  anew(s) { const { scenes } = this.people; scenes.end(s); if (scenes.events?.on === s) scenes.events.on = null; scenes.seen = 0; }
}
