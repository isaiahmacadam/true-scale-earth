// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The rooms behind the shop windows of the old streets, and the lettering on their signs. Both are drawn by what draws every other shop
// in the city (shops.js, shopsigns.js): one flat pane shows a whole room with its goods, and the letters are written by the browser when
// you come close. So a room costs two triangles, opens and closes with the hours of its trade, and no picture is stored.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { shopMaterial, shopMesh } from './shops.js';
import { FONTS, LOC, TYPES } from '../city/shopfronts.js';
import { rnd } from './front.js';

let GLASS = null;
// What is collected for one Site, and handed to it when it is finished: panes of glass in one shape, words in another.
const kept = new WeakMap(), of = (s) => {
  if (kept.has(s)) return kept.get(s); const k = { pos: [], nor: [], loc: [], kind: [], tint: [], idx: [], words: [] }; kept.set(s, k);
  (s.ending ||= []).push(() => {
    if (k.idx.length) { const m = shopMesh({ pos: new Float32Array(k.pos), nor: new Int8Array(k.nor), loc: Int16Array.from(k.loc, (v) => Math.round(Math.max(-32000, Math.min(32000, v * LOC)))), kind: new Uint8Array(k.kind), tint: new Uint8Array(k.tint), idx: new Uint32Array(k.idx) }, GLASS ||= shopMaterial(), [0, 0]); m.castShadow = false; s.extra.push(m); }
    if (k.words.length && typeof document !== 'undefined') { const g = new THREE.Group(); s.extra.push(g); import('./shopsigns.js').then(({ signs }) => { if (g.userData.gone) return; const m = signs(k.words); m.receiveShadow = true; g.add(m); m.updateMatrixWorld(true); }).catch(() => {}); }
    kept.delete(s);
  }); return k;
}, real = (F) => typeof F.s === 'object' && !F.mute;      // the stand-in that drops parts has no Site
// The panes of a Site that is not finished yet, as triangles in city metres: the checks look at them, as at any other surface.
export const panes = (s) => { const k = kept.get(s), at = (i) => [k.pos[i * 3], -k.pos[i * 3 + 2], k.pos[i * 3 + 1]], out = []; for (let i = 0; i < (k?.idx.length || 0); i += 3) out.push(k.idx.slice(i, i + 3).map(at)); return out; };

// A pane of a shop window on wall f, `d` out of it. room: { x, z: where its left end and its floor are, W, H: its width and height, type, seed, milk: 1 for glass you can't see through }
export function pane(F, f, u0, z0, u1, z1, d, { x, z, W, H, type, seed, milk = 0 }) {
  if (!real(F) || u1 - u0 < .01 || z1 - z0 < .01) return; const k = of(F.s), n = k.pos.length / 3, a = f(0, 0, 0), b = f(0, 0, 1), t = TYPES.indexOf(type), c = milk ? 110 : 250;
  for (const [u, h] of [[u0, z0], [u1, z0], [u1, z1], [u0, z1]]) { const p = f(u, h, d); k.pos.push(p[0], p[2], -p[1]); k.nor.push((b[0] - a[0]) * 127, 0, -(b[1] - a[1]) * 127, 0); k.loc.push(u - x, h - z, W, H); k.kind.push(1, seed & 255, t, seed & 255); k.tint.push(c, c, c, 255); } k.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
}

// The round top of such a window: middle m, radius r, springing at height sp.
export function lunette(F, f, m, r, sp, d, { x, z, W, H, type, seed }, n = 12) {
  if (!real(F)) return; const k = of(F.s), first = k.pos.length / 3, a = f(0, 0, 0), b = f(0, 0, 1), t = TYPES.indexOf(type);
  for (let i = -1; i <= n; i++) { const u = i < 0 ? m : m + Math.cos(i / n * Math.PI) * r, h = i < 0 ? sp : sp + Math.sin(i / n * Math.PI) * r, p = f(u, h, d); k.pos.push(p[0], p[2], -p[1]); k.nor.push((b[0] - a[0]) * 127, 0, -(b[1] - a[1]) * 127, 0); k.loc.push(u - x, h - z, W, H); k.kind.push(1, seed & 255, t, seed & 255); k.tint.push(250, 250, 250, 255); if (i > 0) k.idx.push(first, first + i, first + i + 1); }
}

const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
// Words inside a frame of four corners (left, right, then up), in one of FONTS; they keep their proportions and use as much of it as fits.
// lit: 0 painted, 1 with a light on them after dark, 2 a sign that shines by itself while the shop is open. art: a drawing in its own colours
// in place of the words, as the emblems of shops.json: { wide, parts: [{ d, ink, line }] } in a frame 100 high.
export function write(F, corners, say, ink, { font = 'bold', lit = 0, space = 0, type = 'cafe', art } = {}) { if (real(F) && say) of(F.s).words.push({ at: corners.flatMap(([x, y, z]) => [x, z, -y]), say, col: rgb(ink), glow: lit + (art ? 3 : 0), font: FONTS.indexOf(font), space, type: TYPES.indexOf(type), ...(art && { art }) }); }
export const onWall = (f, u0, z0, u1, z1, d) => [f(u0, z0, d), f(u1, z0, d), f(u1, z1, d), f(u0, z1, d)];

// What kind of shop it is, where its description only says roughly.
const LIKELY = { food: ['food', 'cafe', 'food', 'bar', 'food', 'cafe', 'sweets'], goods: ['fashion', 'gifts', 'fashion', 'home', 'shoes', 'books', 'jewel', 'gifts'], shop: ['gallery', 'service', 'home', 'office', 'gifts', 'salon'], home: ['office'], empty: ['vacant'] };
export const trade = (L, id) => { const list = LIKELY[L.kind || 'shop'] || LIKELY.shop; return list[Math.floor(rnd(id, 51) * list.length)]; };

// How a sign is written. The same name looks the same everywhere.
const HANDS = { food: ['serif', 'smallcaps', 'italic', 'narrow', 'bold', 'fine'], cafe: ['plain', 'bold', 'italic', 'smallcaps', 'fine'], bar: ['narrow', 'heavy', 'smallcaps', 'black'], fashion: ['fine', 'plain', 'narrow', 'smallcaps', 'heavy'], other: ['bold', 'serif', 'narrow', 'smallcaps', 'plain', 'heavy', 'fine', 'italic'] }, SPACE = { fine: .12, plain: .06, narrow: .05, smallcaps: .04 };
const word = (t) => [...t].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 3) >>> 0, low = (t) => t.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase());
export function hand(name, type, own) { const w = word(name), list = HANDS[type] || HANDS.other, font = own || list[w % list.length]; return { font, space: SPACE[font] || 0, say: ['italic', 'smallcaps'].includes(font) || font === 'serif' && w % 3 ? low(name) : name }; }
