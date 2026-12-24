// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The one recording in the game: Erik Satie, Gymnopédie no. 1, played by Robin Alciatore. Piece and recording are in the public domain,
// given by Musopen, see CREDITS.md. Everything else you hear is made in code. This part is loaded by music.js during a longer flight.
//
// The file is an MP3 for one channel, 24,000 samples a second, called .bin so that tools/text-data.mjs packs it for hosts that serve no sound files.
import { EXT, bytes } from '../city/format.js';

const FILE = 'music/gymnopedie-1', SLOW = 40000, GAIN = 1;   // milliseconds the file may take; how loud it is beside the rest of the mix
// Never on a slow or metered connection, as far as the browser says. Safari says nothing, there only the time limit counts.
export const spare = (c = globalThis.navigator?.connection) => !c?.saveData && !/2g|3g/.test(c?.effectiveType || '');

export class Recording {
  constructor(sound, fetched = spare() ? bytes(`${FILE}.${EXT}`, AbortSignal.timeout(SLOW)) : null) { this.s = sound; this.data = null; this.b = null; this.node = null; fetched?.then((d) => { this.data = d; return this.open(); }).catch(() => {}); }
  get ready() { if (!this.b && this.data && !this.busy) this.open().catch(() => { this.data = null; }); return !!this.b; }
  // one channel at 24,000 samples a second: 18 MB while it is needed, instead of 70 MB, and given back once it is over
  async open() { this.busy = true; this.b = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(this.data.slice(0)); this.busy = false; }
  begin() { this.node = null; }
  // false once the piece is over; a sound that was started anew after a call goes on without it
  step(out) {
    const c = this.s.c; if (!this.node) { const g = c.createGain(), n = c.createBufferSource(); g.gain.value = GAIN; n.buffer = this.b; n.connect(g).connect(out); n.start(); this.node = n; this.end = c.currentTime + this.b.duration; this.c = c; }
    if (this.c === c && c.currentTime < this.end) return true; this.stop(); return false;
  }
  stop() { try { this.node?.stop(); } catch { /* its context is gone */ } this.node = this.b = null; }
}
