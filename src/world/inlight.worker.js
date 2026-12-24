// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Works out the light inside a building beside the game, so that no picture waits for it. See inlight.js.
import { Inlight } from './inlight.js';

globalThis.onmessage = async ({ data }) => {
  try { const l = Object.assign(Object.create(Inlight.prototype), data), light = await l.solve(), feet = l.feet(), { W, D, H, count } = l; postMessage({ size: { W, D, H, count }, light, feet }, [light.buffer, feet.buffer]); } catch (e) { postMessage({ error: String(e?.stack || e) }); }
};
