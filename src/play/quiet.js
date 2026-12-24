// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Taking in the view: the player stands still for as long as they like, everything on the screen steps aside, and nobody else
// takes the controls. The city goes on: light, weather, water and people. Looking around stays possible, any step ends it.
// The camera never moves for it (see "Keep the view comfortable" in CONTRIBUTING.md): the breathing is a faint ring on the screen.
const LOOK = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyB']);      // keys that leave the peace alone
export const KEY = 'KeyT', OFFER = 45;                 // seconds without input before a small button offers it

export class Quiet {
  // show(on): the screen; both are told only when something changes
  constructor(show) { this.show = show; this.on = false; this.lock = null; }
  start() { if (this.on) return; this.on = true; this.show(true); this.awake(); }
  end() { if (!this.on) return false; this.on = false; this.lock?.release?.().catch?.(() => {}); this.lock = null; this.show(false); return true; }
  // a key while it is quiet: true if the key was only meant to end it
  key(c) { if (!this.on || LOOK.has(c)) return false; this.end(); return c === KEY || c === 'Escape'; }
  // once a frame: any wish to move ends it, a vehicle that still rolls comes to rest
  step(dt, input, rider) { if (!this.on) return; if (input.go || input.turn || input.stick) { this.end(); return; } if (!rider.walk) rider.v *= Math.exp(-dt * 2.2); }
  // the screen stays lit where the browser allows it
  async awake() { try { const l = await navigator.wakeLock?.request('screen'); if (this.on) this.lock = l || null; else l?.release(); } catch { /* not allowed here */ } }
}
