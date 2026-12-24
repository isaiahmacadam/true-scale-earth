// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Long grass that is never mown, on the banks and planted roofs of hand-made places: tufts of blades near the eye, a few broad ones
// further off, so that a slope has a rough edge against the sky. Give a ground surface `tall`, in metres, and it grows there.
// Where a tuft stands and how it looks follows from its place alone. It has the same dry and green patches as the ground below it (WILD).
// Source: own design, after photos of the planted banks at the convention centre. How dense it is, is a guess.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { U, patch } from '../core/shared.js';
import { Pool } from './scatter.js';
import { blades } from './undergrowth.js';
import { WILD } from './wild.js';

const NEAR = 24, FAR = 95, STEP = 2.5, chance = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
export const DENSE = .4;      // metres between tufts

// Tufts on triangles [a, b, c, height of the grass]: x, y, z, size of each. They stand on a loose grid seen from above, so
// that neighbouring triangles share it and no seam shows.
export function sow(tris) {
  const out = []; for (const [a, b, c, tall] of tris) {
    const w = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(w) < 1e-4) continue;
    for (let i = Math.floor(Math.min(a[0], b[0], c[0]) / DENSE) - 1; i <= Math.max(a[0], b[0], c[0]) / DENSE + 1; i++) for (let j = Math.floor(Math.min(a[1], b[1], c[1]) / DENSE) - 1; j <= Math.max(a[1], b[1], c[1]) / DENSE + 1; j++) {
      const x = (i + chance(i, j, 1)) * DENSE, y = (j + chance(i, j, 2)) * DENSE, u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / w, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / w;
      if (u >= 0 && v >= 0 && u + v < 1) out.push(x, y, a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v, tall * (.55 + .9 * chance(i, j, 3) ** 1.6));
    }
  } return new Float32Array(out);
}

const rnd = (i, k) => chance(i, 7, k);
// a tuft one metre high when its size is 1: upright blades that bend over at the tip
const tuft = (n, wide, segs) => blades(Array.from({ length: n }, (_, i) => ({ a: i * 2.39996 + rnd(i, 0), len: .25 + rnd(i, 1) * .5, wide: wide * (.7 + .6 * rnd(i, 2)), rise: 1.05 + rnd(i, 3) * .75, sag: .35 + rnd(i, 4) * .55, segs, k: 1, from: [(rnd(i, 5) - .5) * .8, -.04, (rnd(i, 6) - .5) * .8] })));

let MAT = null;
const material = () => MAT ||= patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 }), {
  key: 'tall-grass', shadowAt: 'vW + vec3(0., .3, 0.)', vPars: 'attribute vec4 tone; uniform float uTime; varying float vB; varying vec3 vT;',
  vMain: `vB = uv.x; vT = tone.xyz; vec3 at_ = instanceMatrix[3].xyz; float gone_ = smoothstep(tone.w * .8, tone.w, distance(at_, cameraPosition)); transformed *= 1. - gone_;
    transformed.x += (sin(uTime * 1.7 + at_.x * .8 + at_.z * .5) * .06 + sin(uTime * .6 + at_.x * .13) * .05) * uv.x * uv.x;`,
  fPars: `varying float vB; varying vec3 vT;\n${WILD}`,
  fColor: 'diffuseColor.rgb = wild(vT, vec2(vW.x, -vW.z)) * mix(vec3(.55, .60, .50), vec3(1.30, 1.22, 1.02), vB); rough_ = mix(1., .6, uWet); float ao = skyOpen(vW); occ = ambient(ao) * mix(.5, 1.05, vB); occS = occ * .15;',
  fNormal: 'normal = normalize((viewMatrix * vec4(normalize(vWN * (vWN.y < 0. ? -1. : 1.) + vec3(0., 1.2, 0.)), 0.)).xyz);',      // lit like the slope it stands on, not blade by blade, or it glitters
});

// list: [a, b, c, colour, height]. Adds itself to `moving`, where it is told each frame where the player is.
export function tallGrass(list, moving) {
  const g = new THREE.Group(), by = new Map(); for (const [a, b, c, k, tall] of list) { if (!by.has(k)) by.set(k, []); by.get(k).push([a, b, c, tall]); }
  const beds = [...by].map(([k, t]) => { const c = new THREE.Color(k); return { at: sow(t), c: [c.r, c.g, c.b] }; }), many = beds.reduce((n, b) => n + b.at.length / 4, 0); let x0 = 1e9, y0 = 1e9, z0 = 1e9;
  const near = new Pool(g, tuft(16, .015, 2), material(), Math.min(many, 6500), { cast: false }), far = new Pool(g, tuft(5, .05, 1), material(), Math.min(many, 14000), { cast: false }), eye = U.uEye.value, tone = [0, 0, 0, 0];
  const settle = g.userData.settle = () => {
    const x = eye.x, y = -eye.z, z = eye.y; if (Math.hypot(x - x0, y - y0, z - z0) < STEP) return; x0 = x; y0 = y; z0 = z; near.begin(); far.begin();
    for (const { at, c } of beds) for (let i = 0; i < at.length; i += 4) {
      const d = Math.hypot(at[i] - x, at[i + 1] - y, at[i + 2] - z); if (d > FAR + STEP) continue; const n = i / 4, a = n * 2.39996 % 6.2832, s = at[i + 3]; tone[0] = c[0]; tone[1] = c[1]; tone[2] = c[2];
      if (d < NEAR + STEP) { tone[3] = NEAR + 8; near.put(at[i], at[i + 1], at[i + 2], a, s, s, s, tone, 0, false); }
      if (d > NEAR * .7) { tone[3] = FAR; far.put(at[i], at[i + 1], at[i + 2], a, s * 1.1, s, s * 1.1, tone, 0, false); }
    }
    near.end(); far.end();
  }; moving.push(settle); return g;
}
