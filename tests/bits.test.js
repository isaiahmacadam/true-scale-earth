// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import * as THREE from 'three';
import { LONG, after, gently, little, picture, soon, whole } from '../src/core/bits.js'; import { U } from '../src/core/shared.js'; import { Kit } from '../src/world/kit.js'; import { Site } from '../src/world/site.js'; import { bounds } from '../src/world/slim.js';

// a building of `n` boxes, some of them in one plane, on a street of 300 m
const house = (n) => { const s = new Site({ ground: () => 0 }); for (let i = 0; i < n; i++) s.kit.box(1 + i % 7, 2 + i % 5, 3, { c: i % 3 ? '#884433' : '#998877', finish: i % 4 }, (i * 37) % 300, i % 11, (i * 13) % 40); for (let i = 0; i < 90; i++) s.panel([i, 0, 0], [i + 5, 0, 0], [i + 5, 0, 3], [i, 0, 3], { c: '#884433' }); return s; };
const numbers = (g) => { const out = []; g.traverse((o) => { const q = o.geometry; if (q) out.push(Object.entries(q.attributes).map(([k, a]) => [k, a.array.constructor.name, ...a.array]), [...q.index.array], q.userData.steps, o.position.toArray(), o.scale.x, q.boundingBox, q.boundingSphere); }); return out; };

test('a large building comes out the same, at once or a little at a time', () => {
  const at = house(3600).finish(), work = house(3600).finishing(); let n = 0, r; while (!(r = work.next()).done) n++; assert.ok(at.children.length > 1, 'cut into pieces'); assert.ok(n > 60, `${n} pauses`); assert.deepEqual(numbers(r.value), numbers(at));
});
test('all who work in one picture share its few milliseconds, and each gets one step', () => {
  let clock = 0; const now = () => clock, job = (ms) => { const w = (function* () { for (let i = 0; i < 9; i++) { clock += ms; w.n = i + 1; yield; } })(); w.n = 0; return w; }, a = job(1), b = job(1); U.uTime.value += 1; assert.equal(little(a, false, now), false); little(b, false, now); assert.deepEqual([a.n, b.n], [LONG, 1]);
  U.uTime.value += 1; little(b, false, now); little(a, false, now); assert.deepEqual([a.n, b.n], [LONG + 1, 1 + LONG]); assert.equal(little(a, true, now), true); assert.equal(a.n, 9);
});
test('box and ball around a shape are those of three.js, in metres and in small steps', () => {
  const g = new Kit().ball(3, { c: '#888' }, 7, -2, 100).box(1, 2, 3, { c: '#888' }, -4, 0, 90).build(), P = g.attributes.position, small = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(Int16Array.from({ length: 400 }, (_, i) => Math.sin(i * 7) * 32767), 4, true));
  for (const q of [g, small]) { const h = new THREE.BufferGeometry().setAttribute('position', q === g ? P : q.attributes.position); h.computeBoundingBox(); h.computeBoundingSphere(); q.boundingBox = q.boundingSphere = null; whole(bounds(q)); assert.deepEqual([q.boundingBox, q.boundingSphere], [h.boundingBox, h.boundingSphere]); }
});

// While the game runs: first the picture, then the rest. The browser's own way to have a turn later is played by hand here
let turns = []; globalThis.MessageChannel = class { constructor() { this.port1 = {}; this.port2 = { postMessage: () => turns.push(() => this.port1.onmessage({})) }; } }; const turn = () => { for (const f of turns.splice(0)) f(); };
const task = (ms, n = 1e9) => { const w = (function* () { for (let i = 0; i < n; i++) { w.n = i + 1; const t = performance.now(); while (performance.now() - t < ms); yield; } w.end = true; })(); w.n = 0; return w; };
test('in the running game the picture goes out first, and only then somebody looks round and works on what was asked for', () => {
  const said = [], w = task(0, 2), v = task(0, 1); picture(() => { assert.ok(after.running()); assert.equal(little(w), false); assert.equal(little(w), false); said.push('drawn', w.n); }, () => { said.push('round', w.n); little(v); }); assert.deepEqual(said, ['drawn', 0]); turn();
  assert.deepEqual(said, ['drawn', 0, 'round', 0]); assert.ok(w.end && v.end && !after.running()); picture(() => { assert.equal(little(w), true, 'the next picture hears that it is done'); }); turn();
  const now = task(0, 5); picture(() => { assert.equal(little(now, true), true); }); assert.ok(now.end, 'after a jump it is there at once'); turn(); const late = task(0, 1); picture(() => little(late)); picture(() => assert.ok(late.end, 'the browser had no time in between')); turn();
});
test('everybody who asked gets a step after every picture, small things first, and one that fails holds up nobody', () => {
  const all = Array.from({ length: 6 }, () => task(LONG)), small = task(0, 30); for (let i = 1; i < 9; i++) { picture(() => { all.forEach((w) => little(w)); little(small); }); turn(); for (const w of all) assert.ok(w.n >= i, `${w.n} steps after ${i} pictures`); if (i === 2) assert.ok(small.end, 'thirty short steps wait for nobody'); }
  const bad = (function* () { throw new Error('broken on purpose'); })(), good = task(0, 1), say = console.error; let told = 0; console.error = () => told++; try { for (let i = 0; i < 9 && !told; i++) { picture(() => { little(bad); little(good); }); turn(); } } finally { console.error = say; } assert.equal(told, 1); for (let i = 0; i < 9 && !good.end; i++) { picture(() => little(good)); turn(); } assert.ok(good.end); picture(() => {}); turn();
});
test('the faster somebody is, the further ahead walls have to stand', () => { soon.moved(0); const slow = soon.m; soon.moved(1); assert.ok(slow >= 15 && soon.m >= slow + 3 && soon.m < slow + 10); soon.moved(500); assert.equal(soon.m, slow, 'a jump is no speed'); assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /function nearby\(\) \{ look_ = false; soon\.moved\(stood\.distanceTo\(camera\.position\)\); stood\.copy/, 'the game says how far it went'); });
// put together without anybody waiting for it, see main.js
test('what comes later is made at once where a tool moves the game by hand, and little by little once the game runs', async () => {
  const code = `import { gently, picture } from ${JSON.stringify(new URL('../src/core/bits.js', import.meta.url).href)}; import { U } from ${JSON.stringify(new URL('../src/core/shared.js', import.meta.url).href)}; globalThis.document = { hidden: false };
    let steps = 0; const work = function* () { steps = 0; for (let i = 0; i < 9; i++) { const t = performance.now(); while (performance.now() - t < 4); steps++; yield; } return 'made'; };
    const now = gently(work()); if (steps !== 9 || await now !== 'made') throw new Error('not at once: ' + steps);
    const run = setInterval(() => { U.uTime.value += .016; picture(() => {}, null); }, 16); await new Promise((r) => setTimeout(r, 40)); steps = 0; const later = gently(work()); if (steps > 1) throw new Error('all of it in one go: ' + steps);
    if (await later !== 'made' || steps !== 9) throw new Error('not whole'); document.hidden = true; const unseen = gently(work()); if (steps !== 9 || await unseen !== 'made') throw new Error('nobody looks, and it takes its time'); clearInterval(run); process.exit(0);`;
  const { spawnSync } = await import('node:child_process'), r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
});
