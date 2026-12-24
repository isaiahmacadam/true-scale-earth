// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Saves every sound of the game as a WAV file, also those that rest, and makes a page with a play button for each: before your
// change, after it, and what the sound measures. An agent that can hear opens the files, a person opens index.html,
// or some.html when only some were asked for.
// usage: node tools/hear.mjs <folder outside the project> [gull "lap=Water against a moored boat" ...] [--against main]
//        the words behind = stand on the page instead of the name, for a person who doesn't know the names
//        without names it takes all sounds but the notes of the instruments. To hear them in the city, see tools/listen.mjs
import { execFileSync } from 'node:child_process'; import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { basename, join, resolve } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), args = process.argv.slice(2), i = args.indexOf('--against'), AGAINST = i < 0 ? 'main' : args.splice(i, 2)[1], [folder, ...asked] = args, words = Object.fromEntries(asked.filter((n) => n.includes('=')).map((n) => [n.slice(0, n.indexOf('=')), n.slice(n.indexOf('=') + 1).trim()])), names = asked.map((n) => n.split('=')[0]);
if (!folder || `${resolve(folder)}/`.startsWith(resolve(root) + '/')) { console.error('Name a folder outside the project: it holds no sound files. Example: node tools/hear.mjs ../sounds'); process.exit(1); }
const git = (...a) => execFileSync('git', a, { cwd: root, maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'ignore'] }), NOTE = /^(pluck|piano|cloud)-\d+$/, VARIANTS = 4;
// sounds that are not in recipes.js, because one place or one thing makes them
const ELSEWHERE = [['src/world/sealife.js', (m) => ({ 'orca-breath': m.BLOW })], ['src/world/fireshow.js', (m) => ({ 'firework-boom': m.boom, 'firework-lift': m.lift, 'firework-crackle': m.crackle })], ['cities/vancouver/models/city-sounds.js', (m) => ({ gun: m.gun, 'noon-horns': m.horns })], ['cities/vancouver/rooms/wrong-name-coffee.js', (m) => m.SOUNDS]];

async function soundsOf(dir) {
  const load = (f) => import(pathToFileURL(join(dir, f)).href), { RECIPES } = await load('src/sound/recipes.js'), { RESTING } = await load('src/sound/mixer.js'), { RATE, cook, rms } = await load('src/sound/kitchen.js'), all = { ...RECIPES };
  for (const [f, pick] of ELSEWHERE) try { for (const [k, r] of Object.entries(pick(await load(f)) || {})) if (r) all[k] = r; } catch { console.log(`note  the sounds in ${f} could not be read`); }
  return { all, RESTING, RATE, cook, rms };
}
export function wav(d, rate) { const b = Buffer.alloc(44 + d.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + d.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(d.length * 2, 40); d.forEach((v, k) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + k * 2)); return b; }
// A single sound: its versions one after the other with a pause, as the game picks one by chance. A loop: three times round, so that a seam is heard.
function clip({ RATE, cook }, name, r) { const list = r.loop ? Array(3).fill(cook(name, r)) : Array.from({ length: VARIANTS }, (_, v) => cook(name, r, v)), gap = r.loop ? 0 : RATE * .6 | 0, d = new Float32Array(list.reduce((n, l) => n + l.length + gap, 0)); let at = 0; for (const l of list) { d.set(l, at); at += l.length + gap; } return d; }

mkdirSync(folder, { recursive: true }); const now = await soundsOf(root); let old = null, tmp = null;
try {
  try { const base = String(git('merge-base', AGAINST, 'HEAD')).trim(); mkdirSync(join(root, '.cache'), { recursive: true }); tmp = mkdtempSync(join(root, '.cache/hear-')); execFileSync('tar', ['x', '-C', tmp], { input: git('archive', base, 'package.json', 'src', 'cities/vancouver/models', 'cities/vancouver/rooms') }); old = await soundsOf(tmp); } catch { console.log(`note  "${AGAINST}" was not found, so there is nothing to compare with`); }
  const unknown = names.filter((n) => !now.all[n]); if (unknown.length) { console.error(`There is no sound called ${unknown.join(', ')}. There are: ${Object.keys(now.all).join(', ')}`); process.exitCode = 1; }
  const rows = [];
  for (const name of names.length ? names.filter((n) => now.all[n]) : [...new Set([...Object.keys(now.all), ...Object.keys(old?.all || {})])].filter((n) => !NOTE.test(n))) {
    const r = now.all[name], o = old?.all[name], make = (s, q) => q && !q.live ? clip(s, name, q) : null, d = make(now, r), e = make(old, o), changed = !!d !== !!e || (d && (d.length !== e.length || d.some((v, k) => v !== e[k]))), rests = now.RESTING.has(name);
    if (!d && !e) { console.log(`        ${name.padEnd(17)} is played live, not from a file. To hear it: node tools/listen.mjs <folder> guitar-near --hear ${name}`); continue; } if (d) writeFileSync(join(folder, `${name}.wav`), wav(d, now.RATE)); if (e && changed) writeFileSync(join(folder, `${name}.before.wav`), wav(e, old.RATE));
    const q = r || o, one = d && now.cook(name, r), what = !r ? 'taken out' : `${rests ? 'rests' : 'plays'}, ${q.loop ? 'goes on' : 'once'}, ${(one.length / now.RATE).toFixed(1)} s, ${(20 * Math.log10(now.rms(one))).toFixed(0)} dB, up to ${q.reach || 200} m`; rows.push({ name, what, changed: !!old && changed, before: !!(e && changed), after: !!d }); console.log(`${old && changed ? 'CHANGED' : '       '} ${name.padEnd(17)} ${what}`);
  }
  // the recorded ones are MP3 files under another name
  if (!names.length) for (const kind of ['music', 'sounds']) { const dir = join(root, 'public', kind); if (existsSync(dir)) for (const f of readdirSync(dir)) { const name = `${kind}-${basename(f, '.bin')}`; copyFileSync(join(dir, f), join(folder, `${name}.mp3`)); rows.push({ name, what: 'a recording, see CREDITS.md', after: true, mp3: true }); console.log(`        ${name}   a recording`); } }
  const text = (t) => t.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`), play = (f) => `<audio controls preload="none" src="${f}"></audio>`; rows.sort((a, b) => b.changed - a.changed);
  const page = names.length ? 'some.html' : 'index.html'; writeFileSync(join(folder, page), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>The sounds</title><style>body{font:16px/1.5 system-ui;max-width:60rem;margin:2rem auto;padding:0 1rem;color:#16202a}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:.5rem;border-top:1px solid #dde3e8;vertical-align:middle}small{color:#586573;display:block}audio{height:2.2rem;width:15rem}</style><h1>The sounds</h1><p>A single sound comes in up to four versions, one after the other. A sound that goes on is played three times round. Changed ones come first.<table><tr><th>Sound<th>Before<th>Now</tr>${rows.map((r) => `<tr><td><b>${text(words[r.name] || r.name)}</b><small>${words[r.name] ? `${r.name}, ` : ''}${r.what}</small><td>${r.before ? play(`${r.name}.before.wav`) : r.changed ? 'new' : ''}<td>${r.after ? play(`${r.name}.${r.mp3 ? 'mp3' : 'wav'}`) : 'gone'}`).join('')}</table></html>\n`);
  console.log(`\n${rows.length} sounds, ${rows.filter((r) => r.changed).length} changed. To listen: ${join(resolve(folder), page)}`);
} finally { if (tmp) rmSync(tmp, { recursive: true, force: true }); }
