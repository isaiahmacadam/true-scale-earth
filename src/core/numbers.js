// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lists of corner numbers (index buffers) that change while they are drawn. Before a browser draws, it looks up which corners the numbers reach. On Apple's devices it can only look into a
// list that was changed in part once the graphics card is done with everything it was given: up to three pictures. So each new street, each person who came near and each house that got
// its details held the picture for 30 to 50 ms: 35 times in 8 seconds with the drone on an M5. A list that is given anew as a whole gets a place of its own, and nobody waits.
import { APPLE } from './order.js';

// Three.js names the whole list together with the part of it that changed (`from`): the whole one is sent
export function sendWhole(gl, on = APPLE) {
  if (!on) return; const part = gl.bufferSubData;
  gl.bufferSubData = function (target, at, data, from, n) { if (target === gl.ELEMENT_ARRAY_BUFFER && from !== undefined) gl.bufferData(target, data, gl.STATIC_DRAW); else if (from === undefined) part.call(gl, target, at, data); else part.call(gl, target, at, data, from, n); };
}
