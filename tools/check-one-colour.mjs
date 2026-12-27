// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Does tools/views.mjs notice a picture on which nothing was drawn, and does it let a dark one pass? Tried in a real browser, under the rules that the website's build
// gives its page (tools/policy.mjs): what they forbid fails only there. Takes a few seconds and needs no build. usage: node tools/check-one-colour.mjs
// It needs Playwright, which is not part of this project: npm install --no-save playwright. CHROME names a browser to use.
import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import { oneColour } from './one-colour.mjs'; import { policy } from './policy.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), page_ = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${policy()}"><title>one color</title>`;
const server = createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(page_); }).listen(0, '127.0.0.1'); await new Promise((ok) => server.once('listening', ok));
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] }), page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/`);
// [what, the ground, a patch on it: its color, place and size, is it all one color?]
const TRY = [['black', '#000', null, true], ['orange', '#c87828', null, true], ['a dim lamp at night', '#000', ['#1e1a10', 700, 300, 3, 3], false], ['almost black, with one small gray patch', '#010101', ['#808080', 8, 8, 8, 8], false], ['a sky that hardly changes', '#6a8fc0', ['#6c91c2', 0, 0, 1200, 200], false]]; let wrong = 0;
for (const [what, ground, patch, want] of TRY) {
  const url = await page.evaluate(([ground, patch]) => { const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 630 }), g = c.getContext('2d'); g.fillStyle = ground; g.fillRect(0, 0, 1200, 630); if (patch) { g.fillStyle = patch[0]; g.fillRect(...patch.slice(1)); } return c.toDataURL('image/jpeg', .92); }, [ground, patch]);
  const is = await page.evaluate(oneColour, url).catch((e) => e.message.split('\n')[0]); if (is !== want) wrong++; console.log(`${is === want ? 'ok   ' : 'WRONG'} ${what}: ${is === true ? 'nothing was drawn' : is === false ? 'a picture' : is}`);
}
await browser.close(); server.close(); process.exitCode = wrong ? 1 : 0;
