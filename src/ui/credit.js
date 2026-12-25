// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Who created the project, as it stands on the start page, under "About this city" and on the page for contributors.
// The licence asks every copy to keep it, see LICENSE-EXCEPTION.md. The name and the links have their one home in settings.js.
import { AUTHOR, LINKS } from '../settings.js';

export const CREDIT = `Created by ${AUTHOR}<br>${Object.entries(LINKS).map(([name, to]) => `<a href="${to}" target="_blank" rel="noopener me">${name}</a>`).join(' · ')}`;
// Everybody else who helped, below that: all names side by side in one size, and nothing while there is nobody. They come from tools/helpers.mjs.
// Names of people stand here and on the page for contributors, never in the city itself
export const thanks = (names, esc) => names.length ? `<div class="with"><h3>With help from</h3><ul>${names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>` : '';
// Where it stands: on the start page above the name, and in README.md.
export const PLEDGE = 'Open source from the start.';
