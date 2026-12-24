// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The one recording in the game: Erik Satie, Gymnopédie no. 1, played by Robin Alciatore. Piece and recording are in the public domain,
// given by Musopen, see CREDITS.md. Everything else you hear is made in code. This part is loaded by music.js during a longer flight.
//
// The file is an MP3 for one channel, 24,000 samples a second, called .bin so that tools/text-data.mjs packs it for hosts that serve no sound files.
import { EXT, bytes } from '../city/format.js';

const FILE = 'music/gymnopedie-1', SLOW = 40000;    // milliseconds the file may take
// what the corner of the screen says when it comes on
export const SONG = { title: 'Gymnopédie no. 1', by: 'Erik Satie', played: 'Robin Alciatore' };
// Never on a slow or metered connection, as far as the browser says. Safari says nothing, there only the time limit counts.
export const spare = (c = globalThis.navigator?.connection) => !c?.saveData && !/2g|3g/.test(c?.effectiveType || '');

export class Recording {
  constructor(sound, fetched = spare() ? bytes(`${FILE}.${EXT}`, AbortSignal.timeout(SLOW)) : null) {
    this.s = sound; this.data = this.b = this.node = null;
    fetched?.then((d) => { this.data = d; }).catch(() => {});
  }
  // Hold only the small MP3 until the flight actually qualifies. A landing during decode invalidates that result too.
  get ready() {
    if (!this.b && this.data && !this.busy) this.open();
    return !!this.b;
  }
  async open() {
    this.busy = this.pending = true;
    try {
      const b = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(this.data.slice(0));
      if (this.pending) this.b = b;
    } catch { this.data = null; }
    finally { this.busy = this.pending = false; }
  }
  song = SONG;
  begin() { this.node = null; }
  step(out) {
    const c = this.s.c;
    if (!this.node) {
      const n = c.createBufferSource(); n.buffer = this.b; n.connect(out); n.start();
      this.node = n; this.end = c.currentTime + this.b.duration; this.c = c;
    }
    if (this.c === c && c.currentTime < this.end) return true;
    this.stop(); return false;
  }
  stop() {
    try { this.node?.stop(); } catch { /* its context is gone */ }
    this.node?.disconnect(); this.pending = false; this.node = this.b = this.c = null;
  }
}
