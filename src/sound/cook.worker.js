// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Makes the samples of a sound away from the game's own thread, so that the picture never stutters. It is the only place that
// loads the recipes. First it tells the game what there is.
import { cook } from './kitchen.js';
import { RECIPES } from './recipes.js';

postMessage({ table: Object.fromEntries(Object.entries(RECIPES).map(([k, { make, ...r }]) => [k, r])) });
onmessage = ({ data: { key, name, variant } }) => { const d = cook(name, RECIPES[name], variant); postMessage({ key, d }, [d.buffer]); };
