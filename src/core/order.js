// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// In which order solid things are drawn. The graphics cards of Macs, iPads and phones first collect what is solid and then colour
// only what can be seen. A material with holes in it (a `discard`) ends that: only its colouring shows where the holes are, so everything
// collected before it is coloured at once, also what later stands behind a wall. So whatever has holes comes after all that has none,
// and the sky after everything. The picture stays the same, because each dot still belongs to what is nearest.
import { LessDepth } from 'three';

// Macs, iPads and iPhones need one thing more. With smooth edges (four samples for each dot) their cards colour what is hidden after all, as long as
// everything is compared in the same way: "at least as near". Measured on an M5: a hidden sheet cost as much as a visible one, and nothing once the two were
// compared in different ways. So walls and ground ask for "nearer", while what comes before them (front.js) and after them (water, leaves, sky) keeps three.js's
// own way. The sea near the viewer lies below ground and lakes and is drawn after both, so it asks for "nearer" again. The picture only changes where two
// things are exactly as far away. Shop fronts have such places, so they stay as they were.
export const SOLID = { depthFunc: LessDepth };

export const holes = (mat) => mat.userData.holes ??= mat.alphaTest > 0 || /\bdiscard\b/.test(mat.fragmentShader || '');
const LAST = 1000, late = (i) => i.renderOrder >= LAST ? 2 : holes(i.material) ? 1 : 0;
export const solidFirst = (a, b) => a.groupOrder - b.groupOrder || late(a) - late(b) || a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.materialVariant - b.materialVariant || a.z - b.z || a.id - b.id;
