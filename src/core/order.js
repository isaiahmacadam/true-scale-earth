// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// In which order solid things are drawn. The graphics cards of Macs, iPads and phones first collect what is solid and then colour
// only what can be seen. A material with holes in it (a `discard`) ends that: only its colouring shows where the holes are, so everything
// collected before it is coloured at once, also what later stands behind a wall. So whatever has holes comes after all that has none,
// and the sky after everything. The picture stays the same, because each dot still belongs to what is nearest.
//
// These cards leave out what is hidden only as long as nothing speaks against it, and two things did:
// - A loop that the browser can't be sure will end. On Apple's devices it then lets each round write to memory (ANGLE: EnsureLoopForwardProgress), and a surface that writes is coloured even where nothing of
//   it is seen. Measured on an M5: water below a plaza took half of the whole picture. A loop is sure when it counts whole numbers up by one to a fixed
//   number. Counting down, in steps of two, up to a number that is not fixed, or `while` is not. For those there is count() below, and tests/loops.test.js looks at all of them.
// - A change of the way in which distances are compared (depthFunc). All that was collected before it is coloured at once. So everything solid keeps three.js's own way.
// The beginning of a loop from `from` to below `many`, which is never more than `most`. Only Apple's devices get the fixed end: Windows writes a loop with one
// out round by round, and may need minutes to translate that.
export const APPLE = /Mac OS X/.test(globalThis.navigator?.userAgent);
export const count = (i, many, most, from = 0) => APPLE ? `for (int ${i} = ${from}; ${i} < ${most}; ${i}++) { if (${i} >= ${many}) break;` : `for (int ${i} = ${from}; ${i} < ${many}; ${i}++) {`;

export const holes = (mat) => mat.userData.holes ??= mat.alphaTest > 0 || /\bdiscard\b/.test(mat.fragmentShader || '');
// The look at the trees without colour (cover.js) comes even before what is solid, right after the big walls (front.js): the ground below a forest is then coloured only where it shows between the trees
const LAST = 1000, late = (i) => i.renderOrder >= LAST ? 2 : holes(i.material) && !i.material.userData.first ? 1 : 0;
export const solidFirst = (a, b) => a.groupOrder - b.groupOrder || late(a) - late(b) || a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.materialVariant - b.materialVariant || a.z - b.z || a.id - b.id;
