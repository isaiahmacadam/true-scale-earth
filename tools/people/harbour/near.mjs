// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: Claude Opus 5.6. Works on the Microsoft Rocketbox adaptations, see CREDITS.md.
// Two repairs of the shape that is seen from close by. Beside the lips a corner of the skin had the shade of the inside of the mouth, which looked
// like a scratch on the cheek: it faces outwards again. And the thin strands that lie flat on a head with painted hair are left out where they have another colour:
// from two metres away each became a block with hard edges.
//
//   node tools/people/harbour/near.mjs [names...]     writes public/characters/<name>-near.bin. Then levels.mjs, then: python tools/people/squeeze.py
import { readFileSync, writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { load, tip } from './levels.mjs';

const ROOT = fileURLToPath(new URL('../../../public/', import.meta.url));
const FLAT = { 'male-adult-03': .012 };                  // whose strands go, if they are no farther from the head than this, in metres

// Corners of the skin around the lips whose shade faces into the head, though the skin there faces out: they took it from the inside of the
// mouth. Which corners, and where their skin faces
export function turned(m) {
  const P = (v) => [0, 1, 2].map((k) => m.position[3 * v + k] / 16000), sum = new Map(), out = [], [high, nose] = tip(m);
  const skin = (v) => { const a = m.uv[2 * v] / 64000, b = m.uv[2 * v + 1] / 64000, [x, y, z] = P(v); return Math.abs(a - .218) < .06 && b > .14 && b < .22 && Math.abs(x) > .012 && Math.abs(x) < .045 && y < high && y > high - .08 && z > nose - .08; };
  for (let t = 0; t < m.index.length; t += 3) {
    const v = [...m.index.subarray(t, t + 3)], [a, b, c] = v.map(P), e = b.map((q, k) => q - a[k]), f = c.map((q, k) => q - a[k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    for (const i of v) if (skin(i)) { const s = sum.get(i) || [0, 0, 0]; n.forEach((q, k) => { s[k] += q; }); sum.set(i, s); }
  }
  for (const [v, s] of sum) { const l = Math.hypot(...s) || 1, n = s.map((q) => q / l), own = [0, 1, 2].map((k) => m.normal[3 * v + k] / 127); if (n[2] > .3 && own[0] * n[0] + own[1] * n[1] + own[2] * n[2] < .25) out.push([v, n]); }
  return out;
}
function outward(m) { const l = turned(m); for (const [v, n] of l) n.forEach((q, k) => { m.normal[3 * v + k] = Math.round(q * 127); }); return l.length; }
function flat(m, most) {
  const strand = (t) => [0, 1, 2].every((k) => m.uv[2 * m.index[t + k]] > .565 * 64000 && m.uv[2 * m.index[t + k] + 1] > .55 * 64000), head = [], keep = []; for (let t = 0; t < m.index.length; t += 3) if (!strand(t)) head.push(t); const P = (v) => [0, 1, 2].map((k) => m.position[3 * v + k] / 16000);
  const near = head.map((t) => [0, 1, 2].map((k) => P(m.index[t + k]))).filter((p) => p[0][1] > 1.4), inner = near.flatMap(([a, b, c]) => [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [.5, 0, .5], [0, .5, .5], [.34, .33, .33]].map((w) => [0, 1, 2].map((k) => w[0] * a[k] + w[1] * b[k] + w[2] * c[k])));
  for (let t = 0; t < m.index.length; t += 3) { if (strand(t)) { const far = Math.max(...[0, 1, 2].map((k) => { const p = P(m.index[t + k]); return Math.min(...inner.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))); })); if (far < most) continue; } keep.push(...m.index.subarray(t, t + 3)); }
  const gone = (m.index.length - keep.length) / 3; m.index = Uint16Array.from(keep); return gone;
}
function pack(m) {
  const back = [...new Set(m.index)].sort((a, b) => a - b), at = new Map(back.map((v, i) => [v, i])), pick = (a, w, T) => { const o = new T(back.length * w); back.forEach((v, i) => { for (let j = 0; j < w; j++) o[i * w + j] = a[v * w + j]; }); return o; };
  const lists = [new Uint16Array([35, back.length, m.index.length, 0]), Uint16Array.from(m.index, (v) => at.get(v)), pick(m.position, 3, Int16Array), pick(m.weight, 4, Uint16Array), pick(m.uv, 2, Uint16Array), pick(m.joint, 4, Uint8Array), pick(m.normal, 3, Int8Array), pick(m.blink, 3, Int8Array)];
  return gzipSync(Buffer.concat(lists.map((p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength))), { level: 9 });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const { name } of JSON.parse(readFileSync(`${ROOT}characters/catalog.json`))) {
  if (process.argv.length > 2 && !process.argv.includes(name)) continue; const m = load(name, 'near'), gone = FLAT[name] ? flat(m, FLAT[name]) : 0, faced = outward(m); if (!gone && !faced) continue;
  writeFileSync(`${ROOT}characters/${name}-near.bin`, pack(m)); console.log(`${name}: ${faced} corners beside the lips turned${gone ? `, ${gone} flat strands left out` : ''}`);
}
