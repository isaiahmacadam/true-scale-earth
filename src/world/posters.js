// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Sheets of paper that people have drawn themselves and taped to a lamp post, and a folding board in front of a café. Everything on
// them is drawn here, once, into one picture. Loaded when there is a reason for them, see antics/fame.js.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { patch } from '../core/shared.js';

const { cos, sin, PI, min } = Math, W = 340, H = 480, HAND = '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Sans MS", "Figtree Variable", cursive', SIZE = [.40, .565];      // points of one sheet in the picture, and metres
const INK = '#20335c', RED = '#c0342b', CRAYON = ['#2f6fb3', '#e0862a', '#3b8f4c', '#c2417a'];

// a line as a hand draws it: never quite where it was meant to go, and always the same
const pen = (g, seed) => { let q = seed; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647 - .5; }; return (pts, shake = 2.2, twice = false) => { for (let k = 0; k < (twice ? 2 : 1); k++) { g.beginPath(); pts.forEach(([x, y], i) => { const X = x + r() * shake, Y = y + r() * shake; if (!i) g.moveTo(X, Y); else { const p = pts[i - 1]; g.quadraticCurveTo((p[0] + x) / 2 + r() * shake * 2, (p[1] + y) / 2 + r() * shake * 2, X, Y); } }); g.stroke(); } }; };
const oval = (x, y, a, b, from = 0, to = 2 * PI, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = from + (to - from) * i / n; return [x + cos(t) * a, y + sin(t) * b]; });

// the gull, from memory: about 200 wide, its feet at 0, 0
function gull(g, line, { ink = INK, bill = '#e8b23a', food = true } = {}) {
  g.strokeStyle = ink; g.lineWidth = 4.5; g.lineCap = g.lineJoin = 'round'; line(oval(0, -72, 62, 36, .3, 6.1), 3, true); line([[-58, -80], [-104, -70], [-98, -56], [-52, -58]], 3); line([[-40, -84], [-10, -58], [34, -66], [56, -78]], 3); line([[-30, -70], [-4, -50], [24, -54]], 3); line([[44, -96], [48, -128]], 2); line([[72, -84], [80, -118]], 2); line(oval(64, -142, 26, 23, 0, 6.2, 11), 2.5, true);
  g.fillStyle = bill; g.beginPath(); g.moveTo(88, -148); g.lineTo(128, -138); g.lineTo(88, -130); g.fill(); line([[88, -148], [128, -138], [88, -130]], 2); g.fillStyle = ink; g.beginPath(); g.arc(72, -147, 4.5, 0, 7); g.fill(); line([[60, -160], [82, -154]], 2);      // it looks as if it had plans
  for (const x of [-10, 16]) { line([[x, -36], [x + 2, 0]], 2); line([[x - 12, 4], [x + 2, 0], [x + 16, 5]], 2); } if (food) { g.strokeStyle = '#d99a2b'; g.lineWidth = 7; line([[112, -152], [142, -120]], 1); line([[126, -156], [132, -116]], 1); }
}
const words = (g, t, px, x, y, wide, col = INK, weight = 700) => { let s = px; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; do g.font = `${weight} ${s}px ${HAND}`; while (g.measureText(t).width > wide && --s > 9); g.fillText(t, x, y); };
const paper = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); const f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(.52, 'rgba(90,70,30,.05)'); f.addColorStop(.54, 'rgba(255,255,255,.10)'); f.addColorStop(1, 'rgba(90,70,30,.12)'); g.fillStyle = f; g.fillRect(0, 0, W, H); }, tape = (g) => { g.fillStyle = 'rgba(214,196,140,.75)'; for (const [x, a] of [[34, -.5], [W - 34, .5]]) { g.save(); g.translate(x, 16); g.rotate(a); g.fillRect(-34, -11, 68, 22); g.restore(); } };

const DRAW = {
  // somebody misses a lunch, and has given it an evening
  seen(g, t, line) { paper(g, '#f4f0e2'); words(g, t.title[0], 46, W / 2, 56, W - 40, RED); words(g, t.title[1], 46, W / 2, 104, W - 40, RED); g.save(); g.translate(W / 2 - 10, 292); g.scale(1.06, 1.06); gull(g, line); g.restore(); t.text.forEach((s, i) => words(g, s, 25, W / 2, 334 + i * 32, W - 36)); g.lineWidth = 2; g.strokeStyle = '#8b8672'; const n = 7, w = W / n; for (let i = 0; i < n; i++) { g.save(); g.beginPath(); g.moveTo(i * w, 408); g.lineTo(i * w, H); g.stroke(); if (i === 1 || i === 4 || i === 5) { g.clearRect(i * w + 1, 412, w - 2, H - 412); } else { g.translate(i * w + w / 2, 445); g.rotate(-PI / 2); words(g, t.tab, 19, 0, 0, 62); } g.restore(); } tape(g); },
  // the same, by somebody who is not amused
  wanted(g, t, line) { paper(g, '#e9d9a8'); g.strokeStyle = '#4b3517'; g.lineWidth = 5; line([[16, 18], [W - 16, 16], [W - 18, H - 18], [18, H - 16], [16, 18]], 3, true); words(g, t.title, 74, W / 2, 74, W - 54, '#4b3517'); g.save(); g.translate(W / 2 - 12, 290); g.scale(1.12, 1.12); gull(g, line, { ink: '#4b3517', food: false }); g.restore(); t.text.forEach((s, i) => words(g, s, i ? 25 : 32, W / 2, 344 + i * 38, W - 50, '#4b3517')); tape(g); },
  // and one from his greatest admirer, aged about six
  fan(g, t, line) { paper(g, '#fbfaf5'); g.save(); g.lineWidth = 9; g.strokeStyle = '#f0c53a'; line(oval(284, 62, 26, 26), 4, true); for (let k = 0; k < 9; k++) line([[284 + cos(k * .7) * 38, 62 + sin(k * .7) * 38], [284 + cos(k * .7) * 58, 62 + sin(k * .7) * 58]], 4); g.strokeStyle = '#5fa8d8'; for (let y = 0; y < 3; y++) line(Array.from({ length: 9 }, (_, i) => [8 + i * 41, 352 + y * 15 + (i % 2 ? 9 : -4)]), 4); g.restore(); g.save(); g.translate(W / 2 - 16, 330); g.scale(1.22, 1.22); gull(g, (p, s, d) => { g.lineWidth = 8; line(p, s * 2, d); }, { ink: '#3a3f4a' }); g.restore();
    [...t.title].reduce((x, c, i) => { g.save(); g.translate(x, 58 + (i % 3) * 7); g.rotate((i % 5 - 2) * .06); words(g, c, 46, 0, 0, 99, CRAYON[i % 4]); g.restore(); return x + (c === ' ' ? 17 : 29); }, 26); words(g, t.text[0], 32, W / 2, 432, W - 40, CRAYON[3]); g.fillStyle = RED; g.beginPath(); g.moveTo(44, 150); g.bezierCurveTo(8, 118, 34, 92, 44, 116); g.bezierCurveTo(54, 92, 82, 118, 44, 150); g.fill(); tape(g); },
  // the board of a café: chalk
  board(g, t, line) { g.fillStyle = '#23292a'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 9; i++) g.fillRect(20 + i * 23, 40 + i * 41 % 300, 180, 26); g.strokeStyle = '#a8743c'; g.lineWidth = 22; g.strokeRect(6, 6, W - 12, H - 12); words(g, t.title, 62, W / 2, 74, W - 60, '#f4f1e6'); g.save(); g.translate(W / 2 - 12, 286); g.scale(.98, .98); gull(g, line, { ink: '#f4f1e6', food: true }); g.restore(); g.strokeStyle = '#e2574a'; g.lineWidth = 11; line(oval(W / 2, 218, 118, 106, 0, 6.3, 20), 3); line([[W / 2 - 84, 144], [W / 2 + 84, 292]], 3); t.text.forEach((s, i) => words(g, s, i ? 25 : 32, W / 2, 364 + i * 38, W - 56, i ? '#f0c56a' : '#f4f1e6')); },
};
export const SHEETS = Object.keys(DRAW);

export function sheets(texts) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), at = {}; texts.slice(0, 6).forEach((t, i) => { const x = i % 3 * W, y = Math.floor(i / 3) * H; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.translate(x, y); DRAW[t.sheet](g, t, pen(g, 77 + i * 31)); g.restore(); at[i] = [(x + 1) / 1024, 1 - (y + H - 1) / 1024, (x + W - 1) / 1024, 1 - (y + 1) / 1024]; });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return { map, at };
}

// All of them in one drawing. list: { i, x, y, z, a, r }, the number of the sheet, its middle, the way it faces and how round the post is
export class Posters {
  constructor(scene, texts) {
    const { map, at } = sheets(texts); this.at = at; this.texts = texts; this.scene = scene; this.material = patch(new THREE.MeshStandardMaterial({ map, roughness: .92, metalness: 0, alphaTest: .4 }), { key: 'posters', shadowAt: 'vW + N * .6', fColor: 'float ao = skyOpen(vW + N * .8); occ = ambient(ao); occS = ao;' }); this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.material); this.mesh.receiveShadow = true; this.mesh.visible = false; scene.add(this.mesh);
  }
  put(list) {
    const p = [], n = [], u = []; const quad = (a, b, c, d, na, nb, [u0, v0, u1, v1]) => { for (const [q, m, s, t] of [[a, na, u0, v0], [b, nb, u1, v0], [c, nb, u1, v1], [a, na, u0, v0], [c, nb, u1, v1], [d, na, u0, v1]]) { p.push(q[0], q[2], -q[1]); n.push(m[0], m[2], -m[1]); u.push(s, t); } };
    for (const e of list) { const t = this.at[e.i], [w, h] = SIZE; if (!t) continue; if (this.texts[e.i].sheet === 'board') this.board(e, t, quad); else {      // it follows the post a little, and its edges stand away
      const N = 6, R = .30, ca = cos(e.a), sa = sin(e.a), pt = (k) => { const q = (k / N - .5) * w / R, o = (cos(q) - 1) * R + e.r + .012, s = sin(min(1.4, Math.max(-1.4, q))) * R; return [[e.x + ca * o - sa * s, e.y + sa * o + ca * s], [cos(e.a + q), sin(e.a + q), 0]]; };
      for (let k = 0; k < N; k++) { const [A, na] = pt(k), [B, nb] = pt(k + 1), z0 = e.z - h / 2, z1 = e.z + h / 2; quad([...A, z0], [...B, z0], [...B, z1], [...A, z1], na, nb, [t[0] + (t[2] - t[0]) * k / N, t[1], t[0] + (t[2] - t[0]) * (k + 1) / N, t[3]]); } } }
    const g = new THREE.BufferGeometry(); for (const [k, v, m] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, m)); g.computeBoundingSphere(); this.mesh.geometry.dispose(); this.mesh.geometry = g; this.mesh.visible = p.length > 0;
  }
  // two leaning panels, the same on both sides, 95 cm high
  board(e, t, quad) { const w = .31, h = .92, lean = .20; for (const s of [0, PI]) { const a = e.a + s, c = cos(a), d = sin(a), P = (o, q, z) => [e.x + c * o - d * q, e.y + d * o + c * q, e.z + z], m = [c * .98, d * .98, .2]; quad(P(lean, -w, 0), P(lean, w, 0), P(.015, w, h), P(.015, -w, h), m, m, t); quad(P(lean - .02, w, 0), P(lean - .02, -w, 0), P(-.005, -w, h), P(-.005, w, h), m.map((v) => -v), m.map((v) => -v), [t[0] + .004, t[1] + .004, t[0] + .008, t[1] + .008]); } }
  remove() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.material.map.dispose(); this.material.dispose(); }
}
