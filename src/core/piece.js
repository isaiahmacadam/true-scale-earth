// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Changes part of a picture that the graphics card already has, without sending the whole of it again. three.js has update ranges for this,
// but Safari sends everything from the start of the picture up to the last row that changed. So the part is handed over as a picture of its own.
import * as THREE from 'three';
const lot = new THREE.Vector2(); let card = null;
export const onto = (renderer) => { card = renderer; };      // once, at the start
// data: w × h dots without a gap, for the place x, y of `map`, which has no smaller copies of itself. A picture that was never sent goes as a whole, so `data` has to be
// in it already then. Without a graphics card, in a test, nothing is sent.
export function piece(map, data, w, h, x, y) { if (!card || !h) return; if (!map.version) { map.needsUpdate = true; return; } const p = new THREE.DataTexture(data, w, h, map.format, map.type); card.copyTextureToTexture(p, map, null, lot.set(x, y)); }
// One layer of an array of pictures, straight from the unpacked picture: no copy of the array stays in the program's memory.
export const layer = (map, image, n) => { card?.copyTextureToTexture(new THREE.Texture(image), map, null, new THREE.Vector3(0, 0, n)); };
