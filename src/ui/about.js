// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The page "About this city" in the menu: what is measured and what is guessed, the source code, and where everything comes from.
import { HELP, SOURCE } from '../settings.js';
import helped from 'made:helpers';
import { CREDIT, thanks } from './credit.js';

export function about(p, man, { el, esc, apple }) {
  p.append(el(`<h2>About this city</h2>`));
  p.append(el(`<p class="by">${CREDIT}</p>`)); if (helped.length) p.append(el(thanks(helped, esc)));
  const which = document.querySelector('.foot .news')?.textContent; if (which) p.append(el(`<p>${esc(which)}</p>`));
  p.append(el(`<p>Buildings, trees and ground are placed in real metres. Roof heights come from laser scans. Most wall colours are believable guesses until someone records the real ones.</p>`)); if (document.body.classList.contains('is-touch')) p.append(el(`<div><h3>Play full screen</h3><p>${apple ? 'In Safari, tap Share, then Add to Home Screen, and open it from there. Or stay in Safari and turn on your phone’s rotation lock: hold the phone sideways, and the city fills its whole height.' : 'In your browser menu, choose Add to Home screen or Install app, and open it from there.'}</p></div>`));
  p.append(el(`<div><h3>Source code</h3><p><a href="${SOURCE}" target="_blank" rel="noopener">${SOURCE.replace('https://', '')}</a><br>Free to use and change under the GNU Affero licence. <a href="${HELP}" target="_blank" rel="noopener">Help build it</a></p></div>`));
  p.append(el(`<div><h3>Making a film?</h3><p>Go ahead. <a href="${SOURCE}/blob/main/LICENSE-EXCEPTION.md#films-videos-streams-and-pictures" target="_blank" rel="noopener">Credit True Scale Earth</a>, and don’t present it as official.</p></div>`));
  p.append(el('<div><h3>Music in the air</h3><p>Erik Satie, Gymnopédie no. 1, played by Robin Alciatore. Public domain, given by <a href="https://musopen.org" target="_blank" rel="noopener">Musopen</a>.</p></div>'));
  p.append(el(`<div><h3>Sources</h3><ul style="padding-left:18px;margin:0">${man.sources.map((x) => `<li>${/^https:/.test(x.url || '') ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>` : esc(x.name)}. ${esc([x.by, x.surveyed, x.licence].filter(Boolean).join(', '))}</li>`).join('')}</ul></div>`));
}
