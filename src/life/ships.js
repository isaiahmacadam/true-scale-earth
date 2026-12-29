// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Ships at anchor. Each lies astern of its anchor and swings round it, slowly, with its bow to the wind, as ships on one roadstead
// do together. Far off they are drawn with few triangles. They are solid for whatever flies or sails. Which ships lie where belongs
// to the city: see models/english-bay-ships.js there.
import * as THREE from 'three';
import { kitMaterial } from '../world/kit.js';
import { slim } from '../world/slim.js';
import { SHIPS, ship, lights, height } from '../world/ships.js';
import { stand } from '../world/fleet.js';
import { Shape, float } from '../world/decks.js';

const NEAR = 650, CHAIN = 110, TURN = .0035, TRIM = .0016, TAU = Math.PI * 2;      // m: closer they are drawn in full; from the anchor to the bow; rad/s at most; an empty ship sits deeper at the stern, radians for each metre it is up
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// floodlights and anchor lights are made to be seen for miles, so they stay bright much further than a street lamp
const flood = (uniforms) => new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms,
  vertexShader: 'uniform float uPx, uRain; varying float vF; void main(){ vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float d = -p.z; gl_PointSize = clamp(uPx * (3.2 + uRain * 2.) / d, 3.4, 90.); vF = smoothstep(6., 40., d) * exp(-d * mix(.00016, .0006, uRain)); }',
  fragmentShader: 'uniform float uNight; varying float vF; void main(){ float d = length(gl_PointCoord - .5) * 2., k = pow(max(1. - d, 0.), 1.6); gl_FragColor = vec4(vec3(1., .86, .66) * k * vF * uNight * 2.6, 1.); }' });

export class Ships {
  // plan: [{ at: [east, north] of the anchor, kind, up: how far it rides above its loaded waterline in m, tone, lie: turned away from the others by so much }]
  // bows: the direction the bows point to in each wind
  constructor(plan, bows, sea) {
    this.group = new THREE.Group(); this.bows = bows; this.sea = sea; this.t = 0; const mat = kitMaterial({ key: 'ship', slim: true, patch: { noCityShadow: true } }); this.draw = {};
    for (const kind of new Set(plan.map((p) => p.kind))) { const n = plan.filter((p) => p.kind === kind).length; this.draw[kind] = [false, true].map((low) => { const g = slim(ship(kind, low)), m = new THREE.InstancedMesh(g, mat, n); g.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); m.count = 0; m.frustumCulled = false; this.group.add(m); return m; }); }
    this.ships = plan.map(({ at, kind, up = 0, tone, lie = 0 }, i) => { const c = new THREE.Color(tone), { L } = SHIPS[kind]; return { at, kind, up, lie, L, tone: [c.r, c.g, c.b, 1], lamps: lights(kind), a: null, x: 0, y: 0, c: 1, s: 0, seed: i * 1.618 }; }); this.all = Object.values(this.draw).flat(); float(this);
  }
  near(x, y, reach, see) { for (const b of this.ships) if (b.a !== null && Math.hypot(b.x - x, b.y - y) < b.L * .6 + reach) see(b, (this.shapes ||= {})[b.kind] ||= new Shape(() => ship(b.kind, 'solid'), 1), b); }       // for decks.js
  // how high the ships stand above the still sea at a place, 0 beside them
  over(x, y) { for (const b of this.ships) { const dx = x - b.x, dy = y - b.y; if (dx > 160 || dx < -160 || dy > 160 || dy < -160) continue; const h = height(b.kind, dx * b.c + dy * b.s, -dx * b.s + dy * b.c) + b.up; if (h > 0) return h; } return 0; }
  heading(b, wind) { return (this.bows[wind] ?? this.bows.west) + b.lie + .16 * Math.sin(this.t * TAU / 640 + b.seed * 3) + .05 * Math.sin(this.t * TAU / 210 + b.seed * 7); }
  shine(w) {      // points of light and their paths on the water, which move with the ships
    const n = this.ships.reduce((k, b) => k + b.lamps.length, 0), at = new THREE.BufferAttribute(new Float32Array(n * 3), 3), g = new THREE.BufferGeometry(), path = new THREE.InstancedBufferAttribute(at.array, 3); g.setAttribute('position', at);
    const p = new THREE.Points(g, flood(w.lamps.glow.uniforms)); p.frustumCulled = false; w.lamps.show(this.group, p); w.lamps.paths.then((q) => q.show(this.group, path)); this.light = [at, path];
  }
  update(dt, w = {}) {
    this.t += dt; if (w.sky && w.sky.ships !== this) w.sky.ships = this; if (w.lamps && !this.light) this.shine(w); for (const m of this.all) m.count = 0; let k = 0; const e = this.light?.[0].array;
    for (const b of this.ships) {
      const want = this.heading(b, w.wind); b.a = b.a === null ? want : b.a + Math.max(-TURN * dt, Math.min(TURN * dt, wrap(want - b.a))); b.c = Math.cos(b.a); b.s = Math.sin(b.a); const back = CHAIN + b.L / 2; b.x = b.at[0] - b.c * back; b.y = b.at[1] - b.s * back;
      b.simple = Math.hypot(b.x - (w.x ?? 1e9), b.y - (w.y ?? 0)) > NEAR - (b.simple ? .5 : 0);
      const m = this.draw[b.kind][+b.simple], z = b.z = this.sea + b.up; b.p = b.up * TRIM; m.geometry.attributes.tone.array.set(b.tone, m.count * 4); stand(m.instanceMatrix.array, m.count++ * 16, b.x, b.y, z, b.a, b.p, 0, 1, 1, 1);
      if (e) for (const [u, h, v] of b.lamps) { e[k++] = b.x + b.c * u + b.s * v; e[k++] = z + h + u * b.up * TRIM; e[k++] = -(b.y + b.s * u - b.c * v); }
    }
    for (const m of this.all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.geometry.attributes.tone.needsUpdate = true; } if (this.light) for (const l of this.light) l.needsUpdate = true;
  }
}
