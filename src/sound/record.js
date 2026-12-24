// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Plays the real recordings listed in songs.js, everything else you hear is made in code. This part is loaded by music.js during a longer
// flight. A song comes over the net completely before it may start, so it never stutters. Where one can't be had, one that comes with the
// game steps in, and where that is missing too, it stays silent. Only one song is held at a time: this one, or the next.
import { MUSIC } from '../settings.js';
import { EXT, bytes, get } from '../city/format.js';
import { SONGS } from './songs.js';

const SLOW = 90000, LATER = 300000;                    // milliseconds a song may take, and until the next try when nothing could be had
const LARGEST = 8e6, LONGEST = { phone: 5, other: 10 };      // bytes, and minutes: one minute takes 6 MB of memory while it plays
// Never on a slow or metered connection, as far as the browser says. Safari says nothing, there only the time limit counts.
export const spare = (c = globalThis.navigator?.connection) => !c?.saveData && !/2g|3g/.test(c?.effectiveType || '');
const small = () => !!globalThis.matchMedia?.('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 500;

// One from elsewhere tells that place nothing about the visitor, and waits behind the city on the way.
export async function fetched(song, signal, at = MUSIC) {
  if (song.stored) return bytes(`music/${song.file}.${EXT}`, signal);
  const r = await get(`${at}${song.file}.mp3`, signal, { priority: 'low', credentials: 'omit', referrerPolicy: 'no-referrer' }), size = (n) => { if (n > LARGEST) throw new Error(`${song.file}: too large`); };
  size(+r.headers.get('content-length')); const d = await r.arrayBuffer(); size(d.byteLength); return d;
}

export class Recording {
  // data: a promise of the first song, if it is on its way already
  constructor(sound, data = null, { songs = SONGS, at = MUSIC, read = fetched, rnd = Math.random, now = Date.now, longest = small() ? LONGEST.phone : LONGEST.other } = {}) {
    this.s = sound; this.data = this.b = this.node = this.way = null; this.songs = songs.filter((s) => (s.stored || at) && s.minutes <= longest); this.song = this.songs[0]; this.read = read; this.rnd = rnd; this.now = now;
    this.heard = new Set(); this.lost = new Set(); this.again = 0;
    if (data) data.then((d) => { this.data = d; }).catch(() => {}); else this.fetch();
  }
  // No song again before the others were heard, and after one that failed only those that come with the game.
  pick() {
    let open = this.songs.filter((s) => !this.lost.has(s) && (!this.lost.size || s.stored)); const fresh = open.filter((s) => !this.heard.has(s));
    if (fresh.length) open = fresh; else { if (!this.lost.size) this.heard.clear(); if (open.length > 1) open = open.filter((s) => s !== this.song); }
    return open[this.rnd() * open.length | 0];
  }
  // Brings the next song, unless one is here or on its way. music.js asks for it a while before it is due.
  fetch() {
    if (this.data || this.b || this.way || this.busy || !spare() || globalThis.game?.spare || this.now() < this.again) return;
    const song = this.pick(); if (!song) { this.lost.clear(); this.again = this.now() + LATER; return; }
    const way = this.way = new AbortController(), late = setTimeout(() => way.abort(new Error(`${song.file}: too slow`)), SLOW), mine = () => { clearTimeout(late); if (this.way !== way) return false; this.way = null; return true; };
    this.read(song, way.signal).then((d) => { if (mine()) { this.data = d; this.song = song; } }, () => { if (mine()) this.lost.add(song); });
  }
  // The music was switched off: nothing more comes in, and what is here goes.
  drop() { this.way?.abort(); this.way = null; if (this.data || this.b) this.stop(); this.data = null; }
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
    } catch { this.data = null; this.lost.add(this.song); }
    finally { this.busy = this.pending = false; }
  }
  begin() { this.node = this.data = null; this.lost.clear(); this.heard.add(this.song); }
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
