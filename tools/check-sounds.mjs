// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Nearly every sound is made in code. The few recordings lie in public/music and public/sounds and nowhere else, are small, and
// have a line in CREDITS.md that says who made them, where they come from and that everybody may use them.
// usage: node tools/check-sounds.mjs             exits with an error when one breaks a rule. The limits are in tools/limits.json.
import { execFileSync } from 'node:child_process'; import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from 'node:fs'; import { pathToFileURL } from 'node:url';

const NAME = /\.(mp3|ogg|oga|opus|wav|flac|m4a|aac|aiff?|wma|mid|midi)$/i, PLACE = /^public\/(music|sounds)\/[a-z0-9-]+\.bin$/, FREE = /public domain|\bCC0\b/i;
export const isSound = (name, b) => NAME.test(name) || /^(ID3|OggS|fLaC|FORM|MThd)/.test(b.toString('latin1', 0, 4)) || (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WAVE') || (/\.bin$/.test(name) && b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 6) !== 0 && (b[2] & 0xf0) !== 0xf0);

// files: [{ name, KB, sound }], credits: the text of CREDITS.md. Gives back what is wrong, as sentences.
export function wrongSounds(files, credits, limit) {
  const wrong = [], sum = { music: 0, sounds: 0 };
  for (const { name, KB, sound } of files) {
    const kind = name.match(PLACE)?.[1]; if (!kind) { if (sound || /^public\/(music|sounds)\//.test(name)) wrong.push(`${name}: recordings are public/sounds/<name>.bin or public/music/<name>.bin, and nothing else is stored`); continue; }
    sum[kind] += KB; const most = kind === 'music' ? limit.musicKB : limit.clipKB, line = credits.split('\n').find((l) => l.includes(name)); if (KB > most) wrong.push(`${name}: ${Math.ceil(KB)} KB, limit ${most} KB`);
    if (!line) wrong.push(`${name}: no line in CREDITS.md that names this file, who recorded it, the link to the original, and "public domain" or "CC0"`); else if (!/https?:\/\//.test(line) || !FREE.test(line)) wrong.push(`${name}: its line in CREDITS.md needs the link to the original and the words "public domain" or "CC0"`);
  }
  if (sum.music > limit.musicsKB) wrong.push(`all music: ${Math.ceil(sum.music)} KB, limit ${limit.musicsKB} KB`); if (sum.sounds > limit.clipsKB) wrong.push(`all recorded sounds: ${Math.ceil(sum.sounds)} KB, limit ${limit.clipsKB} KB`);
  return wrong;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const head = (f) => { const b = Buffer.alloc(16), d = openSync(f); readSync(d, b, 0, 16, 0); closeSync(d); return b; };
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(f) && statSync(f).isFile()).map((name) => ({ name, KB: statSync(name).size / 1e3, sound: isSound(name, head(name)) })), bad = wrongSounds(files, readFileSync('CREDITS.md', 'utf8'), JSON.parse(readFileSync('tools/limits.json')).sound);
  for (const w of bad) console.log(`sound: ${w}`); console.log(bad.length ? `${bad.length} things to repair. How recordings work: packs/game/tasks/better-sounds.md.` : `${files.filter((f) => PLACE.test(f.name)).length} recordings, small enough and credited`); process.exitCode = bad.length ? 1 : 0;
}
