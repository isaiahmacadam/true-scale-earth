// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The street level of a hand-made building: a room behind clear glass, with doors, a lit back wall, lamps and a few things in it.
// Knows nothing about any one building. The caller leaves the opening in the wall free and says where the doors are.
// 3D made with: Claude Opus 5.6
import { FINISH } from './site.js';
import { Front, pick, rnd, walls } from './front.js';
import { inside } from './later.js';

const clear = { c: '#a9c4c8' }, steel = { c: '#b9bfc2', r: .28, m: .5 }, grip = { c: '#d9dcdd', r: .2, m: .5 }, black = { c: '#1d2225', r: .45 }, bulb = { c: '#fff1d6', r: .3, glow: 1 }, stone = { c: '#77706a', r: .4 };
const floors = { lobby: { c: '#b9a994', r: .28, finish: FINISH.slabs }, shop: { c: '#8d7358', r: .5, finish: FINISH.boards } }, warm = { c: '#c39a6b', r: .55, finish: FINISH.slats, glow: .2 }, cream = { c: '#dcc099', r: .8, glow: .16 }, ceiling = { c: '#ead9b8', r: .9, glow: .3 };
const cloth = ['#7c3f34', '#38586a', '#a08a62', '#5b6b52'].map((c) => ({ c, r: .95 })), art = ['#2d6f86', '#c9793f', '#7a9a6b'].map((c) => ({ c, r: .6, glow: .4 })), goods = ['#b0563f', '#d2a54a', '#4f7f8c', '#e3dccb', '#6f8a5a', '#8c5f7d'].map((c) => ({ c, r: .8, glow: .25 })), wood = { c: '#7a5a3c', r: .7, glow: .12 };

// What is too small to be seen from afar: loaded when somebody comes near. Street kits that load in parts by themselves call it right away
const CLOSE = 180, close = (F, s, at, make) => { if (F.part || s.passing) make(F, s); else inside(s, at, CLOSE, (d) => { const E = new Front(d); make(E, d); E.done(); }); };

// The glass front alone: panes, uprights, a rail at door height, doors with handles and a mat.
// doors: where each pair of doors begins, in metres along the wall (2.3 m wide). land(x, y): the height of the sidewalk
export function glassFront(F, s, w, u0, u1, z0, z1, { doors = [], bay = 1.9, bar = steel, d = 0, land = null, foot = .06, rail = 2.6 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / bay)), door = (u) => doors.some((q) => u > q - .01 && u < q + 2.3); s.panel(w(u0, z0, d), w(u1, z0, d), w(u1, z1, d), w(u0, z1, d), clear, s.glass); s.glass.parts.at(-1).userData.street = true;
  F.rect(w, u0, z0 - 1.2, u1, z0 + foot, d + .05, stone); close(F, s, w((u0 + u1) / 2, 0, d), (F, s) => {
  for (let k = 0; k <= n; k++) { const u = u0 + k / n * (u1 - u0); if (!door(u)) F.bar(w, Math.max(u0, u - .045), z0, Math.min(u1, u + .045), z1, d - .06, d + .07, bar); } if (z1 - z0 > rail + .5) F.bar(w, u0, z0 + rail - .05, u1, z0 + rail + .05, d - .06, d + .08, bar);
  for (const q of doors) {
    for (const u of [q, q + 1.13, q + 2.26]) F.bar(w, u - .06, z0, u + .06, z0 + 2.45, d - .08, d + .1, bar); F.block(w, q - .06, z0 + 2.4, q + 2.32, z0 + rail + .06, d - .08, d + .12, bar).rect(w, q, z0, q + 2.26, z0 + .22, d + .06, steel);
    for (const u of [q + 1, q + 1.26]) s.rod(w(u, z0 + .8, d + .16), w(u, z0 + 1.6, d + .16), .022, grip, 6); if (land) F.flat([w(q - .1, 0, d + .3), w(q + 2.4, 0, d + .3), w(q + 2.4, 0, d + 1.6), w(q - .1, 0, d + 1.6)].map(([x, y]) => [x, y, (land(x, y) ?? z0) + .025]), black);
  } }); return F;
}

// The front and the room behind it, `deep` metres. kind: 'lobby' (desk, sofas, pictures) or 'shop' (shelves with goods, tables)
export function room(F, s, w, u0, u1, z0, z1, { deep = 4, kind = 'lobby', id = 0, d = -.2, lamps = 3.4, ...front } = {}) {
  glassFront(F, s, w, u0, u1, z0, z1, { d, ...front }); const L = u1 - u0, e = d - deep, q = (u, z, o) => w(u, z, o), back = pick([warm, warm, cream], .5, id, 3), shop = kind === 'shop';
  F.quad(q(u0, z0, d), q(u1, z0, d), q(u1, z0, e), q(u0, z0, e), floors[kind]).quad(q(u0, z1, e), q(u1, z1, e), q(u1, z1, d), q(u0, z1, d), ceiling).rect(w, u0, z0, u1, z1, e, back).quad(q(u0, z0, d), q(u0, z0, e), q(u0, z1, e), q(u0, z1, d), cream).quad(q(u1, z0, e), q(u1, z0, d), q(u1, z1, d), q(u1, z1, e), cream);
  const m = Math.max(1, Math.round(L / lamps)), hang = Array.from({ length: m }, (_, i) => [...w(u0 + (i + .5) * L / m, 0, d - deep * .45).slice(0, 2), z1 - .82]); s.sparks(hang, { c: '#ffdca8', size: .7, power: .7 });
  close(F, s, w((u0 + u1) / 2, 0, d), (F, s) => {
  for (const [x, y, z] of hang) { s.kit.rod([x, z1, -y], [x, z1 - .7, -y], .012, black, 4); s.kit.ball(.16, bulb, x, z, -y, 8); }
  const put = (u, o, z, l, b, h, st, a = 0) => { const [x, y] = w(u, 0, o); s.box(x, y, z0 + z, l, b, h, st, w.a + a); };
  if (shop) {
    const c = Math.max(1, Math.floor((L - .6) / 1.9)); for (let i = 0; i < c; i++) { const a = u0 + (L - c * 1.9) / 2 + i * 1.9; for (const h of [.5, 1.05, 1.6, 2.15]) { F.block(w, a, z0 + h, a + 1.8, z0 + h + .04, e + .02, e + .4, wood); for (let k = 0; k < 5; k++) if (rnd(id, i, k, h * 20) < .8) { const x = a + .08 + k * .35; F.block(w, x, z0 + h + .04, x + .24, z0 + h + .2 + rnd(k, i, h * 9) * .22, e + .08, e + .3, goods[Math.floor(rnd(id + 5, i, h * 7) * 6)], { back: false, under: false }); } } }
    for (let i = 0; i < Math.floor(L / 3); i++) { const u = u0 + 1.5 + i * 3; if ((front.doors || []).some((x) => u > x - .6 && u < x + 2.9)) continue; put(u, d - .9, 0, 1.5, .7, .72, wood); for (const k of [-.45, 0, .45]) put(u + k, d - .9, .72, .3, .34, .16 + rnd(id, i, k * 9) * .3, goods[Math.floor(rnd(id, i, k * 5) * 6)]); }
  } else {
    for (let u = u0 + 1.6, k = 0; u < u1 - 2.6; u += 5.2, k++) F.block(w, u, z0 + 1.1, u + 2.2, z0 + 2.6, e + .02, e + .09, art[(id + k) % 3], { back: false });
    if (L > 7) { put(u0 + L * .5, e + 1.6, 0, Math.min(5, L * .4), .7, 1.05, warm); put(u0 + L * .5, e + 1.6, 1.05, Math.min(5, L * .4) + .16, .86, .06, stone); }
    for (let i = 0; i < Math.floor(L / 5); i++) { const u = u0 + 2.4 + i * 5, c = cloth[Math.floor(rnd(id, i) * 4)]; if ((front.doors || []).some((x) => u > x - 1.2 && u < x + 3.4)) continue; put(u, d - 1.5, .16, 2, .8, .28, c); put(u, d - 1.16, .42, 2, .16, .5, c); put(u, d - 2.5, 0, .9, .55, .38, stone); }
  }
  }); return F;
}

// A lobby with clear glass all round, under a building that stands on columns: floor, ceiling, a warm core, lamps, sofas and a desk.
// doors[i]: where the doors begin along wall i. core: the outline of the lifts and stairs, `soffit`: false leaves the ceiling out
export function openLobby(F, s, poly, z0, z1, { doors = [], core, desk = null, seats = [], soffit = true, id = 0, ...front }) {
  const land = (x, y) => s.height([x, y]), all = walls(poly), inside = ([x, y], p) => walls(p).every((f) => { const [a, b] = f(0, 0, 0), c = f(0, 0, 1); return (x - a) * (c[0] - a) + (y - b) * (c[1] - b) < -.6; }), glow = [];
  all.forEach((f, i) => { glassFront(F, s, f, 0, f.l, z0, z1, { doors: doors[i] || [], land, ...front }); F.rect(f, 0, Math.min(...[0, .5, 1].map((t) => land(...f(t * f.l, 0, .5).slice(0, 2)))) - .6, f.l, z0 - .1, .04, stone); }); F.flat(poly.map((p) => [...p, z0]), floors.lobby); if (soffit) F.flat(poly.map((p) => [...p, z1 - .01]), ceiling, false);
  walls(core).forEach((f, i) => { F.rect(f, 0, z0, f.l, z1, 0, i % 2 ? cream : warm); if (f.l > 5) F.block(f, f.l * .3, z0 + 1, f.l * .7, z0 + 3, 0, .08, art[(id + i) % 3], { back: false }); });
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]); for (let x = Math.min(...xs) + 1; x < Math.max(...xs); x += 3) for (let y = Math.min(...ys) + 1; y < Math.max(...ys); y += 3) if (inside([x, y], poly) && !inside([x, y], core.map(([a, b]) => { const m = [0, 1].map((k) => core.reduce((n, q) => n + q[k], 0) / core.length); return [m[0] + (a - m[0]) * 1.2, m[1] + (b - m[1]) * 1.2]; }))) glow.push([x, y, z1 - 1.2]);
  s.sparks(glow, { c: '#ffdca8', size: .7, power: .7 }); close(F, s, poly[0], (F, s) => {
  for (const [x, y, z] of glow) { s.kit.rod([x, z1, -y], [x, z1 - 1.1, -y], .012, black, 4); s.kit.ball(.17, bulb, x, z, -y, 8); }
  const put = ([x, y, a], z, l, b, h, st, o = 0) => s.box(x - Math.sin(a) * o, y + Math.cos(a) * o, z0 + z, l, b, h, st, a); if (desk) { put(desk, 0, 4, .7, 1.05, warm); put(desk, 1.05, 4.2, .86, .06, stone); }
  seats.forEach((q, i) => { const c = cloth[(id + i) % 4]; put(q, .16, 2, .8, .28, c); put(q, .42, 2, .16, .5, c, .34); put(q, 0, .9, .55, .36, stone, -1.1); }); }); return F;
}

// a flat canopy on slim hangers over a door or a whole front, with lamps on its underside
export function canopy(F, s, w, u0, u1, z, out, style, { thick = .3, lamps = 2.6, hung = true } = {}) {
  F.block(w, u0, z, u1, z + thick, 0, out, style, { back: false }); const glow = [], n = Math.max(1, Math.round((u1 - u0) / lamps)); for (let i = 0; i < n; i++) { const [x, y] = w(u0 + (i + .5) * (u1 - u0) / n, 0, out * .55); s.kit.rod([x, z + .01, -y], [x, z - .04, -y], .1, bulb, 8); glow.push([x, y, z - .08]); } s.sparks(glow, { c: '#ffe3b8', size: .7, power: .7 });
  if (hung) for (let i = 0; i <= Math.max(1, Math.round((u1 - u0) / 5)); i++) { const u = u0 + .3 + (u1 - u0 - .6) * i / Math.max(1, Math.round((u1 - u0) / 5)); s.rod(w(u, z + thick, out - .2), w(u, z + thick + out * .75, .02), .025, steel, 5); } return F;
}
