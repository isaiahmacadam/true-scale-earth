// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Looking around with the mouse: dragging, the camera locked to the mouse, and giving the pointer back whenever something else needs it.
import test from 'node:test'; import assert from 'node:assert/strict';
const heard = {}, tell = (n, e = {}) => (heard[n] || []).forEach((f) => f(e)); let locked = null, clock = 0, here = true;
globalThis.matchMedia = () => ({ matches: false }); Object.defineProperty(globalThis, 'performance', { value: { now: () => clock }, configurable: true });
globalThis.document = { addEventListener: (n, f) => (heard[n] ||= []).push(f), get pointerLockElement() { return locked; }, hasFocus: () => here, exitPointerLock() { locked = null; tell('pointerlockchange'); } };
const { Mouse, eyes, Reach, MEANT } = await import('../src/play/mouse.js'), { Head } = await import('../src/play/camera.js');
// the city, and a game that a key can pause. gesture: this browser gives the pointer away only after a click or a key
function rig({ refuses = false, plain = false, gesture = false } = {}) {
  for (const n in heard) delete heard[n]; locked = null; clock = 1000; here = true; const seen = [], took = [], o = { asks: 0, paused: false, keys: 0, fresh: false }, el = plain ? {} : { requestPointerLock() { o.asks++; if (refuses || gesture && !o.fresh) { tell('pointerlockerror'); return Promise.reject(new Error('no')); } locked = el; tell('pointerlockchange'); return Promise.resolve(); } };
  const key = () => { if (m.escape()) return; o.keys++; o.paused = !o.paused; }, m = new Mouse(el, { look: (x, y) => seen.push([x, y]), took: (is) => took.push(is), escape: key }), at = (x, y, buttons = 1) => ({ id: 'p1', clientX: x, clientY: y, button: 0, buttons }), frame = () => m.keep(!o.paused);
  const click = () => { o.fresh = true; tell('pointerdown', { pointerType: 'mouse' }); m.down(at(300, 300)); m.up(); frame(); }, moved = (x, y = 0, target = el) => tell('mousemove', { movementX: x, movementY: y, target }); return { m, o, seen, took, at, click, moved, key, frame, let_go: () => { locked = null; tell('pointerlockchange'); } };
}
const sum = (all, i) => all.reduce((n, v) => n + v[i], 0);

test('dragging looks around, right is right and up is up, and neither a drag nor a click takes the pointer', () => {
  const { m, seen, at, o, click, moved, frame } = rig(); frame(); m.move(at(10, 10)); moved(50); assert.equal(seen.length, 0, 'only while a button is held'); m.down(at(100, 100)); m.move(at(300, 60)); m.up(); assert.ok(sum(seen, 0) > .3 && sum(seen, 1) < 0); click(); frame(); assert.equal(o.asks, 0); assert.equal(m.held, null);
});
test('other buttons do nothing, and a button that was let go outside the page is let go here too', () => { const { m, seen, at } = rig(); m.down({ ...at(1, 1), button: 2 }); m.move(at(50, 50)); assert.equal(seen.length, 0); m.down(at(1, 1)); m.move(at(50, 50, 0)); assert.equal(seen.length, 0); assert.equal(m.held, null); });
test('locked to the mouse, the view follows every movement, and a click does nothing', () => {
  const { m, seen, took, click, moved, frame, at } = rig(); m.allow(true); assert.ok(!m.caught, 'not before the settings are closed'); frame(); assert.ok(m.caught); moved(500); assert.equal(seen.length, 0, 'the first report of a browser may be a leap'); moved(40, -10); assert.ok(seen[0][0] > 0 && seen[0][1] < 0); moved(900); assert.ok(seen[1][0] < .4, 'a leap turns no further than a quick hand'); click(); assert.ok(m.caught); assert.equal(m.held, null); m.down(at(0, 0)); m.move(at(90, 0)); assert.equal(seen.length, 2); assert.deepEqual(took, [true]);
  m.allow(false); assert.ok(!m.caught); moved(40); frame(); assert.equal(seen.length, 2); assert.ok(!m.caught); m.down(at(0, 0)); m.move(at(90, 0)); assert.equal(seen.length, 3, 'dragging is back');
});
test('a menu, the map or a pause gets the pointer, and the city has it again afterwards', () => { const { m, o, frame, moved, seen, at } = rig(); m.allow(true); frame(); o.paused = true; frame(); frame(); assert.ok(!m.caught); moved(50); assert.equal(seen.length, 0); m.down(at(0, 0)); m.move(at(9, 0)); m.up(); assert.equal(seen.length, 1, 'dragging works in a pause'); o.paused = false; frame(); assert.ok(m.caught); assert.equal(o.keys, 0, 'and that is no Escape'); });
test('one Escape brings the pointer back and pauses, whether the browser tells about the key or not, and the next one goes on', () => {
  for (const how of ['the page hears the key', 'the browser keeps it', 'the browser first, then the page']) {
    const { m, o, key, let_go, frame } = rig(); m.allow(true); frame(); assert.ok(m.caught); if (how === 'the page hears the key') key(); else let_go(); if (/first/.test(how)) { clock += 20; key(); } frame(); assert.deepEqual([m.caught, o.paused, o.keys], [false, true, 1], how);
    clock += 1000; key(); frame(); assert.deepEqual([m.caught, o.paused, o.keys], [true, false, 2], how);
  }
});
test('another window in front takes the pointer without a pause, and a click brings it back', () => { const { m, o, let_go, frame, click } = rig(); m.allow(true); frame(); here = false; let_go(); frame(); assert.ok(!m.caught && !o.paused); assert.equal(o.asks, 1); here = true; click(); assert.ok(m.caught); });
test('a browser that waits for a click or a key gets asked again at the next one, and until then the view follows all the same', async () => { const { m, o, frame, moved, seen, click } = rig({ gesture: true }); m.allow(true); frame(); await null; await null; assert.ok(!m.caught); for (let i = 0; i < 9; i++) frame(); assert.equal(o.asks, 1, 'not in every picture'); moved(40); assert.equal(seen.length, 1); moved(40, 0, {}); assert.equal(seen.length, 1, 'not over a button'); click(); assert.ok(m.caught); });
test('where the pointer cannot be taken, the view follows without it and nobody asks for ever', async () => { for (const how of [{ refuses: true }, { plain: true }]) { const { m, o, moved, seen, click } = rig(how); m.allow(true); for (let i = 0; i < 30; i++) { click(); await null; await null; } assert.ok(o.asks <= 8 && !m.caught, `${o.asks}`); moved(80); assert.ok(seen.length); } });
test('a hand that rests on the mouse is told from one that reaches for it', () => {
  const far = (n, step) => { const r = new Reach(); let x = 700, y = 400, most = 0; r.move(x, y, 0); for (let i = 1; i <= n; i++) { const [dx, dy] = step(i); x += dx; y += dy; most = Math.max(most, r.move(x, y, i * 16)); } return most; };
  assert.ok(far(600, () => [1, .5]) < MEANT.riding, 'a slow drift, however far it goes'); assert.ok(far(600, (i) => [i % 2 ? 4 : -4, i % 3 ? 2 : -4]) < MEANT.riding, 'trembling'); assert.ok(far(6, () => [12, 0]) > MEANT.riding, 'a tenth of a second of reaching for it'); assert.ok(far(4, () => [2, 1]) > MEANT.standing, 'who stands sees it at once');
  const r = new Reach(); r.move(0, 0, 0); assert.equal(r.move(500, 0, 60000), 500, 'a pointer that comes in from elsewhere');
});
test('hints name only what works', () => { assert.equal(eyes({ lock: true, arrows: true }, 'look'), 'Arrow keys or the mouse look'); assert.equal(eyes({ arrows: true }, 'turn'), 'Arrow keys or dragging with the mouse turn'); assert.equal(eyes({ lock: true }, 'look'), 'The mouse looks'); assert.equal(eyes({}, 'look'), 'Dragging with the mouse looks'); });

const cam = () => ({ fov: 64, position: { set() {} }, rotation: { set(x, y) { this.x = x; this.y = y; } }, updateProjectionMatrix() {} }), DEG = 180 / Math.PI;
const world = (o) => { const c = cam(), r = { a: 0, x: 0, y: 0, z: 0, v: 0, walk: false, steer: 0, lean: 0, pitch: 0, bump: 0, spec: { wheelbase: 1.12 }, t: { surface: () => 0 }, ...o }, h = new Head(c); h.reset(0); const go = (s, more = {}, each) => { for (let t = 0; t < s; t += 1 / 60) { each?.(); h.update(1 / 60, r, { base: 64, ...more }); } return [-(c.rotation.y + Math.PI / 2) * DEG, c.rotation.x * DEG]; }; return { h, r, go }; };
test('the view follows the mouse at once, stops with it, and never turns the head past its limit', () => {
  const { h, r, go } = world(), by = .5; go(.2); h.look(by, 0, r, true); const [soon] = go(.12), [later] = go(.4); assert.ok(soon > by * DEG * .7, `${soon.toFixed(1)}`); assert.ok(Math.abs(later - by * DEG) < 1 && later <= by * DEG + .1, 'no swinging past'); for (let i = 0; i < 40; i++) h.look(.2, 0, r, true); assert.ok(go(1)[0] < 60.5);
});
test('while the mouse looks freely the view stays for three seconds, then comes back softly', () => {
  for (const walk of [true, false]) { const { h, r, go } = world({ walk, v: walk ? 1.6 : 6 }), [, level] = go(1); h.look(0, -.6, r, true); const [, up] = go(1); assert.ok(up - level > 25); assert.ok(Math.abs(go(1.8, { patient: true })[1] - up) < 1.5); assert.ok(Math.abs(go(5, { patient: true })[1] - level) < 1, 'level again'); }
});
