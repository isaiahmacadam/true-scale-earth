// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Flags. Every flag on the map comes from here, so that none is a rough sketch of the real one: drawn once to its official
// proportions, dyed through like real cloth (from behind it is seen the other way round), and moved by the wind of the city.
// Use s.flag(design, x, y, top, long) on a mast that stands already, or raise() for a pole with its flag.
// Sources, read on 2026-12-23: Canada 1:2 with a white square and one leaf of eleven points (Canadian Heritage, "Description of
// the National Flag"), the leaf from the public domain drawing "Flag of Canada (Pantone)" on Wikimedia Commons. British Columbia
// 3:5, "argent, three bars wavy azure, issuant from the base a demi-sun in his splendour", on top the Union Device with an antique
// crown ("The Arms, Flags and Floral Emblems of Canada", 1967). City of Vancouver 1:2, white with five wavy blue bars, a green
// pentagon and a gold shield with an axe and an oar below a crown of three towers (council 1983, Flags of the World). Rays, waves
// and tools are drawn by us after open photos, not traced. `pier` is a guess: photos of 2022 show a small mark on white.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { U, patch } from '../core/shared.js';
import { GUST } from './drift.js';
import { onPhone } from './small.js';

// The right half of the maple leaf from stem to tip, measured in heights of the flag from its middle, y up
const HALF = [[.0187, -.4229], [.0094, -.2431], [.0123, -.2319], [.021, -.2242], [.0325, -.2227], [.2115, -.2542], [.1873, -.1875], [.1865, -.182], [.1879, -.1766], [.1915, -.1723], [.3875, -.0135], [.3433, .0071], [.3383, .0112], [.3358, .0171], [.3362, .0235], [.375, .1427], [.2621, .1187], [.256, .1189], [.2505, .1217], [.2469, .1267], [.225, .1781], [.1369, .0835], [.1264, .0793], [.1164, .0845], [.1138, .0954], [.1562, .3146], [.0881, .2752], [.0811, .2734], [.0741, .2754], [.0692, .2808], [0, .4167]];
export const LEAF = [...HALF, ...HALF.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
export const RED = '#c20d18', WHITE = '#f3f2ec';      // red a little deeper than printed: the bright sky of the game washes it out
const BLUE = '#1c4a9c', GOLD = '#f0b323', INK = '#1d1a12', TAU = Math.PI * 2;

// Each design: how many times as long as high, its place in the picture (x, y, width, height), and the drawing in heights of the flag
export const DESIGNS = {
  canada: { ratio: 2, at: [0, 0, 1024, 512], draw(g) { rect(g, 0, 0, 2, 1, RED); rect(g, .5, 0, 1, 1, WHITE); shape(g, LEAF.map(([x, y]) => [1 + x, .5 - y]), RED); } },
  bc: { ratio: 5 / 3, at: [0, 512, 512, 307], draw: columbia },
  vancouver: { ratio: 2, at: [512, 512, 512, 256], draw: city },
  pier: { ratio: 2, at: [512, 768, 256, 128], draw(g) { rect(g, 0, 0, 2, 1, WHITE); ['#1f7a55', '#2d6fb0', '#d9772c', '#2a4f86', '#3a9a8c'].forEach((c, i) => { const a = -Math.PI / 2 + i * TAU / 5, p = (r, b) => [1 + Math.cos(a + b) * r, .5 + Math.sin(a + b) * r]; shape(g, [p(.04, 0), p(.15, -.5), p(.33, 0), p(.15, .5)], c); }); } },
};
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const shape = (g, p, c, edge = 0) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = c; g.fill(); if (edge) { g.strokeStyle = INK; g.lineWidth = edge; g.lineJoin = 'round'; g.stroke(); } };
// a wavy bar over the whole flag: `y` its middle, `h` its height, `n` waves with crests of `a`
const wavy = (g, L, y, h, n, a, c) => { const p = Array.from({ length: 65 }, (_, i) => [i / 64 * L, y + Math.sin(i / 64 * n * TAU) * a]); shape(g, [...p.map(([x, z]) => [x, z - h / 2]), ...p.reverse().map(([x, z]) => [x, z + h / 2])], c); };

function columbia(g) {
  const L = 5 / 3, T = .43, bar = (1 - T) / 7; rect(g, 0, 0, L, 1, WHITE); for (let i = 0; i < 3; i++) wavy(g, L, T + bar * (i * 2 + 1.5), bar, 3, .02, BLUE);
  // the setting sun: flames that bend one way and the other, then the disc in front of them
  const N = 17; for (let i = 0; i < N; i++) {
    const a = Math.PI * (1 - (i + .5) / N), c = Math.cos(a), s = Math.sin(a), foot = [L / 2 + c * .37, .995 - s * .13], tip = [L / 2 + c * .73, 1 - s * .47], dx = tip[0] - foot[0], dy = tip[1] - foot[1], l = Math.hypot(dx, dy), turn = i % 2 ? 1 : -1, p = (t, w) => { const o = Math.sin(t * TAU) * .017 * turn + w; return [foot[0] + dx * t - dy / l * o, foot[1] + dy * t + dx / l * o]; }, w = (t) => .036 * (1 - t) ** .8;
    shape(g, [...Array.from({ length: 11 }, (_, k) => p(k / 10, w(k / 10))), ...Array.from({ length: 10 }, (_, k) => p((9 - k) / 10, -w((9 - k) / 10)))], GOLD, .007);
  }
  const R = .56; g.beginPath(); g.arc(L / 2, .84 + R, R, Math.PI, TAU); g.closePath(); g.fillStyle = GOLD; g.fill(); g.strokeStyle = INK; g.lineWidth = .007; g.stroke();
  // the Union Device across the top: 60 by 30 parts, stretched to the width of the flag, its upright cross as wide as the level one
  g.save(); g.beginPath(); g.rect(0, 0, L, T); g.clip(); rect(g, 0, 0, L, T, '#1a3f8f'); g.save(); g.scale(L / 60, T / 30); const cross = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(60, 30); g.moveTo(60, 0); g.lineTo(0, 30); g.stroke(); };
  cross(WHITE, 6); g.beginPath(); for (const p of [[[30, 15], [60, 15], [60, 30]], [[30, 15], [30, 30], [0, 30]], [[30, 15], [0, 15], [0, 0]], [[30, 15], [30, 0], [60, 0]]]) { p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); } g.clip(); cross('#c8202f', 4); g.restore();
  for (const [c, w] of [[WHITE, .145], ['#c8202f', .088]]) { rect(g, 0, (T - w) / 2, L, w, c); rect(g, (L - w) / 2, 0, w, T, c); } g.restore();
  const x = L / 2, y = T / 2, k = .1; shape(g, [[-k, .052], [k, .052], [k, .012], [k * 1.12, -.05], [k * .72, -.012], [k * .52, -.062], [k * .27, -.012], [0, -.07], [-k * .27, -.012], [-k * .52, -.062], [-k * .72, -.012], [-k * 1.12, -.05], [-k, .012]].map(([u, v]) => [x + u, y + v]), GOLD, .008); rect(g, x - k, y + .014, k * 2, .006, INK);
}

function city(g) {
  rect(g, 0, 0, 2, 1, WHITE); const h = .063, gap = (1 - 5 * h) / 6; for (let i = 0; i < 5; i++) wavy(g, 2, gap * (i + 1) + h * (i + .5), h, 5, .022, BLUE);
  shape(g, [[0, 0], [.34, 0], [.857, .5], [.34, 1], [0, 1]], '#007a4d');
  const X = .37, side = [[.17, .36], [.17, .56], [.15, .66], [.1, .74], [0, .82]]; shape(g, [...side.map(([x, y]) => [X + x, y]), ...side.slice(0, -1).reverse().map(([x, y]) => [X - x, y])], GOLD, .009);
  for (const e of [1, -1]) { const p = (t, o) => [X + e * (-.1 + .2 * t) + o * .8, .73 - .3 * t + e * o * .55]; shape(g, [p(0, -.012), p(1, -.012), p(1, .012), p(0, .012)], GOLD, .007); shape(g, e > 0 ? [p(.7, .012), p(.62, .075), p(1.04, .085), p(.95, .012)] : [p(.62, -.013), p(.76, -.036), p(1.06, -.03), p(1.06, .03), p(.76, .036), p(.62, .013)], GOLD, .007); }
  const crown = [[-.15, .32], [.15, .32], [.13, .22], [.15, .22], [.15, .16], [.115, .16], [.115, .19], [.085, .19], [.085, .16], [.05, .16], [.05, .13], [.02, .13], [.02, .16], [-.02, .16], [-.02, .13], [-.05, .13], [-.05, .16], [-.085, .16], [-.085, .19], [-.115, .19], [-.115, .16], [-.15, .16], [-.15, .22], [-.13, .22]]; shape(g, crown.map(([x, y]) => [X + x, y]), GOLD, .009); rect(g, X - .135, .27, .27, .007, INK);
}

const SIZE = 1024;
function picture() {
  if (typeof document === 'undefined') return null;       // a check without a screen
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d');
  for (const { at: [x, y, w, h], draw } of Object.values(DESIGNS)) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(h, h); draw(g); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// The cloth: `q.x` from the mast to the free end, `q.y` from the top down, both 0 to 1, in lengths of the flag. Waves run along it as fast
// as the wind goes and grow towards the free end; in light wind it sinks and falls in folds.
const CLOTH = `uniform float uTime; ${GUST} attribute vec4 cell; attribute vec2 trait;
vec3 cloth(vec2 q, vec3 at, float long_){
  float blow = min(.5 + uWind.z * (.5 + gust(at.xz)) * .095, 1.), slack = 1. - blow, s = q.x, v = q.y * trait.x, turn = .22 * sin(uTime * .37 + trait.y) + .10 * sin(uTime * .83 + trait.y * 2.); vec2 way = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * uWind.xy;
  float p = 7.4 * s - uWind.w * 4.4 / long_ + trait.y + v * 1.8, wave = (sin(p) * .072 + sin(p * 2.1 + 1.7 + v * 4.) * .020) * pow(s + 1e-4, .75) * (1. + slack) + slack * .10 * s * sin(v * 9. + s * 5. + trait.y);
  float reach = s * (.965 - slack * (.42 * s + .34 * v)), fall = v + .03 * s + slack * s * (.42 + .55 * s) + .012 * s * sin(p * 1.3 + v * 3.); return vec3(way.x * reach - way.y * wave, -fall, way.y * reach + way.x * wave);
}`;
const BEND = `vec3 at_ = instanceMatrix[3].xyz; float long_ = length(instanceMatrix[0].xyz); vec2 q_ = position.xy; transformed = cloth(q_, at_, long_);`;
let sheet, cloth, shade;
function material() {
  if (cloth) return cloth;
  const span = `vec3 du_ = cloth(q_ + vec2(.02, 0.), at_, long_) - transformed, dv_ = cloth(q_ + vec2(0., .06), at_, long_) - transformed; vCloth = cross(dv_, du_); vHem = position.x * long_; vMapUv = mix(cell.xy, cell.zw, vec2(position.x, 1. - position.y));`;
  shade = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); shade.customProgramCacheKey = () => 'flagshade';
  shade.onBeforeCompile = (q) => { Object.assign(q.uniforms, { uTime: U.uTime, uWind: U.uWind }); q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\n${CLOTH}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${BEND}`); };
  return cloth = patch(new THREE.MeshStandardMaterial({ map: sheet ||= picture(), side: THREE.DoubleSide, roughness: .78 }), {
    key: 'flag', shadowAt: 'vW + vec3(0., 3., 0.)', vPars: `${CLOTH} varying vec3 vCloth; varying float vHem;`, vMain: BEND + (sheet ? span : ''), fPars: 'varying vec3 vCloth; varying float vHem;',
    // the sun shines through thin cloth, and the hem at the mast is white
    fColor: `N = normalize(vCloth); if (dot(N, cameraPosition - vW) < 0.) N = -N; diffuseColor.rgb = mix(vec3(.62), diffuseColor.rgb, step(.035, vHem)); occ = ambient(skyOpen(vW + vec3(0., 2., 0.))); occS = .35; rough_ = mix(.78, .5, uWet);
      emi = diffuseColor.rgb * uSunCol * .06 * max(-dot(N, uSun), 0.) * (1. - uCover);`, fNormal: 'normal = normalize((viewMatrix * vec4(N, 0.)).xyz);',
  });
}

// All flags of a landmark in one drawing: [design, x, y, height of the upper corner at the mast, length]
export function flags(list, moving) {
  const NS = 26, NT = 7, pos = [], uv = [], idx = [], n = NS + 1; for (let j = 0; j <= NT; j++) for (let i = 0; i <= NS; i++) { pos.push(i / NS, j / NT, 0); uv.push(i / NS, 1 - j / NT); } for (let j = 0; j < NT; j++) for (let i = 0; i < NS; i++) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const all = idx.length; for (const [j, k] of [[0, 2], [2, 4], [4, NT]]) for (let i = 0; i < NS; i += 2) idx.push(j * n + i, k * n + i, j * n + i + 2, j * n + i + 2, k * n + i, k * n + i + 2);      // the same cloth in fewer, larger pieces, for phones
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 2)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -.3, 0), 1.3);
  const m = new THREE.InstancedMesh(g, material(), list.length), M = new THREE.Matrix4(), cell = [], trait = []; let X = 0, Y = 0, most = 0;
  list.forEach(([key, x, y, z, long], i) => { const { ratio, at: [a, b, w, h] } = DESIGNS[key], e = .75; m.setMatrixAt(i, M.makeScale(long, long, long).setPosition(x, z, -y)); cell.push((a + e) / SIZE, 1 - (b + h - e) / SIZE, (a + w - e) / SIZE, 1 - (b + e) / SIZE); trait.push(1 / ratio, (x * 1.7 + y * 2.3) % TAU); X += x / list.length; Y += y / list.length; most = Math.max(most, long); });
  g.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(cell), 4)); g.setAttribute('trait', new THREE.InstancedBufferAttribute(new Float32Array(trait), 2)); m.customDepthMaterial = shade; m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.name = 'flags';
  const reach = 260 * most + 60; moving.push((dt, w) => { const d = Math.hypot(w.x - X, w.y - Y), few = onPhone(); m.visible = d < reach; m.castShadow = !few || d < 25; g.setDrawRange(few ? all : 0, few ? idx.length - all : all); }); return m;
}

// A pole that gets thinner towards its top, with a ball, the line and its cleat, and the flag. h: height of the pole, m
const metal = { c: '#e9eae8', r: .4 }, collar = { c: '#a9afb1', r: .35, m: .5 }, ball = { c: '#c39a4a', r: .28, m: .5 }, cord = { c: '#d8d6cd', r: .9 };
export function raise(s, design, [x, y, z], h, { long = 2.7, r = .035 + h * .0045, style = metal, solid = true } = {}) {
  const top = z + h; s.kit.cyl(r * .55, r, h + .1, 12, style, x, z + h / 2 - .05, -y); s.kit.cyl(r * 2, r * 2.3, .16, 14, collar, x, z + .06, -y); s.kit.cyl(r * .8, r * .8, .07, 10, collar, x, top + .02, -y); s.kit.ball(r * 1.35, ball, x, top + .05 + r * 1.2, -y, 10);
  s.kit.rod([x + r + .03, z + 1.3, -y], [x + r * .6 + .03, top - .06, -y], .006, cord, 3); s.kit.box(.05, .16, .03, collar, x + r + .02, z + 1.3, -y); if (solid) { const o = r + .03; s.solid([[x - o, y - o], [x + o, y - o], [x + o, y + o], [x - o, y + o]], z + 3); } s.flag(design, x, y, top - .12, long); return s;
}
