// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Thins the body out for near, middle and far, and packs it into a small file: node tools/people/pack.mjs FORM.json src/world/form.js
// Needs npm install meshoptimizer (MIT) somewhere that node finds it; the game itself does not use it.
import { readFileSync, writeFileSync } from 'node:fs'; import { deflateSync } from 'node:zlib'; import { createRequire } from 'node:module';
const { MeshoptSimplifier: M } = await import(process.env.MESHOPT || 'meshoptimizer'); await M.ready;
const [, , from, to] = process.argv, { parts } = JSON.parse(readFileSync(from)); M.useExperimentalFeatures = true;
// triangles of the right half: near, middle, far
const WANT = { head: [680, 160, 34], hand: [160, 30, 8], top: [540, 130, 44], bottom: [330, 96, 30], eye: [24, 6, 0] };
const all = { p: [], s: [], f: [], b: [], slot: [], lod: [[], [], []] }; let report = [];
for (const q of parts) {
  const n = q.p.length, face = ([x, y, z]) => q.name === 'head' ? [x > .02 && y > 1.47 ? .02 + (x - .02) * 1.9 : x, y, z * (x > .04 ? 1.5 : 1)] : [x, y, z], P = new Float32Array(q.p.flatMap(face)), A = new Float32Array(n * 7); let idx = new Uint32Array(q.f.flat());
  q.p.forEach((_, i) => A.set([...q.skin[i], ...q.fem[i], q.share[i]], i * 7));
  const lods = WANT[q.name].map((w) => { if (!w) return []; if (idx.length / 3 > w) { const [r] = M.simplifyWithAttributes(idx, P, 3, A, 7, [.6, .6, .6, .5, .5, .5, .01], null, w * 3, 1, []); idx = r; } return [...idx]; });
  const map = new Map(), base = all.p.length / 3; for (const l of [...lods].reverse()) for (const i of l) if (!map.has(i)) { map.set(i, base + map.size); all.p.push(...q.p[i]); all.s.push(...q.skin[i]); all.f.push(...q.fem[i]); all.b.push(q.bone[i][0], q.bone[i][1], Math.round(q.share[i] * 255)); all.slot.push(q.slot); }
  lods.forEach((l, k) => all.lod[k].push(...l.map((i) => map.get(i)))); report.push(`${q.name} ${lods.map((l) => l.length / 3).join('/')} (${map.size})`);
}
const n = all.slot.length, out = [], clamp = (v) => Math.max(-127, Math.min(127, Math.round(v)));
const wide = (a, k) => { for (let c = 0; c < k; c++) { let last = 0; const lo = [], hi = []; for (let i = c; i < a.length; i += k) { const d = (a[i] - last) & 65535; last = a[i]; const z = d & 32768 ? ((65536 - d) * 2 - 1) & 65535 : d * 2 & 65535; lo.push(z & 255); hi.push(z >> 8); } out.push(...lo, ...hi); } }, thin = (a, k) => { for (let c = 0; c < k; c++) { let last = 0; for (let i = c; i < a.length; i += k) { out.push((a[i] - last) & 255); last = a[i]; } } };
wide(all.p.map((v) => Math.round(v * 16000)), 3); thin(all.s.map((v) => clamp(v * 1500)), 3); thin(all.f.map((v) => clamp(v * 1200)), 3); thin(all.b, 3); thin(all.slot, 1); for (const l of all.lod) wide(l, 1);
const z = deflateSync(Buffer.from(out), { level: 9 }); console.log(report.join(', ')); console.log(n, 'corners', all.lod.map((l) => l.length / 3 * 2).join('/'), 'triangles;', out.length, 'bytes', z.length, 'compressed');
writeFileSync(to, `// The shape of the people, right half: written by tools/people/pack.mjs, not by hand. From the open human form of the MakeHuman project
// (data CC0 1.0, https://github.com/makehumancommunity/mpfb2), averaged, stood up and dressed by tools/people/shape.py. 3D made with: Claude Opus 5.6
export const COUNT = ${n}, LODS = [${all.lod.map((l) => l.length)}], DATA = '${z.toString('base64')}';
`);
