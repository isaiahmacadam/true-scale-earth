// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The small map and the full map share one drawing of the city.
import { plan, spread, write } from './names.js';

const NS = { water: '#1d4a60', land: '#24333a', built: '#3b4c53', park: '#2c5340', road: '#8b9da3', major: '#d5dee0', bridge: '#f0f4f4' };
const BIG = new Set(['primary', 'secondary', 'trunk', 'motorway']), SPOT = { stop: 4, km: 9, start: 7, finish: 7 }, font = (weight, size) => `${weight} ${size}px "Figtree Variable", sans-serif`;

export class CityMap {
  constructor(man, streets) {
    this.man = man; const [x0, y0, x1, y1] = man.extent; this.x0 = x0; this.y1 = y1; const k = this.k = .5, c = this.c = document.createElement('canvas'); c.width = (x1 - x0) * k; c.height = (y1 - y0) * k; const g = c.getContext('2d');
    const poly = (p, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo']((p[i] - x0) * k, (y1 - p[i + 1]) * k); g.closePath(); g.fill(); };
    g.fillStyle = NS.land; g.fillRect(0, 0, c.width, c.height); for (const p of man.water) poly(p, NS.water); for (const p of man.land) poly(p, NS.land); for (const p of man.parks) poly(p, NS.park); for (const l of man.lakes) poly(l.p, NS.water);
    g.lineCap = g.lineJoin = 'round'; const line = (p, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo']((p[i] - x0) * k, (y1 - p[i + 1]) * k); g.stroke(); };
    for (const w of streets.ways) line(w, .8, 'rgba(160,200,170,.35)'); for (const s of streets.list) if (!BIG.has(s.cls)) line(s.p, Math.max(1.6, s.half * 2 * k * .8), NS.road); for (const s of streets.list) if (BIG.has(s.cls)) line(s.p, Math.max(2.4, s.half * 2 * k), s.deck ? NS.bridge : NS.major);
    this.streets = streets; this.found = new Set();
  }
  // piers, plazas and walks that a landmark model lays itself
  ground(tiles) { this.last = null; const g = this.c.getContext('2d'); g.fillStyle = g.strokeStyle = NS.built; g.lineWidth = .4; for (const t of tiles) { g.beginPath(); for (let i = 0; i < 3; i++) g[i ? 'lineTo' : 'moveTo']((t[i][0] - this.x0) * this.k, (this.y1 - t[i][1]) * this.k); g.closePath(); g.fill(); g.stroke(); } }
  dot(g, x, y, r, col) { g.fillStyle = 'rgba(8,18,24,.75)'; g.beginPath(); g.arc(x, y, r + 1.8, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  arrow(g, x, y, a, s) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#fff'; g.strokeStyle = 'rgba(8,18,24,.85)'; g.lineWidth = s * .22; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .72, s * .8); g.lineTo(0, s * .42); g.lineTo(-s * .72, s * .8); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  // where the seaplane, the helicopter and the motorboat wait. mark: a shape of its own, drawn around 0 in a circle of 10
  wings(g, x, y, s, kind, mark) { this.dot(g, x, y, s, '#ff8a6b'); g.save(); g.translate(x, y); g.fillStyle = '#10212a'; const k = s / 10; if (mark) { g.scale(k, k); g.fill(new Path2D(mark)); g.restore(); return; } if (kind === 'motorboat') { g.beginPath(); for (const [x, y] of [[-7, 1], [7, 1], [4.500, 5.500], [-4.800, 5.500]]) g.lineTo(x * k, y * k); g.moveTo(-3 * k, 0); g.lineTo(-1 * k, -4.500 * k); g.lineTo(2 * k, -4.500 * k); g.lineTo(3.500 * k, 0); g.fill(); g.restore(); return; } if (kind === 'helicopter') { g.lineWidth = 1.9 * k; g.strokeStyle = g.fillStyle; g.beginPath(); for (const d of [1, -1]) { g.moveTo(-6 * k, -7.5 * k * d - 1.5 * k); g.lineTo(6 * k, 7.5 * k * d - 1.5 * k); } g.stroke(); } for (const [a, b, w, h] of kind === 'helicopter' ? [[-2.1, -5.2, 4.2, 6.4], [-.8, 0, 1.6, 8], [-2.4, 6.6, 4.8, 1.5]] : [[-1.2, -7, 2.4, 13], [-7, -3.4, 14, 2.8], [-3, 4, 6, 2]]) g.fillRect(a * k, b * k, w * k, h * k); g.restore(); }
  // race courses and the walk that was picked
  get drawn() { return [...this.courses || [], ...this.walk ? [this.walk] : []]; }
  // rider-up view for the corner of the screen
  mini(cv, x, y, a, range = 190) {
    // drawn again once something has shifted by a quarter of a dot, at the middle or at the rim. The browser hands the whole map to the graphics card each time
    const S = cv.width, s = S / (range * 2), l = this.last, now = [cv, S, range, this.found.size, this.walk, ...(this.berths || []).flatMap((b) => [b.kind, Math.round(b.x * s * 4), Math.round(b.y * s * 4)])];
    if (l && Math.hypot(x - l.x, y - l.y) * s < .25 && Math.abs(a - l.a) * S / 2 < .25 && l.now.length === now.length && now.every((v, i) => v === l.now[i])) return; this.last = { x, y, a, now };
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = NS.water; g.fillRect(0, 0, S, S); g.translate(S / 2, S * .6); g.rotate(a - Math.PI / 2); g.scale(s / this.k, s / this.k); g.drawImage(this.c, -(x - this.x0) * this.k, -(this.y1 - y) * this.k);
    g.setTransform(1, 0, 0, 1, 0, 0); const c = Math.cos(a - Math.PI / 2), q = Math.sin(a - Math.PI / 2); if (this.walk) { g.strokeStyle = this.walk.colour; g.lineWidth = S * .016; g.lineJoin = 'round'; g.beginPath(); for (const [i, [u, v]] of this.walk.p.entries()) { const dx = (u - x) * s, dy = -(v - y) * s; g[i ? 'lineTo' : 'moveTo'](S / 2 + c * dx - q * dy, S * .6 + q * dx + c * dy); } g.stroke(); } this.man.finds.forEach((f, i) => { const dx = (f[1] - x) * s, dy = -(f[2] - y) * s, X = S / 2 + c * dx - q * dy, Y = S * .6 + q * dx + c * dy; if (Math.hypot(X - S / 2, Y - S / 2) < S / 2 - 8) this.dot(g, X, Y, S * .022, this.found.has(i) ? '#7ad465' : '#ffc94d'); }); for (const b of this.berths || []) { const dx = (b.x - x) * s, dy = -(b.y - y) * s, X = S / 2 + c * dx - q * dy, Y = S * .6 + q * dx + c * dy; if (Math.hypot(X - S / 2, Y - S / 2) < S / 2 - 10) this.wings(g, X, Y, S * .042, b.kind, b.mark); } this.arrow(g, S / 2, S * .6, 0, S * .055);
  }
  // says whether a name is still fading in or out: then it wants to be drawn once more
  full(cv, v, me) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = NS.water; g.fillRect(0, 0, W, H); const P = (x, y) => [W / 2 + (x - v.x) * v.s, H / 2 - (y - v.y) * v.s], [a, b] = P(this.x0, this.y1); g.imageSmoothingQuality = 'high'; g.drawImage(this.c, a, b, this.c.width / this.k * v.s, this.c.height / this.k * v.s);
    const drawn = this.drawn; g.lineCap = g.lineJoin = 'round'; for (const r of drawn) for (const [w, col] of [[8, 'rgba(8,18,24,.8)'], [4.5, r.colour]]) { g.strokeStyle = col; g.lineWidth = w; for (const run of r.runs) { g.beginPath(); for (let i = 0; i < run.length; i += 2) g[i ? 'lineTo' : 'moveTo'](...P(run[i], run[i + 1])); g.stroke(); } }
    g.textAlign = 'center'; g.textBaseline = 'middle'; for (const r of drawn) for (const [kind, km, x, y] of r.spots) { if (!SPOT[kind]) continue; const [X, Y] = P(x, y); this.dot(g, X, Y, SPOT[kind], kind === 'km' ? r.colour : '#fff'); if (kind === 'km') { g.fillStyle = '#fff'; g.font = font(700, 11); g.fillText(km, X, Y + .5); } }
    this.man.finds.forEach((f, i) => this.dot(g, ...P(f[1], f[2]), 6, this.found.has(i) ? '#7ad465' : '#ffc94d')); for (const b of this.berths || []) this.wings(g, ...P(b.x, b.y), 11, b.kind, b.mark);
    const busy = write(g, this.names(g), v, W, H, performance.now()); this.arrow(g, ...P(me.x, me.y), Math.PI / 2 - me.a, 12); return busy;
  }
  // every name on the full map, the important ones first. Worked out again only when something else is on the map, or when the typeface has arrived
  names(g) {
    g.font = font(500, 12); const berths = this.berths || [], drawn = this.drawn, key = [g.measureText('West Broadway').width, ...drawn, ...berths.flatMap((b) => [b.name, Math.round(b.x), Math.round(b.y)])], old = this.planned; if (old && old.key.length === key.length && key.every((k, i) => k === old.key[i])) return old.names;
    const list = [], wide = new Map(), mark = (x, y, w) => list.push({ x, y, w }), name = (t, x, y, f, col, more) => { let w = wide.get(f + t); if (!w) { g.font = f; wide.set(f + t, w = g.measureText(t).width / 2 + 5); } list.push({ t, x, y, w, font: f, col, ...more }); };
    for (const r of drawn) for (const [kind, km, x, y] of r.spots) if (kind === 'km') mark(x, y, 10); else if (kind === 'stop') name(km, x, y, font(550, 13), '#e6f5dc', { dy: -14, min: .9 }); else if (SPOT[kind]) name(kind === 'start' ? 'Start' : 'Finish', x, y, font(700, 14), '#fff', { dy: -17 });
    for (const f of this.man.finds) mark(f[1], f[2], 9); for (const b of berths) mark(b.x, b.y, 14);
    for (const b of berths) if (b.name) name(b.dock ? `${b.name} boat` : b.name, b.x, b.y, font(650, 13), '#ffc3b1', { dy: 21, other: { dy: -21 }, min: b.dock ? 0 : .2 }); for (const [n, x, y] of this.man.neighbourhoods) name(n, x, y, font(650, 15), '#fff'); for (const f of this.man.finds) name(f[0], f[1], f[2], font(550, 13), '#ffe3a0', { dy: 17, min: .28 });
    // in the middle of a piece of street, away from the corners
    const signs = []; for (const s of this.streets.list) { if (!s.name || s.n < 2) continue; const m = Math.floor((s.n - 1) / 2) * 2, p = s.p; let long = 0; for (let i = 2; i < p.length; i += 2) long += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); signs.push({ t: s.name, x: (p[m] + p[m + 2]) / 2, y: (p[m + 1] + p[m + 3]) / 2, big: BIG.has(s.cls), long }); }
    for (const { t, x, y } of spread(signs)) name(t, x, y, font(500, 12), '#dfe8e9', { street: true, min: .5 });
    return (this.planned = { key, names: plan(list) }).names;
  }
}
