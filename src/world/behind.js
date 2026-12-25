// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A hand-made building that stands hidden behind the houses of a street is not drawn. The map of roof heights knows what is hidden: from the eye, a fan of
// lines goes to the top of the building's box, one for every 2.5 metres of its width. If each of them runs into a house on the way, below its
// roof, nothing of the building can be seen. A roof alone is not enough, for the scan from the air does not say whether there is a house below it or
// open air: the line also has to cross a wall that one would bump into. Trees hide nothing. The shadow stays: it may reach into the street.
import * as THREE from 'three';
import { first } from './small.js'; import { LOW } from './skyline.js';

const CELL = 2, WIDE = 2.5, MOST = 96, CLOSE = 25;       // metres: a step along a line, how far apart they end; how many at most; nearer than this everything is drawn
const UNDER = 2, THICK = 2;                              // a line has to pass this many metres below the roof, in so many steps one after another: a ledge or a chimney hides nothing
const AROUND = 4;                                        // so many steps around the place where a line ended the last time are looked at first
const LIFE = 6, SEEN = 12, AHEAD = 12, JUMP = 3;         // pictures for which an answer holds: hidden, and in view, where a late change shows nothing wrong; how many the eye is thought ahead; metres in one picture that make every answer void
const eye = new THREE.Vector3(1e6, 0, 0), next = new THREE.Vector3(), was = new THREE.Vector3(), box = new THREE.Box3(); let sky = null, solid = null, cam = null, frame = 0, since = 0, free = true, turn = 0;

// once before every picture. skyline: null to draw everything; city: who knows the walls
export function lookOut(camera, skyline, city) {
  sky = skyline; solid = city; cam = camera; frame++; if (!sky) return; was.copy(eye); eye.copy(camera.position); next.subVectors(eye, was);
  if (next.length() > JUMP) { since = frame; next.copy(eye); } else next.multiplyScalar(AHEAD).add(eye);
  free = [eye, next].every((e) => sky.inCity(e.x, -e.z) && !sky.roofed(e.x, -e.z));      // under a roof one may look out through any opening
}

// The walls of a square of 16 m. Lines side by side ask for the same few squares again and again, and a name for a map is dear: the last ones are kept for one picture
const KEPT = 256, kept = Array.from({ length: KEPT }, () => ({ i: 0, j: 0, n: -1, of: null, list: null })), NONE = [];
function square(city, i, j) { const k = kept[(i * 31 + j) & KEPT - 1]; if (k.i !== i || k.j !== j || k.n !== frame || k.of !== city) { k.i = i; k.j = j; k.n = frame; k.of = city; k.list = city.walls.get(`${i},${j}`) || NONE; } return k.list; }

// Does the line from e cross a wall between t0 and t1 metres that is higher than the line there?
function wall(city, e, c, s, up, t0, t1) {
  const x0 = e.x + c * t0, y0 = -e.z + s * t0, x1 = e.x + c * t1, y1 = -e.z + s * t1, i0 = Math.floor(x0 / 16), j0 = Math.floor(y0 / 16), i1 = Math.floor(x1 / 16), j1 = Math.floor(y1 / 16), n = i0 === i1 && j0 === j1 ? 1 : 2;
  for (let k = 0; k < n; k++) for (const w of square(city, k ? i1 : i0, k ? j1 : j0)) {
    if (w.kind !== 0) continue; const dx = w.bx - w.ax, dy = w.by - w.ay, q = c * dy - s * dx; if (Math.abs(q) < 1e-6) continue;
    const u = w.ax - e.x, v = w.ay + e.z, t = (u * dy - v * dx) / q, p = (u * s - v * c) / q; if (t >= t0 && t <= t1 && p >= 0 && p <= 1 && w.top > e.y + up * t + 1) return true;
  }
  return false;
}

// Is all of the box hidden from e? x is east, z south, as in the scene.
// last: what is known from the time before, { i, at }. The line `i` found nothing in its way then, so it is asked first. The others ran into a house `at` so many metres, and mostly still do.
export function covered(b, e, sky, city, last = null) {
  const near = Math.hypot(Math.max(b.min.x - e.x, 0, e.x - b.max.x), Math.max(b.min.z - e.z, 0, e.z - b.max.z)); if (near < CLOSE) return false;
  const cx = (b.min.x + b.max.x) / 2 - e.x, cz = (b.min.z + b.max.z) / 2 - e.z, mid = Math.atan2(cz, cx); let lo = 0, hi = 0, far = 0;
  for (let k = 0; k < 4; k++) { const x = (k & 1 ? b.max.x : b.min.x) - e.x, z = (k & 2 ? b.max.z : b.min.z) - e.z, a = Math.atan2(cx * z - cz * x, cx * x + cz * z); lo = Math.min(lo, a); hi = Math.max(hi, a); far = Math.max(far, Math.hypot(x, z)); }
  const n = Math.ceil((hi - lo) * near / WIDE); if (n > MOST) return false; const up = (b.max.y + .5 - e.y) / (b.max.y > e.y ? near : far);
  for (let k = last?.i ? -1 : 0; k <= n; k++) {        // from both ends to the middle, for the ends show first
    const i = k < 0 ? Math.min(last.i, n) : k, a = mid + (i & 1 ? hi - (hi - lo) * (i >> 1) / n : lo + (hi - lo) * (i >> 1) / n), c = Math.cos(a), s = Math.sin(a), t = last?.at?.[i];
    const at = t && shut(e, c, s, up, t - AROUND * CELL, Math.min(near, t + AROUND * CELL), sky, city) || shut(e, c, s, up, 0, near, sky, city); if (!at) { if (last) last.i = i; return false; }
    if (last) (last.at ||= new Float32Array(MOST + 1))[i] = at;
  }
  return true;
}

// Follows one line from t0 to t1 metres. Gives back where it runs into a house below its roof, 0 if it doesn't. Where no roof is as high as the line, over water or along a street, it goes on behind that square at once.
function shut(e, c, s, up, t0, t1, sky, city) {
  let run = 0; for (let t = Math.max(CELL, t0), edge = 0; t < t1; t += CELL) {
    const x = e.x + c * t, y = -(e.z + s * t); if (!sky.inCity(x, y)) return 0;
    if (t >= edge) { const lid = sky.lid(x, y); edge = t + leaves(x - sky.e[0], c, lid === LOW ? 64 : 16, leaves(y - sky.e[1], -s, lid === LOW ? 64 : 16, 1e9)) + 1e-6; if (lid - UNDER <= e.y + Math.min(up * t, up * edge)) { t = Math.ceil(edge / CELL - 1) * CELL; run = 0; continue; } }
    const h = sky.roofAt(x, y); run = h > 3 && sky.t.ground(x, y) + h - UNDER > e.y + up * t ? run + 1 : 0; if (run >= THICK && wall(city, e, c, -s, up, run === THICK ? t - (THICK + 1) * CELL : t - CELL, t)) return t;
  }
  return 0;
}
// metres along the line to the end of a square `wide` metres large, u metres from the edge of the map, or `most`
const leaves = (u, c, wide, most) => Math.min(most, c > 1e-9 ? (wide - u % wide) / c : c < -1e-9 ? u % wide / -c : 1e9);

// Lets a shape that stands still leave itself out where it is hidden. Its shadow is drawn as before.
export function hide(mesh) {
  const draw = mesh.onBeforeRender, done = mesh.onAfterRender, range = {}, one = { i: 0 }, two = { i: 0 }; let hid = false, at = -1e9, life = LIFE; turn = (turn + 1) % LIFE; const own = turn;
  mesh.onBeforeRender = function (r, scene, camera, g, m, group) {
    draw.call(this, r, scene, camera, g, m, group); range.g = null; if (camera !== cam || !sky || !free) return;
    const late = at < since;
    if (late || frame - at >= life) { at = frame; if (!g.boundingBox) g.computeBoundingBox(); box.copy(this.boundingBox || g.boundingBox).applyMatrix4(this.matrixWorld); hid = this.userData.hid = covered(box, eye, sky, solid, one) && (next.equals(eye) || covered(box, next, sky, solid, two)); life = (hid ? LIFE : SEEN) + (late ? own : 0); }      // a few on every picture, not all on one
    if (hid) { range.g = g; range.start = g.drawRange.start; range.count = g.drawRange.count; first(g, 0); }
  };
  mesh.onAfterRender = function (...a) { if (range.g) range.g.setDrawRange(range.start, range.count); range.g = null; done.apply(this, a); }; return mesh;
}
