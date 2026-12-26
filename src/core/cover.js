// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Trees cover trees. A forest across the water is a hundred cards deep, and leaves close by lie behind leaves. All of them have soft edges and holes, so the graphics
// card can't tell what stays hidden: it worked out light and shade for every single one, up to 250 times for one dot. So before any of them is coloured, they are
// drawn once with nothing but the question "is this dot closed here?", and only how far away it is gets written down. What lies behind is then left out dot by dot.
//
// That leaves the soft edges: in front of the first closed dot there lie about ten of them in a forest seen from the air, and each was coloured, only to be mixed with the rest. So a `counted` material
// goes further. A dot has four samples, and a leaf that covers half of it takes two of them. In the first look the trees share out the samples, and each keeps how far away its tree is.
// Then only the trees that got one are coloured, once each: those exactly as far away as was written down. From 200 m over Stanley Park an M5 took 20.8 ms for a picture before, and 15.4 after.
import * as THREE from 'three';

export const CLOSED = .85, EARLY = -900;      // from this cover on a dot counts as closed, and is drawn as closed. Before all that has a colour, after the walls of front.js, see order.js
export const CLOSE = `if (diffuseColor.a > ${CLOSED}) diffuseColor.a = 1.;`;      // for the material itself, so that nothing shines through where nothing is drawn behind
// A little further back than it really is, by this share of its distance: two programs never come to quite the same place, and the tree itself has to pass
const BACK = '1e-3', MARK = '#include <alphahash_fragment>', known = new WeakMap();

// Makes a material one whose samples are counted. Both looks have to put a corner at the very same place, to the last digit: that is what `invariant` asks for. Tried on Apple's cards only, and it takes four samples to a dot, so trees.js decides.
// It comes after all that is solid: another way to compare distances ends the collecting, see order.js
export function counted(mat) {
  const was = mat.onBeforeCompile, key = mat.customProgramCacheKey; Object.assign(mat, { transparent: false, depthWrite: false, depthFunc: THREE.EqualDepth }); Object.assign(mat.userData, { counted: true, holes: true });
  mat.onBeforeCompile = (s, r) => { was.call(mat, s, r); s.vertexShader = `invariant gl_Position;\n${s.vertexShader}`; }; mat.customProgramCacheKey = () => key.call(mat) + 'counted'; return mat;
}

// the same material up to where its cover is known. Light, shade and colour after that are left out
export function cover(mat) {
  let c = known.get(mat); if (c) return c; if (mat.transparent) mat.depthWrite = false;      // its soft edge is mixed with what is behind it. If the edge wrote down its distance too, a tree behind it that is drawn later would be missing there: a thin black line
  known.set(mat, c = new THREE.MeshStandardMaterial({ map: mat.map, alphaTest: mat.alphaTest, side: mat.side, colorWrite: false, fog: false, toneMapped: false }));
  const count = c.alphaToCoverage = !!mat.userData.counted;
  c.onBeforeCompile = (s, r) => { mat.onBeforeCompile(s, r); const f = s.fragmentShader, v = s.vertexShader; if (count) { s.fragmentShader = `${f.slice(0, f.indexOf(MARK))} gl_FragColor = vec4(1., 1., 1., diffuseColor.a); }`; return; } s.vertexShader = `${v.slice(0, v.lastIndexOf('}'))} gl_Position.z -= projectionMatrix[3][2] * ${BACK}; }`; s.fragmentShader = `${f.slice(0, f.indexOf(MARK))} if (diffuseColor.a <= ${CLOSED}) discard; gl_FragColor = vec4(1.); }`; };
  c.customProgramCacheKey = () => mat.customProgramCacheKey() + 'cover'; c.userData.holes = c.userData.first = true; return c;
}

// Goes along with `m` in all it does: the same shape, places and number, and never without it. The nearest comes first, because it hides the most
export function covered(m) {
  const c = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, null, 0) : new THREE.Mesh(m.geometry, null), as = (k, get) => Object.defineProperty(c, k, { get, set() {}, configurable: true });
  as('material', () => cover(m.material)); as('visible', () => m.layers.mask !== 0); as('frustumCulled', () => m.frustumCulled); as('renderOrder', () => EARLY - m.renderOrder); if (m.isInstancedMesh) { as('count', () => m.count); as('instanceMatrix', () => m.instanceMatrix); }
  c.onBeforeRender = (...a) => m.onBeforeRender(...a); c.name = 'cover'; m.add(c); return m;
}
