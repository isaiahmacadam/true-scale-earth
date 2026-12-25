// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How sure we are about each place, from public/places.json. The game shows this, and tools/check.mjs guards it.
export const LABELS = {
  measured: 'Shapes measured with a laser scan',
  mapped: 'Shapes from official maps, heights not measured',
  estimated: 'Shapes estimated from photos and descriptions',
  doubted: 'Being corrected',
};
const ORDER = ['doubted', 'estimated', 'mapped', 'measured'];

const inside = (ring, x, y) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < (ring[j][0] - ring[i][0]) * (y - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c; return c; };

// a confirmed report lowers the label one step until it is fixed and taken off the list
export function status(area) {
  const open = area.reports?.length > 0, label = ORDER[Math.max(0, ORDER.indexOf(area.label) - (open ? 1 : 0))];
  return { label, text: LABELS[label], checked: !!area.confirmed && !open };
}
// the smaller areas come after the one that covers everything, so the last match counts
export const areaAt = (place, x, y) => place.areas.findLast((a) => a.outline === 'all' || inside(a.outline, x, y));

// everything wrong with one entry of places.json, in plain words
export function problems(id, place, { scan = false, sources = [] } = {}) {
  const bad = [], day = /^20\d\d-\d\d-\d\d$/, link = /^https:\/\//, say = (text) => bad.push(`${id}: ${text}`);
  if (!/^(latest|hidden|building|[0-9a-f]{40})$/.test(place.show)) say('"show" must be latest, building, hidden, or the full id of the last checked commit');
  if (!place.name) say('needs the name that the start page shows');
  if (place.checked !== null && !/^[0-9a-f]{40}$/.test(place.checked)) say('"checked" must be null or the full id of a commit');
  if (place.areas?.[0]?.outline !== 'all') { say('the first area must have the outline "all"'); return bad; }
  for (const a of place.areas) {
    const at = (text) => say(`${a.name || 'an area'} ${text}`), by = a.by || [];
    if (!a.name) at('needs a name');
    if (a.outline !== 'all' && !(a.outline?.length > 2)) at('needs an outline of at least 3 corners');
    if (!['measured', 'mapped', 'estimated'].includes(a.label)) at('must be called measured, mapped or estimated');
    if (a.label === 'measured' && !scan) at('cannot be called measured, because the city has no laser scan');
    if (a.label !== 'estimated' && !sources.includes(a.source)) at('needs a source with the same name as in sources.json');
    if (!a.source || !a.date) at('needs a source and a date');
    if (!by.length || by.some((b) => !b.who || !b.what || !day.test(b.date))) at('must say who added what, and when');
    if (a.confirmed && (!a.confirmed.who || !day.test(a.confirmed.date) || !link.test(a.confirmed.link))) at('needs a name, a date and a link for the person who confirmed it');
    if (a.confirmed && by.some((b) => b.who.toLowerCase() === a.confirmed.who?.toLowerCase())) at('was confirmed by someone who also worked on it');
    if ((a.reports || []).some((r) => !r.what || !day.test(r.date) || !link.test(r.link))) at('has a report without a description, date or link');
  }
  return bad;
}
