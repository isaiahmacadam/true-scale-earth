// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Parts that the bike and the scooter share: everything the rider's eyes are on. Metres, forward +x, up +y, z to the right.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit } from '../world/kit.js';

export const RUBBER = { c: '#121314', r: .88 }, SHELL = { c: '#1b1d20', r: .46 }, STEEL = { c: '#aeb4b8', r: .28, m: .88 }, DARK = { c: '#2a2d30', r: .38, m: .6 }, CLEAR = { c: '#fff6e0', r: .12, glow: 1.4 }, REAR = { c: '#d01515', r: .25, glow: .9 }, WHITE = { c: '#e9edee', r: .4 }, AMBER = { c: '#e08a1e', r: .25 };

// a box with soft edges
export const pod = (k, w, h, d, r, s, ...at) => k.add(new RoundedBoxGeometry(w, h, d, 2, r), s, ...at);
// an outline for `sweep`: half as wide as w and h, from round (2) to boxy (5)
export const oval = (w, h, p = 2.4, n = 16) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / p; return [Math.sign(c) * Math.abs(c) ** e * w, Math.sign(s) * Math.abs(s) ** e * h]; });

// A skin along a smooth line in the middle plane. size(t) gives half the width, half the height and the shape at each share of the way.
export function sweep(k, line, size, s, seg = 20, z = 0) {
  const c = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0))), rows = []; for (let i = 0; i <= seg; i++) { const t = i / seg, p = c.getPoint(t), d = c.getTangent(t); rows.push(oval(...size(t)).map(([w, h]) => [p.x - d.y * h, p.y + d.x * h, z + w])); } return k.loft(rows, s, { closed: true, caps: true });
}
// a turned part along the line from a to b: [share of the way, radius] pairs
export function turned(k, a, b, list, s, n = 14) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = new THREE.LatheGeometry(list.map(([t, r]) => new THREE.Vector2(Math.max(r, .0001), t * L)), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize())); return k.add(g, s, ...a);
}
// a rubber grip with ridges, a collar on the inside and a cap at the end
export function grip(k, a, b, r = .0175) {
  const list = [[0, .001], [0, r * 1.18], [.05, r * 1.2], [.07, r]]; for (let i = 0; i < 9; i++) { const t = .1 + i * .092; list.push([t, r], [t + .016, r * 1.09], [t + .06, r * 1.09], [t + .076, r]); } list.push([.95, r * 1.16], [.985, r * 1.12], [1, r * .6], [1, 0]); turned(k, a, b, list, RUBBER, 14);
}
// a brake lever in front of the grip: s is the side, `at` moves points into the group that turns with the bars
export function lever(k, at, s, x, y, z) {
  pod(k, .034, .024, .036, .007, SHELL, ...at(x + .008, y - .006, s * z)); k.tube([at(x + .02, y - .006, s * (z + .005)), at(x + .026, y - .01, s * (z + .045)), at(x - .02, y - .018, s * (z + .1)), at(x - .085, y - .022, s * (z + .145))], .0052, STEEL, 12, 7).ball(.0085, STEEL, ...at(x - .085, y - .022, s * (z + .145)), 8);
}
// the kickstand, on the left, the side that a parked ride leans to: only there while it stands, folded away it can't be seen
export const stand = (x, y, z, foot) => { const k = new Kit(); turned(k, [x, y, z + .012], [x, y, z - .02], [[0, .012], [.1, .017], [.9, .017], [1, .012]], DARK, 12); return k.tube([[x, y, z - .01], [x + foot[0] * .25, y - y * .2, z - .012], [x + foot[0], .034, foot[1]]], .0085, STEEL, 8, 8).rod([x + foot[0], .036, foot[1]], [x + foot[0] + .006, .01 - foot[1] * .1, foot[1] - .008], .012, RUBBER, 8).build(); };
// a bell with a dome, a rim and a small thumb lever
export const bell = (k, x, y, z) => turned(k, [x, y, z], [x - .012, y + .026, z], [[-.5, .012], [0, .024], [.1, .0265], [.2, .0255], [.55, .021], [.85, .011], [1, 0]], { c: '#c9ced2', r: .16, m: .95 }, 20).box(.012, .006, .026, SHELL, x - .02, y - .004, z + .016);

// The console between the grips: the live display in a soft housing, a lit bar for the battery, and two buttons.
export class Screen {
  constructor() {
    const c = this.c = document.createElement('canvas'); c.width = 320; c.height = 224; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.shown = -1;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(.1, .07), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })); this.mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.cos(TILT), Math.sin(TILT), 0), new THREE.Vector3(-Math.sin(TILT), Math.cos(TILT), 0)));
  }
  show(kmh, limit, night) {
    const v = Math.round(kmh), key = v * 1000 + limit + (night ? .5 : 0); if (key === this.shown) return; this.shown = key; const g = this.c.getContext('2d'), ink = night ? '#dff5e6' : '#11181a', soft = night ? '#7fa390' : '#5b6a68', fast = limit > 30;
    g.fillStyle = night ? '#090d0c' : '#ccd8d3'; g.fillRect(0, 0, 320, 224); g.lineCap = 'round'; g.lineWidth = 11;
    // how much of the speed mode is used, as a bow over the number
    const from = Math.PI * 1.12, all = Math.PI * .76, bow = (share, c) => { g.strokeStyle = c; g.beginPath(); g.arc(160, 232, 206, from, from + all * share); g.stroke(); }; bow(1, night ? '#1d2a25' : '#aebdb6'); if (v > 0) bow(Math.min(1, v / Math.max(limit, 1)), fast ? '#e8862e' : '#2f9e54');
    g.fillStyle = ink; g.textAlign = 'center'; g.font = '600 138px "Barlow Condensed", sans-serif'; g.fillText(v, 160, 162); g.font = '600 29px "Barlow Condensed", sans-serif'; g.fillStyle = soft; g.fillText('km/h', 160, 200); g.textAlign = 'right'; g.fillText(`max ${limit}`, 304, 200);
    g.fillStyle = soft; g.fillRect(16, 180, 40, 20); g.fillRect(57, 186, 4, 8); g.fillStyle = night ? '#090d0c' : '#ccd8d3'; g.fillRect(46, 183, 7, 14); this.tex.needsUpdate = true;
  }
}
const TILT = .55;
// the housing for it; the display lies in the middle of its face
export function console_(k, at, x, y, wide = .15) {
  const on = (u, v, w) => at(x + Math.cos(TILT) * u - Math.sin(TILT) * v, y + Math.sin(TILT) * u + Math.cos(TILT) * v, w), turn = [0, 0, TILT];
  pod(k, .108, .03, wide, .012, SHELL, ...on(0, -.029, 0), ...turn); pod(k, .084, .02, .114, .0045, { c: '#060708', r: .14 }, ...on(0, -.0106, 0), ...turn);
  const w = wide / 2 - .011; if (wide > .14) { for (const u of [.02, -.012]) pod(k, .018, .006, .012, .0028, { c: '#34383b', r: .6 }, ...on(u, -.012, w), ...turn); for (let i = 0; i < 4; i++) k.box(.009, .003, .004, { c: '#5fd06e', r: .3, glow: 1 }, ...on(-.024 + i * .015, -.0135, -w), ...turn); }
  return on;
}
