// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Time of day, sky dome, sun, stars, clouds, weather blending and the environment map.
import * as THREE from 'three';
import { Kept, SPARE, sheetGuard } from '../core/kept.js';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { U, COMMON } from '../core/shared.js';
import { instant, moon, sun } from '../life/calendar.js';
import { fogOf, skyOf } from '../life/skies.js';
import { SkyMap } from './skymap.js';
import { DUSK, USED, airLight, sunThrough, whiteAt } from './air.js';

const D2R = Math.PI / 180, C = (h) => new THREE.Color(h);
// Sun height in degrees -> how bright the sky is low down, how strong the sun is, how much light comes from all around. The eye
// (and a camera) opens up as it gets darker, so this falls far more slowly than the real light does. The colours are not chosen:
// they come from the way sunlight travels through the air (air.js).
const KEYS = [[-18, .0065, 0, .7], [-12, .012, 0, .7], [-8, .032, 0, .7], [-3, .17, 0, 1.05], [1, .33, 1.6, 1.0], [8, .50, 4.3, .88], [20, .57, 5.9, .88], [60, .56, 6.5, .90]];
// Under closed clouds no sun comes through, yet the light is not even: most of it falls from above. So the sun lamp then stands in the
// zenith, with VEIL times the brightness of the sky, and REST of the light from all around stays. What is under a roof, an awning, a tree
// or a car lies in soft shade by itself (veiled() in shared.js). The shade is meant to be soft, so its picture is small and quickly drawn.
// Only what hangs less than LOW metres above the eye counts: the shade of anything higher is too soft to be seen.
const VEIL = 2.7, REST = .68, LEAN = .08, LOW = 9;
const soft = THREE.MathUtils.smoothstep;
// How closed the clouds are, how much of the sun is left, and how much of the light then comes from above. The sun is gone before the lamp moves.
export const grey_ = (cover) => soft(cover, .55, 1), sunLeft = (grey) => Math.max(0, 1 - grey / .45), veilOf = (grey, e) => soft(grey, .45, .75) * soft(e, -2, 2);
const bright = (c) => c[0] * .3 + c[1] * .5 + c[2] * .2;

export class Sky {
  constructor(renderer, scene, opts) {
    this.renderer = renderer; this.scene = scene; this.on = opts; this.year = opts.year; this.day = opts.day; this.hour = 15.5; this.rain = 0; this.fog = 0; this.ground = this.base = 0; this.cloud = .32; this.wet = 0; this.sharp = 2048; this.wide = 170;      // sharp: dots across the sun's shadow, wide: metres it reaches
    this.sun = new SunLight(0xffffff, 3); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.camera.far = 170; s.bias = -.0004; s.normalBias = .05; s.radius = 1.6;
    // without sun and moon, as on a rainy night, nothing has to be drawn for a shadow that nobody sees
    Object.defineProperty(s, 'autoUpdate', { get: () => this.sun.intensity > 0 || !s.map });
    // tall towers stand well outside the shadow range: raise the caster ceiling
    const up = s.updateMatrices.bind(s), dir = new THREE.Vector3();
    s.updateMatrices = (l, cam) => { up(l, cam); if (!cam) return; dir.copy(this.sun.position).normalize(); for (let i = 0; i < s._cameras.length; i++) { const c = s._cameras[i]; c.dot = (c.right - c.left) / s.mapSize.x; c.from = i ? s._cascadeData[i - 1].z : -Infinity; c.to = s._cascadeData[i].y; const more = this.veil ? (cam.matrixWorld.elements[13] + LOW - c.position.y) / dir.y : 380; c.position.addScaledVector(dir, more); c.far = Math.max(60, c.far + more); c.updateProjectionMatrix(); c.updateMatrixWorld(); if (!this.kept.on) c.sheetGuard = sheetGuard(s, c); s._updateMatrix(c, s._matrices[i], s._frustums[i], s._viewports[i]); } };
    scene.add(this.sun); this.kept = new Kept(renderer, scene, this.sun);
    // Drawn after everything solid, at the farthest depth, so it only costs where the sky is really in view.
    const dome = (f, env) => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: !env, uniforms: U, vertexShader: env ? 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 10., 1.); }' : `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 100., 1.);
      #ifdef USE_REVERSED_DEPTH_BUFFER
        p.z = 0.;
      #else
        p.z = p.w;
      #endif
      gl_Position = p; }`, fragmentShader: `varying vec3 vD; ${COMMON} void main(){ vec3 d = normalize(vD); ${f} }` });
    this.mat = dome(`vec4 k = skyMap(d, 0.); vec3 c = mix(skyBase(d), k.rgb, smoothstep(-.002, .004, d.y)); float s = dot(d, uSun), open_ = k.a * k.a;
      c += uSunCol * open_ * (smoothstep(.999985, .999991, s) * 30. + .9 * exp((s - 1.) * 9000.) + .10 * exp((s - 1.) * 700.));      // the sun and the glare around it
      if (uNight > .02 && d.y > 0.) { vec3 q = d * 260.; vec3 i = floor(q); float r = h21(i.xy + i.z * 17.); float st = smoothstep(.45, .0, length(fract(q) - .5)) * step(.9965, r); c += st * uNight * uNight * uNight * (.4 + .6 * h21(i.yz)) * open_ * smoothstep(.02, .3, d.y) * 1.3; }
      // the moon, twice its real size because a screen makes it look small; the real sun lights it, so its phase is right by itself
      vec3 m = d - uMoon * dot(d, uMoon); float w = length(m) / .0092; if (dot(d, uMoon) > 0. && w < 6.) { if (w < 1.) { vec3 n = m / .0092 - uMoon * sqrt(1. - w * w); vec2 q = vec2(dot(n, normalize(cross(uMoon, vec3(0., 1., 0.)))), n.y); c += open_ * smoothstep(1., .93, w) * (smoothstep(-.04, .22, dot(n, uSun)) * mix(.62, 1., smoothstep(.30, .62, fbm(q * 2.6 + 4.))) * vec3(1., .97, .90) * .62 + .004); } c += open_ * uNight * vec3(.75, .85, 1.) * .022 * exp(-w * .9); }
      if (uFog.x > 0.) c = fogged(c, cameraPosition, cameraPosition + d * 5000.);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), this.mat); this.dome.frustumCulled = false; this.dome.renderOrder = 1000; scene.add(this.dome);
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(this.dome.geometry, dome(`vec3 c = d.y > 0. ? skyMap(d, 2.).rgb : mix(uHorizon, vec3(.10, .10, .095) * (uHorizon * .6 + .4 * uSunCol * max(uSun.y, 0.) * .25), smoothstep(0., -.12, d.y));
      c = mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(1.02, 1., .97), .45) * 1.3; gl_FragColor = vec4(min(c, vec3(8.)), 1.);`, true)));
    this.pmrem = new THREE.PMREMGenerator(renderer); this.map = new SkyMap(renderer, opts.size); this.last = null;
  }

  place() {                                            // where the sun and the moon stand over this city on this day, by its own clocks
    const { lat, lon, tz } = this.on, k = `${this.year},${this.day},${this.hour.toFixed(3)}`; if (k === this.when) return this.seen; this.when = k;
    const t = instant(this.year, this.day, this.hour, tz), s = sun(t, lat, lon), m = moon(t, lat, lon), dir = ({ up, az }) => new THREE.Vector3(Math.sin(az) * Math.cos(up), Math.sin(up), -Math.cos(az) * Math.cos(up));
    return this.seen = { E: s.up, dir: dir(s), moon: { dir: dir(m), up: m.up, lit: m.lit, waxing: m.waxing } };
  }

  dots() { return Math.min(this.renderer.capabilities.maxTextureSize / 2, (this.veil > 0 ? Math.max(512, this.sharp / 4) : this.sharp) * (1 + 2 * SPARE)); }
  update(dt, force) {
    const { E, dir, moon: lune } = this.place(), e = E / D2R; let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = THREE.MathUtils.clamp((e - a[0]) / (b[0] - a[0]), 0, 1), num = (k) => a[k] + (b[k] - a[k]) * t;
    const night = THREE.MathUtils.smoothstep(-e, -4, 7), cover = Math.max(this.cloud, this.rain * .97), grey = grey_(cover), amb = num(3), veil = veilOf(grey, e);
    if (this.ofDay !== this.day) { this.ofDay = this.day; this.own = skyOf(this.year, this.day); this.airAt = NaN; } const own = this.own, dust = 1 + (own.dust - 1) * (1 - grey);
    if (!(Math.abs(e - this.airAt) < .1 && dust === this.dust)) {            // the clear sky for this sun: straight up, and low down to the side
      this.airAt = e; this.dust = dust; const S = Math.max(E, DUSK), low = airLight(.06, 0, S, dust), power = num(1) / Math.max(bright(low), 1e-7), c = sunThrough(Math.max(E, .035), .05, dust), top = Math.max(...c);
      this.air = { power: Math.min(power, 4e3), up: airLight(1, Math.sin(S), S, dust), low, glow: airLight(.03, Math.cos(S), S, dust), sun: c.map((v) => (v / top) ** USED) };
    }
    const air = this.air, m = this.map.now, white = whiteAt(e), colour = (u, c, k = air.power) => u.value.setRGB(c[0] * k * white[0], c[1] * k * white[1], c[2] * k * white[2]), l = bright(air.low) * air.power;
    colour(U.uZenith, air.up).lerp(new THREE.Color(.62, .66, .70).multiplyScalar(l * .62 * (1 - .28 * this.rain)), grey); colour(U.uHorizon, air.low).lerp(new THREE.Color(.94, .98, 1.02).multiplyScalar(l * .80 * (1 - .28 * this.rain)), grey); colour(U.uGlow, air.glow);
    const under = this.ground * (1 - THREE.MathUtils.smoothstep(U.uEye.value.y - this.ground, 15, 80)); this.base += (under - this.base) * (force ? 1 : Math.min(1, dt * .15)); U.uFog.value.set(...fogOf(own, this.fog * (1 - this.rain), e, this.hour, this.base, 1 - grey)); U.uNight.value = night; U.uCover.value = cover; U.uRain.value = this.rain; U.uHorizon.value.add(new THREE.Color(.0158, .0146, .0140).multiplyScalar(night));
    this.wet += (Math.max(this.rain > .05 ? 1 : 0, 0) - this.wet) * Math.min(1, dt / (this.rain > .05 ? 6 : 25)); if (force) this.wet = this.rain > .05 ? 1 : 0; U.uWet.value = this.wet;
    U.uHaze.value = THREE.MathUtils.lerp(1.5e-5 + 4.3e-5 * THREE.MathUtils.smoothstep(-e, -16, -4), 4.2e-4, this.rain) + grey * 2.5e-5;
    const moon = e < -2, up = lune.up > .12 && lune.lit > .15; U.uMoon.value.copy(lune.dir); U.uMoonLit.value = lune.waxing ? lune.lit : -lune.lit; const sd = moon ? up ? lune.dir : new THREE.Vector3(-.45, .62, .5).normalize() : dir; U.uSun.value.copy(dir);
    this.sun.position.copy(sd); this.sun.color.copy(moon ? C('#8fa8d8') : new THREE.Color(...air.sun)); this.sun.intensity = moon ? (up ? .05 + .42 * lune.lit : .05) * (1 - grey) * night : num(2) * sunLeft(grey) * 1.05; if (this.sun.intensity < .002) this.sun.intensity = 0; U.uSunCol.value.copy(this.sun.color).multiplyScalar(moon ? 0 : num(2));
    this.shadeDir = sd; this.veil = veil; if (veil > 0) { this.shadeDir = new THREE.Vector3(dir.x * LEAN, 1, dir.z * LEAN).normalize(); this.sun.position.copy(this.shadeDir); this.sun.color.setRGB(.96, 1, 1.03); this.sun.intensity = l * amb * (1 - .28 * this.rain) * VEIL * veil; }
    const s = this.sun.shadow, dots = this.dots(); if (s.mapSize.x !== dots) { s.mapSize.set(dots, dots); s.map?.dispose(); s.map = null; s.normalBias = veil > 0 ? .2 : .05; } s.camera.far = U.uSunFar.value = this.wide;
    const dawn = soft(e, -10, -3) * (1 - soft(e, -1, 4)) * (1 - grey); m.dust = dust; m.ice = own.ice; m.dawn = dawn * num(1) * 3.6; m.low = soft(e, -10, -4) * (1 - soft(e, 7, 22)) * (1 - grey);
    m.power = air.power; m.white.fromArray(white); m.lamp.copy(sd); m.moonlight.copy(C('#8fa8d8')).multiplyScalar(moon && up ? .10 * lune.lit * night : 0);
    // under a low sun most of a city lies in shade, and the eye opens up for it
    const low = THREE.MathUtils.smoothstep(e, -5, 2) * (1 - THREE.MathUtils.smoothstep(e, 8, 26));
    this.exposure = THREE.MathUtils.lerp(1.22, 1.48, night) * (1 + grey * .34 * (1 - night)) * (1 + .46 * low * (1 - .6 * grey)); this.renderer.toneMappingExposure = this.exposure;
    // the hour or the weather jumped: paint the whole sky at once, otherwise a small block of the next one
    const jump = force || !(Math.abs(e - this.shownE) < 2.5 && Math.abs(cover - this.shownC) < .3); if (jump) this.map.stale = true;
    if (!this.map.update((this.clock = (this.clock || 0) + dt) + own.drift, dt)) return; this.shownE = e; this.shownC = cover;
    const key = [e.toFixed(1), dir.x.toFixed(2), cover.toFixed(2)].join();
    if (key !== this.last || force) {
      this.last = key; const tm = this.renderer.toneMapping; this.renderer.toneMapping = THREE.NoToneMapping; const rt = this.pmrem.fromScene(this.envScene, 0, .1, 100); this.renderer.toneMapping = tm;
      this.rt?.dispose(); this.rt = rt; this.scene.environment = rt.texture; this.scene.environmentIntensity = amb * 1.05 * (1 - (1 - REST) * veil); this.dirty = true;
    }
  }
}
