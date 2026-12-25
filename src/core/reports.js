// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Reports from players: what is in one, how it reads as text, where it waits on the device, and how it is sent. The sheet itself is ui/report.js.
// A report is { id, kind, note, facts, picture }. facts is the whole list of what goes along, as pairs of a name and its value: the sheet shows exactly
// this list, and nothing else ever leaves the device. `picture` is what the game showed, as bytes of a JPEG, or null.
import { HOME, INBOX, SOURCE } from '../settings.js';
import { inside } from '../ui/inapp.js';

export const KINDS = { bug: 'Bug', wrong: 'Not accurate', idea: 'Idea', other: 'Other' }, STUCK = 'loading';      // a report from the loading screen is about the loading
export const LETTERS = 2000, MOST = 20;                 // letters in a note, and reports that wait on a device
const LONG = 6000;                                     // letters of an address that GitHub still opens

// The device and the browser in plain words, as somebody would say it. No number that points to one person's device
export function device({ userAgent: ua = '', maxTouchPoints: touch = 0 } = {}) {
  const on = /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) || /Macintosh/.test(ua) && touch > 1 ? 'iPad' : /Android/.test(ua) ? /Mobile/.test(ua) ? 'Android phone' : 'Android tablet' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'Chromebook' : /Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Unknown device';
  const app = inside(ua), [, name, version] = [[/(?:Edg|EdgA|EdgiOS)\/(\d+)/, 'Edge'], [/(?:OPR|OPT)\/(\d+)/, 'Opera'], [/SamsungBrowser\/(\d+)/, 'Samsung Internet'], [/(?:Firefox|FxiOS)\/(\d+)/, 'Firefox'], [/(?:Chrome|CriOS)\/(\d+)/, 'Chrome'], [/Version\/([\d.]+).*Safari/, 'Safari']].map(([look, n]) => [ua.match(look), n, ua.match(look)?.[1]]).find(([m]) => m) || [];
  return [on, app ? `inside ${app}` : name ? `${name} ${version}` : 'unknown browser'].join(', ');
}
// only what is known, in the order in which it is read
export const list = (pairs) => pairs.filter(([, v]) => v).map(([k, v]) => [k, String(v)]);
const fact = (r, k) => r.facts.find(([n]) => n === k)?.[1] || '';
export const title = (r) => [r.kind === STUCK ? 'Trouble loading' : KINDS[r.kind] || 'Report', fact(r, 'Place')].filter(Boolean).join(', ');
export const lines = (r) => r.facts.map(([k, v]) => `${k}: ${v}`).join('\n');
export const text = (all) => all.map((r, i) => [`${all.length > 1 ? `${i + 1}. ` : ''}${title(r)}`, r.note, lines(r)].filter(Boolean).join('\n')).join('\n\n');

// The form on GitHub that fits, filled in. It is public there and needs an account, so people see it and send it themselves
export function github(r) {
  const [form, fields] = r.kind === 'wrong' ? ['mistake', { where: fact(r, 'Place'), what: `${r.note}\n\n${lines(r)}` }] : r.kind === 'idea' ? ['idea', { idea: `${r.note}\n\n${lines(r)}` }] : ['problem', { what: `${r.note}\n\n${lines(r)}`, where: fact(r, 'Place'), device: fact(r, 'Device') }];
  const at = (cut) => `${SOURCE}/issues/new?${new URLSearchParams({ template: `${form}.yml`, ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.slice(0, cut)])) })}`;
  let cut = LETTERS * 2; while (at(cut).length > LONG && cut > 50) cut = Math.floor(cut * .8); return at(cut);
}

// The inbox takes reports from the website only (FROM in inbox/wrangler.json), so a copy anywhere else has none. An inbox on this computer is for trying it out
export const inbox = (from = globalThis.location?.origin, to = INBOX, home = new URL(HOME)) => to && ([home.origin, `https://www.${home.host}`].includes(from) || new URL(to).hostname === 'localhost') ? to : '';
// One after the other, so that whatever has arrived is gone from the device even when the connection breaks off. Gives back how many arrived
export async function send(all, shelf, { to = inbox(), get = fetch } = {}) {
  let n = 0; if (to) for (const r of all) { const { id, kind, note, facts, picture } = r, ok = await get(`${to}report`, { method: 'POST', body: JSON.stringify({ id, kind, note, facts, picture: picture && base64(picture) }) }).then((a) => a.ok, () => false); if (!ok) break; await shelf.drop(id); n++; } return n;
}
export function base64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s); }

// Where they wait: a small database of the browser, because pictures are too large for the settings. A browser that keeps nothing holds them until the page closes: `kept` is false then
export function shelf(db = globalThis.indexedDB) {
  const here = new Map(); let open; const me = {
    kept: true,
    ask(mode, f) { open ||= new Promise((yes, no) => { const q = db.open('tsc', 1); q.onupgradeneeded = () => q.result.createObjectStore('reports', { keyPath: 'id' }); q.onsuccess = () => yes(q.result); q.onerror = q.onblocked = () => no(q.error); }); return open.then((d) => new Promise((yes, no) => { const t = d.transaction('reports', mode), q = f(t.objectStore('reports')); t.oncomplete = () => yes(q.result); t.onerror = t.onabort = () => no(t.error); })); },
    // the newest first
    async all() { const was = me.kept ? await me.ask('readonly', (s) => s.getAll()).catch(() => { me.kept = false; return []; }) : []; return [...was, ...here.values()].sort((a, b) => b.id - a.id); },
    async keep(r) { if (me.kept) try { return await me.ask('readwrite', (s) => s.put(r)); } catch { me.kept = false; } here.set(r.id, r); },
    async drop(id) { here.delete(id); if (me.kept) await me.ask('readwrite', (s) => s.delete(id)).catch(() => {}); },
  };
  return me;
}
