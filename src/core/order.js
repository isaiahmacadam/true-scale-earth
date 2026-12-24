// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// In which order solid things are drawn. The graphics cards of Macs, iPads and phones first collect what is solid and then colour
// only what can be seen. A material with holes in it (a `discard`) ends that: only its colouring shows where the holes are, so everything
// collected before it is coloured at once, also what later stands behind a wall. So whatever has holes comes after all that has none,
// and the sky after everything. The picture stays the same, because each dot still belongs to what is nearest.
export const holes = (mat) => mat.userData.holes ??= mat.alphaTest > 0 || /\bdiscard\b/.test(mat.fragmentShader || '');
const LAST = 1000, late = (i) => i.renderOrder >= LAST ? 2 : holes(i.material) ? 1 : 0;
export const solidFirst = (a, b) => a.groupOrder - b.groupOrder || late(a) - late(b) || a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.materialVariant - b.materialVariant || a.z - b.z || a.id - b.id;
