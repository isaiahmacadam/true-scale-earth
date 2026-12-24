// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The steam clock at Water and Cambie: a street clock of our own design at the real clock's place and height. The case, its
// ornament, windows and hands are drawn for this project and do not copy the real one, whose maker died in 2024. An exact
// version could replace this file if the City and the maker's family agree. The tune is the Westminster Quarters (1793).
import * as THREE from 'three';
import { later } from '../../../src/world/later.js';
import { U } from '../../../src/core/shared.js';

const AT = [882, -22.8], TURN = -.252;                    // on the northwest corner, square to Water Street
const iron = { c: '#241d19', r: .42, m: .35 }, edge = { c: '#33291f', r: .4, m: .4 }, gold = { c: '#c79a4b', r: .28, m: .75 }, brass = { c: '#b58a4a', r: .3, m: .8 }, steel = { c: '#b9bcbd', r: .25, m: .85 };
const dial = { c: '#f1e8d0', r: .5, glow: .26 }, field = { c: '#c9a550', r: .5, m: .2, glow: .1 }, ink = { c: '#17130f', r: .5 };
const HOURS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const E = { B3: 246.94, E4: 329.63, F4: 369.99, G4: 415.3 };   // E major; F and G are sharp
const LINE = { 1: 'G4 F4 E4 B3', 2: 'E4 G4 F4 B3', 3: 'E4 F4 G4 E4', 4: 'G4 E4 F4 B3', 5: 'B3 F4 G4 E4' }, QUARTER = [[2, 3, 4, 5], [1], [2, 3], [4, 5, 1]];

export const at = { x: AT[0], y: AT[1], radius: 12 };

export function build(s) {
  const z = s.height(AT), place = (o) => { o.position.set(AT[0], z, -AT[1]); o.rotation.y = TURN; return o; }, sides = [0, 1, 2, 3].map((i) => i * Math.PI / 2);
  // a square block with sloping sides, from half width a at height y0 to half width b at y1
  const block = (k, a, b, y0, y1, st) => k.cyl(a * Math.SQRT2, b * Math.SQRT2, y1 - y0, 4, st, 0, (y0 + y1) / 2, 0, 0, Math.PI / 4), flat = (g) => { const n = g.toNonIndexed(); n.computeVertexNormals(); return n; };
  const slab = (k, a, b, y0, y1, st) => k.add(flat(new THREE.CylinderGeometry(b * Math.SQRT2, a * Math.SQRT2, y1 - y0, 4)), st, 0, (y0 + y1) / 2, 0, 0, Math.PI / 4);
  // a point on side i: u to the right, v up, d outwards
  const on = (i, u, v, d) => [u * Math.cos(sides[i]) + d * Math.sin(sides[i]), v, -u * Math.sin(sides[i]) + d * Math.cos(sides[i])];

  const body = (site) => place(site.part((k) => {
    // base in three steps, with a louvred vent and a plain panel
    slab(k, .60, .60, -.3, .10, iron); slab(k, .56, .55, .10, .62, iron); slab(k, .60, .56, .62, .69, edge); slab(k, .50, .49, .69, 1.10, iron); slab(k, .54, .42, 1.10, 1.24, edge);
    for (let i = 0; i < 4; i++) {
      for (const [w, y0, y1, d] of [[.40, .18, .54, .565], [.36, .76, 1.03, .50]]) { k.box(w * 2 + .05, .025, .02, gold, ...on(i, 0, y0, d), 0, sides[i]); k.box(w * 2 + .05, .025, .02, gold, ...on(i, 0, y1, d), 0, sides[i]); for (const u of [-w, w]) k.box(.025, y1 - y0, .02, gold, ...on(i, u, (y0 + y1) / 2, d), 0, sides[i]); }
      if (i % 2) for (let n = 0; n < 6; n++) k.box(.70, .035, .03, ink, ...on(i, 0, .23 + n * .053, .562), 0, sides[i]);
    }
    // shaft: four walls, each with a tall round-headed window, and a stack of turned brass at every corner
    const wall = new THREE.Shape([[-.39, 1.24], [.39, 1.24], [.39, 3.06], [-.39, 3.06]].map(([x, y]) => new THREE.Vector2(x, y))), hole = new THREE.Path(); hole.moveTo(-.23, 1.42); hole.lineTo(.23, 1.42); hole.lineTo(.23, 2.68); hole.absarc(0, 2.68, .23, 0, Math.PI, false); hole.lineTo(-.23, 1.42); wall.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(wall, { depth: .05, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, .345);
    for (let i = 0; i < 4; i++) {
      k.add(g, iron, 0, 0, 0, 0, sides[i]); const rim = (u) => on(i, u[0], u[1], .40), pts = [[-.25, 1.40], [-.25, 2.68]], arc = Array.from({ length: 13 }, (_, n) => [Math.cos(Math.PI - n / 12 * Math.PI) * .25, 2.68 + Math.sin(n / 12 * Math.PI) * .25]);
      const line = [...pts, ...arc.slice(1), [.25, 1.40], [-.25, 1.40]]; for (let n = 0; n < line.length - 1; n++) k.rod(rim(line[n]), rim(line[n + 1]), .011, gold, 5);
      k.torus(.045, .012, gold, ...on(i, 0, 2.995, .40), 0, sides[i], Math.PI * 2, 14); const [cx, , cz] = on(i, .395, 0, .395);
      k.cyl(.028, .028, 1.78, 8, iron, cx, 2.15, cz); for (let n = 0; n < 9; n++) { const y = 1.33 + n * .205; k.cyl(.046, .046, .035, 10, brass, cx, y, cz); if (n % 2) k.ball(.047, brass, cx, y + .1, cz, 10); }
    }
    // neck, head and cornice
    slab(k, .43, .46, 3.06, 3.13, edge); slab(k, .44, .60, 3.13, 3.31, iron); slab(k, .62, .62, 3.31, 3.36, edge); slab(k, .53, .53, 3.36, 4.38, iron); slab(k, .62, .62, 4.38, 4.43, edge); slab(k, .65, .68, 4.43, 4.52, iron); slab(k, .64, .16, 4.52, 4.68, iron);
    for (let i = 0; i < 4; i++) {
      const v = 3.87, face = (w, h, st, d) => k.box(w, h, .02, st, ...on(i, 0, v, d), 0, sides[i]); face(.98, .98, field, .53);
      for (const e of [-1, 1]) { k.box(1.04, .035, .05, gold, ...on(i, 0, v + e * .5, .545), 0, sides[i]); k.box(.035, 1.0, .05, gold, ...on(i, e * .5, v, .545), 0, sides[i]); }
      const disc = new THREE.CircleGeometry(.425, 48); k.add(disc, dial, ...on(i, 0, v, .545), 0, sides[i]); k.torus(.43, .014, gold, ...on(i, 0, v, .546), 0, sides[i], Math.PI * 2, 48); for (const [r, w] of [[.30, .004], [.405, .003]]) k.add(new THREE.RingGeometry(r - w, r + w, 48), ink, ...on(i, 0, v, .55), 0, sides[i]);
      // corner ornament: five rays, like a rising sun
      for (const a of [-1, 1]) for (const b of [-1, 1]) for (let n = 0; n < 5; n++) { const t = (n + .5) / 5 * Math.PI / 2, c = [a * .475, v + b * .475]; k.rod(on(i, ...c, .548), on(i, c[0] - a * Math.cos(t) * (.09 + .05 * Math.sin(2 * t)), c[1] - b * Math.sin(t) * (.09 + .05 * Math.sin(2 * t)), .548), .008, edge, 4); }
      // minutes and hours
      for (let n = 0; n < 60; n++) { const t = n / 60 * Math.PI * 2, r0 = n % 5 ? .388 : .378; k.add(new THREE.PlaneGeometry(n % 5 ? .005 : .012, .402 - r0), ink, ...on(i, Math.sin(t) * (r0 + .402) / 2, v + Math.cos(t) * (r0 + .402) / 2, .551), 0, sides[i], -t); }
      HOURS.forEach((h, n) => { const t = n / 12 * Math.PI * 2, w = { I: .019, V: .046, X: .046 }, W = [...h].reduce((q, c) => q + w[c], 0); let u = -W / 2; const P = (a, b) => on(i, Math.sin(t) * (.34 + b) + Math.cos(t) * a, v + Math.cos(t) * (.34 + b) - Math.sin(t) * a, .549), H = .031;
        for (const c of h) { const m = u + w[c] / 2; if (c === 'I') k.rod(P(m, -H), P(m, H), .0055, ink, 4); else if (c === 'V') { k.rod(P(m - .017, H), P(m, -H), .0055, ink, 4); k.rod(P(m + .017, H), P(m, -H), .0025, ink, 4); } else { k.rod(P(m - .017, H), P(m + .017, -H), .0055, ink, 4); k.rod(P(m + .017, H), P(m - .017, -H), .0025, ink, 4); } u += w[c]; } });
      const [cx, , cz] = on(i, .545, 0, .545); k.cyl(.03, .03, 1.0, 8, iron, cx, 3.87, cz); for (const y of [3.42, 3.64, 3.87, 4.1, 4.32]) k.cyl(.042, .042, .04, 10, brass, cx, y, cz);
      const [wx, , wz] = on(i, .56, 0, .56); k.cyl(.034, .034, .30, 10, brass, wx, 4.67, wz); k.cyl(.044, .044, .03, 10, edge, wx, 4.83, wz); k.ball(.024, brass, wx, 4.86, wz, 8);                     // a whistle at each corner
    }
    k.cyl(.075, .075, .26, 14, brass, 0, 4.77, 0); k.cyl(.09, .09, .03, 14, edge, 0, 4.90, 0);
    // what stands still inside: a floor, two guide rods, the frame of the works
    slab(k, .34, .34, 1.24, 1.30, iron); for (const u of [-.2, .2]) k.rod([u, 1.3, -.16], [u, 3.0, -.16], .012, steel, 6); k.box(.5, .03, .3, brass, 0, 2.62, 0); k.box(.5, .03, .3, brass, 0, 3.0, 0); for (const u of [-.22, .22]) for (const w of [-.12, .12]) k.rod([u, 2.62, w], [u, 3.0, w], .012, brass, 6);
    k.rod([0, 2.8, -.18], [0, 2.8, .2], .010, steel, 6);
  }));
  // from over 150 m away: the same outline in a few blocks, with four pale dials
  const outline = ({ kit: k }) => { const box = (w, y0, y1, st) => k.box(w * 2, y1 - y0, w * 2, st, AT[0], z + (y0 + y1) / 2, -AT[1], 0, TURN); for (const [w, y0, y1, st] of [[.58, -.3, .69, iron], [.48, .69, 1.24, iron], [.36, 1.24, 3.13, iron], [.55, 3.13, 4.43, iron], [.66, 4.43, 4.62, edge], [.08, 4.62, 4.9, brass]]) box(w, y0, y1, st);
    for (let i = 0; i < 4; i++) k.add(new THREE.CircleGeometry(.43, 12), dial, AT[0] + Math.sin(sides[i] + TURN) * .6, z + 3.87, -AT[1] + Math.cos(sides[i] + TURN) * .6, 0, sides[i] + TURN); };
  later(s, [{ at: [...AT, z + 2], r: 1, far: outline, near: body, fine() {} }]);
  place(s.part((k) => { for (let i = 0; i < 4; i++) { k.box(.47, 1.52, .004, { c: '#b7c9c8' }, ...on(i, 0, 2.16, .36), 0, sides[i]); } }, { glass: true }));

  // moving parts: pendulum, wheels, the chain of steel balls, and two hands on every side
  const swing = s.part((k) => { k.rod([0, 0, 0], [0, -1.02, 0], .009, brass, 6); k.add(new THREE.CylinderGeometry(.115, .115, .03, 28).rotateX(Math.PI / 2), gold, 0, -1.08, 0); k.torus(.115, .012, brass, 0, -1.08, 0, 0, 0, Math.PI * 2, 24); k.ball(.02, brass, 0, -1.22, 0, 8); });
  const wheel = (r, n) => s.part((k) => { k.torus(r, .012, brass, 0, 0, 0, 0, 0, Math.PI * 2, 28); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; k.box(.014, .022, .02, brass, Math.cos(a) * (r + .014), Math.sin(a) * (r + .014), 0, 0, 0, a - Math.PI / 2); } for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; k.rod([0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], .007, brass, 5); } k.ball(.025, brass, 0, 0, 0, 8); });
  const balls = s.part((k) => { for (let i = 0; i < 9; i++) { k.ball(.026, steel, .15, i * .16, -.16, 10); k.rod([.15, i * .16, -.16], [.15, i * .16 + .16, -.16], .004, steel, 4); k.ball(.026, steel, -.15, -i * .16 + 1.28, -.16, 10); } }), big = wheel(.15, 30), small = wheel(.075, 15);
  const hand = (l, w, tail) => s.part((k) => { const g = new THREE.Shape(); g.moveTo(-w * .5, -tail); g.lineTo(w * .5, -tail); g.lineTo(w * .35, l * .55); g.quadraticCurveTo(w * 1.7, l * .68, 0, l); g.quadraticCurveTo(-w * 1.7, l * .68, -w * .35, l * .55); k.add(new THREE.ExtrudeGeometry(g, { depth: .006, bevelEnabled: false, curveSegments: 6 }), ink); k.cyl(.02, .02, .012, 12, ink, 0, 0, .003, Math.PI / 2); });
  const hold = (o, p, ry = 0) => { const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; g.add(o); return g; }, works = place(new THREE.Group()); s.extra.push(works);
  works.add(hold(swing, [0, 2.6, .02]), hold(big, [-.06, 2.82, .06]), hold(small, [.14, 2.86, .06]), hold(balls, [0, 1.38, 0])); const hours = [], minutes = [];
  for (let i = 0; i < 4; i++) { const a = hand(.24, .030, .05), b = hand(.36, .020, .08); works.add(hold(a, on(i, 0, 3.87, .556), sides[i]), hold(b, on(i, 0, 3.87, .566), sides[i])); hours.push(a); minutes.push(b); }

  // steam: soft puffs that rise, spread and fade, from the middle all the time and from all five whistles when they sound
  const N = 150, g = new THREE.BufferGeometry(), seed = new Float32Array(N * 4), pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const w = i % 5, c = i < 70 || w === 4 ? [0, 4.92, 0] : on(w, .56, 4.88, .56); pos.set(c, i * 3); seed.set([Math.random(), Math.random(), Math.random(), i < 70 ? 1 : 0], i * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4)); const puff = { uT: { value: 0 }, uBlow: { value: 0 }, uPx: { value: 900 } };
  const steam = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, ...puff },
    vertexShader: `attribute vec4 seed; uniform float uT, uBlow, uPx; varying float vA; varying float vS; void main(){ float t = fract(uT * mix(.22, .34, seed.x) + seed.y), l = t * mix(3., 4.4, seed.x); vec3 p = position + vec3((seed.z - .5) * t * 1.1 + t * t * 1.5, l * mix(.55, 1., uBlow) - t * t * .6, (seed.x - .5) * t * 1.1 + sin(uT * .7 + seed.y * 9.) * .15 * t);
      float on_ = max(seed.w * .42, uBlow); vA = on_ * smoothstep(0., .06, t) * (1. - t) * (1. - t); vS = seed.z; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = min(420., uPx * (.09 + t * 1.15) / -v.z); }`,
    fragmentShader: `uniform vec3 uHorizon; uniform float uNight; varying float vA; varying float vS; void main(){ vec2 d = gl_PointCoord - .5; float r = length(d + .07 * vec2(sin(d.y * 14. + vS * 20.), cos(d.x * 13. + vS * 31.))) * 2.; float a = vA * smoothstep(1., .15, r) * .55; if (a < .004) discard; gl_FragColor = vec4(mix(uHorizon * .9 + .25, vec3(.16, .13, .10), uNight * .75), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` }));
  steam.frustumCulled = false; steam.renderOrder = 6; place(steam); s.extra.push(steam);

  let time = 0, last = null, base = null, blow = 0, notes = [], met = false;
  const play = (lines, strike = 0) => { let t = .4; notes = []; for (const l of lines) { for (const n of LINE[l].split(' ')) { notes.push([t, E[n], .5]); t += .62; } t += .5; } for (let i = 0; i < strike; i++) { notes.push([t, E.B3 / 2, 1.3]); t += 1.9; } };
  s.moving.push((dt, w) => {
    const d = Math.hypot(w.x - AT[0], w.y - AT[1]); steam.visible = d < 420; works.visible = d < 160; if (d > 420) { last = null; return; }
    time += dt; if (base === null || Math.abs(w.hour - base.h) > 1e-6) base = { h: w.hour, t: time }; const h = (base.h + (time - base.t) / 3600 + 24) % 24, q = Math.floor(h * 4);     // the clock keeps running while the game's time of day stands still
    if (last !== null && q !== last && (q - last + 96) % 96 === 1 && d < 160) play(QUARTER[q % 4], q % 4 ? 0 : (q / 4 + 11) % 12 + 1); last = q;
    if (d < 16 && !met && w.playing) { met = true; if (!notes.length) play([1]); }                                                                                    // it greets whoever comes by for the first time
    let open = 0; for (const n of notes) { n[0] -= dt; if (n[0] <= 0 && !n[3]) { n[3] = true; w.sound.whistle?.(n[1], n[2], Math.min(1, 14 / (d + 6)), at); } if (n[0] <= 0 && n[0] > -n[2]) open = 1; } notes = notes.filter((n) => n[0] > -n[2] - .1);
    blow += (open - blow) * Math.min(1, dt * (open ? 9 : 1.6)); puff.uT.value = time; puff.uBlow.value = blow; puff.uPx.value = w.px;
    swing.rotation.z = Math.sin(time * Math.PI / 1.02) * .10; big.rotation.z = -time * .10; small.rotation.z = time * .2; balls.position.y = (time * .012) % .16; for (const m of minutes) m.rotation.z = -(h % 1) * Math.PI * 2; for (const m of hours) m.rotation.z = -(h % 12) / 12 * Math.PI * 2;
  });
  const c = Math.cos(TURN), n = Math.sin(TURN); s.solid([[-.6, -.6], [.6, -.6], [.6, .6], [-.6, .6]].map(([x, y]) => [AT[0] + x * c - y * n, AT[1] + x * n + y * c]), z + 4.6);
}
