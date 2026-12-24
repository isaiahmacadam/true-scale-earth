// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A graphics card prepares a material only when something is drawn with it for the first time, and the picture waits for that. On a
// first visit nothing is prepared yet, so every new kind of thing around a corner would cost a short stop. Therefore one thing of
// each kind is drawn before the city shows, a few at a time, wherever it stands and whether it is there right now or not.
const FEW = 8, LAYER = 9;

// one thing for each kind: a material with the same sort of shape. What can't be seen right now comes first, the first picture draws the rest
export function kinds(scene) {
  const met = new Map(), there = new Set(); scene.traverseVisible((o) => there.add(o));
  scene.traverse((o) => { if (!o.material || !o.geometry || o.geometry.drawRange.count === 0) return; for (const m of [o.material].flat()) { const k = `${m.uuid} ${!!o.isInstancedMesh} ${o.castShadow} ${Object.keys(o.geometry.attributes).sort()}`; if (!met.has(k) || there.has(o) && !there.has(met.get(k))) met.set(k, o); } });
  return [...new Set(met.values())].sort((a, b) => there.has(a) - there.has(b));
}

// draws these things and nothing else, and leaves everything as it was. `draw` is the game's own, so that the whole way to the screen is prepared
export function only(list, scene, camera, draw) {
  const back = [], put = (o, k, v) => { const was = o[k]; back.push(() => { o[k] = was; }); o[k] = v; }, layer = (o, f) => { const was = o.layers.mask; back.push(() => { o.layers.mask = was; }); f(o.layers); };
  scene.traverseVisible((o) => { if (o.isLight) layer(o, (l) => l.enable(LAYER)); }); layer(camera, (l) => l.set(LAYER));
  for (const o of list) { layer(o, (l) => l.enable(LAYER)); put(o, 'frustumCulled', false); for (let q = o; q; q = q.parent) if (!q.visible) put(q, 'visible', true); if (o.isInstancedMesh && !o.count) put(o, 'count', 1); if (o.geometry.isInstancedBufferGeometry && !o.geometry.instanceCount) put(o.geometry, 'instanceCount', 1); }
  try { draw(); } finally { for (const f of back.reverse()) f(); }
}

// most: ms it may take. The page breathes in between
export async function warm(scene, camera, draw, most = 1500) {
  const list = kinds(scene), end = performance.now() + most; for (let i = 0; i < list.length && performance.now() < end; i += FEW) { only(list.slice(i, i + FEW), scene, camera, draw); await new Promise((go) => setTimeout(go)); }
}
