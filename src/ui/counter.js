// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The frame rate on the picture, for whoever switches it on in the settings. Under it stands where the time goes: the slowest picture of the last
// two seconds, how long the game itself works on one, and how long the graphics card draws it. The larger of the two is what holds the rate down.
// The third line, `more`, is for whoever looks for a fault.
const EVERY = 500, SAMPLE = 25, KEEP = 5;      // ms between two readings, pictures between two looks at the card, and how many looks the middle is taken of
const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

// How long the card drew the second of two pictures: from when it was done with the one before, or from when it was given this one, to its end
export const drew = (before, given, done) => Math.max(0, done - Math.max(before, given));

export class Counter {
  constructor(root, gl) { this.gl = gl; this.el = root.appendChild(Object.assign(document.createElement('div'), { className: 'fps', style: 'position:absolute;left:50%;top:10px;transform:translateX(-50%);width:max-content;max-width:92vw;font:600 13px monospace;text-align:center;background:#0008;color:#fff;padding:4px 8px;border-radius:6px;pointer-events:none;z-index:5' })); this.line = this.el.appendChild(document.createElement('div')); [this.why, this.info] = [0, 0].map(() => this.el.appendChild(Object.assign(document.createElement('div'), { style: 'font-size:10px;font-weight:400' }))); this.late = []; this.card = []; this.pair = []; this.fresh(0); this.count = 0; }
  fresh(now) { this.at = now; this.n = this.own = 0; this.worst = 0; }
  // one picture: it came ms after the last one, the game worked `own` ms for it and gave it to the card at `given`. note: why the rate is held down on purpose, if it is
  frame(now, ms, own, given, note = '') {
    this.n++; this.own += own; this.worst = Math.max(this.worst, ms); if (this.count++ % SAMPLE < 2) this.look(given); if (!this.at) return this.fresh(now); if (now - this.at < EVERY) return;
    this.late.push(this.worst); if (this.late.length > 4) this.late.shift(); this.line.textContent = `${Math.round(this.n * 1000 / (now - this.at))} fps${note && `, ${note}`}`;
    this.why.textContent = `slowest ${Math.round(Math.max(...this.late))} ms, game ${(this.own / this.n).toFixed(0)}, graphics ${this.card.length ? middle(this.card).toFixed(0) : '-'}`; this.info.textContent = this.more ?? ''; this.fresh(now);
  }
  // Two pictures in a row get a mark, and the card says when it has passed them. Asked again and again, but only for these two
  look(given) {
    const { gl, pair } = this; if (pair.length > 1 || !gl.fenceSync) return; const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!mark) return; gl.flush(); pair.push({ mark, given, done: 0 }); if (pair.length > 1) this.ask();
  }
  ask() {
    const { gl, pair } = this, now = performance.now(), lost = gl.isContextLost() || now - pair[0].given > 2000; for (const p of pair) if (!p.done && (lost || gl.getSyncParameter(p.mark, gl.SYNC_STATUS) === gl.SIGNALED)) { p.done = now; gl.deleteSync(p.mark); }
    if (pair.some((p) => !p.done)) { this.wake ||= new MessageChannel(); this.wake.port1.onmessage = () => this.ask(); return this.wake.port2.postMessage(0); }
    if (!lost) { this.card.push(drew(pair[0].done, pair[1].given, pair[1].done)); if (this.card.length > KEEP) this.card.shift(); } pair.length = 0;
  }
  gone() { this.el.remove(); }
}
