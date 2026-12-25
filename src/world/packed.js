// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Large hand-made buildings far away. There only their simple shape is drawn (see afar.js), yet the full one stayed on the graphics card wherever one was: 40 MB for the city,
// a fifth of all shapes. Here the full shape waits packed in a ninth of its bytes, and the simple one takes its place with corners of its own.
// It is the very shape that was drawn anyway, so nobody can see the change. Well before the full one is needed, for the picture or for a shadow, it is unpacked and put back.
import * as THREE from 'three';
import { U } from '../core/shared.js';
import { OFF, handOver, pixel, shadesBox } from './small.js';
import Packer from './packed.worker.js?worker';

export const AWAY = 1.25, BACK = 1.1;      // a shape goes from this many times the distance on from which the next simpler one is drawn, and comes back at that many
const ROOM = [90, 45], IDLE = 40;            // metres that a shadow stays out of sight for the same two; rounds without work until the worker goes, about ten seconds

// Which shape a building needs: 0 the full one, 1 the simple one, 2 only the simplest, for two kilometres and more. `now` is the one it has.
// dot: metres that a dot of the picture covers at the nearest point of the building; next: from how many metres on the simplest is drawn, if there is one; off: the same for the first simple one, which is the simplest already for some towers; shaded(room): does its shadow fall within `room` metres of where it could be seen?
export function level(now, dot, next, shaded, off = OFF) {
  if (dot < off * (now ? BACK : AWAY) || shaded(ROOM[now ? 1 : 0])) return 0; return next && dot > next * (now === 2 ? BACK : AWAY) ? 2 : 1;
}

export class Packed {
  // hire(): the worker. busy(n): called with 1 while a shape is on its way and with -1 when it is there
  constructor({ hire = () => new Packer(), busy = () => {} } = {}) { this.hire = hire; this.busy = busy; this.lots = []; this.todo = []; this.asked = new Map(); this.n = 0; this.idle = 0; this.off = false; }

  // one piece of a large building, just made: packed as soon as the worker has time, from the lists it is made of, for the card may take them over any moment
  add(mesh) {
    const g = mesh.geometry, { position: p, look: l } = g.attributes, { far } = g.userData; if (this.off || !far || !(p.array instanceof Int16Array) || !l) return;
    const lot = { mesh, whole: g, far, now: 0, parcel: null, on: false }; mesh.userData.whole = g; this.lots.push(lot); this.todo.push([lot, [[p.array, p.itemSize], [l.array, l.itemSize], [g.index.array, 1]]]); this.next();
  }
  next() {      // one after the other: every list is copied on its way to the worker
    if (this.packing || !this.todo.length) return; this.packing = true; const [lot, lists] = this.todo.shift();
    this.ask({ lists }).then(({ parcel }) => { lot.parcel = parcel; }).catch(() => {}).then(() => { this.packing = false; this.next(); this.look?.(); });
  }
  ask(what) {
    this.idle = 0; return new Promise((go, no) => {
      if (!this.worker) { try { this.worker = this.hire(); } catch (e) { return this.fail(e, no); } this.worker.onmessage = ({ data }) => { const [ok, bad] = this.asked.get(data.id); this.asked.delete(data.id); data.error ? bad(new Error(data.error)) : ok(data); }; this.worker.onerror = (e) => this.fail(e); }
      this.asked.set(++this.n, [go, no]); this.worker.postMessage({ id: this.n, ...what });
    });
  }
  // without a worker everything stays as it was made. What is packed already comes back with a new one
  fail(e, no) { console.warn('packed', e?.message || e); this.off = !this.lots.some((l) => l.now); this.worker?.terminate(); this.worker = null; no?.(e); for (const [, bad] of this.asked.values()) bad(e); this.asked.clear(); }

  // eyes: where the picture is taken from and where the rider is, in the world of three.js; dot: metres that a dot covers a metre away. Call it a few times a second and after every jump
  update(eyes, dot) {
    if (this.worker && !this.asked.size && !this.todo.length && ++this.idle > IDLE) { this.worker.terminate(); this.worker = null; }
    this.look = () => { for (const lot of this.lots) this.settle(lot, eyes, dot); }; this.look();
  }
  settle(lot, eyes, dot) {
    if (!lot.parcel || lot.on) return; const { mesh, whole, far, now, parcel } = lot; lot.box ||= (mesh.updateWorldMatrix(true, false), whole.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
    const to = Math.min(...eyes.map((e) => level(now, lot.box.distanceToPoint(e) * dot, far.next?.off, (room) => shaded(lot.box, e, room), far.off))); if (to === now) return; lot.on = true; this.busy(1);
    this.ask({ parcel, far: [null, far, far.next][to] }).then((d) => this.swap(lot, to, d)).catch(() => {}).then(() => { lot.on = false; this.busy(-1); });
  }
  swap(lot, to, { lists: [p, l, i], far }) {
    const { mesh, whole } = lot, was = mesh.geometry, g = to ? new THREE.BufferGeometry() : whole; for (const a of [...Object.values(was.attributes), was.index]) a.array = new a.array.constructor(0); was.dispose();
    g.setAttribute('position', new THREE.BufferAttribute(p, 4, true)); g.setAttribute('look', new THREE.BufferAttribute(l, 2)); g.setIndex(new THREE.BufferAttribute(i, 1)); if (to) { g.boundingBox = whole.boundingBox; g.boundingSphere = whole.boundingSphere; g.userData = { far }; }
    mesh.geometry = handOver(g); lot.now = to;
  }
}

// A shadow comes from the sun or the moon, whichever is up
const light = { matrixWorld: new THREE.Matrix4() }, view = { matrixWorld: new THREE.Matrix4() };
const shaded = (box, eye, room) => [U.uSun.value, U.uMoon.value].some((d) => { if (d.y < 0) return false; const e = light.matrixWorld.elements; [e[8], e[9], e[10]] = [d.x, d.y, d.z]; view.matrixWorld.setPosition(eye); return shadesBox(box, view, light, U.uSunFar.value + 20 + room); });

export const packed = new Packed();
// the game's own: looked after whenever the city is told where the rider is
export function mind(city, camera, renderer) { const me = new THREE.Vector3(); packed.busy = (n) => { city.busy += n; }; city.beside = (x, y, up) => packed.update([camera.position, me.set(x, up || camera.position.y, -y)], pixel(renderer, camera)); return packed; }
