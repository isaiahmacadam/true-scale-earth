// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Who created the project, as it stands on the start page, under "About this city" and on the page for contributors.
// The licence asks every copy to keep it, see LICENSE-EXCEPTION.md. The name and the links have their one home in settings.js.
import { AUTHOR, LINKS } from '../settings.js';

export const CREDIT = `Created by ${AUTHOR}<br>${Object.entries(LINKS).map(([name, to]) => `<a href="${to}" target="_blank" rel="noopener me">${name}</a>`).join(' · ')}`;
// Where it stands: on the start page above the name, and in README.md.
export const OPEN_SOURCE = 'Open source from the start.';
