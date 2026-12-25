// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shapes of landmarks, balconies and frames of building sites as something solid, for whoever flies close to them: the gull and the drone share
// one set. It is made when the first of them needs it, see skin.js and shelves.js.
import { Shelves } from './shelves.js';
import { Skins, reaches } from './skin.js';

export function feel(game) {
  const r = game.rider, M = game.landmarks; if (!r.skins) { r.skins = new Skins({ places: reaches(M.models), load: (n) => r.skins.frames?.[n] || M.load(n), gone: M.gone, terrain: r.t }); r.skins.shelves = new Shelves(r.city); }
  const s = r.skins; if (!s.frames && game.parks?.sites) { s.frames = game.parks.sites.models(); for (const n in s.frames) s.places[n] = s.frames[n].at; }
  return s;
}
