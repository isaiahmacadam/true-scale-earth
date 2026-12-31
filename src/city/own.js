// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What only one city has: its hand-made models, rooms, people, wildlife and dates, the files in cities/<id>/. The program itself knows none of
// them, so it stays as large as it is however many cities there are. tools/own.mjs makes the lists, one for each city.
// own('people.json') is a function that loads the file, or undefined where the city has none; own.all('festive/') are those of all in a folder;
// own.inside is what its rooms.json says, which the start needs at once.
export function listed(id, { files = {}, rooms = {}, trial } = {}) {
  const at = `/cities/${id}/`; return Object.assign((name) => files[at + name], { trial, all: (folder) => Object.keys(files).filter((f) => f.startsWith(at + folder)).map((f) => files[f]), inside: Object.values(rooms)[0] || {} });
}
export async function ownOf(id) { const { default: cities } = await import('own:all/cities'); return listed(id, await cities[id]?.()); }
