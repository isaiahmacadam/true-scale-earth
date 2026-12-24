// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The home-screen icon, drawn from a few shapes while the game is built, so that no picture is stored in the project.
import { deflateSync, crc32 } from 'node:zlib';

const bar = (x, y, w) => [[x, 340], [x, y], [x + w, y], [x + w, 340]];
const SHAPES = [                                       // colour and outline on a 512 by 512 square, back to front
  ['#1d4a60', [[0, 0], [512, 0], [512, 512], [0, 512]]], ['#dfe9ea', [[0, 300], [90, 210], [150, 260], [240, 140], [340, 270], [400, 220], [512, 320], [512, 512], [0, 512]]], ['#24333a', [[0, 340], [512, 340], [512, 512], [0, 512]]],
  ...[bar(120, 230, 44), bar(182, 170, 52), bar(252, 120, 44), bar(314, 200, 56), bar(388, 250, 36)].map((p) => ['#7ad465', p]),
];

export const svg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${SHAPES.map(([c, p]) => `<path fill="${c}" d="M${p.join(' ')}z"/>`).join('')}</svg>`;

export function png(size, over = 4) {
  const N = size * over, px = new Uint8Array(N * N); SHAPES.forEach(([, p], k) => {
    for (let y = 0; y < N; y++) { const Y = (y + .5) * 512 / N, xs = []; p.forEach(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length]; if ((ay > Y) !== (by > Y)) xs.push((ax + (Y - ay) / (by - ay) * (bx - ax)) * N / 512); }); xs.sort((a, b) => a - b); for (let i = 0; i < xs.length; i += 2) px.fill(k, y * N + Math.round(xs[i]), y * N + Math.round(xs[i + 1])); }
  });
  const rgb = SHAPES.map(([c]) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))), raw = Buffer.alloc((size * 3 + 1) * size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < over; j++) for (let i = 0; i < over; i++) s += rgb[px[(y * over + j) * N + x * over + i]][c]; raw[y * (size * 3 + 1) + 1 + x * 3 + c] = s / over / over; }
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; }, head = Buffer.alloc(13); head.writeUInt32BE(size); head.writeUInt32BE(size, 4); head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const FILES = { 'icons/icon.svg': svg, 'icons/icon-180.png': () => png(180), 'icons/icon-192.png': () => png(192), 'icons/icon-512.png': () => png(512) };
export default () => ({
  name: 'icons',
  generateBundle() { for (const [fileName, make] of Object.entries(FILES)) this.emitFile({ type: 'asset', fileName, source: make() }); },
  configureServer(s) { s.middlewares.use((q, r, next) => { const f = FILES[q.url.split('?')[0].replace(/^\//, '')]; if (!f) return next(); r.setHeader('content-type', q.url.includes('.svg') ? 'image/svg+xml' : 'image/png'); r.end(f()); }); },
});
