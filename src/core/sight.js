// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Is anything of a surface in sight? Only the graphics card knows what stands in front of it, so it is asked: it notes whether any dot of the surface was not hidden. The answer comes a
// few pictures later, and nobody waits for it. So this is only good for work that may start a moment late, and as long as there is no answer it counts as yes.
import { APPLE } from './order.js';
const ASK = 0x8D6A;      // ANY_SAMPLES_PASSED_CONSERVATIVE

export class Sight {
  // on: only where asking has been measured to cost nothing, on Apple's cards. Everywhere else the answer is always yes
  constructor(on = APPLE) { this.on = on; this.list = []; }
  // from now on asks about this mesh whenever it is drawn
  ask(mesh) {
    if (!this.on) return mesh; const before = mesh.onBeforeRender, after = mesh.onAfterRender, it = { yes: true, drawn: false, asked: null, open: false, waits: false }; this.list.push(it);
    mesh.onBeforeRender = function (r, ...more) { before.call(this, r, ...more); it.drawn = true; if (it.waits) return; const gl = r.getContext(); gl.beginQuery(ASK, it.asked ||= gl.createQuery()); it.open = true; };
    mesh.onAfterRender = function (r, ...more) { if (it.open) { r.getContext().endQuery(ASK); it.open = false; it.waits = true; } after.call(this, r, ...more); }; return mesh;
  }
  // was any of them in sight, as far as is known? Once per picture. What was not even drawn lies outside the view, and when it comes back it counts as seen until there is a new answer
  any(r) {
    if (!this.on) return true; const gl = r.getContext(); let yes = false;
    for (const it of this.list) { if (it.waits && gl.getQueryParameter(it.asked, gl.QUERY_RESULT_AVAILABLE)) { it.yes = !!gl.getQueryParameter(it.asked, gl.QUERY_RESULT); it.waits = false; } if (!it.drawn) it.yes = true; else yes ||= it.yes; it.drawn = false; } return yes;
  }
}
