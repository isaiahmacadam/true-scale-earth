// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The page on which the maintainer reads the reports. Everything that players wrote is set as plain text, never as part of the page.
export const PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Reports: True Scale Earth</title>
<style>
:root { --ink: #14181b; --soft: #50585d; --paper: #fff; --red: #c8281e; } @media (prefers-color-scheme: dark) { :root { --ink: #f3f2ee; --soft: #aab2b6; --paper: #12171a; --red: #ff6a55; } }
* { box-sizing: border-box; } body { max-width: 860px; margin: 0 auto; padding: 32px 20px 80px; font: 16px/1.5 system-ui, sans-serif; background: var(--paper); color: var(--ink); } h1 { font-size: 26px; margin: 0; } h2 { font-size: 19px; margin: 0; } header, footer { display: flex; flex-wrap: wrap; gap: 6px 20px; align-items: baseline; justify-content: space-between; }
article { padding: 28px 0; border-top: 1px solid color-mix(in srgb, var(--ink) 20%, transparent); } article:first-child { margin-top: 24px; } img { display: block; width: 100%; margin: 12px 0; } p { margin: 8px 0; white-space: pre-wrap; overflow-wrap: anywhere; } time, dt { color: var(--soft); } dl { display: grid; grid-template-columns: auto 1fr; gap: 2px 18px; margin: 12px 0; font-size: 15px; } dd { margin: 0; overflow-wrap: anywhere; }
button { min-height: 44px; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 4px; cursor: pointer; } button:hover { color: var(--red); } input { width: 100%; max-width: 420px; min-height: 48px; margin: 16px 0; padding: 0 14px; border: 1px solid var(--ink); background: none; color: inherit; font: inherit; }
</style></head><body><header><h1>Reports</h1><button id="all" hidden>Copy all as text</button></header><main></main>
<script>
const main = document.querySelector('main'), all = document.getElementById('all'), KINDS = { bug: 'Bug', wrong: 'Not accurate', idea: 'Idea', other: 'Other', loading: 'Trouble loading' };
const make = (tag, text, ...inside) => { const e = document.createElement(tag); if (text) e.textContent = text; e.append(...inside); return e; };
const ask = (path, method) => fetch(path, { method: method || 'GET', headers: { Authorization: 'Bearer ' + (localStorage.getItem('key') || '') } });
const when = (t) => new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }), name = (r) => [KINDS[r.kind] || 'Report', (r.facts.find((f) => f[0] === 'Place') || [])[1]].filter(Boolean).join(', ');
const text = (r) => [name(r) + ' (' + when(r.at) + ')', r.note, ...r.facts.map((f) => f.join(': '))].filter(Boolean).join('\\n');
const copy = (b, t) => navigator.clipboard.writeText(t).then(() => { const was = b.textContent; b.textContent = 'Copied'; setTimeout(() => { b.textContent = was; }, 1500); });
function login(wrong) { const i = make('input'); i.type = 'password'; i.autocomplete = 'current-password'; i.setAttribute('aria-label', 'Key'); main.replaceChildren(make('p', wrong ? 'That key does not fit. Try again.' : 'Enter the key of the inbox. This browser remembers it.'), i); i.onchange = () => { localStorage.setItem('key', i.value.trim()); load(true); }; i.focus(); }
const look = new IntersectionObserver((seen) => { for (const s of seen) if (s.isIntersecting) { look.unobserve(s.target); ask('/picture/' + s.target.dataset.n).then((a) => a.blob()).then((b) => { s.target.src = URL.createObjectURL(b); }); } }, { rootMargin: '600px' });
async function load(tried) {
  const a = await ask('/list').catch(() => null); if (!a) return main.replaceChildren(make('p', 'No connection.')); if (a.status === 401) return login(tried); const list = await a.json(); all.hidden = !list.length; all.onclick = () => copy(all, list.map(text).join('\\n\\n'));
  main.replaceChildren(...list.map((r) => {
    const e = make('article', '', make('header', '', make('h2', name(r)), make('time', when(r.at)))); if (r.note) e.append(make('p', r.note)); if (r.pictured) { const i = make('img'); i.alt = 'What was on the screen'; i.style.aspectRatio = '16 / 9'; i.onload = () => { i.style.aspectRatio = ''; }; i.dataset.n = r.n; e.append(i); look.observe(i); }
    e.append(make('dl', '', ...r.facts.flatMap((f) => [make('dt', f[0]), make('dd', f[1])]))); const c = make('button', 'Copy as text'), d = make('button', 'Done, delete it'); c.onclick = () => copy(c, text(r)); d.onclick = () => { if (d.dataset.sure) return ask('/done/' + r.n, 'POST').then((x) => { if (x.ok) e.remove(); }); d.dataset.sure = 1; d.textContent = 'Press again to delete it'; }; e.append(make('footer', '', c, d)); return e;
  })); if (!list.length) main.append(make('p', 'Nothing has arrived yet.'));
}
load();
</script></body></html>`;
