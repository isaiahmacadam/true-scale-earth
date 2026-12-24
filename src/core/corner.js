// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Which corner of a triangle speaks for all of it, where a shader asks for one value without blending (`flat`: the kind of ground, the
// style of a wall). WebGL takes the last one, Apple's graphics cards the first. The browser bridges that by writing the list of corners
// anew for everything drawn with such a value, in every picture, which costs time and, in Safari, a lot of memory. Where the browser
// lets us, we take the first one too, and `turned` lists each triangle from its last corner on, so that the same corner speaks.
const FIRST = 0x8E4D;
export function firstCorner(gl) { const x = gl?.getExtension?.('WEBGL_provoking_vertex'); x?.provokingVertexWEBGL(FIRST); return !!x; }
// a, b, c becomes c, a, b, in place: the same triangle, seen from the same side
export function turned(idx) { for (let i = 0; i + 2 < idx.length; i += 3) { const c = idx[i + 2]; idx[i + 2] = idx[i + 1]; idx[i + 1] = idx[i]; idx[i] = c; } return idx; }
