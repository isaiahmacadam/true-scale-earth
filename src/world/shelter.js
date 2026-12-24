// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What keeps the rain off: whatever stands above the viewer. From time to time the nearby city is drawn once from straight above, as if
// the sun stood in the zenith, and the rain in rain.js leaves out every drop below what that picture shows. So each roof, canopy, bridge,
// awning and glass hall works by itself, and nobody has to list them. Trees let rain through. Loaded when it first rains.
import * as THREE from 'three';

const REACH = 13, STEP = 5, UP = 60, DOWN = 14;        // metres: how far rain is drawn, how far you go before a new picture, how high and deep it looks (rain is drawn 8 m up and down)
const OFTEN = 100, SELDOM = 2000;                      // ms: never sooner than this, and at the latest after that, since cars move and tiles arrive

export class Shelter {
  // on: the uniforms { map, matrix, on } of the rain
  constructor(renderer, scene, on) {
    const l = this.light = new THREE.DirectionalLight(), s = l.shadow, half = REACH + STEP + 1; s.mapSize.set(256, 256); s.autoUpdate = false; Object.assign(s.camera, { left: -half, right: half, top: half, bottom: -half, near: 0, far: UP + DOWN });
    this.at = new THREE.Vector3(1e9, 0, 0); this.when = -1e9; this.on = on; this.scene = scene;
    // the picture is taken together with the sun's shadows, just before the scene itself is drawn
    const maps = renderer.shadowMap, sun = maps.render.bind(maps); maps.render = (lights, what, camera) => { sun(lights, what, camera); if (what === scene && maps.enabled && maps.autoUpdate && this.due(camera.position)) this.look(sun, camera); };
  }
  due(p) { const now = performance.now(), d = Math.hypot(p.x - this.at.x, p.z - this.at.z), dy = Math.abs(p.y - this.at.y); return this.on.raining() && now - this.when > OFTEN && (d > STEP || dy > STEP || now - this.when > SELDOM); }
  look(draw, camera) {
    const { light: l, scene } = this, p = camera.position, back = []; this.at.copy(p); this.when = performance.now();
    l.position.set(p.x, p.y + UP, p.z); l.target.position.set(p.x, p.y, p.z); l.updateMatrixWorld(); l.target.updateMatrixWorld();
    // trees and people have a shadow of their own kind, and are left out; clear glass throws no shadow, but it keeps rain off
    scene.traverseVisible((o) => {
      if (!o.isMesh) return; const cast = o.castShadow, want = !o.customDepthMaterial && (cast || !!o.userData.roofing), m = o.material; if (cast !== want) { o.castShadow = want; back.push(() => { o.castShadow = cast; }); }
      if (want && m.shadowSide !== THREE.DoubleSide) { const side = m.shadowSide; m.shadowSide = THREE.DoubleSide; back.push(() => { m.shadowSide = side; }); }      // a roof may be a single sheet
    });
    l.shadow.needsUpdate = true; draw([l], scene, camera); for (const f of back) f();
    this.on.map.value = l.shadow.map.depthTexture; this.on.matrix.value.copy(l.shadow.matrix); this.on.on.value = 1;
  }
}
