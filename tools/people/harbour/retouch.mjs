// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Grey hair for older people, painted into finished pictures, a shirt where a jacket showed a black hole, and hair that swimmers had lost. In the project: node tools/people/harbour/retouch.mjs, then tones.mjs. With a folder
// behind it only the pictures are made, there, to look at.
// Hair keeps the light and shade of every strand. Around the face it is told from skin by its colour, dark hair by being darker than the
// cheek and blond hair by being yellower. Look at every picture afterwards: a fold of skin can pass for hair.
import { execFileSync as cmd } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { decode } from '../../../src/world/person-library.js';
const N = 512, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, light = (r, g, b) => .3 * r + .6 * g + .1 * b;
// from: the picture it is made of. tone: how light the hair gets, 0 to 255. blond: told by colour. beard: grey, too. up: put up, the neck is bare. even: told by the dots around as well, so that no lock and no block of the picture keeps its colour
export const GREY = {
  165: { from: 59, tone: 118 }, 166: { from: 60, tone: 150 }, 167: { from: 57, tone: 92 }, 168: { from: 86, tone: 118 }, 169: { from: 117, tone: 128, tail: true }, 170: { from: 120, tone: 108, beard: true }, 171: { from: 68, tone: 132 },
  172: { from: 74, tone: 150, tail: true, long: true, even: [.35, .65] }, 173: { from: 76, tone: 126, tail: true, long: true, even: [.35, .65] }, 174: { from: 70, tone: 134, tail: true }, 175: { from: 72, tone: 164, tail: true }, 176: { from: 46, tone: 172, tail: true, blond: true, up: true, even: [.10, .34] }, 177: { from: 44, tone: 160, tail: true, blond: true }, 178: { from: 118, tone: 122, tail: true }, 179: { from: 25, tone: 140, tail: true },
};
const read = (f) => cmd('magick', [f, '-depth', '8', 'rgba:-'], { maxBuffer: 4e6 });
// the mouth is redder than brown hair beside it, and the eye is a disc
const MOUTH = (u, v, r, g, b) => (v > .262 && u < .061 || v > .352 && u < .092) && g - b < .13 * r || Math.hypot(u - .118, v - .408) < .026;
// how much of a dot is hair, 0 to 1. cheek: the light of the skin beside the nose
export function hair(x, y, r, g, b, cheek, { blond, beard, tail, long, up } = {}) {
  const u = (x + .5) / N, v = (y + .5) / N, l = light(r, g, b), most = Math.max(r, g, b), there = step(3, 8, most), shade = step(.74, .50, l / cheek), side = Math.abs(u - .218), dark = there * (blond ? Math.max(step(-14, 12, (g - b) - (r - g)), up && v < .19 && side > .10 ? step(.92, .74, l / cheek) : 0) : shade);
  if (up && v > .19 && v < .275) return 0;                                                      // put up: the neck is bare
  if (most - Math.min(r, g, b) > 45 && g > .78 * r && !blond) return 0;                          // a ribbon in the hair
  if (u > .565 && v > .55) return 1;                                                          // loose strands
  if (u > .4375 || v > .4375) return 0;
  if (long && v > .25 && Math.abs(u - .218) > .06 && !MOUTH(u, v, r, g, b)) return dark;                               // long hair fills what the mouth and the eye leave free
  if (u < .08 && v > .27 || u < .16 && v > .38) return 0;                                       // the mouth and an eye lie at the lower left
  if (v > (up ? .275 : .30)) return tail ? dark : 0;                                                                       // a bun or a tail
  const face = Math.hypot(side / .098, (v - .150) / .108), ear = Math.hypot((side - .104) / .024, (v - .160) / .040);
  if (v > .100 && v < .121 && side > .014 && side < .060) return .4 * dark;                       // eyebrows
  if (beard && v > .150 && v < .27 && side < .11 && !(side < .030 && v > .176 && v < .200)) return .75 * dark * step(.150, .175, v);
  return dark * step(.80, 1.02, face) * step(.85, 1.15, ear) * (1 - step(.185, .25, v) * step(.22, .14, side)) * (1 - step(.24, .30, v) * step(.225, .17, side));
}
export function paint(im, o) {
  const cheeks = [], locks = []; for (let y = 78; y < 90; y++) for (let x = 88; x < 136; x++) { const i = 4 * (y * N + x); if (Math.abs(x - 111) > 11) cheeks.push(light(im[i], im[i + 1], im[i + 2])); }
  const mid = (a) => a.sort((p, q) => p - q)[a.length >> 1] || 1, cheek = mid(cheeks), h = new Float32Array(N * N); for (let i = 0; i < h.length; i++) if (im[4 * i + 3] > 100) { h[i] = hair(i % N, i / N | 0, im[4 * i], im[4 * i + 1], im[4 * i + 2], cheek, o); if (h[i] > .8) locks.push(light(im[4 * i], im[4 * i + 1], im[4 * i + 2])); }
  if (o.even) h.set(even(h, im, o.even));
  const usual = Math.max(6, mid(locks)), out = Buffer.from(im);
  for (let i = 0; i < h.length; i++) if (h[i] > 0) { const c = [0, 1, 2].map((k) => im[4 * i + k]), l = light(...c), to = clamp(o.tone * Math.min(2, (l + 4) / (usual + 4)) ** (o.blond && !o.up ? 1 : .6), 0, 236); [1, .985, .955].forEach((w, k) => { const own = to * w * .88 + .12 * to * c[k] / Math.max(l, 1); out[4 * i + k] = clamp(c[k] + (own - c[k]) * h[i] * .94, 0, 255); }); }
  return { out, cheek, usual, h };
}
// hair is where most of the dots around it are. Only in the picture of the head
function even(h, im, [a, b]) {
  const out = Float32Array.from(h), H = N * .4375; for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) {
    if (Math.max(im[4 * (y * N + x)], im[4 * (y * N + x) + 1]) < 6 || y / N > .25 && MOUTH(x / N, y / N, ...im.subarray(4 * (y * N + x), 4 * (y * N + x) + 3))) continue; let sum = 0, n = 0;
    for (let j = Math.max(0, y - 4); j <= Math.min(H - 1, y + 4); j++) for (let i = Math.max(0, x - 4); i <= Math.min(H - 1, x + 4); i++) { const k = j * N + i; if (Math.max(im[4 * k], im[4 * k + 1]) < 6) continue; sum += h[k]; n++; } out[y * N + x] = step(a, b, sum / n);
  }
  return out;
}
// Far away nobody has a picture, there every corner has a colour. The corners of the head get theirs from the picture as far.mjs does it.
function corners(person, picture, before) {
  const load = (l) => { const b = gunzipSync(readFileSync(`public/characters/${person}-${l}.bin`)); return decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), false); }, near = load('near'), lo = load('far'), out = Buffer.from(before);
  for (let i = 0; i < lo.n; i++) {
    const at = [0, 1, 2].map((k) => lo.position[3 * i + k] / 16000); if (at[1] < 1.47) continue; const sum = [0, 0, 0]; let all = 0;
    for (let j = 0; j < near.n; j++) {
      const d = at.reduce((s, v, k) => s + (v - near.position[3 * j + k] / 16000) ** 2, 0) / .042 ** 2; if (d > 3) continue;
      const dot = [0, 1, 2].reduce((s, k) => s + lo.normal[3 * i + k] * near.normal[3 * j + k], 0) / 16129, dots = [near.uv[2 * j], near.uv[2 * j + 1]].map((v) => clamp(Math.floor(N * v / 64000), 0, N - 1)), o = 4 * (dots[1] * N + dots[0]), a = Math.exp(-d * 1.45) * Math.max(.06, dot) * (.015 + .985 * picture[o + 3] / 255);
      for (let c = 0; c < 3; c++) sum[c] += a * ((picture[o + c] + 14) / 269) ** 2.4; all += a;
    }
    if (all) for (let c = 0; c < 3; c++) out[4 * i + c] = Math.min(255, Math.round(sum[c] * 255 / all));
  }
  return out;
}
// Between the tails of this jacket the picture was black. The shirt goes on there, in the light it has further up. The blue one shows where the
// hole is, the black one is cut the same.
const SHIRT = [95, 96];
export function mend(im, blue) {
  const out = Buffer.from(im), shirt = [0, 1, 2].map((c) => im[4 * (392 * N + 144) + c]); let dots = 0;
  for (let y = 418; y < 453; y++) for (let x = 132; x < 157; x++) { const i = 4 * (y * N + x); if (Math.max(blue[i], blue[i + 1], blue[i + 2]) > 74) continue; for (let c = 0; c < 3; c++) out[i + c] = shirt[c] * .86; dots++; }
  return { out, dots };
}
// Swimmers who got the head of somebody else lost locks of dark hair, where paint.mjs took it for clothes and made it skin. They come back from
// the picture of that head, wherever the shape of the swimmer shows it.
export const LOCKS = { 143: 34, 144: 34, 145: 40, 146: 40, 147: 90, 148: 90 };
export function locks(im, head, shape) {
  const out = Buffer.from(im), H = N * .4375, used = new Uint8Array(N * N); let dots = 0;
  for (let t = 0; t < shape.index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [0, 1].map((e) => shape.uv[2 * shape.index[t + k] + e] / 64000 * N)), area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.max(a[0], b[0], c[0]) > H || Math.max(a[1], b[1], c[1]) > H || Math.abs(area) < 1e-6) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])) - 1); y <= Math.min(H - 1, Math.max(a[1], b[1], c[1]) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])) - 1); x <= Math.min(H - 1, Math.max(a[0], b[0], c[0]) + 1); x++) {
      const p = [x + .5, y + .5], u = ((b[0] - p[0]) * (c[1] - p[1]) - (c[0] - p[0]) * (b[1] - p[1])) / area, v = ((c[0] - p[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (c[1] - p[1])) / area, near = 1.5 / Math.sqrt(Math.abs(area)); if (Math.min(u, v, 1 - u - v) > -near) used[y * N + x] = 1;
    }
  }
  for (let i = 0; i < used.length; i++) if (used[i]) { const o = 4 * i, was = Math.max(head[o], head[o + 1], head[o + 2]); if (was > 5 && was < 90 && light(im[o], im[o + 1], im[o + 2]) - light(head[o], head[o + 1], head[o + 2]) > 6) { for (let c = 0; c < 3; c++) out[o + c] = head[o + c]; dots++; } }
  return { out, dots };
}
if (process.argv[1]?.endsWith('retouch.mjs')) {
  const name = (n, to = 'public/people') => `${to}/van-${String(n).padStart(3, '0')}`, trial = process.argv[2], file = 'public/characters/catalog.json', catalog = JSON.parse(readFileSync(file)), save = (path, im) => cmd('magick', ['-size', `${N}x${N}`, '-depth', '8', 'rgba:-', '-strip', '-quality', '88', '-define', 'webp:exact=true', path], { input: im }); let credits = readFileSync('CREDITS.md', 'utf8');
  const suits = SHIRT.map((id) => read(name(id) + '.webp')); SHIRT.forEach((id, i) => { const { out, dots } = mend(suits[i], suits[1]); if (dots > 40) save(name(id, trial) + '.webp', out); });
  for (const [id, from] of Object.entries(LOCKS)) { const person = catalog.find((c) => c.looks.some((l) => l[0] === +id)), b = gunzipSync(readFileSync(`public/characters/${person.name}-near.bin`)), { out, dots } = locks(read(name(id) + '.webp'), read(name(from) + '.webp'), decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), false)); if (dots > 40) save(name(id, trial) + '.webp', out); }
  for (const [id, o] of Object.entries(GREY)) {
    const { out } = paint(read(name(o.from) + '.webp'), o); save(name(id, trial) + '.webp', out); if (trial) continue;
    const person = catalog.find((c) => c.looks.some((l) => l[0] === o.from)), like = person.looks.findIndex((l) => l[0] === o.from), path = `public/characters/${person.name}-far.bin`, raw = gunzipSync(readFileSync(path)), [, n, , looks] = new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + 8)), size = 4 * n, start = raw.length - size * looks, own = person.looks.findIndex((l) => l[0] === +id), at = own < 0 ? looks : own, all = Buffer.alloc(start + size * Math.max(looks, at + 1));
    raw.copy(all); all.writeUInt16LE(Math.max(looks, at + 1), 6); corners(person.name, out, raw.subarray(start + size * like, start + size * (like + 1))).copy(all, start + size * at); writeFileSync(path, gzipSync(all, { level: 9 })); if (own < 0) person.looks.push([+id, 'elder']);
    const record = JSON.parse(readFileSync(name(o.from) + '.json')); record.made += '. Grey hair painted by tools/people/harbour/retouch.mjs'; writeFileSync(name(id) + '.json', JSON.stringify(record, null, 2) + '\n');
    if (!credits.includes(`- van-${id}.webp`)) { const line = credits.split('\n').find((l) => l.startsWith(`- van-${String(o.from).padStart(3, '0')}.webp`)).replace(/van-\d+/, `van-${id}`), last = credits.split('\n').filter((l) => /^- van-\d+\.webp/.test(l)).at(-1); credits = credits.replace(last, `${last}\n${line}`); }
  }
  if (!trial) { writeFileSync(file, JSON.stringify(catalog)); writeFileSync('CREDITS.md', credits); }
}
