// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Buildings whose lights change colour at night: slow fades through a few colours, each held for a while, never a flash.
// The water mirrors the same colours, see water.js. Colours, times and dates of a city are in cities/<id>/lights.json.
import * as THREE from 'three';

// uShowAt: middle east and north, radius, height above which it is lit; uShowCol: its colour now, black when nothing is there
const MOST = 3, all = new Map();
export const SHOW = { uShowAt: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, uShowCol: { value: Array.from({ length: MOST }, () => new THREE.Color(0, 0, 0)) } };
export const SHOWN = /* glsl */`uniform vec4 uShowAt[${MOST}]; uniform vec3 uShowCol[${MOST}];
// the coloured light of whatever stands at a place, z up; w: how much of it is such a building
vec4 shown(vec3 p){ vec4 c = vec4(0.); for (int i = 0; i < ${MOST}; i++) { vec4 b = uShowAt[i]; if (b.z > 0.) { float k = (1. - smoothstep(b.z, b.z + 8., distance(p.xy, b.xy))) * smoothstep(b.w - 3., b.w + 3., p.z); c += vec4(uShowCol[i] * k, k); } } return c; }`;

// Which day it is in the game, for what a model shows on certain days only. flames: when the burners of a
// cauldron are lit, [month, date, from, to] by the clock there. Filled in by moments.js.
export const today = { month: 0, date: 0, hour: 0, flames: [] };

// Special days: other colours for a while, [red, green, blue] from 0 to 1 each, or null for the usual ones. For one building by
// its name in lights.json, or for all of them. The change is a fade as well.
export function setColours(list, name) { for (const [k, s] of all) if (!name || k === name) s.set(list); }

export class Show {
  // colours: [red, green, blue] of the light from 0 to 1, hold and fade: seconds
  constructor({ colours, hold, fade }, name) { this.usual = this.list = colours; this.old = null; if (name) all.set(name, this); this.hold = hold; this.fade = fade; this.now = new THREE.Color(); this.at(0); }
  at(t) {
    const one = this.hold + this.fade, n = this.list.length, i = Math.floor(t / one), k = Math.max(0, (t - i * one - this.hold) / this.fade), e = k * k * (3 - 2 * k), a = this.list[i % n], b = this.list[(i + 1) % n];
    return this.now.setRGB(...a.map((v, j) => v + (b[j] - v) * e));
  }
  // let the water mirror it: a round building at x, y, lit above z, as bright as `power`
  mirrored(x, y, r, z, power) { const at = SHOW.uShowAt.value, i = at.findIndex((v) => !v.z || v.x === x && v.y === y); if (i < 0) throw new Error('no room for another changing light, see MOST in show.js'); at[i].set(x, y, r, z); this.water = SHOW.uShowCol.value[i]; this.power = power; return this; }
  set(list) { const next = list?.length ? list : this.usual; if (next !== this.list) { this.list = next; this.old = { c: this.now.clone(), t: null }; } }
  update(t) {
    this.at(t); const o = this.old; if (o) { o.t ??= t; const k = Math.min((t - o.t) / this.fade, 1); this.now.lerp(o.c, 1 - k * k * (3 - 2 * k)); if (k === 1) this.old = null; }
    this.water?.copy(this.now).multiplyScalar(this.power);
  }
}
