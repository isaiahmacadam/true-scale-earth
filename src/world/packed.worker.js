// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Packs the shapes of large buildings and unpacks them again, beside the game, so that no picture waits for it. See packed.js.
import { farther, pack, unpack } from './parcel.js';

globalThis.onmessage = async ({ data: { id, lists, parcel, far } }) => {      // lists to pack, or a parcel to unpack: whole, or only the simple shapes in it from `far` on
  try {
    if (lists) return postMessage({ id, parcel: await pack(lists) });
    let all = await unpack(parcel), less; if (far) { less = farther(all.map((a, i) => [a, parcel[i].w]), far); all = less.lists.map(([a]) => a); } postMessage({ id, lists: all, far: less?.far }, all.map((a) => a.buffer));
  } catch (e) { postMessage({ id, error: String(e?.stack || e) }); }
};
