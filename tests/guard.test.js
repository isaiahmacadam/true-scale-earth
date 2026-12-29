// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The start never just sits there: it says what it waits for, tries again, and offers a way on. tools/check-stuck.mjs breaks the real page in each of these ways.
import test from 'node:test'; import assert from 'node:assert/strict'; import vm from 'node:vm'; import { readFileSync } from 'node:fs'; import { createServer } from 'node:http';
import { get, json } from '../src/city/format.js';
const code = readFileSync(new URL('../public/guard.js', import.meta.url), 'utf8');

function page({ search = '', kept = {}, online = true, without = [] } = {}) {
  const heard = {}, body = [], el = () => { const e = { style: {}, kids: [], setAttribute() {}, appendChild(k) { k.parentNode = e; e.kids.push(k); }, removeChild(k) { e.kids.splice(e.kids.indexOf(k), 1); }, noModule: false }; Object.defineProperty(e, 'textContent', { get: () => e.text, set(v) { e.text = v; e.kids.length = 0; } }); return e; }, b = el(); let tick, reloads = 0, beat;
  const w = { document: { hidden: false, body: b, documentElement: { getAttribute: () => null }, createElement: el, querySelectorAll: () => [], currentScript: { src: 'https://city.test/game/guard.js' } }, location: { search, reload() { reloads++; } }, navigator: { onLine: online }, sessionStorage: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); } }, addEventListener: (n, f) => { heard[n] = f; }, setInterval: (f) => { tick = f; }, setTimeout: (f) => f(), SyntaxError, PerformanceObserver: class { constructor(f) { beat = f; } observe() {} }, Worker: 1, DecompressionStream: 1, TransformStream: 1 };
  for (const k of without) delete w[k]; w.window = w; vm.runInNewContext(code, w); const card = () => b.kids[0];
  return { w, heard, kept, wait: (s) => { while (s--) tick(); }, file: () => beat(), get says() { return card()?.kids[0].text; }, get ways() { return card()?.kids[1].kids.map((k) => k.text) || []; }, press: (k) => card().kids[1].kids[k].onclick(), get reloads() { return reloads; } };
}

test('it speaks after a while without a sign of life, then offers a way on, and is quiet as long as something comes', () => {
  const p = page(); p.w.loading.awake(); for (let i = 0; i < 20; i++) { p.wait(15); p.file(); } assert.equal(p.says, undefined);
  p.wait(20); assert.match(p.says, /device is busy/); assert.deepEqual(p.ways, []); p.file(); assert.equal(p.says, undefined, 'it goes on');
  p.w.loading.open(1); p.wait(45); assert.match(p.says, /waiting for the connection/); assert.deepEqual(p.ways, ['Try again', 'Load a lighter city']); p.file(); assert.ok(p.says, 'a button never vanishes under a finger');
  p.press(1); assert.equal(p.reloads, 1); assert.equal(p.kept['tsc.light'], '1'); p.w.loading.done(); assert.equal(p.says, undefined); p.wait(100); assert.equal(p.says, undefined);
});

test('bytes alone cannot hide a stalled start, and the download may still finish', () => {
  const p = page(), loading = p.w.loading; loading.awake(); loading.open(1);
  const bytes = (n) => { while (n--) { p.wait(1); loading.beat(); } };
  bytes(100); loading.beat(true);      // the progress bar moved
  p.w.document.hidden = true; p.wait(200); p.w.document.hidden = false;
  bytes(119); assert.equal(p.says, undefined);
  bytes(1); assert.deepEqual(p.ways, ['Try again', 'Load a lighter city']); assert.equal(p.reloads, 0);
  loading.open(-1); loading.done(); assert.equal(p.says, undefined);
});

test('a page in the background does not count the time, and a page without a connection says so', () => { const p = page({ online: false }); p.w.document.hidden = true; p.wait(99); assert.equal(p.says, undefined); p.w.document.hidden = false; p.wait(20); assert.match(p.says, /offline/); });

test('files that a new version has replaced: the page opens itself afresh once, then it says so', () => {
  const kept = {}, first = page({ kept }); first.heard.load(); assert.equal(first.reloads, 1); assert.equal(first.says, undefined); const second = page({ kept }); second.heard.load(); assert.equal(second.reloads, 0); assert.match(second.says, /did not arrive/); assert.deepEqual(second.ways, ['Try again']);
  const good = page(); good.w.loading.awake(); good.heard.load(); assert.equal(good.reloads, 0);
});

test('a script that an app or an add-on puts into the page has nothing to do with the game, a file of its own does', () => {
  const p = page(), broken = (target, more) => p.heard.error({ target, ...more }), foreign = 'https://connect.app.test/en_US/pcm.js';
  broken({ tagName: 'SCRIPT', src: foreign }); broken({ tagName: 'SCRIPT', src: '' }); broken({ tagName: 'LINK', rel: 'stylesheet', href: 'https://app.test/a.css' }); broken(p.w, { error: new SyntaxError('x'), filename: foreign }); broken(p.w, { error: new SyntaxError('x'), filename: '' }); assert.equal(p.reloads, 0); assert.equal(p.says, undefined);
  broken({ tagName: 'SCRIPT', src: 'https://city.test/game/assets/main-1.js' }); assert.equal(p.reloads, 1); const q = page(); q.heard.error({ target: { tagName: 'LINK', rel: 'stylesheet', href: 'https://city.test/game/assets/main-1.css' } }); assert.equal(q.reloads, 1); const old = page(); old.heard.error({ target: old.w, error: new SyntaxError('x'), filename: 'https://city.test/game/assets/start-1.js' }); assert.match(old.says, /too old/);
});

test('while the page itself is held up a line shows by itself: every second it is told to wait, and it goes with the start', () => {
  const p = page(), made = []; p.w.document.body.animate = 1; const create = p.w.document.createElement; p.w.document.createElement = (t) => { const e = create(t); e.animate = (frames, how) => { const a = { frames, how, currentTime: 5 }; made.push([e, a]); return a; }; return e; };
  p.w.loading.awake(); p.wait(1); const [[line, move]] = made; assert.match(line.text, /very busy/); assert.equal(move.currentTime, 0); assert.equal(move.frames[0].opacity, 0); assert.equal(move.frames[1].opacity, 0); assert.ok(move.how.duration * move.frames[1].offset >= 10000);
  move.currentTime = 900; p.wait(1); assert.equal(move.currentTime, 0); assert.equal(made.length, 1); p.w.loading.done(); p.wait(1); assert.equal(line.parentNode.kids.includes(line), false); p.wait(5); assert.equal(made.length, 1);
});

test('when nothing helps on this device, no later message says otherwise', () => { const p = page({ without: ['DecompressionStream'] }); p.w.loading.fail('The city could not load.', 2); assert.match(p.says, /too old/); const q = page(); q.w.loading.fail('Try again.'); q.w.loading.fail('The city could not load.', 2); assert.match(q.says, /could not load/); });
test('a browser that is too old is told so, and the tools are left alone', () => { for (const k of ['DecompressionStream', 'TransformStream', 'Worker']) assert.match(page({ without: [k] }).says, /too old/); const p = page({ search: '?hold' }); p.w.loading.fail('no'); assert.equal(p.says, undefined); });

test('a request that nothing answers is given up and sent again, and a file that is not there is not asked for twice', async () => {
  let n = 0, none = 0; const s = createServer((q, r) => { if (q.url === '/none') { none++; r.writeHead(404).end(); return; } if (++n === 1) return; if (n === 2) { r.writeHead(200, { 'content-length': 20 }); r.write('{"a"'); return; } r.end('{"a":1}'); }).listen(0); await new Promise((go) => s.once('listening', go)); const at = `http://localhost:${s.address().port}`;
  await assert.rejects(get(`${at}/a`, null, {}, 60), /no answer/); await assert.rejects(get(`${at}/a`, null, {}, 60).then((r) => r.json()), /no answer/); assert.deepEqual(await json(`${at}/a`), { a: 1 }); await assert.rejects(json(`${at}/none`), (e) => e.missing); assert.equal(none, 1); s.closeAllConnections(); s.close();
});

test('a trickle that moves the bar by less than a hundredth is no way forward', async () => {
  const before = globalThis.loading, told = []; globalThis.loading = { beat: (on) => told.push(on) };
  try { const { way } = await import('../src/intro/way.js'); for (let i = 1; i <= 100; i++) way.set('map', i / 1e4); assert.equal(told.length, 100); assert.ok(told.every((on) => !on)); for (let i = 1; i <= 100; i++) way.set('map', .01 + i / 1e3); assert.equal(told.filter(Boolean).length, Math.floor(way.p * 100)); } finally { globalThis.loading = before; }
});
