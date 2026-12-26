// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Moving traffic and its lights, as you see them: cars, vans and buses, their lamps, and the traffic lights at every junction.
// What the cars do is decided in src/life/traffic.js. This file only draws it. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { U, closer } from '../core/shared.js';
import { Kit, kitMaterial, special } from './kit.js';
import { Contact, Pool } from './scatter.js';
import { slim } from './slim.js';
import { BUS, POLE, CAR_AXLES, CAR_SIZE, LAMP, TAXI, carShape, carTone, poles, PLACES, busSigns, taxiSign, turningWheel, allParts } from './cars.js';
import { SIGNAL, BIKE_SIGNAL, KINDS } from './props.js';
import { Network } from '../life/network.js';
import { Traffic } from '../life/traffic.js';
import { drivingShare } from '../life/day.js';

const SIGNS = 90, FULL = 90, FAR = 330, HIGH = 260;      // m: where a bus is going, readable or not; cars on High on a full street; how far they are drawn; from this height nobody sees them
const COLOUR = [[.05, 1, .42, 1], [1, .55, .04, 1], [1, .07, .04, 1]], WHITE = [1, 1, 1, 1], TONE = [1, 1, 1, 1], PLACE = [1, 1, 1, 0], SIGNALS = KINDS.findIndex(([n]) => n === 'signal'), BIKES = KINDS.findIndex(([n]) => n === 'bikeSignal'), SHELTER = KINDS.findIndex(([n]) => n === 'shelter'), P = {};

// Lamps that work. A driving car has its front lamps on by day too, as in all of Canada; its fourth tone number says what else
// is lit: 1 brakes, 2 left signal, 4 right signal. The lamps themselves are marked in cars.js.
special('moving', { normal: 'emi += vOwn.xyz;' });
const is = (n) => `(abs(kit.z - ${n}) < .0016)`, moving = () => kitMaterial({ key: 'moving', slim: true, vPars: 'uniform float uNight;', vMain: `float now_ = 0.;
#ifdef USE_INSTANCING
now_ = floor(tone.a + .5);
#endif
float side_ = position.z > 0. ? floor(now_ / 4.) : mod(floor(now_ / 2.), 2.); if (kit.z > .0016) vOwn.xyz = ${is(LAMP.front)} ? color.rgb * mix(1.1, 5., uNight) : ${is(LAMP.rear)} ? color.rgb * (mod(now_, 2.) * 3.4 + uNight * 1.5) : ${is(LAMP.turn)} ? color.rgb * side_ * 4. : ${is(LAMP.sign)} ? color.rgb * 1.3 : vec3(.15, .09, .035) * uNight * mix(.1, .8, smoothstep(1.2, 2.45, position.y));`,
  // of the words on the sign of a bus, only its own is drawn
  patch: { vEnd: `${closer('floor(kit.x * .5)')} if (${is(LAMP.sign)} && kit.y > .05 && abs(kit.y * 10. - 1. - floor(now_ / 8.)) > .5) gl_Position = vec4(2., 2., 2., 1.);` } });

export class Drive {
  constructor(scene, city, terrain, scatter) {
    this.scene = scene; this.city = city; this.terrain = terrain; this.reach = 1; this.t = null; this.lit = []; this.at = [1e9, 0]; this.version = -1; this.phase = ''; this.people = [];      // people on or about to step onto a road: { x, y, vx, vy, r }, cars stop for them
    // the same shapes as the parked cars, so they take no extra memory
    const mat = this.mat = moving(); this.lamps = scatter.cars.map(([hi]) => hi.g.userData.lamps.flat());
    const close = (hi, cap) => { const near = new Pool(scene, hi.g, mat, cap, { share: true }); near.g.setDrawRange(0, hi.g.userData.body); return near; };
    this.pools = scatter.cars.map(([hi, lo]) => [close(hi, 24), new Pool(scene, lo.g, mat, 110, { share: true })]);
    // for films: every car in full detail however far away, so that none changes its shape while a long lens looks at it
    this.closeup = () => { if (this.fine) return; this.fine = true; for (const p of [...this.pools.map(([p]) => p), this.wheels, this.places]) scene.remove(p.m); scatter.cars.forEach(([hi], i) => { this.pools[i][0] = close(hi, 140); }); this.wheels = new Pool(scene, this.wheels.g, mat, 560, { share: true }); this.places = new Pool(scene, this.places.g, mat, 40, { cast: false, share: true }); };
    this.wheels = new Pool(scene, slim(turningWheel()), mat, 160); this.taxis = new Pool(scene, slim(taxiSign()), mat, 40); this.poles = new Pool(scene, slim(poles()), mat, 40); this.places = new Pool(scene, slim(busSigns()), mat, 12, { cast: false }); this.contact = new Contact(scene, 90);
    // the lit lenses of a traffic light are thin plates in front of the dark ones
    const glow = new THREE.ShaderMaterial({ vertexShader: 'attribute vec4 tone; varying vec3 vC; void main(){ vC = tone.rgb; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uNight; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * mix(1.5, .85, uNight), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }', uniforms: { uNight: U.uNight } });
    const k = new Kit(); for (const [x, y, z] of SIGNAL.heads) k.cyl(.098, .098, .012, 14, {}, x - SIGNAL.face - .03, y, z, 0, 0, Math.PI / 2); this.lenses = new Pool(scene, k.build(), glow, 500, { cast: false });
    // the lights for bikes show a bike, drawn by a part that loads later
    import('./bikelights.js').then((m) => { this.bikes = new Pool(scene, m.symbol(BIKE_SIGNAL), glow, 160, { cast: false }); this.version = -1; }).catch((e) => console.error('lights for bikes', e));
    // headlights and tail lights in the dark: a soft glow from afar, and the light on the road ahead
    const g = this.dots = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(440 * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(440 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.px = { value: 900 }; const soft = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
    this.halo = new THREE.Points(g, new THREE.ShaderMaterial({ ...soft, uniforms: { uPx: this.px, uNight: U.uNight, uRain: U.uRain },
      vertexShader: 'attribute vec3 tint; uniform float uPx, uRain; varying vec3 vC; void main(){ vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float d = -p.z, s = uPx * (.75 + uRain * .5) / d; gl_PointSize = clamp(s, 1.6, 70.); vC = tint * smoothstep(1.5, 9., d) * clamp(s / 1.6, .15, 1.); }',
      fragmentShader: 'uniform float uNight; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * pow(max(1. - d, 0.), 2.6) * uNight, 1.); }' }));
    const b = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); b.translate(.5, 0, 0); this.beams = new Pool(scene, b, new THREE.ShaderMaterial({ ...soft, uniforms: { uNight: U.uNight, uWet: U.uWet }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      vertexShader: 'varying vec2 vQ; void main(){ vQ = vec2(position.x, position.z * 2.); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uNight, uWet; varying vec2 vQ; void main(){ float w = .3 + vQ.x * .7, s = max(1. - pow(vQ.y / w, 2.), 0.); gl_FragColor = vec4(vec3(1., .93, .8) * s * s * smoothstep(0., .12, vQ.x) * pow(1. - vQ.x, 1.6) * uNight * mix(.2, .11, uWet), 1.); }' }), 60, { cast: false });
    this.halo.frustumCulled = false; this.halo.renderOrder = 5; this.beams.m.renderOrder = 4; this.beams.m.receiveShadow = false; scene.add(this.halo);
  }
  // both in little steps, see core/bits.js
  *start(data) { this.net = yield* new Network().building(data); this.t = new Traffic(this.net, this.terrain); this.version = -1; }
  // the streets with trolley wires, once their file and wires.js are there. pair: how high a pair of wires hangs
  *hang(data, { HIGH, Wires, wire }) { if (!this.net || !data?.lines) return; yield* wire(this.net, data); this.wires = new Wires(this.scene, this.net, this.terrain, this.city); this.pair = HIGH; }
  set(level) { this.t?.set(level); }
  get cars() { return this.t?.cars || []; }

  // me: the player's place, heading and speed. aloft: in the air, where no car has to watch out for you
  update(dt, me, { level, hour, aloft = false, px = 900, eye = me }) {
    const t = this.t; if (!t) return; this.px.value = px; if (t.level !== level) t.set(level); t.share = drivingShare(level, hour); t.people = this.people; t.max = Math.round(FULL * this.reach); t.reach = FAR * (.4 + .6 * this.reach);
    const high = this.high = aloft && me.z - this.terrain.ground(me.x, me.y) > HIGH; me.ghost = aloft; if (high) { me.obstacles = []; t.moved(); } else t.update(dt, me, U.uTime.value); if (aloft) me.obstacles = [];
    if (this.stops !== this.city.came) { this.stops = this.city.came; for (const t of this.city.tiles.values()) if (!t.stops_) { t.stops_ = true; for (let i = 0, o = t.objs || []; i < o.length; i += 5) if (o[i + 4] === SHELTER) this.net.shelter(o[i], o[i + 1]); } }
    this.wires?.update(me.x, me.y); this.draw(eye, high); this.signals(me.x, me.y);
  }

  draw(me, high) {
    const all = [...this.pools.flat(), this.wheels, this.taxis, this.poles, this.beams, this.places, this.contact], night = U.uNight.value > .05, at = this.dots.attributes.position, tint = this.dots.attributes.tint, near = this.fine ? 1e6 : allParts(this.reach); let n = 0; for (const p of all) p.begin();
    const dot = (x, y, z, r, g, b) => { if (n >= 440) return; at.setXYZ(n, x, z, -y); tint.setXYZ(n++, r, g, b); };
    if (!high) for (const v of this.cars) {
      const d = Math.hypot(v.x - me.x, v.y - me.y), c = Math.cos(v.a), s = Math.sin(v.a), shape = carShape(v.kind), [f, w, hf, r_, wr, hr] = this.lamps[shape], r = -r_, tl = Math.sin(v.tilt), z = v.z + .01; v.fine = d < near + (v.fine ? 3 : 0);
      const tone = carTone(v.kind, v.id * 7); TONE[0] = tone[0]; TONE[1] = tone[1]; TONE[2] = tone[2]; TONE[3] = (v.brake > .3 ? 1 : 0) + ((U.uTime.value + v.id * .37) % .74 < .42 ? v.signal * 2 : 0);
      this.pools[shape][v.fine ? 0 : 1].put(v.x, v.y, z, v.a, 1, 1, 1, TONE, v.tilt, d < 70); this.contact.under(v.x, v.y, z, v.a, v.tilt, CAR_SIZE[v.kind], d); if (v.kind === TAXI && d < 90) this.taxis.put(v.x, v.y, z, v.a, 1, 1, 1, WHITE, v.tilt, d < 40);
      if (v.fine) { const [front, rear, rad] = CAR_AXLES[v.kind], out = CAR_SIZE[v.kind][2] / 2 - .13, wide = v.kind === BUS ? 1.35 : 1; for (const x of [front, rear]) for (const k of [1, -1]) { const turn = x === front ? v.steer : 0; this.wheels.put(v.x + c * x + s * out * k, v.y + s * x - c * out * k, z + rad + x * tl, v.a + turn + (k < 0 ? Math.PI : 0), rad, rad, wide, WHITE, -k * (v.rolled || 0) / rad % (Math.PI * 2), true); } }
      if (v.kind === BUS && d < SIGNS) { PLACE[3] = v.id % PLACES.length * 8; this.places.put(v.x, v.y, z, v.a, 1, 1, 1, PLACE, v.tilt, false); }
      if (v.trolley && d < 160) this.pole(v, c, s, z, tl);
      const bx = v.x - c * r, by = v.y - s * r, bz = z + hr - r * tl;
      if (!night) continue; const fx = v.x + c * (f + .05), fy = v.y + s * (f + .05), fz = z + hf + f * tl, to = (me.x - v.x) * c + (me.y - v.y) * s, red = .5 + v.brake * .7;
      for (const k of [1, -1]) if (to > 0) dot(fx + s * w * k, fy - c * w * k, fz, .95, .92, .85); else dot(bx + s * wr * k, by - c * wr * k, bz, red, red * .06, red * .03);
      if (d < 130) this.beams.put(fx, fy, z + .07 + f * tl, v.a, 13, 1, 5.5, undefined, v.tilt, false);
    }
    for (const p of all) p.end(); this.halo.visible = night && n > 0; this.beams.m.visible &&= night; this.dots.setDrawRange(0, n); for (const a of [at, tint]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 3); a.needsUpdate = true; }
  }

  // the poles of a trolley bus follow the wire behind it, and come down where the wires end
  pole(v, c, s, z, tl) {
    const x = v.x + c * POLE.x, y = v.y + s * POLE.x, h = z + POLE.y + POLE.x * tl, T = this.terrain; this.t.behind(v, CAR_AXLES[BUS][0] - POLE.x + POLE.L * .93, P); v.up = (v.up ?? 1) + ((v.wire ? 1 : 0) - (v.up ?? 1)) * .04;
    const a = Math.atan2(y - P.y, x - P.x), up = T.surface(P.x, P.y, v.z + 1) + this.pair - h; this.poles.put(x, y, h, v.a + Math.atan2(Math.sin(a - v.a), Math.cos(a - v.a)) * v.up, 1, 1, 1, WHITE, -Math.asin(Math.max(0, Math.min(.7, up * v.up / POLE.L))) + v.tilt * (1 - v.up), true);
  }

  // every traffic light within sight shows what the cars go by
  signals(x, y) {
    const net = this.net, [, reach] = KINDS[SIGNALS], now = this.t.time; if (Math.hypot(x - this.at[0], y - this.at[1]) > 20 || this.version !== this.city.version) {
      this.at = [x, y]; this.version = this.city.version; this.lit = []; this.phase = '';
      for (const t of this.city.near(x, y, reach + 20)) for (let i = 0, o = t.objs; i < o.length; i += 5) if ((o[i + 4] === SIGNALS || o[i + 4] === BIKES) && Math.hypot(o[i] - x, o[i + 1] - y) < reach) { const c = net.signalAt(o[i], o[i + 1]); this.lit.push([o[i], o[i + 1], o[i + 2], o[i + 3], c, c < 0 ? 0 : net.phaseOf(c, o[i + 3]), o[i + 4] === BIKES]); }
    }
    const state = this.lit.map(([, , , , c, p]) => c < 0 ? 0 : net.light(c, p, now)[0]), key = state.join(''); if (key === this.phase) return; this.phase = key; this.lenses.begin(); this.bikes?.begin(); const [hx, hz, hy] = SIGNAL.heads[0]; this.shining = this.lit.map(([x, y, z, a, , , bike], i) => !bike && ({ x: x + Math.cos(a) * hx + Math.sin(a) * hy, y: y + Math.sin(a) * hx - Math.cos(a) * hy, z: z + hz, dx: -Math.cos(a), dy: -Math.sin(a), tone: COLOUR[state[i]] })).filter(Boolean);      // for the wet street, see glints.js
    this.lit.forEach(([px, py, z, a, , , bike], i) => (bike ? this.bikes : this.lenses)?.put(px, py, z + (bike ? BIKE_SIGNAL.step : .3) * (state[i] === 2 ? 1 : state[i] === 1 ? 0 : -1), a, 1, 1, 1, COLOUR[state[i]], 0, false)); this.lenses.end(); this.bikes?.end();
  }
}
