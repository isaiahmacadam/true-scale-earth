// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The region around the detailed city: mountains, the North Shore, and simple blocks for distant buildings.
import * as THREE from 'three';
import { FOG, U, patch } from '../core/shared.js';
import { away, pixel } from './small.js';

// Street lights across the water. Seen from the city the far shore lies nearly flat, and lights painted on the ground would run
// together into a brown smear. Real lamps stay points however far away they are, so each one here is a point: never smaller
// than a pixel or so but fainter instead, and always equally bright, so that nothing flickers while you move.
const LIGHTS = 9000;
export function lampsFar(d, height, inside, count = LIGHTS) {
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, N = d.h.length, at = new Float32Array(count * 3), kind = new Uint8Array(count * 4); let n = 0;
  for (let tries = 0; n < count && tries < count * 4; tries++) {
    const i = Math.floor(rnd() * N), along = rnd() < .5, main = rnd() < .35, [a, b] = main ? [95 * 6, 62 * 8] : [95, 62];      // lamps stand along the streets that far land is painted with, and closer together on the main ones
    let x = d.xy[i * 2] + (rnd() - .5) * 60, y = d.xy[i * 2 + 1] + (rnd() - .5) * 60; if (along) { x = Math.round(x / a) * a; y = Math.round(y / 34) * 34; } else { y = Math.round(y / b) * b; x = Math.round(x / 34) * 34; }
    const z = height(x, y); if (inside(x, y, -30) || !(z > 1.5)) continue; const c = rnd();
    at.set([x, z + 8, -y], n * 3); kind.set(c < .5 ? [255, 190, 118] : c < .82 ? [255, 150, 66] : c < .97 ? [226, 234, 255] : c < .985 ? [255, 60, 40] : [90, 255, 170], n * 4); kind[n * 4 + 3] = Math.round((main ? 150 : 70) + rnd() * 100); n++;
  }
  return { at: at.subarray(0, n * 3), kind: kind.subarray(0, n * 4), n };
}
export const lampMat = () => new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  vertexShader: `attribute vec4 lamp; ${FOG} uniform float uHaze, uNight; varying vec3 vC; void main(){ vec4 p = viewMatrix * vec4(position, 1.); float far = max(-p.z, 1.); gl_Position = projectionMatrix * p;
    // seen at a flat angle most lamps hide behind houses and trees, each at its own angle; otherwise they run together into one white line
    float own = fract(position.x * .0137 + position.z * .0171), share = mix(.22, 1.1, smoothstep(.01, .22, (cameraPosition.y - position.y) / far)), seen = smoothstep(own - .08, own + .08, share);
    float px = 900. * projectionMatrix[1][1] * 5.5 * (.5 + lamp.a) / far, size = clamp(px, 2.2, 9.); vC = pow(lamp.rgb, vec3(2.2)) * lamp.a * uNight * seen * mix(.3, 1., min(share, 1.)) * exp(-far * uHaze * 1.3 - fogOn(cameraPosition, position)) * mix(.12, 1., clamp(px / 2.2, 0., 1.)); gl_PointSize = size; }`,
  fragmentShader: 'varying vec3 vC; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q); if (d > 1.) discard; gl_FragColor = vec4(vC * (1. - d) * (1.6 - d * .6), 1.); \n#include <colorspace_fragment>\n }' });

// How built-up a corner is, 0 to 1, stands in memory as the length of its direction, from half to full: 127 is full in a byte
export const reach = (town) => 63.5 + 63.5 * town;

// The corners of islands where the map has no building at all: from above they are forest, not suburb. z: heights, near: buildings
// at each corner, n: corners in a row
export function wild(z, near, n) {
  const seen = new Uint8Array(n * n), all = [], q = new Int32Array(n * n); for (let k = 0; k < n * n; k++) if (z[k] < 1) seen[k] = 1;
  for (let s = 0; s < n * n; s++) {
    if (seen[s]) continue; let end = 1, homes = 0; q[0] = s; seen[s] = 1;
    for (let a = 0; a < end; a++) { const k = q[a], i = k % n; homes += near[k]; if (i && !seen[k - 1]) seen[q[end++] = k - 1] = 1; if (i < n - 1 && !seen[k + 1]) seen[q[end++] = k + 1] = 1; if (k >= n && !seen[k - n]) seen[q[end++] = k - n] = 1; if (k < n * (n - 1) && !seen[k + n]) seen[q[end++] = k + n] = 1; }
    if (!homes) for (let a = 0; a < end; a++) all.push(q[a]);
  }
  return all;
}

// What goes on being called stands out here: a function made inside farScene would keep all its working lists for good, 8 MB of them
const atNight = (land, lamps) => { land.onBeforeRender = () => { lamps.visible = U.uNight.value > .02; }; };      // only after dark
const largest = (m, look) => { m.userData.look = look; m.onBeforeRender = (r, s, camera, g) => {
  const { look, mid } = m.userData, least = 1.5 * pixel(r, camera) * Math.max(1, away(m, camera)) / mid; let a = 0, z = m.userData.most ?? look.length; while (a < z) { const k = (a + z) >> 1; if (look[k] >= least) a = k + 1; else z = k; } g.instanceCount = a;
}; };
// Squares that share a drawing order show all their houses, so that none of them jumps up at once with others: houses of several squares can't be cut off at one size. And they are only drawn while one of
// the squares is in view, not whenever the wider space around all of them is
const cone = new THREE.Frustum(), clip = new THREE.Matrix4();
const shared = (m) => { m.onBeforeRender = (r, s, camera, g) => {
  cone.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); g.instanceCount = m.userData.squares.some((q) => cone.intersectsSphere(q)) ? m.userData.most ?? m.userData.ranks.length : 0;
}; };
const SQUARE = 3000, BELOW = 3;      // m, side of a group and how far the walls extend below the base
// How far the houses of a group reach, all together and in each of its squares, and how far they are from the middle of the city. Asked of the houses themselves, so it is right again after some of them were cut away
export function fit(m, middle) {
  const g = m.geometry, { fa, fs } = g.attributes, squares = new Map(), v = new THREE.Vector3(), all = g.boundingBox = new THREE.Box3();
  for (let i = 0; i < fa.count; i++) { const x = fa.getX(i), y = fa.getY(i) / 10, z = fa.getZ(i), r = Math.hypot(fs.getX(i), fs.getZ(i)) / 2, k = Math.floor(x / SQUARE) * 1000 + Math.floor(-z / SQUARE); if (!squares.has(k)) squares.set(k, new THREE.Box3()); squares.get(k).expandByPoint(v.set(x - r, y - BELOW, z - r)).expandByPoint(v.set(x + r, y + fs.getY(i), z + r)); }
  for (const b of squares.values()) all.union(b); g.boundingSphere = all.getBoundingSphere(new THREE.Sphere()); m.userData.squares = [...squares.values()].map((b) => b.getBoundingSphere(new THREE.Sphere())); m.userData.mid = Math.max(1500, all.getCenter(v).distanceTo(middle));
}
// draws only the n buildings that stand out most
const mostOf = (blocks) => (n) => { blocks.userData.most = n; for (const m of blocks.children) { const r = m.userData.ranks, k = r.findIndex((q) => q >= n); m.userData.most = k < 0 ? r.length : k; m.visible = k !== 0; } };

// The far suburbs come in squares of 3 km, a drawing order each. Many of those hold a handful of houses: such squares go together with others close by, while they hold few enough and are at
// most three squares wide together. All others stay as they are: how many houses a square shows depends on how near it is, and a joined one always shows all.
// areas: a list for each square 'i,j'. Gives back which squares go together
const FEW = 800, WIDE = 2;
export function together(areas) {
  const all = [...areas].map(([k, l]) => ({ keys: [k], n: l.length })), apart = (a, b) => Math.max(...a.keys.flatMap((p) => b.keys.map((q) => { const [i, j] = p.split(','), [u, v] = q.split(','); return Math.max(Math.abs(i - u), Math.abs(j - v)); })));
  for (;;) {
    all.sort((a, b) => a.n - b.n || (a.keys[0] < b.keys[0] ? -1 : 1)); let found = null; for (const a of all) { for (const b of all) { if (b === a || a.n + b.n > FEW) continue; const d = apart(a, b); if (d <= WIDE && !(found?.d <= d)) found = { a, b, d }; } if (found) break; }
    if (!found) return all.map((q) => q.keys); const { a, b } = found; a.keys.push(...b.keys); a.n += b.n; all.splice(all.indexOf(b), 1);
  }
}

export function farScene(d, man, ground) {
  const { n, step, half } = d.meta, [x0, y0, x1, y1] = man.extent, pos = new Float32Array(n * n * 3), z = new Float32Array(n * n), idx = [];
  for (let j = 0, k = 0; j < n; j++) for (let i = 0, a = 0; i < n; i++, k++) { a = (a + d.z[k]) & 65535; z[k] = a / 10 - 300; }
  const inside = (x, y, m) => x > x0 + m && x < x1 - m && y > y0 + m && y < y1 - m;
  // The far land begins at the edge of the city: its first corners inside are moved back onto the edge. There it lies as low as the
  // lowest ground of the city near by, so that no gap opens below it.
  const edge = (v, lo, hi) => v >= lo && v - lo < step ? lo : v <= hi && hi - v < step ? hi : v, high = (x, y) => { const a = Math.min(n - 1.001, (x + half) / step), b = Math.min(n - 1.001, (y + half) / step), i = a | 0, j = b | 0, k = j * n + i; return (z[k] * (1 - a + i) + z[k + 1] * (a - i)) * (1 - b + j) + (z[k + n] * (1 - a + i) + z[k + n + 1] * (a - i)) * (b - j); };
  const within = (v, lo, hi) => Math.min(hi - 1, Math.max(lo + 1, v)), rim = (x, y) => {
    let h = high(x, y); if (!ground || h < 1) return h;
    for (let q = -step; q <= step; q += 20) for (const [u, v] of [[x, y + q], [x + q, y]]) if (inside(u, v, -1) && !inside(u, v, 1)) h = Math.min(h, Math.max(1, ground(within(u, x0, x1), within(v, y0, y1))));
    return h;
  };
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { let x = -half + i * step, y = -half + j * step, h = z[k]; if (inside(x, y, -1)) { x = edge(x, x0, x1); y = edge(y, y0, y1); h = inside(x, y, 0) ? -30 : rim(x, y); } pos[k * 3] = x; pos[k * 3 + 1] = h < 1 ? h > -30 && inside(x, y, -1200) ? -2.5 : Math.min(h, -14) : Math.max(1, h - (inside(x, y, -1) ? 1.5 : inside(x, y, -400) ? 3 : .6)); pos[k * 3 + 2] = -y; }
  // coarser squares further out; each block of 4 x 4 cells picks one size
  const stride = (i, j) => { const r2 = ((i - n / 2) ** 2 + (j - n / 2) ** 2) * step ** 2; return r2 < 11000 ** 2 ? 1 : r2 < 22000 ** 2 ? 2 : 4; };
  for (let j = 0; j < n - 1; j += 4) for (let i = 0; i < n - 1; i += 4) {
    const s = stride(i, j);
    for (let b = j; b < j + 4; b += s) for (let a = i; a < i + 4; a += s) { const k = b * n + a, q = s * n; if (Math.max(z[k], z[k + s], z[k + q], z[k + q + s]) < 1) continue; const x = -half + a * step, y = -half + b * step; if (inside(x, y, -1) && inside(x + step, y + step, -1)) continue; idx.push(k, k + s, k + q + s, k, k + q + s, k + q); }
  }
  // how built-up each corner is, counted from the mapped buildings and softened; beyond the mapped buildings the height decides
  const near = new Float32Array(n * n), town = new Float32Array(n * n).fill(.85), B = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < d.h.length; i++) { const X = d.xy[i * 2], Y = d.xy[i * 2 + 1], p = Math.round((X + half) / step), q = Math.round((Y + half) / step); near[q * n + p] += Math.min(d.size[i * 2] * d.size[i * 2 + 1], 3000); B[0] = Math.min(B[0], X); B[1] = Math.min(B[1], Y); B[2] = Math.max(B[2], X); B[3] = Math.max(B[3], Y); }
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const x = -half + i * step, y = -half + j * step; if (x < B[0] || x > B[2] || y < B[1] || y > B[3]) continue; let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += near[(j + b) * n + i + a] * (a || b ? .09 : .28); town[j * n + i] = Math.min(1, s / 1600); }
  for (const k of wild(z, near, n)) town[k] = 0;
  const full = new THREE.BufferGeometry(); full.setAttribute('position', new THREE.BufferAttribute(pos, 3)); full.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); full.computeVertexNormals();
  // only the corners that a triangle uses, with direction and town in one byte a number
  const at = new Map(); for (const k of idx) if (!at.has(k)) at.set(k, at.size); const m = at.size, P = new Float32Array(m * 3), N3 = full.attributes.normal.array, D = new Int8Array(m * 4); for (const [k, i] of at) { for (let e = 0; e < 3; e++) { P[i * 3 + e] = pos[k * 3 + e]; D[i * 4 + e] = Math.round(N3[k * 3 + e] * reach(town[k])); } }
  const g = new THREE.BufferGeometry(), num = m > 65535 ? Uint32Array : Uint16Array; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D, 4, true)); g.setIndex(new THREE.BufferAttribute(num.from(idx, (k) => at.get(k)), 1)); g.computeBoundingSphere();
  const mat = patch(new THREE.MeshStandardMaterial({ roughness: 1 }), {
    key: 'far', noCityShadow: true, vPars: 'varying float vTown;', vMain: 'vTown = length(normal) * 2. - 1.; objectNormal = normalize(objectNormal);', fPars: 'varying float vTown;', fColor: `
      float h = vW.y, sl = 1. - N.y; vec2 p = vW.xz; float dot_ = length(vW - cameraPosition) * .0011, calm = smoothstep(5., 14., dot_), n1 = fbm(p * .0011), n2 = fbm(p * .009), n3 = mix(fbm(p * .05), .5, calm);      // dot_: metres to a dot of the screen. calm: a garden is smaller than that, so what is left are leafy and denser blocks, and the main streets
      vec3 forest = mix(vec3(.030, .052, .030), vec3(.058, .082, .040), n2) * mix(.65, 1.25, n3); 
      // gardens and street trees between pale roofs, in blocks along the streets
      vec2 blk = p / vec2(95., 62.); float lane = max(smoothstep(.43, .49, abs(fract(blk.x) - .5)), smoothstep(.41, .485, abs(fract(blk.y) - .5))) * exp(-length(vW - cameraPosition) * .00022); vec2 lot = floor(p / vec2(13., 17.));
      vec3 town = mix(vec3(.055, .078, .038), vec3(.135, .13, .12), smoothstep(.30, .85, mix(h21(lot), (n2 - .5) * 2.6 + (n1 - .5) * 1.2 + .5, calm) * .55 + n3 * .5)); town = mix(town, vec3(.10, .10, .102), lane * .7);
      if (calm > 0.) { float wide = max(dot_, 13.); vec2 main_ = abs(fract(p / vec2(570., 496.)) - .5), rim_ = wide / vec2(570., 496.); main_ = smoothstep(.5 - rim_ * 1.5, .5 - rim_ * .4, main_); town = mix(town, vec3(.135, .135, .132), max(main_.x, main_.y) * calm * 9. / wide); }      // where the lamps of lampsFar() stand closer together
      vec3 rock = mix(vec3(.16, .155, .15), vec3(.27, .265, .26), n3); float urban = smoothstep(300., 160., h + n1 * 120.) * smoothstep(.16, .05, sl) * smoothstep(.12, .55, vTown + (n2 - .5) * .25);
      vec3 c = mix(forest, town, urban); c = mix(c, rock, smoothstep(1150., 1500., h + n2 * 500. - 250.) * smoothstep(.08, .3, sl + n3 * .1)); c = mix(c, vec3(.82, .85, .90), smoothstep(1250., 1480., h + (n2 - .5) * 420. - sl * 700.));
      diffuseColor.rgb = c * mix(1., .75, uWet); emi = urban * uNight * vec3(.020, .0125, .0062) * (.12 + 1.5 * lane) * mix(.4, 1.3, n2); rough_ = 1.; occ = 1.;`,
  });
  const land = new THREE.Mesh(g, mat); land.frustumCulled = false;
  const height = (x, y) => { const a = (x + half) / step, b = (y + half) / step, i = Math.floor(a), j = Math.floor(b); if (i < 0 || j < 0 || i > n - 2 || j > n - 2) return -1; const u = a - i, v = b - j, k = j * n + i; return (z[k] * (1 - u) + z[k + 1] * u) * (1 - v) + (z[k + n] * (1 - u) + z[k + n + 1] * u) * v; };
  const L = lampsFar(d, height, inside), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(L.at, 3)); lg.setAttribute('lamp', new THREE.BufferAttribute(L.kind, 4, true));
  const lamps = new THREE.Points(lg, lampMat()); lamps.frustumCulled = false; lamps.visible = false; land.add(lamps); atNight(land, lamps);

  // distant buildings: one instanced box each, in squares, so that the ones behind you are skipped. In the order of how large they look from the middle of the city, the measure that
  // largest() cuts them off by: in any other order its search ends somewhere, and whole groups of houses come or go at one step
  const N = d.h.length, [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2], size = (i) => Math.sqrt(d.h[i] * Math.sqrt(d.size[i * 2] * d.size[i * 2 + 1])) / Math.hypot(d.xy[i * 2] - mx, d.xy[i * 2 + 1] - my), order = Array.from({ length: N }, (_, i) => i).sort((a, c) => size(c) - size(a)), bx = new THREE.BoxGeometry(1, 1, 1); bx.translate(0, .5, 0); bx.setIndex(new THREE.BufferAttribute(new Uint16Array([...bx.index.array].filter((_, i) => i < 18 || i >= 24)), 1));
  const shown = (x, y) => { const a = (x + half) / step, b = (y + half) / step, i = a | 0, j = b | 0, k = j * n + i, h = (q) => pos[q * 3 + 1] < -20 ? 9 : pos[q * 3 + 1]; return (h(k) * (1 - a + i) + h(k + 1) * (a - i)) * (1 - b + j) + (h(k + n) * (1 - a + i) + h(k + n + 1) * (a - i)) * (b - j); };
  // A house stands on one triangle. Follow the same diagonal as idx, using the
  // actual corners, since those on the rim have moved to the edge of the city.
  function surface(x, y) {
    if (inside(x, y, 0)) return ground?.(x, y) ?? shown(x, y);
    const i = (x + half) / step, j = (y + half) / step, s = stride(i & ~3, j & ~3);
    let a = (Math.floor(j / s) * n + Math.floor(i / s)) * s * 3;
    for (let k = 0; k < 2; k++) {      // a moved corner can put the point in the next cell
      const b = a + (n + 1) * s * 3, dx = x - pos[a], dy = y + pos[a + 2], u = pos[b] - pos[a], v = pos[a + 2] - pos[b + 2];
      const side = u * dy - v * dx, c = a + (side > 0 ? n : 1) * s * 3;
      const p = pos[c] - pos[a], q = pos[a + 2] - pos[c + 2], area = u * q - v * p;
      if (!area) break;
      const along = (dx * q - dy * p) / area, across = side / area;
      if (along < 0) a -= b - c;
      else if (along + across > 1) a = c;
      else return pos[a + 1] + along * (pos[b + 1] - pos[a + 1]) + across * (pos[c + 1] - pos[a + 1]);
    }
    return shown(x, y);
  }
  // far.bin gives the base in whole metres. In the decimetres used by fa,
  // find the range where all four walls reach the slope and the roof clears it.
  const extensions = new Map();      // metres by rank, which survives the cut for the detailed shore
  function footingDm(i, x, y, rank) {
    const angle = d.a[i] * Math.PI / 255, c = Math.cos(angle), s = Math.sin(angle), w = d.size[i * 2] / 2, l = d.size[i * 2 + 1] / 2;
    const floor = Math.max(man.seaLevel ?? 0, surface(x, y));
    const local = ground && inside(x, y, 0);
    let low = floor, high = floor, support = floor;
    for (let u = -1; u <= 1; u += 2) for (let v = -1; v <= 1; v += 2) {
      const px = x + u * w * c + v * l * s, py = y + u * w * s - v * l * c;
      const h = Math.max(man.seaLevel ?? 0, surface(px, py));
      // The city supports its own houses up to the edge. A corner sticking
      // out past it must not stretch a foundation down to the coarse land.
      if (local) support = Math.min(support, inside(px, py, 0) ? h : ground(within(px, x0, x1), within(py, y0, y1)));
      low = Math.min(low, h); high = Math.max(high, h);
    }
    const base = d.g[i] * 10, centre = Math.round(floor * 10);
    const least = Math.floor((high - d.h[i]) * 10) + 1, most = Math.floor((low + BELOW) * 10);
    if (least > most) {
      // Keep the roof at the centre height on a tall step. Stretch only the
      // downhill end of the walls, in whole metres as stored in fs.
      const limit = local ? Math.floor((Math.max(man.seaLevel ?? 0, support) + BELOW) * 10) : most;
      if (centre > limit) extensions.set(rank, Math.ceil((centre - limit) / 10));
      return centre;
    }
    if (base >= centre && base >= least && base <= most) return base;
    return Math.min(most, Math.max(least, centre));
  }
  const areas = new Map(); order.forEach((i, rank) => { if (inside(d.xy[i * 2], d.xy[i * 2 + 1], -700) && shown(d.xy[i * 2], d.xy[i * 2 + 1]) < .5) return;      // the far land is too coarse for every bay: close by, no house stands in the sea
    const k = `${Math.floor(d.xy[i * 2] / SQUARE)},${Math.floor(d.xy[i * 2 + 1] / SQUARE)}`; if (!areas.has(k)) areas.set(k, []); areas.get(k).push([i, rank]); });
  const bm = patch(new THREE.MeshStandardMaterial({ roughness: .8 }), {
    key: 'farb', noCityShadow: true, vPars: 'attribute vec4 fa, fs; uniform float uNight, uWet; varying vec4 vB; varying vec3 vL;',
    // Outside the street light map every wall gets the full night sky. Match
    // the unlit houses at the edge of town, with darker roofs and wet paint.
    vMain: `float unlit_ = normal.y > .5 ? mix(.08, .05, uWet) : mix(.30, .25, uWet);
      vB = vec4(fs.x, mix(1., unlit_, uNight), fs.z, fs.w * (1. / 997.));
      float height_ = floor(fa.w / 256.) + 128., angle_ = mod(fa.w, 256.) * PI / 255.;
      float ca_ = cos(angle_), sa_ = sin(angle_); vec3 q_ = position * vec3(fs.x, fs.y + ${BELOW}., fs.z); q_.y -= ${BELOW}.; vL = q_; vL.y -= fs.y - height_; transformed = vec3(ca_ * q_.x + sa_ * q_.z, q_.y, -sa_ * q_.x + ca_ * q_.z) + fa.xyz * vec3(1., .1, 1.); objectNormal = vec3(ca_ * normal.x + sa_ * normal.z, normal.y, -sa_ * normal.x + ca_ * normal.z);`,
    fPars: 'varying vec4 vB; varying vec3 vL;', fColor: `
      vec3 w = mix(mix(vec3(.46, .44, .40), vec3(.62, .62, .60), h11(vB.w * 31.)), mix(vec3(.30, .20, .16), vec3(.28, .34, .37), step(.5, h11(vB.w * 7.))), step(.62, h11(vB.w * 13.))); vec3 roof = vec3(.22, .215, .21) * mix(.6, 1.4, h11(vB.w * 91.)); float top = step(.5, N.y);
      float u = abs(N.y) > .5 ? 0. : (abs(vL.x) > vB.x * .499 ? vL.z : vL.x); vec2 cl = vec2(u / 3.2, vL.y / 3.1); vec2 fw = fwidth(cl); float wn = (1. - top) * smoothstep(.0, .12, .32 - abs(fract(cl.x) - .5)) * smoothstep(.0, .12, .3 - abs(fract(cl.y) - .5)); wn = mix(wn, .34 * (1. - top), smoothstep(.3, .9, max(fw.x, fw.y)));
      float wall_ = step(0., vL.y); wn *= wall_; w = mix(vec3(.16, .15, .14), w, wall_);
      diffuseColor.rgb = mix(mix(w, roof, top) * vB.y, vec3(.06, .07, .08), wn * .85); rough_ = mix(.85, .25, wn); float on = mix(step(.6, h21(floor(cl) + vB.w * 77.)), .4, smoothstep(.3, .9, max(fw.x, fw.y))); emi = wn * on * uNight * mix(vec3(1., .66, .36), vec3(1., .86, .66), h11(vB.w * 57.)) * mix(.12, .62, pow(h11(vB.w * 173.), 2.)); occ = .85;`,
  });
  // `fa`: place in m, ground in dm. In the last signed short, the low byte is the
  // direction and the high byte the mapped height offset by 128. Only the height
  // in `fs` includes the extra wall, so the foundation has neither windows nor lights.
  const blocks = new THREE.Group(), middle = blocks.userData.middle = new THREE.Vector3(mx, 0, -my);
  blocks.userData.extensions = extensions;
  for (const keys of together(areas)) {
    const parts = keys.map((k) => areas.get(k)), list = parts.flat().sort((a, b) => a[1] - b[1]);
    let A = new Int16Array(list.length * 4);
    const b = new THREE.InstancedBufferGeometry(), S = new Uint16Array(list.length * 4); b.index = bx.index; for (const k of ['position', 'normal']) b.setAttribute(k, bx.attributes[k]);
    list.forEach(([i, rank], k) => {
      const x = d.xy[i * 2], y = d.xy[i * 2 + 1], dm = footingDm(i, x, y, rank), down = extensions.get(rank) || 0;
      if (dm > 32767 && A instanceof Int16Array) A = new Float32Array(A);      // towns high in the mountains
      A.set([x, dm - down * 10, -y, d.a[i] + (d.h[i] - 128) * 256], k * 4);
      S.set([d.size[i * 2], d.h[i] + down, d.size[i * 2 + 1], i * 7919 % 997], k * 4);
    });
    b.setAttribute('fa', new THREE.InstancedBufferAttribute(A, 4)); b.setAttribute('fs', new THREE.InstancedBufferAttribute(S, 4)); b.instanceCount = list.length; const m = new THREE.Mesh(b, bm); m.userData.ranks = Int32Array.from(list, ([, rank]) => rank); fit(m, middle); blocks.add(m);
    if (parts.length > 1) { shared(m); continue; }
    // the rows come largest first, seen from the middle of the city: from where you are, those below a pixel and a half are left out
    largest(m, Float64Array.from(list, ([i]) => size(i)));
  }
  return { land, blocks, most: mostOf(blocks) };
}
