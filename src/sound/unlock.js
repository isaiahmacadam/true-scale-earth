// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Apple phones and tablets play Web Audio like a ringtone: silent mode mutes it, and inside a frame (as in many apps) the page
// may not ask for anything else. Once a sound element plays as well, all of the page counts as media, like a video. So a moment
// of silence runs in a loop beside the real sound. Read in WebKit's source on 2026-12-23: Modules/audiosession/DOMAudioSession.cpp
// (setType does nothing without the microphone permission) and platform/audio/cocoa/MediaSessionManagerCocoa.mm (updateSessionState).
export const apple = () => typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);

// half a second of nothing as a WAV file, 8 bits at 8000 hertz
export function silence(n = 4000) { const b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), s = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); return b; }

export class Unlock {
  // Has to be called from inside a tap the first time. It follows the sound itself: silent when that rests.
  play() {
    if (!this.el) { const e = this.el = document.createElement('audio'), b = silence(); e.loop = true; e.preload = 'auto'; e.setAttribute('playsinline', ''); e.setAttribute('x-webkit-airplay', 'deny'); e.disableRemotePlayback = true; e.src = `data:audio/wav;base64,${btoa(String.fromCharCode(...b))}`; }
    if (this.el.paused) this.el.play()?.catch?.(() => { /* not allowed here: then it stays a ringtone */ });
  }
  rest() { this.el?.pause(); }
}

// what to tell a player there, in case the way above fails: a few words once on a ride, and all of it beside the volumes
export const HUSHED = 'No sound? Check silent mode.';
export const MUTED = 'No sound? Switch off silent mode in Control Center, and turn the volume up.';
