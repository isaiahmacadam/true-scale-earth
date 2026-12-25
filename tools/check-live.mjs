// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Looks at the website itself, right after a version went online: every address answers, http and www lead to the one https address,
// and the game starts in a real browser without an error. The visit isn't counted.
// usage: node tools/check-live.mjs [address] [--no-browser]        The browser needs Playwright and Chrome, as in .github/workflows/publish.yml
import { HOME } from '../src/settings.js';

const at = process.argv.slice(2).find((a) => !a.startsWith('--')) || HOME, own = at === HOME, wait = (s) => new Promise((r) => setTimeout(r, s * 1000)); let wrong = 0;
const say = (ok, text) => { if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${text}`); }, ask = (url, how) => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30000), ...how }).catch((e) => ({ ok: false, status: String(e.cause?.code || e.message), headers: new Headers(), text: async () => '' }));

// the network that hands out the files can need some minutes until it shows the new version everywhere
let page = '', scripts = []; for (let i = 0; i < 20; i++) { page = await (await ask(at)).text(); scripts = [...page.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1]); if (scripts.some((s) => /\/main-|\/index-|\/start-/.test(s))) break; await wait(15); }
say(scripts.length > 2, `the start page names ${scripts.length} files of its own`); say(page.includes('Content-Security-Policy'), 'the start page says what it may load');
say(/class="news"[^>]*>Version \d+\.\d+</.test(page), `the start page says which version it is: ${page.match(/class="news"[^>]*>([^<]*)/)?.[1] || 'nothing'}`);
const city = 'data/vancouver/', help = await (await ask(new URL('contribute/', at))).text(), files = [...scripts, 'places.json', 'news.json', 'licences.txt', 'app.webmanifest', 'preview.jpg', ...['city.json', 'terrain.bin', 'streets.bin', 'maps.bin', 'sketch.json', 'beaches.bin', 'porches.bin'].map((f) => city + f)];
say(/<title>[^<]*True Scale Earth/.test(help), 'the page for contributors answers'); const theirs = [...help.matchAll(/(?:src|href)="([^"#:]+\.\w{2,5})"/g)].map((m) => new URL(m[1], new URL('contribute/', at)).href), lost = [];
for (const f of new Set([...files.map((f) => new URL(f, at).href), ...theirs])) { const r = await ask(f, { method: 'HEAD' }); if (!r.ok) lost.push(`${r.status} ${f}`); } say(!lost.length, `${new Set([...files, ...theirs]).size} files asked for, ${lost.length} missing${lost.length ? `: ${lost.join(', ')}` : ''}`);
const none = await ask(new URL(`${city}tiles/none.bin`, at)); say(none.status === 404, `a file that isn't there is missed: ${none.status}`);     // otherwise a running game doesn't notice a new map
// the picture that a shared link shows, asked for as X asks: a real JPEG at the address the page names, not too large for any chat
const named = page.match(/name="twitter:image" content="([^"]+)"/)?.[1], shown = named && await ask(own ? named : new URL('preview.jpg', at), { headers: { 'user-agent': 'Twitterbot/1.0' } }), bytes = shown?.ok ? new Uint8Array(await shown.arrayBuffer()) : [];
say(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.length < 5e6 && /^image\/jpeg/.test(shown.headers.get('content-type')), `a shared link shows a picture: ${named || 'none is named'}, ${shown?.status}, ${shown?.headers?.get('content-type')}, ${Math.round(bytes.length / 1024)} KB`);
if (own) for (const from of [at.replace('https:', 'http:'), at.replace('//', '//www.')]) { let url = from, r; for (let i = 0; i < 4; i++) { r = await ask(url); if (r.status < 300 || r.status > 399) break; url = new URL(r.headers.get('location'), url).href; } say(r.ok && url === at, `${from} leads to ${url}, ${r.status}`); }

if (!process.argv.includes('--no-browser')) {
  const { chromium } = await import('playwright'), browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), tab = await browser.newPage({ viewport: { width: 640, height: 400 }, reducedMotion: 'reduce' }), bad = [];
  await tab.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true })); tab.on('pageerror', (e) => bad.push(e.message)); tab.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()); }); tab.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  try {
    await tab.goto(at); await tab.waitForFunction(() => document.querySelector('.go.ready'), null, { timeout: 360000, polling: 500 }); say(await tab.evaluate(() => !!document.querySelector('.start .pick')), 'the start page has the list of cities'); await tab.evaluate(() => document.querySelector('.go').click());
    await tab.waitForFunction(() => !document.getElementById('ui').classList.contains('title'), null, { timeout: 480000, polling: 500 }); say(true, 'the game loads and starts');
  } catch (e) { say(false, `the game doesn't start: ${e.message.split('\n')[0]}`); }
  say(!bad.length, `${bad.length} errors in the browser${bad.length ? `: ${[...new Set(bad)].join(' | ').slice(0, 1200)}` : ''}`); await browser.close();
}
process.exitCode = wrong ? 1 : 0;
