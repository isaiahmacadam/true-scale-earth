// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The other places that somebody can go to from the start page, out of public/places.json. One that is still being built is offered on your own computer
// and in test versions only: tools/apply-places.mjs takes it out when the website is published.
export const FIRST_PLACE = 'vancouver';
export const offered = (places, here) => Object.entries(places || {}).filter(([id, p]) => id !== here && p.name && p.show !== 'hidden' && /^[a-z0-9-]+$/.test(id)).map(([id, p]) => ({ id, name: p.name, says: p.show === 'building' ? 'Being built' : 'Ready to explore', href: id === FIRST_PLACE ? './' : `./?city=${id}` }));
// index.html opens with the first place. For another one its name stands there from the first moment, read from the address, and its own line follows with the map
export function rename(id, page = document) {
  if (id === FIRST_PLACE) return; const name = id.replace(/(^|-)([a-z])/g, (_, a, b) => (a && ' ') + b.toUpperCase());
  page.title = page.title.replace(/: .*/, `: ${name}`); page.querySelector('.pick').firstChild.data = name; page.querySelector('.city p').textContent = '\u00a0';
}
