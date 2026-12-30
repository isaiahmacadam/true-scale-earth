// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Names on the full map. Every name has one place in the city and one zoom from which it shows, both worked out before the first drawing.
// So a name never jumps along its street and never comes and goes while you zoom or move the map: zooming in only adds names, zooming out only takes them away.
import { BIG, NEAREST, SPOT, font } from './map.js';

const TALL = 15, APART = 160, FADE = 160;        // dots between two lines, dots between two signs of one street, milliseconds

// up to which zoom |d * s + o| stays below r, and from which on
const span = (d, o, r) => { if (!d) return Math.abs(o) < r ? [0, Infinity] : [0, 0]; const a = (-r - o) / d, b = (r - o) / d; return a < b ? [a, b] : [b, a]; };
// the zoom above which two names no longer touch, 0 if they never do
export function parted(a, b) { const dx = b.x - a.x, dy = a.y - b.y, u = span(dx, (b.dx || 0) - (a.dx || 0), a.w + b.w), v = span(dy, (b.dy || 0) - (a.dy || 0), TALL), hi = Math.min(u[1], v[1]); return hi > Math.max(u[0], v[0], 0) ? hi : 0; }

// `list` in order of importance: { t, x, y, dx, dy, w, min, street }. x and y in metres, dx and dy in dots beside that place, w half the width, min the zoom from which it may show.
// What has no `t` is a mark that is always there. `other` is a second place beside the same spot. Gives back what can ever show, each with `from`.
export function plan(list) {
  const kept = [], signs = new Map(), rows = new Map(), row = (e) => Math.floor(e.y / 130), keep = (e) => { kept.push(e); rows.get(row(e))?.push(e) || rows.set(row(e), [e]); };
  const first = (e) => {
    let from = e.min || 0; const twins = e.street && signs.get(e.t); if (twins) for (const o of twins) from = Math.max(from, APART / Math.hypot(e.x - o.x, e.y - o.y)); if (from > NEAREST) return from;
    // only what lies in reach at the zoom where it would begin: rows of 130 m are enough from half a dot for one metre on
    const r = row(e); for (const o of from < .5 ? kept : [r - 1, r, r + 1].flatMap((i) => rows.get(i) || [])) { if (Math.abs(e.y - o.y) * from > 60 || Math.abs(e.x - o.x) * from > e.w + o.w + 60) continue; const s = parted(e, o); if (s > o.from && s > from) { from = s; if (from > NEAREST) break; } }
    return from;
  };
  for (const e of list) {
    if (!e.t) { e.from = 0; keep(e); continue; }
    e.from = first(e); if (e.other) { const o = { ...e, ...e.other }; o.from = first(o); if (o.from < e.from) Object.assign(e, o); }
    if (e.from > NEAREST) continue; keep(e); if (e.street) signs.get(e.t)?.push(e) || signs.set(e.t, [e]);
  }
  return kept.filter((e) => e.t);
}

// The places for the names of streets, { t, x, y, big, long }, in the order in which they get room: first one place for each street, then the place
// furthest from it, and so on, so that a street is named at even distances and no long street takes the room of its neighbours. Main streets first.
export function spread(places) {
  const by = new Map(); for (const e of places) by.get(e.t)?.push(e) || by.set(e.t, [e]);
  for (const all of by.values()) {
    let e = all.reduce((a, b) => b.long > a.long ? b : a), far = Infinity; for (const o of all) o.gap = Infinity;
    while (e) { e.gap = -1; e.need = Math.max(.5, APART / far); let next = null; far = 0; for (const o of all) if (o.gap >= 0) { o.gap = Math.min(o.gap, Math.hypot(o.x - e.x, o.y - e.y)); if (o.gap > far) { far = o.gap; next = o; } } e = next; }
  }
  return places.filter((e) => e.need <= NEAREST).sort((a, b) => a.need - b.need || b.big - a.big || b.long - a.long);
}

// draws the names of a plan and says whether one of them is still fading. `now` in milliseconds
export function write(g, names, v, W, H, now) {
  const gap = names.at == null ? Infinity : now - names.at, step = gap === Infinity ? 1 : Math.min(gap, 34) / FADE; names.at = now; let busy = false, font = '';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(12,26,34,.9)'; g.lineWidth = 4;
  for (let i = names.length - 1; i >= 0; i--) {
    const e = names[i], X = W / 2 + (e.x - v.x) * v.s + (e.dx || 0), Y = H / 2 - (e.y - v.y) * v.s + (e.dy || 0), on = v.s >= e.from ? 1 : 0; if (X + e.w < 0 || Y + TALL < 0 || X - e.w > W || Y - TALL > H) { e.a = on; continue; }
    e.a = on ? Math.min(1, (e.a || 0) + step) : Math.max(0, (e.a || 0) - step); if (e.a !== on) busy = true; if (!e.a) continue;
    if (font !== e.font) g.font = font = e.font; g.globalAlpha = e.a; g.strokeText(e.t, X, Y); g.fillStyle = e.col; g.fillText(e.t, X, Y);
  }
  g.globalAlpha = 1; return busy;
}

// every name on the full map, the important ones first. Worked out again only when something else is on the map, or when the typeface has arrived
export function named(map, g) {
  g.font = font(500, 12); const berths = map.berths || [], drawn = map.drawn, key = [g.measureText('West Broadway').width, ...drawn, ...berths.flatMap((b) => [b.name, Math.round(b.x), Math.round(b.y)])], old = map.planned; if (old && old.key.length === key.length && key.every((k, i) => k === old.key[i])) return old.names;
  const list = [], wide = new Map(), mark = (x, y, w) => list.push({ x, y, w }), name = (t, x, y, f, col, more) => { let w = wide.get(f + t); if (!w) { g.font = f; wide.set(f + t, w = g.measureText(t).width / 2 + 5); } list.push({ t, x, y, w, font: f, col, ...more }); };
  for (const r of drawn) for (const [kind, km, x, y] of r.spots) if (kind === 'km') mark(x, y, 10); else if (kind === 'stop') name(km, x, y, font(550, 13), '#e6f5dc', { dy: -14, min: .9 }); else if (SPOT[kind]) name(kind === 'start' ? 'Start' : 'Finish', x, y, font(700, 14), '#fff', { dy: -17 });
  for (const f of map.man.finds) mark(f[1], f[2], 9); for (const b of berths) mark(b.x, b.y, 14);
  for (const b of berths) if (b.name) name(b.dock ? `${b.name} boat` : b.name, b.x, b.y, font(650, 13), '#ffc3b1', { dy: 21, other: { dy: -21 }, min: b.dock ? 0 : .2 }); for (const [n, x, y] of map.man.neighbourhoods) name(n, x, y, font(650, 15), '#fff'); for (const f of map.man.finds) name(f[0], f[1], f[2], font(550, 13), '#ffe3a0', { dy: 17, min: .28 });
  // in the middle of a piece of street, away from the corners
  const signs = []; for (const s of map.streets.list) { if (!s.name || s.n < 2) continue; const m = Math.floor((s.n - 1) / 2) * 2, p = s.p; let long = 0; for (let i = 2; i < p.length; i += 2) long += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); signs.push({ t: s.name, x: (p[m] + p[m + 2]) / 2, y: (p[m + 1] + p[m + 3]) / 2, big: BIG.has(s.cls), long }); }
  for (const { t, x, y } of spread(signs)) name(t, x, y, font(500, 12), '#dfe8e9', { street: true, min: .5 });
  return (map.planned = { key, names: plan(list) }).names;
}
