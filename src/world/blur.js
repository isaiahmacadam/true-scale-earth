// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A slight blur along the way the picture moves, as in a camera whose shutter is open for a moment. At 30 pictures a second it takes the edge off
// the small jumps from one picture to the next, most of all in a turn. It can't make pictures arrive evenly: that is the work of core/steady.js.
// Each dot is followed back through its distance to where the camera saw it a picture ago. What belongs to the viewer stays sharp: handlebars, a cockpit,
// a plane seen from behind. People and cars are blurred as the street around them is, their own way is left out. Nothing is drawn while the picture
// rests, so standing still and photos are as sharp as ever. Off until somebody switches it on, and not on phones, which do without finish.js.
import * as THREE from 'three';

// share: how much of the way since the last picture is blurred; most: never further than this part of the picture's height, so that a long pause between two pictures is no smear
export const BLUR = { share: .28, most: .0095 };
const LEAST = .7, CUT = { way: 14, turn: .6 };      // dots: a shorter blur can't be seen; metres and radians from one picture to the next: more is a jump to another place and no movement

export const SOFT = `in vec2 v; layout(location = 0) out vec4 o; uniform mat4 uSince; uniform vec4 uMine; uniform vec2 uSize; uniform float uHeld, uShare, uMost;
// 0 for what belongs to the viewer, 1 for the city
float city(vec2 u, float l){ return smoothstep(uHeld, uHeld * 1.35 + .001, l) * smoothstep(uMine.w, uMine.w * 1.35 + .001, distance(spot(u, l), uMine.xyz)); }
float away(ivec2 i){ return min(far_(texelFetch(tDepth, i, 0).r), 6e4); }
void main(){
  ivec2 i = ivec2(gl_FragCoord.xy), m = ivec2(uSize) - 1; o = vec4(texelFetch(tColour, i, 0).rgb, 1.); float l = away(i), free = city(v, l); if (free <= 0.) return;
  vec4 w = uSince * vec4(spot(v, l), 1.); if (w.w < .05) return; vec2 go = (v - w.xy / w.w * .5 - .5) * uSize * uShare; float far = length(go), top = uMost * uSize.y; if (far > top) { go *= top / far; far = top; } go *= free; if (far * free < ${LEAST}) return;
  vec3 s = o.rgb * o.rgb; float all = 1.;      // squared is close to light, so that a lamp stays bright
  for (int k = 0; k < 4; k++) { vec2 at = clamp(gl_FragCoord.xy + go * (float(k < 2 ? k - 2 : k - 1) * .25), vec2(.5), uSize - .5); float c = city(at / uSize, away(ivec2(at))); vec3 q = textureLod(tColour, at / uSize, 0.).rgb; s += q * q * c; all += c; }
  o.rgb = sqrt(s / all);
}`;

const P = new THREE.Vector3(), Q = new THREE.Vector4(), M = new THREE.Matrix4(), CORNERS = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];
// How far the picture has moved at most, in heights of the picture: asked at its middle and corners, very far away and `near` metres off
export function moved(since, lens, aspect, near) {
  let most = 0; for (const [x, y] of CORNERS) for (const l of [near, 5e4]) { Q.set(x * lens.x * l, y * lens.y * l, -l, 1).applyMatrix4(since); if (Q.w < .05) continue; most = Math.max(most, Math.hypot((x - Q.x / Q.w) * aspect, y - Q.y / Q.w) / 2); } return most;
}

export class Blur {
  // mine(): what belongs to the viewer. held: everything nearer than this many metres, x, y, z and r: a ball in the scene around the own vehicle
  constructor(finish, mine) {
    this.f = finish; this.mine = mine; this.on = false; this.share = BLUR.share; this.most = BLUR.most; this.last = new THREE.Matrix4(); this.at = new THREE.Vector3(); this.turn = new THREE.Quaternion(); this.fresh = true;
    this.mat = finish.make(finish.reads + SOFT); this.u = { uSince: { value: new THREE.Matrix4() }, uMine: { value: new THREE.Vector4() }, uHeld: { value: 0 }, uShare: { value: 0 }, uMost: { value: 0 } }; Object.assign(this.mat.uniforms, this.u);
    const { r, quad, scene, cam } = finish, t = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), was = r.getRenderTarget(), had = quad.material; quad.material = this.mat; for (const to of [null, t]) { r.setRenderTarget(to); r.compile(scene, cam); } quad.material = had; r.setRenderTarget(was); t.dispose();      // ready before the first ride needs it, on the screen and in a picture of its own
  }
  // Asked once for each picture, after finish.js has set the lens: has the picture moved so far that somebody could see the blur?
  moves(camera) {
    if (!this.on || camera.layers.mask !== 1) { this.fresh ||= !this.on; return false; }      // a few things drawn alone, to get them ready, are no picture (core/warm.js)
    const { u, last, at, turn, f } = this, lens = f.u.uLens.value, cut = this.fresh || at.distanceTo(camera.position) > CUT.way || turn.angleTo(camera.quaternion) > CUT.turn;
    u.uSince.value.multiplyMatrices(last, camera.matrixWorld); last.multiplyMatrices(camera.projectionMatrix, M.copy(camera.matrixWorld).invert()); at.copy(camera.position); turn.copy(camera.quaternion); this.fresh = false; if (cut) return false;
    const { held = 0, x, y, z, r = 0 } = this.mine() || {}; u.uHeld.value = held; if (r) { P.set(x, y, z).applyMatrix4(M); u.uMine.value.set(P.x, P.y, P.z, r); } else u.uMine.value.set(0, 0, 0, 0);
    u.uShare.value = this.share; u.uMost.value = this.most; return moved(u.uSince.value, lens, f.w / f.h, 2) * f.h * this.share >= LEAST;
  }
  // straight to the screen where nothing else follows, otherwise into a picture of its own for the next step
  draw(to) { this.f.pass(this.mat, to); return to; }
}
