// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: Claude Opus 5.6, GPT Astra 6.3. Works on the Microsoft Rocketbox adaptations, see CREDITS.md.
// Makes the middle and the far shape of a person from the near one, and keeps the face right.
// A simpler shape goes wrong in the face first: when a corner of the mouth or a nostril takes over a cheek, its place in the picture and its
// shade are stretched over the whole cheek. So here the whole person is made simpler at once, which leaves no gap between hair, scalp and collar, and
// only the face is made with more care: there a corner may not move away from its place in the picture, what nobody can see (the inside of the
// mouth) is left out, and every corner that stays takes the shade of its surroundings. The face gets the triangles that the others leave it. How
// many that are is tried several ways for everybody, and the one that looks most like the near shape stays.
//
//   npm install --no-save meshoptimizer@1.3.0       (ImageMagick 7 reads the pictures)
//   node tools/people/harbour/levels.mjs [--far] [names...]   writes public/characters/<name>-mid.bin and -far.bin (--far leaves the middle shape alone). Then: python tools/people/squeeze.py
import { execFileSync } from 'node:child_process'; import { readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { decode } from '../../../src/world/person-library.js';
import { pose } from '../../../src/world/person-motion.js';
import { ARMS, LEGS } from '../../../src/world/person-rig.js';
import { YAWS, apart, around, blur, holes, mask, openings, render, sides } from './look.mjs';

const ROOT = fileURLToPath(new URL('../../../public/', import.meta.url)), N = 512;
const MID = 1420, FAR = 310, ROOM = 272;                 // triangles at most, and the corners there is room for in the far shape
const HEAD = 5, JAW = 6, ROUNDS = 5, HOLD = 50;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const three = (a, v, k) => [a[3 * v] / k, a[3 * v + 1] / k, a[3 * v + 2] / k], place = (m, v) => three(m.position, v, 16000), facing = (m, v) => three(m.normal, v, 127);
const dot4 = (u, v) => 4 * (Math.min(N - 1, v | 0) * N + Math.min(N - 1, u | 0)), texel = (m, v) => dot4(m.uv[2 * v] / 125, m.uv[2 * v + 1] / 125);

export function load(name, level) { const b = readFileSync(`${ROOT}characters/${name}-${level}.bin`), r = b[0] === 31 ? gunzipSync(b) : b; return decode(r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength), level === 'motion'); }
const picture = (id) => execFileSync('magick', [`${ROOT}people/van-${String(id).padStart(3, '0')}.webp`, '-depth', '8', 'rgba:-'], { maxBuffer: 4e6 });
export const inHead = (m, v) => { let w = 0; for (let k = 0; k < 4; k++) if (m.joint[4 * v + k] === HEAD || m.joint[4 * v + k] === JAW) w += m.weight[4 * v + k]; return w > 32767; };

// How much of each of these triangles can be seen from anywhere around, 0 to 1
function seen(m, rgba, tris) {
  const vis = new Float64Array(tris.length), all = new Float64Array(tris.length), G = 400, span = .5, z = new Float32Array(G * G), own = new Int32Array(G * G), ys = tris.map((t) => m.position[3 * m.index[3 * t] + 1] / 16000), mid = [0, (Math.min(...ys) + Math.max(...ys)) / 2, 0], from = [];
  for (let i = 0; i < 48; i++) { const y = 1 - 2 * (i + .5) / 48, a = i * 2.39996, r = Math.sqrt(1 - y * y); if (y > -.75) from.push([r * Math.cos(a), y, r * Math.sin(a)]); }
  for (const a of [-.5, -.2, 0, .2, .5]) from.push(unit([a, 0, 1]), unit([a, .2, 1]), unit([a, -.2, 1]));
  for (const d of from) {
    const r = unit(cross([0, 1, .01], d)), u = cross(d, r); z.fill(-9); own.fill(-1);
    tris.forEach((t, j) => {
      const [A, B, C] = [0, 1, 2].map((k) => { const v = m.index[3 * t + k], p = sub(place(m, v), mid); return [(dot(p, r) / span + .5) * G, (dot(p, u) / span + .5) * G, dot(p, d), m.uv[2 * v] / 125, m.uv[2 * v + 1] / 125]; }), area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-4) return;
      for (let y = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]) - .5)); y <= Math.min(G - 1, Math.max(A[1], B[1], C[1]) - .5); y++) for (let x = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]) - .5)); x <= Math.min(G - 1, Math.max(A[0], B[0], C[0]) - .5); x++) {
        const px = x + .5, py = y + .5, b = ((px - A[0]) * (C[1] - A[1]) - (py - A[1]) * (C[0] - A[0])) / area, c = ((B[0] - A[0]) * (py - A[1]) - (B[1] - A[1]) * (px - A[0])) / area, a = 1 - b - c; if (a < 0 || b < 0 || c < 0) continue;
        if (rgba[dot4(a * A[3] + b * B[3] + c * C[3], a * A[4] + b * B[4] + c * C[4]) + 3] < 112) continue;
        all[j]++; const h = a * A[2] + b * B[2] + c * C[2], k = y * G + x; if (h > z[k]) { z[k] = h; own[k] = j; }
      }
    });
    for (const o of own) if (o >= 0) vis[o]++;
  }
  return tris.map((t, j) => all[j] ? vis[j] / all[j] : 0);
}

// Where the corners are at one moment of the walk
function walked(m, move, frame) {
  const o = new Float32Array(3 * m.n);
  for (let v = 0; v < m.n; v++) for (let k = 0; k < 4; k++) {
    const w = m.weight[4 * v + k] / 65535; if (!w) continue; const a = (frame * 35 + m.joint[4 * v + k]) * 7, d = move.data, q = [d[a + 3], d[a + 4], d[a + 5]].map((x) => x / 32767), s = d[a + 6] / 32767, p = place(m, v), c = cross(q, p), e = cross(q, c);
    for (let i = 0; i < 3; i++) o[3 * v + i] += w * (p[i] + 2 * (s * c[i] + e[i]) + d[a + i] / 16000);
  }
  return o;
}

// How high the tip of the nose is and how far in front. In every picture it lies at the same place, so nobody takes a visor for it
export function tip(m) { let y = 0, z = -9; for (let v = 0; v < m.n; v++) { const p = place(m, v); if (Math.abs(m.uv[2 * v] / 64000 - .218) < .03 && Math.abs(m.uv[2 * v + 1] / 64000 - .155) < .035 && p[2] > z) [, y, z] = p; } return [y, z]; }

// What touches the ground, a kerb or the back of a bench has to be where it is in the near shape: the soles, what somebody sits on, and the line of the back. These corners always stay
function touching(m, head, live) {
  const held = new Uint8Array(m.n), P = m.position, most = new Map(), spots = new Map(), offer = (key, v, x) => { if (!(most.get(key)?.[1] >= x)) most.set(key, [v, x]); };
  for (let v = 0; v < m.n; v++) {
    if (!live[v] || head[v]) continue; const [x, y, z] = place(m, v), j = m.joint[4 * v], leg = LEGS.findIndex((g) => j === g + 2 || j === g + 3);
    if (leg >= 0 && y < .12) for (const a of [-1, -.35, 0, .35, 1]) for (const b of [-1, -.35, 0, .35, 1]) offer(`sole ${leg} ${j} ${a} ${b}`, v, x * a - y + z * b);      // what is lowest however the shoe is tilted
    const thigh = LEGS.indexOf(j); if (thigh >= 0 || !j) for (const a of [-.4, 0, .4]) offer(`seat ${thigh >= 0 ? thigh : +(x < 0)} ${Math.floor(y / .05)} ${a}`, v, x * a - z);
    if (j < 4 && Math.abs(x) < .16) offer(`back ${Math.floor(y / .04)}`, v, -z);
  }
  for (const [v] of most.values()) spots.set([P[3 * v], P[3 * v + 1], P[3 * v + 2]].join(), 1);
  for (let v = 0; v < m.n; v++) if (live[v] && spots.has([P[3 * v], P[3 * v + 1], P[3 * v + 2]].join())) held[v] = 1;
  return held;
}

// Hair has many triangles twice, once for each side. The game draws both sides of each, so one is enough, and made simpler apart from each other the two no longer fit. A few heads come out better with both, so both are tried. The one that faces outwards stays
function once(m) {
  const spot = (v) => `${m.position[3 * v]} ${m.position[3 * v + 1]} ${m.position[3 * v + 2]}`, found = new Map(), out = []; for (let t = 0; t < m.index.length; t += 3) {
    const v = [...m.index.subarray(t, t + 3)], p = v.map((q) => place(m, q)), key = v.map(spot).sort().join(), way = dot(cross(sub(p[1], p[0]), sub(p[2], p[0])), [p[0][0], 0, p[0][2]]), old = found.get(key); if (!old) { found.set(key, { at: out.length, way }); out.push(v); } else if (way > old.way) { out[old.at] = v; old.way = way; }
  } return { ...m, index: new m.index.constructor(out.flat()) };
}

// Whoever had an opening to look right through, larger than before or large enough to be seen. For the others that isn't weighed, their shapes stay as they are
const SHUT = new Set('pacer sports-female-02 female-adult-12 male-adult-01 alder female-adult-01 female-adult-03 female-adult-05 female-adult-08 female-adult-17 male-adult-17 male-adult-11 female-adult-09 female-adult-15 business-female-02 harbour business-male-02 ferry construction-female-01 construction-male-01 medical-female-01 security-female-01 male-adult-09 female-adult-11 female-child-01 swim-rose swim-iris bay'.split(' '));

// Everything about somebody that both shapes need
export function start({ name, looks }, single = true) {
  const m = single ? once(load(name, 'near')) : load(name, 'near'), move = load(name, 'motion').move, pictures = looks.map((l) => picture(l[0])), rgba = pictures[0], head = Uint8Array.from({ length: m.n }, (_, v) => +inHead(m, v)), H = [], keep = [];
  for (let t = 0; t < m.index.length / 3; t++) ([0, 1, 2].every((k) => head[m.index[3 * t + k]]) ? H : keep).push(t);
  const vis = seen(m, rgba, H), outside = new Uint32Array([...keep, ...H.filter((_, j) => vis[j] > .04)].flatMap((t) => [...m.index.subarray(3 * t, 3 * t + 3)]));
  let top = 0; for (let v = 0; v < m.n; v++) top = Math.max(top, m.position[3 * v + 1] / 16000);
  const all = sides(m, rgba, top), whole = (ix) => new Uint32Array([...ix, ...[...holes(all, m, ix, rgba).cover.keys()].flatMap((t) => [...m.index.subarray(t, t + 3)])]);      // what would leave a hole stays
  const index = whole(outside), live = new Uint8Array(m.n); for (const v of index) live[v] = 1;
  // The face: what lies in front, around the tip of the nose
  const [high, nose] = tip(m);
  const zone = Uint8Array.from({ length: m.n }, (_, v) => { const [x, y, z] = place(m, v); return !head[v] ? 0 : Math.hypot(x, (y - high) * .8) < .085 && z > nose - .085 ? 2 : 1; });
  const shut = new Set(H.filter((t, j) => vis[j] <= .04 && [0, 1, 2].every((k) => zone[m.index[3 * t + k]] === 2)).map((t) => 3 * t)), full = whole(m.index.filter((_, i) => !shut.has(i - i % 3)));      // only what the mouth hides is left out
  return { m, move, pictures, rgba, open: SHUT.has(name) && around(m, rgba, top), shut: SHUT.has(name) && around(m, null, top), head, all, index, full, live, top, zone, held: touching(m, head, live), poses: [0, 1, 2, 3].map((i) => walked(m, move, Math.floor(move.frames * i / 4))) };
}

// A head counts for more than its size. big: how much more
const enlarged = ({ m, top }, big) => { const o = new Float32Array(3 * m.n); for (let v = 0; v < m.n; v++) { const [x, y, z] = place(m, v), up = Math.max(0, y - top + .31), k = 1 + big * Math.min(1, up * 9); o.set([x * k, up ? y - up + up * k : y, z * k], 3 * v); } return o; };

// The shade of a nostril or of a lip on one corner would darken a whole cheek. So each corner that stays takes the mean of its surroundings, about as wide as its triangles are.
// A corner from the inside of a lip that ends up on the outside is turned around first, or it would be a black notch in the mouth
function soften({ m, live, head }, index, wide) {
  const n = new Int8Array(m.normal), area = new Float32Array(m.n), size = new Float32Array(m.n), out = new Float32Array(3 * m.n);
  for (let t = 0; t < index.length; t += 3) { const p = [0, 1, 2].map((k) => place(m, index[t + k])); const c = cross(sub(p[1], p[0]), sub(p[2], p[0])); for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) out[3 * index[t + k] + i] += c[i]; for (let k = 0; k < 3; k++) size[index[t + k]] = Math.max(size[index[t + k]], Math.hypot(...sub(p[k], p[(k + 1) % 3])), Math.hypot(...sub(p[k], p[(k + 2) % 3]))); }
  for (let t = 0; t < m.index.length; t += 3) { const p = [0, 1, 2].map((k) => place(m, m.index[t + k])), a = Math.hypot(...cross(sub(p[1], p[0]), sub(p[2], p[0]))) / 6; for (let k = 0; k < 3; k++) area[m.index[t + k]] += a; }
  for (const v of new Set(index)) {
    const p = [m.position[3 * v], m.position[3 * v + 1], m.position[3 * v + 2]], way = unit(three(out, v, 1)), turned = head[v] && dot(facing(m, v), way) < -.1, own = turned ? way : facing(m, v), s = [0, 0, 0], r = Math.min(head[v] ? .03 : .05, size[v] * wide) * 16000;
    for (let u = 0; u < m.n; u++) { if (!live[u] || Math.abs(m.position[3 * u] - p[0]) > r || Math.abs(m.position[3 * u + 1] - p[1]) > r) continue; const d = Math.hypot(m.position[3 * u] - p[0], m.position[3 * u + 1] - p[1], m.position[3 * u + 2] - p[2]), q = facing(m, u); if (d > r || dot(q, own) < -.3) continue; const w = area[u] * (1 - d / r) + 1e-9; for (let i = 0; i < 3; i++) s[i] += q[i] * w; }
    const l = Math.hypot(...s); if (l > 1e-8) for (let i = 0; i < 3; i++) n[3 * v + i] = Math.round(s[i] / l * 127);
  }
  return n;
}

// Joining corners where two parts of the picture meet leaves some triangles with corners in both, which would show whatever lies between. Such a triangle takes the part that is closest to it,
// and a corner that isn't there gets a twin: the same place, with the spot of the picture that this part has there
function mended(who, ix) {
  const { m, head, live, index } = who, U = Int32Array.from({ length: m.n }, (_, v) => v), root = (v) => { while (U[v] !== v) v = U[v] = U[U[v]]; return v; }; for (let t = 0; t < index.length; t += 3) for (let k = 1; k < 3; k++) U[root(index[t + k])] = root(index[t]);
  const parts = new Map(), more = [], twins = new Map(), out = Uint32Array.from(ix); for (let t = 0; t < index.length; t += 3) { const r = root(index[t]); if (!parts.has(r)) parts.set(r, []); parts.get(r).push(t); }
  const spot = (p, part) => { let best = 1e9, uv; for (const t of parts.get(part)) { const v = [index[t], index[t + 1], index[t + 2]], c = v.map((q) => place(m, q)), w = closest(p, ...c), d = [0, 1, 2].reduce((s, i) => s + (w[0] * c[0][i] + w[1] * c[1][i] + w[2] * c[2][i] - p[i]) ** 2, 0); if (d < best) { best = d; uv = [0, 1].map((j) => Math.round(w.reduce((s, x, k) => s + x * m.uv[2 * v[k] + j], 0))); } } return [best, uv]; };
  for (let t = 0; t < ix.length; t += 3) {
    const v = [ix[t], ix[t + 1], ix[t + 2]], own = v.map(root); if (own[0] === own[1] && own[1] === own[2] || !v.every((q) => head[q])) continue;
    const p = v.map((q) => place(m, q)), at = [...p, [0, 1, 2].map((i) => (p[0][i] + p[1][i] + p[2][i]) / 3)]; let least = 1e9, mine; for (const part of new Set(own)) { const l = at.map((q) => spot(q, part)), d = l.reduce((s, q) => s + q[0], 0); if (d < least) { least = d; mine = [part, l]; } }
    v.forEach((q, k) => { if (own[k] === mine[0]) return; const key = `${q} ${mine[0]}`; if (!twins.has(key)) { twins.set(key, m.n + more.length); more.push([q, mine[1][k][1]]); } out[t + k] = twins.get(key); });
  }
  const n = m.n + more.length, grown = (a, w) => { const o = new a.constructor(w * n); o.set(a.subarray(0, w * m.n)); more.forEach(([v], i) => o.set(a.subarray(w * v, w * v + w), w * (m.n + i))); return o; }, uv = grown(m.uv, 2); more.forEach(([, at], i) => uv.set(at, 2 * (m.n + i)));
  return { m: { ...m, n, uv, position: grown(m.position, 3), weight: grown(m.weight, 4), joint: grown(m.joint, 4), normal: grown(m.normal, 3), blink: grown(m.blink, 3) }, head: grown(head, 1), live: grown(live, 1), ix: out };
}

// One part, the others held still meanwhile
const count = (x, zone, z) => { let n = 0; for (let i = 0; i < x.length; i += 3) if (zone[x[i]] === z && zone[x[i + 1]] === z && zone[x[i + 2]] === z) n++; return n; };
const simpler = (S, index, places, traits, weights, zone, z, triangles, flags, held) => Uint32Array.from(S.simplifyWithAttributes(index, places, 3, traits, weights.length, weights, Uint8Array.from(zone, (k, v) => +(k !== z || !!held?.[v])), Math.min(index.length, triangles * 3), 1, flags)[0]);

// plain: how many triangles the whole person is made with first, all at once, so that nothing opens between the parts. What that keeps outside the face stays. Then the face is made from the near shape again, with what is left of MID and with more care:
// tie: how much its place in the picture counts, tint: its colour
const TRY = [1300, 1220, 1140, 1060], PICK = { 'construction-male-01': [1180], 'male-adult-04': [980], 'female-adult-03': [1340] };      // two whose cheeks came out smeared with the others (tests/person-faces.test.js), and one with a slit in the top
export function middle(S, who, plain, { big = .9, tie = 3, tint = .3, neck = 3 } = {}) {
  const { m, rgba, zone, poses, full } = who, places = enlarged(who, big), A = 20, traits = new Float32Array(m.n * A), like = (shade, uv, colour, pose) => [shade, shade, shade, uv, uv, colour, colour, colour, ...Array(12).fill(pose)], flags = ['RegularizeLight'];
  for (let v = 0; v < m.n; v++) { const o = v * A, h = !zone[v] ? 1 + neck * Math.min(1, Math.max(0, (m.position[3 * v + 1] / 16000 - who.top + .45) * 10)) : m.normal[3 * v + 2] <= 0 ? .5 : 1, k = texel(m, v); for (let i = 0; i < 3; i++) { traits[o + i] = m.normal[3 * v + i] / 127; traits[o + 5 + i] = rgba[k + i] / 255; } for (let i = 0; i < 2; i++) traits[o + 3 + i] = m.uv[2 * v + i] / 64000 * h; for (let i = 0; i < 12; i++) traits[o + 8 + i] = poses[i / 3 | 0][3 * v + i % 3]; }
  const calm = like(.009, .14, 0, .19), stay = Uint8Array.from(who.held); for (const v of S.simplifyWithAttributes(full, places, 3, traits, A, calm, stay, plain * 3, 1, flags)[0]) if (zone[v] !== 2) stay[v] = 1;
  let ix = full; for (const z of [0, 1]) ix = simpler(S, ix, places, traits, calm, zone, z, 1, flags, stay); ix = simpler(S, ix, places, traits, like(.05, tie, tint, .05), zone, 2, MID, flags, who.held);
  const all = mended({ ...who, index: full, live: new Uint8Array(m.n).fill(1) }, ix); return { m: all.m, ix: all.ix, normal: soften(all, all.ix, .7) };
}

// Pulling an edge back can open a hole. Then the corners of what covered it are held as well, the most seen first, and it is made again: every round is one more to choose from
function closed(S, who, plain) {
  const { m, rgba, all } = who, held = Uint8Array.from(who.held), spot = (v) => `${m.position[3 * v]} ${m.position[3 * v + 1]} ${m.position[3 * v + 2]}`, out = []; if (!who.same) { who.same = new Map(); for (let v = 0; v < m.n; v++) { const k = spot(v); if (!who.same.has(k)) who.same.set(k, []); who.same.get(k).push(v); } }
  for (let round = 0; round < ROUNDS; round++) {
    const shape = middle(S, { ...who, held }, plain), { worst, cover } = holes(all, { ...shape.m, normal: shape.normal }, shape.ix, rgba), open = who.open && openings(who.open, shape.m, shape.ix, rgba); if (open) for (const [t, size] of open.cover) cover.set(t, (cover.get(t) ?? 0) + 4 * size); out.push({ ...shape, worst, open }); let more = 0;
    for (const [t] of [...cover].sort((a, b) => b[1] - a[1])) { if (more >= HOLD) break; for (let k = 0; k < 3; k++) for (const v of who.same.get(spot(m.index[t + k]))) if (!held[v]) { held[v] = 1; more++; } } if (!more) break;
  } return out;
}

// The point of a triangle that is closest to p, as shares of its three corners
function closest(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return [0, 1, 0]; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [1 - v, v, 0]; }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return [0, 0, 1]; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [1 - w, 0, w]; }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return [0, 1 - w, w]; } const q = 1 / (va + vb + vc); return [1 - vb * q - vc * q, vb * q, vc * q];
}

// How high the lowest corner of each hand stood in the far shapes of 37ef83c2, left and right in mm.
// Each entry is standingHands(person, m).reach(m.index) in that version's far file, times 1000.
export const LIVE_HANDS = {
  'pacer': [711.980, 727.888], 'kiln': [660.485, 672.634], 'sports-female-02': [693.708, 711.420],
  'sports-male-04': [700.731, 743.791], 'female-adult-12': [739.358, 724.932], 'male-adult-10': [738.073, 748.616],
  'male-adult-01': [734.737, 750.696], 'cedar': [740.990, 747.774], 'west': [691.530, 754.864],
  'alder': [742.763, 737.015], 'female-adult-01': [741.838, 745.386], 'female-adult-03': [728.690, 722.387],
  'female-adult-05': [719.581, 742.398], 'female-adult-06': [716.725, 739.825], 'female-adult-08': [708.247, 731.334],
  'female-adult-10': [692.648, 738.341], 'female-adult-13': [734.315, 726.250], 'female-adult-17': [728.765, 719.063],
  'male-adult-17': [714.936, 749.394], 'male-adult-02': [688.080, 690.524], 'male-adult-06': [736.626, 722.691],
  'male-adult-11': [751.357, 734.296], 'male-adult-12': [746.712, 732.573], 'male-adult-13': [737.500, 752.799],
  'male-adult-15': [742.240, 701.226], 'male-adult-16': [720.081, 725.652], 'male-adult-19': [716.232, 713.081],
  'male-adult-20': [721.999, 752.790], 'female-adult-09': [718.948, 731.256], 'female-adult-15': [734.242, 734.910],
  'male-adult-05': [747.279, 750.323], 'business-female-01': [739.880, 731.171], 'business-female-02': [744.776, 735.501],
  'business-female-03': [732.254, 732.923], 'harbour': [713.728, 740.186], 'business-male-01': [721.595, 732.502],
  'business-male-02': [717.800, 749.914], 'coal': [707.680, 722.455], 'business-male-04': [683.203, 754.992],
  'business-male-05': [734.390, 754.563], 'business-male-06': [740.173, 723.375], 'ferry': [688.552, 746.529],
  'chef-female-01': [710.873, 743.436], 'construction-female-01': [695.438, 721.884], 'construction-male-01': [724.685, 740.401],
  'delivery-male-01': [737.903, 756.886], 'gardener-male-01': [719.480, 730.336], 'medical-female-01': [730.068, 734.536],
  'medical-male-01': [749.714, 762.845], 'security-female-01': [718.463, 720.504], 'male-adult-03': [746.615, 752.322],
  'male-adult-09': [743.234, 751.211], 'female-adult-11': [719.535, 726.485], 'female-adult-04': [709.924, 721.946],
  'male-adult-04': [716.865, 732.392], 'female-child-01': [541.639, 551.977], 'female-child-02': [532.510, 580.332],
  'male-child-01': [488.769, 527.305], 'male-child-02': [505.226, 537.710], 'sports-female-01': [668.665, 723.740],
  'sports-male-01': [707.122, 718.534], 'swim-rose': [693.923, 714.538], 'swim-ivy': [716.108, 722.402],
  'swim-iris': [725.151, 728.321], 'swim-ash': [667.370, 715.332], 'swim-oak': [722.325, 732.867],
  'swim-elm': [677.581, 742.650], 'police-male-06': [719.521, 750.221], 'police-male-07': [691.539, 701.621],
  'bay': [709.207, 729.122],
};

// In the standing pose, how low each hand reaches. Only count corners that really belong to the palm or fingers and are in a triangle.
// Holding the wrist, tip and edges keeps an arm from ending at the wrist or in a point when the head takes more triangles.
export function standingHands(person, m) {
  const height = person.build === 'child' ? .72 : person.woman ? .96 : 1.02, table = new Float32Array(428);
  const p = { n: 3, phase: .3, height, grow: 1, d: 12, clip: 'stand', v: 0, draw: [[0, 0, 0, 0]] };
  pose(table, 0, { person }, p, 1, load(person.name, 'motion'), -1);
  const held = new Uint8Array(m.n), hands = ARMS.map(() => new Map()), wrists = ARMS.map(() => new Map());
  for (const v of new Set(m.index)) {
    const j = m.joint[4 * v], side = ARMS.findIndex((g) => j >= g + 2 && j < g + 10); if (side < 0) continue;
    const [x, y, z] = place(m, v), at = (row) => {
      let sum = 0;
      for (let k = 4 * v; k < 4 * v + 4; k++) {
        const i = m.joint[k] * 12 + row;
        sum += m.weight[k] * (table[i] * x + table[i + 1] * y + table[i + 2] * z + table[i + 3]);
      }
      return height * sum / 65535;
    };
    (j === ARMS[side] + 2 ? wrists : hands)[side].set(v, [at(0), at(4), at(8)]);
  }
  const hold = (hand, dir) => {
    let best = -Infinity, tip;
    for (const [v, point] of hand) { const d = dot(point, dir); if (d > best) { best = d; tip = v; } }
    if (tip !== undefined) held[tip] = 1;
  };
  // Hold the wrist on both sides of the seam. Otherwise a hand can keep its full reach and still float below a sleeve.
  for (const hand of hands) for (const dir of [[0, -1, 0], [0, -1, -1], [0, -1, 1], [1, -1, 0], [-1, -1, 0], [0, 1, 0], [0, 1, 1], [0, 1, -1]]) hold(hand, dir);
  for (const wrist of wrists) for (const dir of [[0, -1, 1], [0, -1, -1]]) hold(wrist, dir);
  // On these two the palm dwindled to a sliver seen edge on during a stride. Keep its width too.
  if (person.name === 'female-adult-09' || person.name === 'male-adult-10') {
    for (const hand of hands) for (const dir of [[1, 0, 0], [-1, 0, 0], [0, 0, -1], [0, 0, 1]]) hold(hand, dir);
  }
  const reach = (ix) => hands.map((hand, side) => {
    let low = Infinity, joined = false;
    const arm = ARMS[side];
    for (let t = 0; t < ix.length; t++) {
      const v = ix[t]; if (!hand.has(v)) continue;
      low = Math.min(low, hand.get(v)[1]);
      for (let k = t - t % 3; k < t - t % 3 + 3; k++) { const j = m.joint[4 * ix[k]]; if (j === arm + 1 || j === arm + 2) joined = true; }
    }
    return joined ? low : Infinity;
  });
  return { held, reach };
}

// Far away nobody has a picture, there every corner has a colour. Each takes the one that fits the seen surface around it best
function distant(S, who, person) {
  const { m, rgba, pictures, index, live, poses, zone } = who, head = who.head, points = []; let seed = 7; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let t = 0; t < index.length; t += 3) {
    const v = [index[t], index[t + 1], index[t + 2]], p = v.map((i) => place(m, i)), n = v.map((i) => facing(m, i)), q = Math.hypot(...cross(sub(p[1], p[0]), sub(p[2], p[0]))) / 2 * (v.every((i) => head[i]) ? 15000 : 3000);
    for (let i = Math.floor(q) + +(any() < q % 1); i > 0; i--) { let a = any(), b = any(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const w = [1 - a - b, a, b], mix = (l) => [0, 1, 2].map((j) => w[0] * l[0][j] + w[1] * l[1][j] + w[2] * l[2][j]), uv = (j) => w.reduce((s, x, k) => s + x * m.uv[2 * v[k] + j], 0) / 125, k = dot4(uv(0), uv(1)); if (rgba[k + 3] > 111) points.push({ p: mix(p), n: mix(n), k }); }
  }
  const tone = new Float32Array(3 * m.n);              // around every corner, so that the line of the hair and of the clothes stays
  for (let v = 0; v < m.n; v++) {
    if (!live[v]) continue; const p = place(m, v), n = facing(m, v), r = head[v] ? .014 : .03; let s = [0, 0, 0], w = 0;
    for (const q of points) { if (Math.abs(q.p[1] - p[1]) > r || Math.abs(q.p[0] - p[0]) > r || Math.hypot(...sub(q.p, p)) > r || dot(q.n, n) < 0) continue; w++; for (let i = 0; i < 3; i++) s[i] += rgba[q.k + i] / 255; }
    if (!w) { const k = texel(m, v); s = [0, 1, 2].map((i) => rgba[k + i] / 255); w = 1; } for (let i = 0; i < 3; i++) tone[3 * v + i] = s[i] / w;
  }
  const A = 18, traits = new Float32Array(m.n * A), places = enlarged(who, .6), like = (shade, colour, pose) => [shade, shade, shade, colour, colour, colour, ...Array(12).fill(pose)], flags = ['Regularize', 'Permissive'];
  for (let v = 0; v < m.n; v++) { for (let i = 0; i < 3; i++) { traits[v * A + i] = m.normal[3 * v + i] / 127; traits[v * A + 3 + i] = tone[3 * v + i]; } for (let i = 0; i < 12; i++) traits[v * A + 6 + i] = poses[i / 3 | 0][3 * v + i % 3]; }
  const make = (held, more = 70, from = index) => { let ix; for (let most = FAR; !ix || new Set(ix).size > ROOM; most -= 5) { ix = simpler(S, from, places, traits, like(.003, .05, .3), head, 0, most - more + count(from, head, 1), flags, held); ix = simpler(S, ix, places, traits, like(.03, .25, .02), head, 1, most, flags, held); } return ix; };
  const { held: fingers, reach } = standingHands(person, m), low = LIVE_HANDS[person.name] ?? reach(m.index).map((y) => 1000 * y);
  const fits = (ix) => ix.length <= 3 * FAR && ix.length >= 3 * 250 && reach(ix).every((y, side) => 1000 * y - low[side] <= 32);
  const test = around(m, null, who.top, 18, .0015), limit = 1.6;      // square centimetres, as in person-faces.test.js
  let ix = make(fingers);
  if (!fits(ix) || (who.shut ? [who.shut, test].some((all) => openings(all, m, ix).worst) : openings(test, m, ix).worst >= limit)) {      // hold a few corners of what would close an opening, as above, and keep the best. more: triangles for the head
    const shut = who.shut || around(m, null, who.top), tried = [], corners = (l, t) => `${l[t]} ${l[t + 1]} ${l[t + 2]}`, known = new Set(); for (let t = 0; t < index.length; t += 3) known.add(corners(index, t));
    for (const more of [70, 85, 100, 115, 130]) for (const few of [6, 10, 15]) {
      const held = fingers.slice(), back = new Set();
      for (let round = 0; round < 7; round++) {
        ix = make(held, more, new Uint32Array([...index, ...[...back].flatMap((t) => [...m.index.subarray(t, t + 3)])])); const o = openings(shut, m, ix), [x] = judge(who, [{ m, ix, normal: m.normal }]); let n = 0;
        if (fits(ix)) tried.push({ ix, mark: 30 * o.worst + 2 * o.sum + 40 * Math.max(0, o.worst - 1) + 6 * x.head + 16 * x.body, show: `${more} ${round} open ${o.worst.toFixed(2)} ${o.sum.toFixed(1)} head ${x.head.toFixed(1)} body ${x.body.toFixed(1)}` });
        for (const [t] of [...o.cover].sort((a, b) => b[1] - a[1])) { if (n >= few) break; if (!known.has(corners(m.index, t)) && !back.has(t)) { back.add(t); n++; } for (let k = 0; k < 3; k++) if (!held[m.index[t + k]]) { held[m.index[t + k]] = 1; n++; } }      // what is hardly ever seen had been left out
        if (!n) break;
      }
    }
    if (!tried.length) throw Error(person.name + ' cannot keep both hands at this size');
    tried.sort((a, b) => a.mark - b.mark);
    const best = tried.find((t) => openings(test, m, t.ix).worst < limit);
    ix = (best || tried[0]).ix;
    if (!best) console.warn(person.name, 'kept both hands, opening in square centimetres', openings(test, m, ix).worst);
    if (process.env.SHOW) for (const t of tried) console.log('far', t.mark.toFixed(1), t.show);
  }
  const back = [...new Set(ix)], at = new Map(back.map((v, i) => [v, i])), J = Array.from(ix, (v) => at.get(v)), V = back.map((v) => place(m, v)), tris = [];
  for (let t = 0; t < J.length; t += 3) { const c = J.slice(t, t + 3), p = c.map((i) => V[i]), mid = [0, 1, 2].map((i) => (p[0][i] + p[1][i] + p[2][i]) / 3); tris.push([c, p, unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))), mid, Math.max(...p.map((q) => Math.hypot(...sub(q, mid))))]); }
  const rows = points.map((q) => { let best = 1e9, row; for (const [c, p, n, mid, r] of tris) { const x = q.p[0] - mid[0], y = q.p[1] - mid[1], z = q.p[2] - mid[2], far = best + r; if (x * x + y * y + z * z > far * far) continue; const w = closest(q.p, ...p), d = Math.hypot(...[0, 1, 2].map((i) => w[0] * p[0][i] + w[1] * p[1][i] + w[2] * p[2][i] - q.p[i])) + (dot(n, q.n) < .2 ? .03 : 0); if (d < best) { best = d; row = [c, w, q.k]; } } return row; });
  const mine = V.map(() => []), beside = V.map(() => new Set()), color = new Uint8Array(4 * V.length * pictures.length).fill(255), CALM = .3; rows.forEach(([c, w], i) => { for (let k = 0; k < 3; k++) if (w[k] > 1e-4) mine[c[k]].push([i, k]); }); for (const [c] of tris) for (const a of c) for (const b of c) if (a !== b) beside[a].add(b);
  pictures.forEach((pic, look) => { for (let j = 0; j < 3; j++) {
    const y = rows.map((r) => Math.pow((pic[r[2] + j] + 14) / 269, 2.4)), x = mine.map((l) => { let s = 0, w = 0; for (const [i, k] of l) { s += y[i] * rows[i][1][k]; w += rows[i][1][k]; } return w ? s / w : .2; }), usual = [...x];            // in a face no corner is much darker or lighter than what is around it, or an eye would be a black hole
    for (let turn = 0; turn < 30; turn++) for (let v = 0; v < x.length; v++) { let a = CALM, b = 0; for (const u of beside[v]) b += x[u]; b *= CALM / Math.max(1, beside[v].size); for (const [i, k] of mine[v]) { const [c, w] = rows[i]; let e = y[i]; for (let q = 0; q < 3; q++) if (q !== k) e -= w[q] * x[c[q]]; a += w[k] * w[k]; b += w[k] * e; } const own = zone[back[v]] === 2; x[v] = Math.max(own ? usual[v] * .72 : 0, Math.min(own ? usual[v] * 1.3 : 1, 1, b / a)); }
    x.forEach((c, v) => { color[4 * (look * x.length + v) + j] = Math.round(255 * c); });
  } });
  // and the shade of a face is that of something round
  const normal = soften(who, ix, .9), [high] = tip(m); for (const v of back) if (zone[v] === 2) { const p = place(m, v), n = unit(three(normal, v, 127)), r = unit([p[0], (p[1] - high) * .6, p[2] + .02]), u = unit([0, 1, 2].map((i) => .35 * n[i] + .65 * r[i])); for (let i = 0; i < 3; i++) normal[3 * v + i] = Math.round(127 * u[i]); }
  return { m, ix, normal, color, looks: pictures.length };
}

function pack({ m, ix, normal, color, looks = 0 }) {
  const back = [...new Set(ix)], at = new Map(back.map((v, i) => [v, i])), pick = (a, w, T) => { const o = new T(back.length * w); back.forEach((v, i) => { for (let j = 0; j < w; j++) o[i * w + j] = a[v * w + j]; }); return o; };
  const parts = [new Uint16Array([35, back.length, ix.length, looks]), Uint16Array.from(ix, (v) => at.get(v)), pick(m.position, 3, Int16Array), pick(m.weight, 4, Uint16Array), ...(looks ? [] : [pick(m.uv, 2, Uint16Array)]), pick(m.joint, 4, Uint8Array), pick(normal, 3, Int8Array), looks ? color : pick(m.blink, 3, Int8Array)];
  return gzipSync(Buffer.concat(parts.map((p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength))), { level: 9 });
}

// How far each of these shapes looks from the near one: the worst patch and the mean of the face, the whole head from all around with its outline and its worst patch, and the whole body with the same
export function judge({ m, rgba, zone, top }, shapes) {
  const of = (s, a, ...more) => blur(render(s.m, s.ix, s.normal, rgba, a, top, ...more), more[0], more[0] ? 1 : 2), near = { m, ix: m.index, normal: m.normal }, masks = YAWS.map((a) => mask(m, zone, a, top)), faces = YAWS.map((a) => of(near, a));
  const views = [[[0, 1.2, 2.2, 3.1, -2.2, -1.2], 96, .32, 96 * (top + .02 - tip(m)[0] + .06) / .32 | 0], [[.4, -.4, 2.6, 1.57], 160, 1.96, 160]].map(([yaws, G, span, rows]) => ({ G, rows, sides: yaws.map((a) => [a, of(near, a, G, span)]), span }));      // of the head only what is above the chin
  return shapes.map((s) => {
    let stray = 0, patch = 0; const d = YAWS.map((a, i) => apart(faces[i], of(s, a), masks[i])), [head, body] = views.map(({ G, rows, sides, span }) => {
      let off = 0, sum = 0, all = 0; for (const [a, A] of sides) { const B = of(s, a, G, span), far = []; for (let k = 0; k < 4 * G * rows; k += 4) { const x = A[k + 3] / 255, y = B[k + 3] / 255; if (x < .05 && y < .05) continue; all++; off += Math.abs(x - y); if (x > .9 && y > .9) { const e = Math.hypot(A[k] - B[k], A[k + 1] - B[k + 1], A[k + 2] - B[k + 2]); sum += e; far.push(e); } }
        far.sort((p, q) => q - p); const n = Math.max(1, far.length * (rows < G ? .01 : .005) | 0), most = far.slice(0, n).reduce((p, q) => p + q, 0) / n; if (rows < G) stray = Math.max(stray, most); else patch = Math.max(patch, most); }
      return 100 * off / all + sum / all;
    }); return { stray, patch, worst: Math.max(...d.map((x) => x[0])), mean: d.reduce((q, x) => q + x[1], 0) / d.length, head, body };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { MeshoptSimplifier: S } = await import('meshoptimizer'); await S.ready;
  const farOnly = process.argv[2] === '--far', names = process.argv.slice(farOnly ? 3 : 2), catalog = JSON.parse(readFileSync(`${ROOT}characters/catalog.json`)), show = (x) => `${x.worst.toFixed(0)} ${x.mean.toFixed(1)} ${x.head.toFixed(1)} ${x.stray.toFixed(0)} ${x.body.toFixed(1)} ${x.patch.toFixed(0)}`;
  for (const person of catalog) {
    if (names.length && !names.includes(person.name)) continue;
    if (farOnly) {
      const far = distant(S, start(person, false), person);
      writeFileSync(`${ROOT}characters/${person.name}-far.bin`, pack(far));
      console.log(person.name, far.ix.length / 3, 'triangles'); continue;
    }
    const both = [start(person), start(person, false)], who = both[0], old = load(person.name, 'mid'), shapes = both.flatMap((w, twice) => (PICK[person.name] ?? TRY).flatMap((plain) => closed(S, w, plain).map((s, round) => ({ ...s, way: `${twice ? 'both ' : ''}${plain}.${round}` })))), [was, ...now] = judge(who, [{ m: old, ix: old.index, normal: old.normal }, ...shapes]), mark = (x, i) => (shapes[i].ix.length > 3 * MID ? 1e3 : 0) + x.worst / 8 + 2 * x.mean + 2 * x.head + x.stray / 3 + 3 * x.body + 4 * Math.max(0, x.body - 8) + 4 * Math.max(0, x.head - 6) + x.patch / 4 + 12 * Math.max(0, shapes[i].worst[0] - .25) + 6 * Math.max(0, shapes[i].worst[1] - .4) + 6 * Math.max(0, shapes[i].worst[2] - .5) + Math.max(0, shapes[i].worst[3] - 1) + (shapes[i].open ? 15 * shapes[i].open.worst + 2 * shapes[i].open.sum + 60 * Math.max(0, shapes[i].worst[0] - 2) + 60 * Math.max(0, shapes[i].open.worst - 1.5) : 0), marks = now.map(mark), best = marks.indexOf(Math.min(...marks));
    if (process.env.SHOW) now.forEach((x, i) => console.log(shapes[i].way, marks[i].toFixed(1), show(x), 'holes', shapes[i].worst.map((h) => h.toFixed(1)).join(' '), 'open', shapes[i].open ? `${shapes[i].open.worst.toFixed(2)} ${shapes[i].open.sum.toFixed(1)}` : '')); const far = distant(S, both[1], person); writeFileSync(`${ROOT}characters/${person.name}-mid.bin`, pack(shapes[best])); writeFileSync(`${ROOT}characters/${person.name}-far.bin`, pack(far));
    console.log(`${person.name}: face worst, face mean, head, stray, body, patch ${show(was)} -> ${show(now[best])}, way ${shapes[best].way}, holes ${shapes[best].worst.map((h) => h.toFixed(1)).join(' ')}, ${shapes[best].ix.length / 3} and ${far.ix.length / 3} triangles`);
  }
}
