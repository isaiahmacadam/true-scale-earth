// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The city's fireworks for the rest of the game. How they look and sound is in fireshow.js, which is loaded for the first show only.
// 3D made with: Claude Opus 5.6.
import * as THREE from 'three';

export const SHINE = 3;                                         // how many bursts the water mirrors, the brightest first
// where the water shader finds them: place and size, and light
export const FIRE = { uFireAt: { value: Array.from({ length: SHINE }, () => new THREE.Vector4()) }, uFireCol: { value: Array.from({ length: SHINE }, () => new THREE.Vector3()) }, uFire: { value: 0 } };

export class Fireworks {
  constructor(scene, sea = 0) { this.scene = scene; this.sea = sea; this.on = false; this.show = null; this.next = null; }
  // does something with the real show, now or as soon as it is here; what was asked last counts
  ask(what) {
    if (this.show) return what(this.show); const first = !this.next; this.next = what; if (!first) return;
    import('./fireshow.js').then(({ Show }) => { this.show ||= new Show(this.scene, this.sea); this.next?.(this.show); this.next = null; }).catch((e) => { console.error('fireworks', e); this.on = false; this.next = null; });
  }
  start(site, how) { this.on = true; this.ask((s) => s.start(site, how)); }
  // the barge lies at its place
  moor(site) { this.ask((s) => s.moor(site)); }
  leave() { this.show?.leave(); }
  stop() { if (this.show) this.show.stop(); else { this.on = false; this.next &&= () => {}; } }
  update(dt, how) { if (!this.show) return; this.show.update(dt, how); this.on = this.show.on; }
}
