// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the player's aircraft share: the simple shape from afar, the lights, the shadow on the water and the pilot's screen.
import * as THREE from 'three';
import { U } from '../core/shared.js';
import { kitMaterial } from '../world/kit.js';
import { slim } from '../world/slim.js';

// From far away: one shape in one draw call, in the colour of its coat.
// FAR: m, from here on it is enough. How strong the lens is, as in the camera's matrix: 1 / tan(half the angle up and down). On foot it is 64 degrees. Below 48 go long lenses of the photo mode, the tour behind the title (38), and very wide screens (37 at 32:9)
const FAR = 240;
const FOOT = 1 / Math.tan(Math.PI * 32 / 180), LONG = 1 / Math.tan(Math.PI * 24 / 180);
let mat = null;
export function afar(geo, tone) {
  const m = new THREE.InstancedMesh(slim(geo), mat ||= kitMaterial({ key: 'small', slim: true }), 1), t = new THREE.InstancedBufferAttribute(new Float32Array(4).fill(1), 4), c = new THREE.Color(); m.setMatrixAt(0, new THREE.Matrix4()); geo.setAttribute('tone', t); m.castShadow = m.receiveShadow = true;
  m.tint = (tone) => { c.set(tone); t.set([c.r, c.g, c.b, 1]); t.needsUpdate = true; }; m.tint(tone); return m;
}

// A machine that is simple from afar. What it looks like close up is put together only when somebody comes near, one step on every
// picture, or all at once for somebody who gets in: `steps` are the functions that do it, `made` runs after the last one.
export class Craft {
  steps = []; whole = false; simple = FAR; returnMargin = 0; aboard = false;
  // it is never simple while somebody uses it
  busy() { return this.aboard; }
  // Once a picture, also while everything stands still for a photo. A long lens brings it closer: there it keeps its details until it is as small on the screen as it is from `simple` metres on foot
  look(camera) { const k = camera.projectionMatrix.elements[5]; this.detail(this.busy() || camera.position.distanceTo(this.g.position) < this.simple * (k > LONG ? k / FOOT : 1) - (this.far.visible ? this.returnMargin : 0)); }
  detail(on, now = false) {
    while (on && this.steps.length) { this.steps.shift()(); if (!this.steps.length) { this.whole = true; this.made?.(); this.view(!!this.first); } if (!now) break; }
    on &&= this.whole; this.near.visible = on; this.far.visible = !on;
  }
  // seen from the seat, where the screen is lit, or from outside, where there is glass in the windows
  view(inside) { this.first = inside; if (!this.whole) return; this.outside.visible = !inside; this.inside.visible = inside; }
}

// every painted part: its colours, and which of them wear the coat of this colour
export function coats(g, tone) { const c = new THREE.Color(tone), out = []; g.traverse((o) => { const a = o.geometry?.attributes.color; if (!a) return; const l = []; for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - c.r) + Math.abs(a.getY(i) - c.g) + Math.abs(a.getZ(i) - c.b) < .004) l.push(i); if (l.length) out.push([a, l]); }); return out; }

// How many pixels of the picture one metre covers at a distance of one metre, whatever the screen, the zoom and the quality are
export const pixels = (u) => (r, scene, cam) => { u.value = (r.tall || r.domElement.height) / 2 * cam.projectionMatrix.elements[5]; };

// Lights as [x, y, z, colour, size in metres]; how bright each one is goes into the attribute `on`
export function lamps(list) {
  const b = new THREE.BufferGeometry(), c = new THREE.Color(); b.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((l) => l.slice(0, 3)), 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap((l) => c.set(l[3]).toArray()), 3)); b.setAttribute('size', new THREE.Float32BufferAttribute(list.map((l) => l[4]), 1)); b.setAttribute('on', new THREE.Float32BufferAttribute(list.map(() => 0), 1));
  const px = { value: 900 }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: px }, vertexShader: `uniform float uPx; attribute vec3 color; attribute float size, on; varying vec3 vC; void main(){ vC = color * on; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = on > .01 ? clamp(size * uPx / -p.z, 3. + uPx * .0015, uPx * .1) : 0.; }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float s = pow(1. - d, 2.5); gl_FragColor = vec4(vC * s + vec3(dot(vC, vec3(.33))) * smoothstep(.22, .05, d), 1.); }` }); const p = new THREE.Points(b, m); p.onBeforeRender = pixels(px); p.frustumCulled = false; p.renderOrder = 6; p.visible = false; return p;
}

// Its shadow on the water, which is what tells you how high you are: the outline lying flat, from the points of its right half
export function shade(half) {
  const s = new THREE.Shape(); half.forEach(([x, z], i) => (i ? s.lineTo(x, z) : s.moveTo(x, z))); [...half].reverse().forEach(([x, z]) => { if (z) s.lineTo(x, -z); });
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#020a0d', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 2; m.visible = false; return m;
}
export function cast(s, p) {
  const w = p.fl?.wet, up = w === null || w === undefined ? 0 : p.z - w, sun = U.uSun.value, dim = (1 - U.uCover.value * .75) * (1 - U.uNight.value) * Math.max(0, 1 - up / 260); s.visible = w !== null && w !== undefined && dim > .02; if (!s.visible) return; const k = Math.min(2.2, 1 / Math.max(sun.y, .3)) * (up + 1.4); s.position.set(p.x - sun.x * k, w + .12, -p.y - sun.z * k); s.rotation.y = p.a; s.scale.set(Math.cos(p.pitch), 1, Math.max(.35, Math.cos(p.lean))); s.material.opacity = .3 * dim;
}

// The pilot's screen, w by h metres: the horizon, speed, height above the sea and heading
export class Screen {
  constructor(w, h) { const c = this.c = document.createElement('canvas'); c.width = 512; c.height = 256; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })); }
  show(kmh, night, p) {
    const v = Math.round(kmh), z = Math.round(Math.max(0, p.z - p.sky.sea)), h = Math.round(((90 - p.a * 57.29578) % 360 + 360) % 360), key = `${v} ${z >> 1} ${h} ${night} ${Math.round(p.lean * 40)} ${Math.round(p.pitch * 40)}`; if (key === this.shown) return; this.shown = key; const g = this.c.getContext('2d'), roll = -p.lean, tip = p.pitch * 260;
    g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.fillStyle = '#2f6fa8'; g.fillRect(0, 0, 512, 256); g.translate(256, 128); g.rotate(roll); g.fillStyle = '#6b5236'; g.fillRect(-400, tip, 800, 500); g.fillStyle = '#fff'; g.fillRect(-400, tip - 1.5, 800, 3); g.restore(); g.fillStyle = 'rgba(8,14,18,.62)'; g.fillRect(0, 0, 122, 256); g.fillRect(390, 0, 122, 256); g.fillRect(200, 216, 112, 40); g.strokeStyle = '#ffc94d'; g.lineWidth = 6; g.beginPath(); g.moveTo(186, 128); g.lineTo(230, 128); g.lineTo(256, 144); g.lineTo(282, 128); g.lineTo(326, 128); g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 62px "Barlow Condensed", sans-serif'; g.fillText(v, 61, 146); g.fillText(z, 451, 146); g.font = '600 26px "Barlow Condensed", sans-serif'; g.fillText('km/h', 61, 184); g.fillText('m', 451, 184); g.font = '600 32px "Barlow Condensed", sans-serif'; g.fillText(`${h}°`, 256, 247); this.tex.needsUpdate = true;
  }
}
