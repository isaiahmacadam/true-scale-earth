// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What a shot asks for besides the city as it is: people who pass by (the run club of life/events.js, or somebody on a walk, along a line
// of the shot's own), a gull that acts, and the splashes of a downpour.
import * as THREE from 'three';
import { U } from '../core/shared.js';
import { KIND, Way } from '../life/events.js';
import { STAND, strideLength } from '../world/gait.js';
const { hypot, max, min, atan2, cos, sin } = Math;

function wayOf(line, T) {
  const p = []; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]))); for (let k = i ? 1 : 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; p.push({ x, y, z: T.surface(x, y, T.ground(x, y) + 1), l: 1.1, r: 1.1 }); } }
  const w = Object.create(Way.prototype); w.p = p; w.leg = p.length; w.measure(); return w;
}

// who: one entry for each person: { start: metres along the line, side, pace, holds, role, go: how they move, star: true for the guest of ?person=new }
class Walk {
  constructor(all, place) {
    this.all = all; this.things = []; this.way = place.way; this.cast = place.who.map((q) => { const o = this.way.at(q.start || 0, q.side || 0, {}), p = all.put(q.role || 'walk', o.x, o.y, [o.x + cos(o.a), o.y + sin(o.a)], 'stand'), P = all.people; if (q.holds) P.hold(p, q.holds); return Object.assign(p, { moves: true, run: q.start || 0, lane: q.side || 0, v: q.pace || 1.35, notice: false, firm: true, star: !!q.star, go: q.go ? q.go : q.holds === 'umbrella' ? 'walkUmbrella' : q.holds === 'phone' ? 'walkPhone' : 'walk' }); });
  }
  step(dt) { const { way, all } = this, T = all.people.terrain, Q = {}; for (const p of this.cast) { p.run = min(way.L - .01, p.run + p.v * dt); way.at(p.run, p.lane, Q); p.x = Q.x; p.y = Q.y; p.z = T.surface(Q.x, Q.y, Q.z + .7); p.a = p.face = Q.a; all.idle(p, p.go); } }
}

export function pass(people, { what = 'walk', line, start = 0, people: n = 14, who = [{ start }] }, me) {
  const all = people.scenes, way = wayOf(line, people.terrain), place = { name: 'film', at: line[0], way, start, who, on: null }, event = all.events?.list.find((e) => e.what === what) || { what };
  const s = what === 'walk' ? new Walk(all, place) : new KIND[what](all, place, me, {}, event, n, true); s.site = place; s.event = event; for (const p of s.cast) p.hush = true; all.on.push(s); return s;
}

// A gull that acts. Its wings follow one clock alone, so that it looks the same at the end of one shot and at the start of the next when the clock goes on.
//   do: 'walk'    line: [[x, y], ...], pace (m/s), start (s before it sets off), then it stands and looks around
//   do: 'start'   from: [x, y], a: heading; walks with `pace` (stands without one), runs a few steps from second `run` on, is in the air from second `up` on, and climbs by `high` metres until second `end`
//   do: 'fly'     from: [x, y, z], a, v, clock: seconds since the take-off shot began; over: true if z counts from the ground there; rise: [from, to, m]: climbs by m metres between these seconds of the shot
// In the air it sways gently: wide turns to one side and the other, down while it glides and up while its wings beat. That too follows the clock
// alone, and so do `view` and `seen`, the heading and the height for a camera that comes after it a little late: the next shot begins as the last one ended.
//   do: 'land'    to: [x, y], a, down: the second in which its feet touch the ground
const soft = (x) => { const k = min(1, max(0, x)); return k * k * (3 - 2 * k); }, CRUISE = 9;
const wings = (c) => { const q = c < 4.4 ? 0 : (c - 4.4) % 4.2; return c < 4.4 ? 1 : 1 - soft(q / .7) + soft((q - 2.2) / .5); };        // beats after the start, then glides and beats in turn
const TURN = .2, BANK = .42, SWAY = 6, RISE = 1.3, LATE = 1.2, LIFT = .09, sway = (c) => { const k = soft((c - 2.4) / 1.4) * sin((c - 2.4) / SWAY * 2 * Math.PI); return { turn: TURN * k, bank: -BANK * k, vz: -RISE * soft((c - 4) / .8) * sin((c - 4.6) / 4.2 * 2 * Math.PI) }; };
export function bird(s, ground) {
  const g = { x: 0, y: 0, z: 0, mid: 0, a: s.a || 0, v: 0, vz: 0, bank: 0, flap: 0, beat: 0, power: 0, state: 'stand', wait: 1e9, size: 1.05, tone: .4, head: 0, headTo: 0, d: 20, glide: 0, spot: null, stride: s.stride || 0, open: 0, legs: 1, neck: .4 }; let t = 0, late = 0;
  const land = (state) => { const z = ground(g.x, g.y); if (g.state !== state) g.state = state; g.z = z; g.mid = z + STAND * g.size; g.vz = 0; }, look = (k) => { g.head = .55 * sin(k * 1.1) * soft(sin(k * .55 + .4) * 2 + .6); }, along = (d) => { for (let i = 1; i < s.line.length; i++) { const [a, b] = [s.line[i - 1], s.line[i]], L = hypot(b[0] - a[0], b[1] - a[1]); if (d <= L || i === s.line.length - 1) { const k = min(1, d / L); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, atan2(b[1] - a[1], b[0] - a[0])]; } d -= L; } };
  const step = (d) => { g.stride = (g.stride + d / strideLength(g.v) / g.size) % 1; }, air = (z, was, dt) => { g.state = 'glide'; g.open = 1; g.legs = max(0, g.legs - dt * 2); g.vz = dt ? (z - was) / dt : 0; g.z = g.mid = z; };
  const ahead = (c, dt) => { const w = sway(c); late += (w.turn - late / LATE) * dt; return w; }, wing = (c, dt) => { const w = ahead(c, dt); g.a += w.turn * dt; g.bank = w.bank; g.view = g.a - late; return w.vz; };
  const how = {
    walk(dt) { const pace = s.pace || .38, L = s.line.slice(1).reduce((n, b, i) => n + hypot(b[0] - s.line[i][0], b[1] - s.line[i][1]), 0), T = L / pace + .4, u = min(T, max(0, t - (s.start || 0))), v = pace * min(1, u / .4, (T - u) / .4), gone = u < .4 ? pace * u * u / .8 : T - u < .4 ? L - pace * (T - u) ** 2 / .8 : pace * (u - .2), [x, y, a] = along(gone); g.x = x; g.y = y; g.a = a; g.v = v; if (v) step(v * dt); land(v ? 'walk' : 'stand'); if (v) g.head *= 1 - min(1, dt * 4); else look(t - (s.start || 0) - T); },
    start(dt) {
      const { run = .8, up = 1.7, end = 4, high = 4 } = s; g.v = t < run ? s.pace || 0 : t < up ? (s.pace || 0) + (3.4 - (s.pace || 0)) * soft((t - run) / (up - run) * .85) : g.v + (CRUISE - g.v) * min(1, dt * 1.6); const vz = wing(t, dt); if (!g.placed) { [g.x, g.y] = s.from; g.placed = true; } g.x += cos(g.a) * g.v * dt; g.y += sin(g.a) * g.v * dt; g.beat = 2.7 * t; g.power = 1;
      if (t < up) { g.open = soft((t - run) / .45); land(g.v ? 'walk' : 'stand'); if (g.v) step(g.v * dt); g.floor = g.mid; } else { g.floor += vz * dt; air(g.floor + high * soft((t - up) / (end - up)), g.mid, dt); } g.seen = g.mid - LIFT * g.vz;
    },
    fly(dt) {
      const c = (s.clock || 0) + t; if (!g.placed) { [g.x, g.y] = s.from; g.floor = s.from[2] + (s.over ? ground(g.x, g.y) : 0); for (let k = 0; k < c; k += 1 / 60) ahead(k, 1 / 60); g.placed = true; }
      const up = (at) => s.rise ? s.rise[2] * soft((at - s.rise[0]) / (s.rise[1] - s.rise[0])) : 0, calm = wing(c, dt), more = dt ? (up(t) - up(t - dt)) / dt : 0, vz = calm + more; g.v = (s.v || CRUISE) - vz * .5; g.x += cos(g.a) * g.v * dt; g.y += sin(g.a) * g.v * dt; g.beat = 2.7 * c; g.power = wings(c); g.legs = 0; g.floor += vz * dt; air(g.floor, g.floor, dt); g.vz = vz; g.seen = g.mid - LIFT * (calm + more * .3);
    },
    land(dt) {
      const u = s.down - t, far = u > 2 ? 8.6 + 8.3 * (u - 2) : 2 * u * u + .3 * u; if (u > 0) { g.x = s.to[0] - cos(g.a) * far; g.y = s.to[1] - sin(g.a) * far; g.v = max(.6, u > 2 ? 8.3 : 4 * u + .3); g.legs = 1 - soft((u - .8) / 1); g.beat += dt * (u < 2 ? 3.4 : 2.7); g.power = 1 - soft((u - 2) / .8); const legs = g.legs; air(ground(...s.to) + STAND * g.size + far * .15 + .05 * u, g.mid || ground(...s.to) + 9, dt); g.legs = legs; }
      else { const after = -u, roll = 1.1, k = min(1, after / roll), way = .5 * roll * (k - k * k / 2); g.x = s.to[0] + cos(g.a) * way; g.y = s.to[1] + sin(g.a) * way; g.v = .5 * (1 - k); g.open = 1 - soft(after / .5); g.power = 0; g.tread = soft(after / .15); g.legs = 1; if (g.v) step(g.v * dt); land(g.v ? 'walk' : 'stand'); if (!g.v) look(after - roll); }
    },
  }[s.do];
  g.act = (_, dt) => { t += dt; how(dt); }; if (s.do === 'walk') [g.x, g.y] = s.line[0]; how(0); return g;
}

// Drops that burst on the ground, for a downpour: each shows for a moment as a small crown, somewhere else every time. at: x, y, how far around, how many
export function splashes(scene, rain, [x, y, far, n], ground) {
  const spots = new Float32Array(n * 4), g = new THREE.InstancedBufferGeometry(); for (let i = 0; i < n; i++) { const r = far * Math.sqrt((i + .5) / n), a = i * 2.39996, u = x + cos(a) * r, v = y + sin(a) * r; spots.set([u, ground(u, v) + .004, -v, (i * .61803) % 1], i * 4); }
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('spot', new THREE.InstancedBufferAttribute(spots, 4)); g.instanceCount = n; const { roof } = rain;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uRoof: roof.map, uRoofAt: roof.matrix, uRoofed: roof.on }, vertexShader: `attribute vec4 spot; uniform float uTime, uRoofed; uniform sampler2DShadow uRoof; uniform mat4 uRoofAt; varying float vA, vT; varying vec2 vQ;
    void main(){ float c = uTime * (2.6 + spot.w) + spot.w * 17., k = floor(c); vT = fract(c) * 2.6; vec2 j = fract(sin(vec2(k * 12.98 + spot.w * 78.2, k * 39.3 + spot.w * 11.1)) * 43758.5) - .5; vec3 p = spot.xyz; p.xz += j * .5; float d = distance(p, cameraPosition), s = .5 + fract(k * .37 + spot.w * 7.) * .9; vA = step(vT, 1.) * (1. - vT) * smoothstep(${far.toFixed(1)}, ${(far * .6).toFixed(1)}, distance(p.xz, vec2(${x.toFixed(2)}, ${(-y).toFixed(2)})));
      vec3 r = (uRoofAt * vec4(p + vec3(0., .1, 0.), 1.)).xyz; if (uRoofed > .5 && r == clamp(r, 0., 1.)) vA *= step(.5, texture(uRoof, r)); vec3 side = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); p += side * position.x * (.012 + .030 * vT) * s; p.y += position.y * (.055 * sin(min(1., vT) * 3.14) + .006) * s; vQ = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying float vA, vT; varying vec2 vQ; uniform vec3 uHorizon; uniform float uNight; void main(){ float x = abs(vQ.x), crown = smoothstep(.35, 0., abs(x - (.35 + .55 * vQ.y))) * (1. - vQ.y * .7) + smoothstep(.22, 0., vQ.y) * .8 * (1. - x); gl_FragColor = vec4(uHorizon * 1.2 + uNight * .2, vA * crown * .55); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` }));
  m.frustumCulled = false; m.renderOrder = 8; scene.add(m); return m;
}
