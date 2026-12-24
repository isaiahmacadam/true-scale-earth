// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gulls, from the moment their part of the program has come; it loads after the start. Where they are: life/gulls.js, how they
// look: gullview.js and gull.js.
export class Gulls {
  constructor(scene, parts, low = false) {
    this.flock = { list: [] }; this.ready = import('./gullview.js').then(({ View }) => { const was = this.flock.list; this.view = new View(scene, parts, low); this.flock = this.view.flock; this.flock.list.push(...was); }).catch((e) => console.error('gulls', e));
  }
  get list() { return this.flock.list; }
  update(...a) { this.view?.update(...a); }
}
