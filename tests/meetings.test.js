// The small encounters of life/meetings.js, each with exactly who it needs: they begin, stay short, touch nobody, and give everybody back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { around, man } from './world.js';
import { Around } from '../src/life/around.js';
import { Chatter } from '../src/life/chatter.js';
import { Director } from '../src/life/director.js';
import { Footwork } from '../src/life/footwork.js';
import { Gulls } from '../src/life/gulls.js';
import { KIND, LandBirds } from '../src/life/landbirds.js';
import { HOW, Meetings } from '../src/life/meetings.js';
import { Network } from '../src/life/network.js';
import { People } from '../src/life/people.js';
import { SeaLife } from '../src/life/sealife.js';
import { settle } from '../src/world/swell.js';

const root = new URL('../', import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, root))), read = (n) => { const b = gunzipSync(readFileSync(new URL(`public/data/vancouver/${n}.bin`, root))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const wild = json('cities/vancouver/wildlife.json'), LINES = json('cities/vancouver/lines.json'), net = new Network(read('network')), { hypot, min, max, abs, cos, sin, atan2 } = Math, STEP = 1 / 30, now = { hour: 14, day: 200, rain: 0 }, AT = [-1316, -539], Q = {};
const W = await around({ x: AT[0], y: AT[1] }, [], 200); W.city.near = () => [...W.city.tiles.values()]; W.city.version = 1; settle(W.sky);
// an empty shore with the longest wide path of it, and you beside its middle
function stage(how, seed = 7) {
  for (const w of net.walks) w.done = w.ok = false; const P = new People({ net, city: W.city, terrain: W.T, skyline: W.sky, streets: W.streets, place: { ...json('cities/vancouver/people.json'), scenes: [] }, man, seed }), me = { x: AT[0], y: AT[1], z: W.T.surface(...AT, W.T.ground(...AT) + 1), a: 0, look: 0, v: 0, walk: true, high: 0 };
  P.set('heavy'); P.max = 0; P.month = 7; P.sky = 'clear'; P.feet = new Footwork(P); P.around = new Around(P); const L = new SeaLife({ city: W.city, terrain: W.T, sky: W.sky }, wild); P.geese = L.geese; L.geese.wait = 1e9; P.birds = new LandBirds(L.waters, { ...wild.land, birds: [{ ...wild.land.birds[0], months: Array(12).fill(0) }], commute: null, dances: [] }, man); P.gulls = new Gulls({ city: W.city, terrain: W.T, sky: W.sky }); P.gulls.max = 0;
  const what = Object.keys(HOW).find((k) => HOW[k].includes(how)); P.director = new Director({ encounters: [{ name: how, what, how }] }, { rnd: P.rnd }); P.director.wait = 1e9; new Meetings(P); P.chatter = new Chatter(P, LINES, { year: 2027 }); P.chatter.wait = 1e9; const S = { P, me, step() { me.push = null; P.update(STEP, me, now); P.birds.update(STEP, me, { hour: 14, month: 7 }); P.gulls.update(STEP, me, { hour: 14 }); } }; for (let i = 0; i < 40; i++) S.step();
  const w = P.near.filter((w) => w.ok && w.kind !== 1 && !w.roads.length && w.line.L > 24 && !w.area.quiet && hypot((w.line.at(w.line.L / 2, 0, Q), Q.x) - me.x, Q.y - me.y) < 120).sort((a, b) => (b.place === 'seawall') - (a.place === 'seawall') || b.line.L - a.line.L).find((w) => [-6, -3, 0, 3, 6].every((k) => [-1, 1].every((e) => abs(P.within(w, w.line.L / 2 + k, e)) > .9))); assert.ok(w, 'no path'); const mid = w.line.L / 2; w.line.at(mid, 0, Q); const side = [1, -1].find((k) => P.free(Q.x + sin(Q.a) * 7 * k, Q.y - cos(Q.a) * 7 * k, P.height(w, mid), .3)) || 1; const x = Q.x, y = Q.y; Object.assign(me, { x: x + sin(Q.a) * 8 * side, y: y - cos(Q.a) * 8 * side }); me.z = W.T.surface(me.x, me.y, P.height(w, mid) + 1); me.a = me.look = atan2(y - me.y, x - me.x);
  S.w = w; S.mid = mid; S.person = (role, ahead, dir, lat = 0) => { const p = P.add(role, w, mid + ahead, dir); Object.assign(p, { lat, grow: 1, v: p.pace, child: false, holds: '', d: hypot(p.x - me.x, p.y - me.y) }); return p; };
  S.dog = (p) => { const d = { with: p, x: p.x + cos(p.a), y: p.y + sin(p.a), z: p.z, a: p.a, v: 0, phase: 0, size: .8, coat: 1 }; P.dogs.push(d); return d; }; S.at = (ahead, off) => { w.line.at(mid + ahead, off, Q); return [Q.x, Q.y, P.height(w, mid + ahead)]; };
  S.goose = (ahead) => { const G = P.geese, [gx, gy, z] = S.at(ahead, .5), f = { p: G.places[0], kind: 'goose', w, s: mid + ahead, side: -1, lane: 1.2, long: 1, x: gx, y: gy, z, on: 'land', birds: [] }; f.birds.push(G.goose(f, [gx, gy])); G.flocks.push(f); G.P = P; f.birds[0].t = 60; return f.birds[0]; };
  S.bird = (kind, ahead, off, on = 'square', up = 0) => { const B = P.birds, [bx, by, z] = S.at(ahead, off), f = { p: { kind, where: on }, kind, K: KIND[kind], x: bx, y: by, z: z + up, on, rest: 60, scares: 0, birds: [] }; const b = { f, sp: f.K.sp, x: bx, y: by, z: z + up, a: 0, v: 0, size: 1, look: 0, state: 'stand', t: 60, peck: 0, yaw: 0, yawTo: 0, step: 0, hop: 0, flap: null, pitch: 0, bank: 0, tone: .5, d: 9 }; f.birds.push(b); B.flocks.push(f); return b; }; return S;
}
const CAST = {
  friends: (S) => [S.person('walk', -3, 1, .4), S.person('walk', 3.2, -1, .4)], mistaken: (S) => [S.person('walk', -3, 1, .4), S.person('visit', 3, -1, .4)], dance: (S) => [S.person('walk', -2.2, 1), S.person('walk', 2.2, -1)], ask: (S) => [S.person('visit', -2.5, 1, .4), S.person('walk', 2.5, -1, .4)],
  cheer: (S) => [S.person('jog', -5, 1, -.5), S.person('walk', 3, -1, .3)], photo: (S) => { S.goose(2); return [S.person('walk', -1.2, 1)]; },
  dogs: (S) => [S.person('dog', -3, 1, .3), S.person('dog', 3, -1, .3)].map((p) => (S.dog(p), p)), hello: (S) => { const q = S.person('dog', 3, -1, .3); S.dog(q); return [S.person('walk', -2.5, 1, .3), q]; }, stubborn: (S) => { const p = S.person('dog', 0, 1); S.dog(p); return [p]; }, brave: (S) => { const p = S.person('dog', -2, 1); S.dog(p); S.goose(2.6).temper = .9; return [p]; },
  forgot: (S) => [S.person('walk', -1, 1)], neighbour: (S) => { const p = S.person('walk', 0, 1); Object.assign(S.me, { x: p.x + cos(p.a) * 7, y: p.y + sin(p.a) * 7 }); S.me.a = S.me.look = p.a + Math.PI; return [p]; },
  crow: (S) => { S.b = S.bird('crow', -4, .8); return [S.person('walk', 0, 1)]; }, ahead: (S) => { S.b = S.bird('pigeon', 1, 0); return [S.person('walk', -2, 1)]; },
  gull: (S) => { const [x, y, z] = S.at(-5, .8), g = S.b = { x, y, z, a: 0, v: 0, vz: 0, bank: 0, flap: 0, beat: 0, power: 0, state: 'stand', wait: 60, size: 1, tone: .4, head: 0, headTo: 0, open: 0, legs: 1, stride: 0, neck: .5, pitch: 0, peck: 0, tread: 1, firm: 1, spot: [x, y, z, 'land'], d: 9 }; S.P.gulls.list.push(g); return [S.person('walk', 0, 1)]; },
  mob: (S) => { S.b = S.bird('crow', 10, 2, 'lamp', 4); const [x, y, z] = S.at(0, 0), g = S.g = { x: x + cos(S.me.look) * 25, y: y + sin(S.me.look) * 25, z: z + 14, a: 1, v: 8.5, vz: 0, bank: 0, flap: 0, beat: 0, power: 0, state: 'glide', wait: 0, size: 1, tone: .4, head: 0, headTo: 0, open: 1, legs: 0, stride: 0, neck: 0, pitch: 0, peck: 0, tread: 0, d: 30 }; S.P.gulls.route(g); S.P.gulls.list.push(g); return [S.person('walk', 1, 1)]; },
};
for (const how of Object.values(HOW).flat()) test(`${how}: begins with who is there, is over soon, and everybody goes on`, () => {
  const S = stage(how), { P, me } = S, cast = CAST[how](S), D = P.director; for (const p of P.list) P.pose(p, 0); D.wait = 0; let scene = null, long = 0, apart = 9, said = 0, fast = 0, was = null, turn = 0, reach = 9, still = 0; const clips = new Set(), old = new Map();
  for (let i = 0; i < 30 * 45; i++) {
    S.step(); if (D.on) { scene = D.on; long += STEP; } if (P.says && P.says !== was && scene) said++; was = P.says; if (!scene && i > 30 * 8) break;
    for (const p of cast) { assert.ok(!p.gone && [p.x, p.y, p.z, p.a].every(Number.isFinite), 'somebody is lost'); clips.add(p.clip); const o = old.get(p); if (o) { fast = max(fast, hypot(p.x + p.ox - o[0], p.y + p.oy - o[1]) / STEP); turn = max(turn, abs(atan2(sin(p.a - o[2]), cos(p.a - o[2]))) / STEP); } old.set(p, [p.x + p.ox, p.y + p.oy, p.a]); for (const q of cast) if (q !== p) apart = min(apart, hypot(p.x + p.ox - q.x - q.ox, p.y + p.oy - q.y - q.oy)); }
    if (S.b && scene && !scene.over) reach = min(reach, how === 'mob' ? hypot(S.b.x - S.g.x, S.b.y - S.g.y, S.b.z - S.g.z) : hypot(S.b.x - cast[0].x, S.b.y - cast[0].y)); if (scene?.over && !D.on) { if (++still > 30 * 6) break; D.wait = 1e9; }
  }
  assert.ok(scene, 'never begins'); assert.ok(scene.over, 'never ends'); assert.ok(long > 2.5 && long < 33, `lasts ${long.toFixed(1)} s`); assert.ok(apart > .45, `${apart.toFixed(2)} m between them`); assert.ok(fast < 4.5, `somebody is thrown about, ${fast.toFixed(1)} m/s`); assert.ok(said || how === 'mob', 'not a word');
  for (const p of cast) { assert.ok(!p.scene && !p.does && p.slow === undefined && p.sway === undefined, 'somebody is kept'); assert.ok(p.v > .5, `somebody stands there for good, ${p.role}`); } for (const d of P.dogs) assert.ok(!d.goal, 'a dog is kept'); assert.ok(cast.every((p) => p.holds !== 'phone'));
  if (how === 'friends' || how === 'mistaken' || how === 'cheer' || how === 'neighbour') assert.ok(clips.has('wave'), 'nobody waves'); if (how === 'photo') assert.ok(clips.has('standPhone'), 'no picture taken'); if (S.b) { assert.ok(reach < 3.2 && reach > .3, `the bird comes to ${reach.toFixed(1)} m`); assert.ok(!S.b.act || how === 'mob', 'the bird is kept'); }
});
