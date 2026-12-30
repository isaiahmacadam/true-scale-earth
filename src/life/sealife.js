// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Everything that lives along the water, in one place: seals, ducks and geese, herons, and the orcas now and then. Which animals
// a city has comes from its wildlife.json. All of them keep their distance and nothing can be hurt. Drawn by world/sealife.js.
import { Geese } from './geese.js';
import { Herons } from './herons.js';
import { Orcas } from './orcas.js';
import { Seals } from './seals.js';
import { Waterbirds } from './waterbirds.js';
import { Waters } from './waters.js';

export class SeaLife {
  constructor(parts, place) {
    const w = this.waters = new Waters(parts, place.keep); this.seals = place.seals && new Seals(w, place.seals); this.birds = place.birds && new Waterbirds(w, place.birds.filter((b) => b.where !== 'path')); this.herons = place.herons && new Herons(w, place.herons); this.orcas = place.orcas && new Orcas(w, place.orcas); this.all = [this.seals, this.birds, this.herons, this.orcas].filter(Boolean); this.watch = place.orcas?.watch;
    const path = (place.birds || []).filter((b) => b.where === 'path'); this.geese = path.length ? new Geese(w, path, this.birds) : null;          // moved by life/people.js, because they are about people
  }
  // Brings a family of orcas past the rider now; false where no water that they use is near
  call(who = 'orcas', me = this.me) { return who === 'orcas' && !!me && !!this.orcas?.call(me.x, me.y); }
  // boats: everything else that moves on the water, each [x, y, height, speed]
  update(dt, me, when, boats = []) {
    this.me = me; const t = this.waters.threats; t.length = 0; if (!me.nobody) t.push([me.x, me.y, me.z, Math.abs(me.v || 0), !me.walk && me.spec?.move && !me.spec.bird ? 1 : 0]); t.push(...boats); this.waters.around(me.x, me.y, dt); for (const a of this.all) a.update(dt, me, when);
  }
}
