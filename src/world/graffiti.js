// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What is sprayed, rolled and pasted on walls: tags, large throw-ups, the patches of paint that cover older ones, posters, and the dirt of the wall itself. All of a city is one flat drawing. The shapes are
// made up here, stroke by stroke, when the game needs them: letters that don't exist, no name, no word and no real writer's work, and no image file.
// Where each one is comes from cities/<city>/rough-walls.json (`paint`), found by tools/blank-walls.mjs.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { patch } from '../core/shared.js';

export const KINDS = ['tags', 'throw-ups', 'patches of paint', 'posters', 'dirt'], TAGS = 32, THROWS = 16;
export const INKS = ['#141416', '#c9ccce', '#e7e6e0', '#23366e', '#8f2430', '#2c6444', '#5b3a78', '#c98a2c', '#c65f86', '#5f9dc0', '#a9c25a', '#d8c84e'];
const W = 1024, H = 768, dice = (s) => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; const t = Math.imul(s ^ (s >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };

// a hand that doesn't stop between points
function curve(P, n = 7) { const out = []; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n, f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); } } out.push(P.at(-1)); return out; }
// parts of signs, in a square of 1 by 1, that no alphabet has together
const PARTS = [[[0, .9], [.15, .1], [.4, .7], [.6, .1], [.85, .95]], [[.75, .85], [.2, .95], [.05, .4], [.5, .02], [.95, .35], [.6, .75], [.3, .5]], [[.1, .1], [.2, 1.1], [.45, .55], [.8, 1], [.7, .3], [1, 0]], [[.9, .8], [.4, 1], [.15, .72], [.7, .42], [.6, .05], [.05, .12]], [[.3, 1.15], [.25, .2], [.5, -.15], [.85, .1], [.7, .5], [.25, .45]], [[0, .55], [.5, .62], [.9, .9], [.55, 1.05], [.3, .5], [.45, .05], [1, .1]], [[.1, 0], [.45, 1.1], [.6, .4], [.25, .35], [.9, .3], [1, -.1]]];
const FAT = [[[[.8, .85], [.35, .95], [.2, .68], [.75, .4], [.65, .08], [.15, .12]]], [[[.5, .95], [.12, .5], [.5, .05], [.88, .5], [.5, .95]]], [[[.2, .05], [.2, .95]], [[.8, .92], [.3, .5], [.82, .06]]], [[[.15, .1], [.5, .95], [.85, .1]], [[.32, .38], [.68, .38]]], [[[.82, .9], [.2, .92], [.2, .08], [.84, .08]], [[.24, .5], [.66, .5]]], [[[.15, .92], [.85, .92], [.2, .08], [.88, .1]]], [[[.2, .06], [.22, .94], [.75, .8], [.6, .5], [.28, .48], [.82, .05]]]];

// How near every point is to a stroke: 1 on its line, .5 at its edge, 0 at twice that. Strokes of a later sign lie on those of an earlier one
export function drawings() {
  const f = new Float32Array(W * H), stroke = (x0, y0, x1, y1, lines, w, over) => {
    const own = over ? new Map() : null; for (const l of lines) for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], [bx, by] = l[i], q = typeof w === 'function' ? w(i / l.length) : w, R = q * 2 + 1, dx = bx - ax, dy = by - ay, ll = dx * dx + dy * dy || 1;
      for (let y = Math.max(y0 + 1, Math.floor(Math.min(ay, by) - R)); y <= Math.min(y1 - 2, Math.max(ay, by) + R); y++) for (let x = Math.max(x0 + 1, Math.floor(Math.min(ax, bx) - R)); x <= Math.min(x1 - 2, Math.max(ax, bx) + R); x++) { const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / ll)), v = 1 - Math.hypot(x - ax - dx * t, y - ay - dy * t) / (2 * q), k = y * W + x; if (v <= 0) continue; if (own) own.set(k, Math.max(v, own.get(k) || 0)); else if (v > f[k]) f[k] = v; } }
    if (own) for (const [k, v] of own) f[k] = v > .33 ? v : Math.max(v, f[k]);
  };
  for (let n = 0; n < TAGS; n++) {
    const r = dice(n * 77 + 5), x0 = n % 8 * 128, y0 = (n >> 3) * 64, m = 3 + Math.floor(r() * 3), slant = (r() - .3) * .5, up = (r() - .5) * .25, P = [], step = 96 / m; for (let k = 0; k < m; k++) { const flip = r() < .4, off = () => (r() - .5) * .2, g = PARTS[Math.floor(r() * PARTS.length)].map(([u, v]) => [(flip ? 1 - u : u) + off(), v + off()]), tall = .75 + r() * .5; for (const [u, v] of g) { const X = 14 + (k + u * .95) * step, Y = 18 + v * 26 * tall + (X - 64) * up * .35; P.push([x0 + X + (Y - 32) * slant * .6, y0 + Y]); } }
    const w = 1.35 + r() * .75; stroke(x0, y0, x0 + 128, y0 + 64, [curve(P)], (t) => w * (.8 + .4 * Math.abs(Math.sin(t * 19 + n))));
    if (r() < .55) { const y = y0 + 9 + r() * 5; stroke(x0, y0, x0 + 128, y0 + 64, [curve([[x0 + 18 + r() * 20, y], [x0 + 70, y + 4 - r() * 7], [x0 + 112, y + 6]])], w * .8); } if (r() < .4) for (const e of [0, 6]) stroke(x0, y0, x0 + 128, y0 + 64, [[[x0 + 110 + e, y0 + 50], [x0 + 112 + e, y0 + 57]]], w * .8);
    for (let k = 0; k < 3; k++) if (r() < .5) { const [x, y] = P[Math.floor(r() * P.length)]; stroke(x0, y0, x0 + 128, y0 + 64, [[[x, y], [x, Math.max(y0 + 3, y - 6 - r() * 16)]]], .7); }      // where the can stood still, paint ran down
  }
  for (let n = 0; n < THROWS; n++) {
    const r = dice(n * 131 + 9), x0 = n % 4 * 256, y0 = 256 + (n >> 2) * 128, m = 2 + (n + Math.floor(r() * 2)) % 3, step = 196 / m, w = Math.min(15, step * .19) + r() * 2; for (let k = 0; k < m; k++) { const flip = r() < .5, off = () => (r() - .5) * .26, g = FAT[Math.floor(r() * FAT.length)].map((l) => l.map(([u, v]) => [(flip ? 1 - u : u) + off(), v + off()])), big = .85 + r() * .25, tilt = (r() - .5) * .35, X = x0 + 30 + (k + .5) * step, Y = y0 + 64 + (r() - .5) * 10; stroke(x0, y0, x0 + 256, y0 + 128, g.map((l) => curve(l.map(([u, v]) => { const a = (u - .5) * step * .92, b = (v - .5) * 66 * big; return [X + a * Math.cos(tilt) - b * Math.sin(tilt), Y + b * Math.cos(tilt) + a * Math.sin(tilt)]; }), 6)), w, true); }
  }
  return Uint8Array.from(f, (v) => v * 255);
}

const OFF = .012;      // m, how far a piece is away from its wall
export const sprayMaterial = (map) => patch(new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), { key: 'spray', uniforms: { uSpray: { value: map } }, shadowAt: 'vW + N * .6',
    vPars: 'attribute vec4 at, what, one, two;\n#define normal vec3(cos(at.w), 0., -sin(at.w))\n varying vec2 vSpot; varying vec3 vOne, vTwo; varying vec4 vOf; vec3 ink_(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }',
    // a piece of 32 bytes, laid out on its wall here: a picture of its own for each tag and each large one, some the other way round
    vMain: `vec2 q_ = position.xy, wide_ = what.xy * .0005; vec3 n_ = normal; float kind_ = mod(what.z, 8.), k_ = floor(what.z / 8.), col_ = kind_ < .5 ? 8. : 4.; vec2 cell_ = vec2(1. / col_, kind_ < .5 ? 1. / 12. : 1. / 6.);
      transformed = at.xyz + n_ * ${OFF} + vec3(n_.z, 0., -n_.x) * q_.x * wide_.x + vec3(0., q_.y * wide_.y, 0.); bool same_ = q_.x < 0. == mod(what.w, 3.) < 1.5;
      vSpot = vec2(mod(k_, col_) + (same_ ? 0. : 1.), floor(k_ / col_) + (q_.y < 0. ? 0. : 1.)) * cell_ + vec2(0., kind_ < .5 ? 0. : 1. / 3.); vOne = ink_(one.rgb); vTwo = kind_ > 1.5 ? vec3(wide_ / 8., 0.) : ink_(two.rgb); vOf = vec4(q_ * wide_, kind_ + .5, floor(what.w / 3.) + k_ * .37);`, fPars: 'uniform sampler2D uSpray; varying vec2 vSpot; varying vec3 vOne, vTwo; varying vec4 vOf;',
    fColor: `int kind_ = int(vOf.z); vec2 b_ = vOf.xy; float px_ = max(fwidth(b_.x), fwidth(b_.y)), own_ = floor(vOf.w * 7. + .01), a_ = 0., n_ = vnoise(b_ * 6. + own_), f_ = vnoise(b_ * 43. + own_); vec3 c_ = vOne;
      if (kind_ < 2) { float d_ = texture(uSpray, vSpot).r, w_ = max(fwidth(d_) * .7, .02); if (kind_ == 0) a_ = smoothstep(.5 - w_ * 2., .5 + w_, d_); else { float in_ = smoothstep(.5 - w_, .5 + w_, d_); a_ = smoothstep(.33 - w_, .33 + w_, d_); c_ = mix(vTwo, vOne * mix(.72, 1.08, smoothstep(-.7, .8, b_.y + n_ - .5)) , in_); c_ = mix(c_, vec3(.75), in_ * smoothstep(.80, .84, d_) * step(.62, n_) * .5); } a_ *= mix(.96, .55, smoothstep(.55, .8, f_ * .5 + n_ * .5)); }
      else if (kind_ == 2) { vec2 half_ = vTwo.xy * 8., r_ = half_ - abs(b_) - .05 - (vec2(vnoise(vec2(b_.y * 5., own_)), vnoise(vec2(b_.x * 3., own_ + 5.))) - .5) * .12; a_ = smoothstep(-.012 - px_, .012 + px_, min(r_.x, r_.y)) * .95; c_ *= .93 + .10 * vnoise(vec2(b_.x * 7. + own_, b_.y * .8)); }
      else if (kind_ == 4) {      // splashes and soot: thick at the ground and thinner upwards, or run down from above
        vec2 half_ = vTwo.xy * 8., q_ = b_ / half_ * .5 + .5; float e_ = smoothstep(0., .22, q_.x) * smoothstep(1., .78, q_.x), run_ = vnoise(vec2(b_.x * 9. + own_, b_.y * .55)); bool low_ = c_.b < .5; c_ = vec3(.040, .034, .028);
        a_ = low_ ? e_ * clamp((1. - q_.y) * 1.25 - .15 + (n_ - .5) * .7 + (run_ - .5) * .6, 0., 1.) * .85 * (.75 + .5 * f_) : e_ * smoothstep(.50, .78, run_) * smoothstep(0., .5, q_.y) * smoothstep(1., .93, q_.y) * .52; }
      else { vec2 half_ = vTwo.xy * 8., q_ = b_ / half_ * .5 + .5; a_ = smoothstep(0., .01 + px_, min(half_.x - abs(b_.x), half_.y - abs(b_.y)) - .05 * step(.72, n_) * f_); vec2 g_ = vec2(q_.x, q_.y * 9.); float row_ = floor(g_.y), h_ = h21(vec2(row_, own_)); bool big_ = q_.y > .42; c_ = mix(c_, vec3(.05, .05, .06), big_ ? step(.2, h21(vec2(own_, 3.))) * step(length((q_ - vec2(.5, .70)) * vec2(1., 1.2)), .15 + .16 * h21(vec2(own_, 8.))) * .8 : step(.25, fract(g_.y)) * step(fract(g_.y), .72) * step(.09, q_.x) * step(q_.x, .45 + .45 * h_) * .75 * (1. - smoothstep(.02, .06, px_))); c_ *= .82 + .22 * n_; }
      if (a_ < .01) discard; diffuseColor = vec4(c_, a_); rough_ = .78; float ao = skyOpen(vW + N * .6); occ = ambient(ao); occS = ao;` });

// paint: [x, y, z of the middle, the way the wall faces in degrees, width, height, kind (KINDS), which drawing, colour, second colour]. A colour is a number in INKS or a mixed one such as '8c8378'
export function spray(scene, paint) {
  const n = paint.length, at = new Float32Array(n * 4), what = new Uint16Array(n * 4), c1 = new Uint8Array(n * 4), c2 = new Uint8Array(n * 4), c = new THREE.Color(), box = new THREE.Box3(), v = new THREE.Vector3(), ink = (v) => { const h = c.set(typeof v === 'number' ? INKS[v] : `#${v}`).getHex(); return [h >> 16, h >> 8 & 255, h & 255, 255]; };
  paint.forEach(([x, y, z, a, w, h, kind, k, one, two], i) => { at.set([x, z, -y, a * Math.PI / 180], i * 4); what.set([Math.round(w * 1000), Math.round(h * 1000), kind + k * 8, i % 97 * 3 + i % 3], i * 4); c1.set(ink(one), i * 4); c2.set(ink(kind > 1 ? 0 : two), i * 4); box.expandByPoint(v.set(x, z, -y)); });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; g.boundingSphere = box.expandByScalar(4).getBoundingSphere(new THREE.Sphere());
  for (const [k, v, whole] of [['at', at, false], ['what', what, false], ['one', c1, true], ['two', c2, true]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(v, 4, whole));
  const map = new THREE.DataTexture(drawings(), W, H, THREE.RedFormat); map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
  const mesh = new THREE.Mesh(g, sprayMaterial(map)); mesh.receiveShadow = true; mesh.renderOrder = 1; mesh.matrixAutoUpdate = false; scene.add(mesh); return mesh;
}
