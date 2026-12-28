// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How many large buildings stand there in a simpler shape than their distance allows. src/world/packed.js swaps the shapes a moment after a jump, so a picture has to wait until this is 0.
// It runs inside the page and may use nothing from outside. eye: where the picture is taken from, dot: metres that a dot of it covers a metre away
export function tooSimple(scene, eye, dot) {
  let n = 0; scene.traverse((o) => { const { whole } = o.userData; if (whole && o.geometry !== whole && whole.boundingBox.clone().applyMatrix4(o.matrixWorld).distanceToPoint(eye) * dot < o.geometry.userData.far.off) n++; }); return n;
}
