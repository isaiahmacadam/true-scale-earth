// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What is new, on the leaf that opens from the version number at the foot of the start page. The list comes from news.json, which the build
// reads from CHANGELOG.md and the history: tools/number.mjs. Only somebody who opens the leaf fetches it, so the start doesn't wait for it.
import { SOURCE } from '../settings.js';

// how often things change, in one or two sentences
const bare = (d) => d.replace(/, \d+$/, '');                // the year is said once
export const often = (v) => v.updates ? `${v.updates} updates since ${v.since}. ${v.cities.map((c) => `${c.name} changed in ${c.updates} of them, last on ${bare(c.date)}`).join('. ')}.` : 'Not published, only for trying out.';
export async function news(leaf, { el, esc }) {
  const box = leaf.querySelector('.fresh'), v = await fetch('./news.json').then((r) => r.ok ? r.json() : null).catch(() => null); if (!box.isConnected) return;
  if (v) box.append(el(`<p class="often"><b>${esc([v.version, v.date].filter(Boolean).join(', '))}</b><span>${esc(often(v))}</span></p>`)); const list = box.appendChild(el('<div></div>')); let was; const rows = [];
  for (const n of v?.news || []) { if (n.day !== was) rows.push(el(`<h3>${esc(bare(was = n.day))}</h3>`)); rows.push(el(`<p>${esc(n.text)}</p>`)); }
  box.append(el(`<a href="${SOURCE}/blob/main/CHANGELOG.md" target="_blank" rel="noopener">Everything that changed</a>`));
  // nothing on the start page scrolls, so what doesn't fit is left out. Where that leaves nothing, on the smallest phones, first the days and then the count make room
  const count = box.querySelector('.often span'), over = () => leaf.scrollHeight > leaf.clientHeight, texts = rows.filter((r) => r.matches('p'));
  const fill = (all) => { list.replaceChildren(); for (const r of all) { list.append(r); if (over()) { r.remove(); if (r.matches('h3')) break; } } for (const h of list.querySelectorAll('h3')) if (!h.nextSibling?.matches('p')) h.remove(); return !!list.firstChild; };
  const fit = () => { if (!box.isConnected) return seen.disconnect(); if (count) count.hidden = false; if (fill(rows) || fill(texts) || !count) return; count.hidden = true; if (!fill(texts)) count.hidden = false; }, seen = new ResizeObserver(fit);
  seen.observe(leaf.parentElement); fit();
}
