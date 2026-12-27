// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Apps such as Instagram open links in a small browser of their own. The game runs there as far as that browser can, but it has less room, no full screen and often less memory.
// So a short note offers the way to the normal browser. The city goes on loading behind it, and whoever stays is left alone for the rest of the visit.
const APPS = [[/Instagram/, 'Instagram'], [/Barcelona/, 'Threads'], [/FBAN\/Messenger|MessengerForiOS|Orca-Android/, 'Messenger'], [/FBAN|FBAV|FB_IAB/, 'Facebook'], [/Twitter for/, 'X'], [/BytedanceWebview|musical_ly|trill_/, 'TikTok'], [/LinkedInApp/, 'LinkedIn'], [/Snapchat/, 'Snapchat'], [/Pinterest\//, 'Pinterest']];
export const inside = (agent = navigator.userAgent) => APPS.find(([like]) => like.test(agent))?.[1] || null;

// The address that hands a page over. Android asks for whatever opens web pages. On an iPhone the apps of Meta have a door of their own, and everywhere else there is Safari's.
// None of them is promised by anybody: if the page is still there a moment later, the note says how to do it by hand.
export function door(app, page, agent = navigator.userAgent) {
  const url = page.split('#')[0]; if (/Android/.test(agent)) return `intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
  const own = { Instagram: 'instagram', Threads: 'barcelona' }[app]; return own ? `${own}://extbrowser/?url=${encodeURIComponent(url)}` : url.replace(/^http/, 'x-safari-http');
}

const LEFT = 2500, KEY = 'tsc.stays', kept = { get: () => { try { return sessionStorage.getItem(KEY); } catch { return null; } }, set: () => { try { sessionStorage.setItem(KEY, '1'); } catch { /* then it is asked again */ } } };
export function offer(app = inside(), { page = location.href, root = document.getElementById('ui') } = {}) {
  if (!app || kept.get()) return null; const at = (tag, words, more) => Object.assign(document.createElement(tag), { textContent: words, ...more });
  const box = at('aside', '', { className: 'inapp' }), text = at('p', `The city runs best in your normal browser. This one belongs to ${app} and has less room for it.`), row = at('div', ''), go = at('a', 'Open in my browser', { href: door(app, page), className: 'yes' }), stay = at('button', 'Stay here', { type: 'button' });
  const back = new MutationObserver(() => { if (!box.isConnected) root.append(box); });      // the game draws the start page anew when it arrives
  const away = () => { back.disconnect(); box.remove(); removeEventListener('click', begun, true); }, begun = (e) => { if (e.target.closest?.('.go')) { kept.set(); away(); } };
  go.onclick = () => setTimeout(() => { if (document.hidden) return; text.textContent = 'If nothing opened: tap ⋯ in the corner of this screen and choose to open the page in your browser. Or copy the address and paste it there.'; const copy = at('button', 'Copy the address', { type: 'button', className: 'yes' }); copy.onclick = () => navigator.clipboard?.writeText(page.split('#')[0]).then(() => { copy.textContent = 'Copied'; }, () => { text.textContent = page.split('#')[0]; }); go.replaceWith(copy); }, LEFT);
  stay.onclick = () => { kept.set(); away(); }; row.append(go, stay); box.append(text, row); root.append(box); back.observe(root, { childList: true }); addEventListener('click', begun, true); return box;
}
