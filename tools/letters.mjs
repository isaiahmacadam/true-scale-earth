// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Turns the letters of a free font (Barlow Condensed, SIL Open Font License) into small flat shapes for raised signs on buildings, and writes
// src/world/lettering.js. Needed only when a sign wants a new letter: add it to WANTED.
// usage: node tools/letters.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { ShapeUtils, Vector2 } from 'three';

const WANTED = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'.,-!?:+/", TALL = 70, FLAT = 1.1, FIRST = 35, SKIP = /[\\`$'"]/;     // capitals are 70 steps tall; how far a curve may stray, in steps
const file = readFileSync(new URL('../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff', import.meta.url)), T = {};
for (let i = 0; i < file.readUInt16BE(12); i++) { const o = 44 + i * 20, [at, packed, size] = [4, 8, 12].map((k) => file.readUInt32BE(o + k)), raw = file.subarray(at, at + packed); T[file.toString('latin1', o, o + 4)] = packed < size ? inflateSync(raw) : raw; }
const long = T.head.readInt16BE(50), start = (g) => long ? T.loca.readUInt32BE(g * 4) : T.loca.readUInt16BE(g * 2) * 2, wide = T.hhea.readUInt16BE(34);
const index = (code) => { for (let i = 0; i < T.cmap.readUInt16BE(2); i++) { const o = T.cmap.readUInt32BE(8 + i * 8); if (T.cmap.readUInt16BE(o) !== 4) continue; const n = T.cmap.readUInt16BE(o + 6) / 2; for (let k = 0; k < n; k++) { const end = T.cmap.readUInt16BE(o + 14 + k * 2), at = o + 16 + n * 2 + k * 2, from = T.cmap.readUInt16BE(at); if (code > end || code < from) continue; const add = T.cmap.readUInt16BE(at + n * 2), far = T.cmap.readUInt16BE(at + n * 4); return far ? T.cmap.readUInt16BE(at + n * 4 + far + (code - from) * 2) : (code + add) & 65535; } } return 0; };

// the outlines of one glyph: rings of [x, y, lies on the line]
function rings(g) {
  let o = start(g); if (start(g + 1) === o) return []; const n = T.glyf.readInt16BE(o); o += 10;
  if (n < 0) { const out = []; for (let more = 32; more & 32;) { more = T.glyf.readUInt16BE(o); const part = T.glyf.readUInt16BE(o + 2), words = more & 1, dx = words ? T.glyf.readInt16BE(o + 4) : T.glyf.readInt8(o + 4), dy = words ? T.glyf.readInt16BE(o + 6) : T.glyf.readInt8(o + 5); o += words ? 8 : 6; o += more & 8 ? 2 : more & 64 ? 4 : more & 128 ? 8 : 0; out.push(...rings(part).map((r) => r.map(([x, y, on]) => [x + dx, y + dy, on]))); } return out; }
  const ends = Array.from({ length: n }, (_, i) => T.glyf.readUInt16BE(o + i * 2)), count = ends[n - 1] + 1; o += n * 2; o += 2 + T.glyf.readUInt16BE(o); const marks = []; while (marks.length < count) { const m = T.glyf[o++]; marks.push(m); if (m & 8) for (let r = T.glyf[o++]; r--;) marks.push(m); }
  const axis = (short, same) => { let v = 0; return marks.map((m) => { if (m & short) v += m & same ? T.glyf[o++] : -T.glyf[o++]; else if (!(m & same)) { v += T.glyf.readInt16BE(o); o += 2; } return v; }); }, xs = axis(2, 16), ys = axis(4, 32); let k = 0; return ends.map((e) => { const r = []; for (; k <= e; k++) r.push([xs[k], ys[k], marks[k] & 1]); return r; });
}
const scale = TALL / Math.max(...rings(index(72)).flat().map((p) => p[1])), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1];
function flat(ring) {
  const p = ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length]; return a[2] || b[2] ? [a] : [a, mid(a, b)]; }).map(([x, y, on]) => [x * scale, y * scale, on]); while (!p[0][2]) p.push(p.shift()); const out = [];
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length]; if (!a[2]) continue; out.push(a); if (b[2]) continue; const bend = Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1]) / 4, n = Math.max(1, Math.ceil(Math.sqrt(bend / FLAT))); for (let k = 1; k < n; k++) { const t = k / n, s = 1 - t; out.push([s * s * a[0] + 2 * s * t * b[0] + t * t * c[0], s * s * a[1] + 2 * s * t * b[1] + t * t * c[1]]); } }
  const r = out.map(([x, y]) => [Math.round(x), Math.round(y)]).filter((q, i, all) => { const b = all[(i + 1) % all.length]; return q[0] !== b[0] || q[1] !== b[1]; });      // twins go first: each would hide the corner at the other
  const area = (l) => Math.abs(l.reduce((n, a, i) => { const b = l[(i + 1) % l.length]; return n + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0)), slim = r.filter((q, i) => { const [a, c] = [r[(i + r.length - 1) % r.length], r[(i + 1) % r.length]]; return (q[0] !== c[0] || q[1] !== c[1]) && ((q[0] - a[0]) * (c[1] - a[1]) !== (q[1] - a[1]) * (c[0] - a[0])); });
  if (Math.abs(area(slim) - area(out)) > Math.max(12, area(out) * .08)) throw new Error('a letter lost a corner'); return slim;
}
const signs = Array.from({ length: 220 }, (_, i) => String.fromCharCode(FIRST + i)).filter((c) => !SKIP.test(c) && (c < '\x7f')), sign = (v) => { if (!(v in signs)) throw new Error(`${v} does not fit`); return signs[v]; };
const lines = [...WANTED].map((c) => {
  const g = index(c.codePointAt(0)); if (!g) throw new Error(`the font has no ${c}`); const all = rings(g).map(flat).filter((r) => r.length > 2).map((r) => r.map(([x, y]) => new Vector2(x, y))), outer = all.filter((r) => ShapeUtils.area(r) < 0), holes = all.filter((r) => ShapeUtils.area(r) > 0), pts = [], tri = [];
  const inside = ([p], r) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i].y > p.y) !== (r[j].y > p.y) && p.x < (r[j].x - r[i].x) * (p.y - r[i].y) / (r[j].y - r[i].y) + r[i].x) hit = !hit; return hit; };
  for (const r of outer) { const own = holes.filter((h) => inside(h, r)), at = pts.length, ring = [...r].reverse(), hs = own.map((h) => [...h].reverse()); pts.push(...ring, ...hs.flat()); for (const t of ShapeUtils.triangulateShape(ring, hs)) tri.push(...t.map((i) => i + at)); }
  const low = 13; return `  ${JSON.stringify(c)}: ['${sign(Math.round(T.hmtx.readUInt16BE(Math.min(g, wide - 1) * 4) * scale))}${pts.map((p) => sign(p.x) + sign(p.y + low)).join('')}', '${tri.map(sign).join('')}']`;
});
writeFileSync(new URL('../src/world/lettering.js', import.meta.url), `// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The capitals of raised signs on buildings, made by tools/letters.mjs from Barlow Condensed (SIL Open Font License 1.1). Don't edit by hand.
// Of every letter: its width and corners, then which corners make its triangles. One character for each number.
const signs = ${JSON.stringify(signs.join(''))};
export const TALL = ${TALL}, LOW = 13, read = (t) => Array.from(t, (c) => signs.indexOf(c));
export const GLYPHS = {
${lines.join(',\n')}
};
`); console.log(lines.length, 'letters', lines.join('').length, 'characters');
