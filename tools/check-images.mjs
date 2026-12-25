// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Surfaces, signs and icons are made in code, and photos stay where they are, as links. The one exception: textures for the
// people in the city: public/people/, with a record beside each. The rules are in docs/PEOPLE_TEXTURES.md, the limits in tools/limits.json.
// Looks at file names and at the first bytes of every tracked file, and for pictures tucked inside text or 3D models.
// usage: node tools/check-images.mjs             exits with an error when a picture breaks a rule
import { execFileSync } from 'node:child_process'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { pathToFileURL } from 'node:url';

const NAME = /\.(png|jpe?g|jfif|gif|webp|avif|heic|heif|bmp|tiff?|ico|svg|psd|ktx2?|dds|hdr|exr|tga|basis|mp4|mov|webm|avi)$/i, INSIDE = /data:(image|video)\/[a-z0-9.+-]+(;[a-z0-9=-]+)*;base64,[A-Za-z0-9+/]{40}|"mimeType"\s*:\s*"image\//i;
const START = [[0x89, 0x50, 0x4e, 0x47], [0xff, 0xd8, 0xff], [0x47, 0x49, 0x46, 0x38], [0x49, 0x49, 0x2a, 0], [0x4d, 0x4d, 0, 0x2a], [0xab, 0x4b, 0x54, 0x58], [0x44, 0x44, 0x53, 0x20], [0x76, 0x2f, 0x31, 1]];
export const isPicture = (name, b) => NAME.test(name) || START.some((s) => s.every((v, i) => b[i] === v)) || (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') || b.toString('latin1', 4, 8) === 'ftyp' || (!/check-images\.mjs$/.test(name) && b.length < 5e7 && !b.subarray(0, 4000).includes(0) && INSIDE.test(b.toString('latin1'))) || (/\.glb$/i.test(name) && b.includes('image/'));

// ---- textures for the people, and for nothing else
const PLACE = /^public\/people\/[a-z0-9-]+\.(webp|ktx2)$/, FOR = ['face', 'hair', 'skin', 'clothing', 'footwear', 'accessory', 'atlas'], FREE = ['CC0-1.0', 'public domain', 'CC-BY-4.0', 'MIT', 'AGPL-3.0-or-later'], DEVICES = ['phone', 'computer'];
const CODE = /^(src|cities)\/.*\.js$/, PEOPLE = /^src\/(world\/(person(-[a-z0-9-]+)?|figures|bodies)|life\/wardrobe)\.js$/, LOADS = /\b(\w*TextureLoader|\w*ImageLoader|ImageBitmapLoader|KTX2Loader|DDSLoader|EXRLoader|HDRLoader|RGBELoader|createImageBitmap)\b|\.(webp|ktx2)\b/;

// what a file really holds: { wide, high, bytes: on the graphics card for each dot, hidden: notes inside the file }, or null
export function measure(b) {
  if (b.length > 80 && b.toString('latin1', 1, 7) === 'KTX 20') return { wide: b.readUInt32LE(20), high: b.readUInt32LE(24), layers: Math.max(1, b.readUInt32LE(32)) * b.readUInt32LE(36), bytes: 1, own: b.readUInt32LE(12) !== 0 };
  if (b.length < 30 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  const out = { layers: 1, bytes: 4 };
  for (let at = 12; at + 8 <= b.length;) {
    const kind = b.toString('latin1', at, at + 4), size = b.readUInt32LE(at + 4), p = at + 8; if (p + Math.min(size, 10) > b.length) break;
    if (kind === 'VP8X') { out.wide = b.readUIntLE(p + 4, 3) + 1; out.high = b.readUIntLE(p + 7, 3) + 1; } else if (kind === 'VP8 ') { out.wide ??= b.readUInt16LE(p + 6) & 0x3fff; out.high ??= b.readUInt16LE(p + 8) & 0x3fff; } else if (kind === 'VP8L') { const n = b.readUInt32LE(p + 1); out.wide ??= (n & 0x3fff) + 1; out.high ??= (n >>> 14 & 0x3fff) + 1; }
    if (kind === 'EXIF' || kind === 'XMP ') out.hidden = true; if (kind === 'ANIM') out.moves = true; at = p + size + (size & 1);
  }
  return out.wide && out.high ? out : null;
}
export const onCard = (m) => m.wide * m.high * m.layers * m.bytes * 4 / 3 / 1e6;      // MB on the graphics card, with the smaller copies for far away

// files: [{ name, KB, picture, size: measure() }] of pictures and of everything in public/people. read(name): a file as text, or null. Gives back what is wrong, as sentences
export function wrongPictures(files, read, limit) {
  const wrong = [], held = { phone: [], computer: [] }, credits = read('CREDITS.md') || '', texts = read('public/licences.txt') || '';
  for (const { name, KB, picture, size: m } of files) {
    const say = (what) => wrong.push(`${name}: ${what}`);
    if (!PLACE.test(name)) { if (picture) say('no pictures here. Make looks with code, and share photos as links: see CONTRIBUTING.md'); else if (!/^public\/people\/([a-z0-9-]+|load)\.json$/.test(name) || (!name.endsWith('/load.json') && !['webp', 'ktx2'].some((e) => files.some((f) => f.name === name.replace(/json$/, e))))) say('public/people holds textures (.webp or .ktx2), a record of the same name beside each, and load.json'); continue; }
    if (!m) { say('not a real WebP or KTX 2 file'); continue; }
    if (m.hidden) say('has notes hidden inside (EXIF or XMP), which can hold names and places. Save it without them'); if (m.moves) say('moves. Only still pictures'); if (m.own) say('a KTX 2 file has to be a Basis one, which every phone and computer can read');
    if (Math.max(m.wide, m.high) > limit.side) say(`${m.wide} x ${m.high}, limit ${limit.side} on a side`); if (KB > limit.mostKB) say(`${Math.ceil(KB)} KB, limit ${limit.mostKB} KB`);
    let r = null; try { r = JSON.parse(read(name.replace(/\w+$/, 'json'))); } catch { /* said below */ }
    if (!r || typeof r !== 'object') { say(`no record: ${name.replace(/\w+$/, 'json')}, see docs/PEOPLE_TEXTURES.md`); continue; }
    const text = (k, least) => typeof r[k] === 'string' && r[k].trim().length >= least, own = r.source === 'own work';
    if (!FOR.includes(r.for)) say(`"for" must be one of ${FOR.join(', ')}`); if (!text('by', 2)) say('"by" says who made it'); if (!text('made', 20)) say('"made" says how, and with which program or model');
    if (!own && !/^https:\/\/\S+$/.test(r.source || '')) say('"source" is a link, or "own work"'); if (!own && !/^\d{4}-\d\d-\d\d$/.test(r.looked || '')) say('"looked" is the day on which you read the licence at the source'); if (!FREE.includes(r.licence)) say(`"licence" must be one of ${FREE.join(', ')}`);
    if (!own && !credits.includes(name.split('/').pop())) say('made by somebody else, so CREDITS.md needs a line with its name, the author, the link and the licence');
    if (r.licence === 'MIT' && (!/^Copyright .{6,}/.test(r.copyright || '') || !texts.includes(r.copyright) || !/Permission is hereby granted, free of charge/.test(texts))) say('MIT asks that its text comes along: "copyright" is the line from the original, such as "Copyright (c) 2020 Someone", and public/licences.txt holds that line with the whole licence');
    if (r.shows !== 'nobody real' && !(r.shows === 'made from photos of a person who agreed' && text('consent', 20))) say('"shows" is "nobody real". With "made from photos of a person who agreed", "consent" says when and how they agreed, without their name');
    if (KB > limit.goalKB && !text('why', 40)) say(`${Math.ceil(KB)} KB. Above ${limit.goalKB} KB, "why" says what it adds that you can see, and what you measured`);
    const on = r.on ?? DEVICES; if (!Array.isArray(on) || !on.length || on.some((d) => !DEVICES.includes(d))) say('"on" is a list of "phone" and "computer"'); else for (const d of on) held[d].push(onCard(m));
  }
  // all of them together, or as many of the largest as the game holds at once
  let most = {}; if (files.some((f) => f.name === 'public/people/load.json')) try { most = JSON.parse(read('public/people/load.json')).atOnce; } catch { wrong.push('public/people/load.json can\'t be read'); }
  for (const d of DEVICES) { const n = most?.[d] ?? Infinity; if (n !== Infinity && !(Number.isInteger(n) && n > 0)) { wrong.push(`public/people/load.json: atOnce.${d} is a whole number`); continue; }
    const MB = held[d].sort((a, b) => b - a).slice(0, n).reduce((s, v) => s + v, 0); if (MB > limit[`${d}MB`]) wrong.push(`textures of the people on a ${d}: ${MB.toFixed(1)} MB on the graphics card, limit ${limit[`${d}MB`]} MB. Smaller ones, fewer at once (load.json), or .ktx2, which stays packed there`); }
  return wrong;
}
// only the code of the people may load a picture
export const wrongLoaders = (files, read) => files.filter((f) => CODE.test(f) && !PEOPLE.test(f)).flatMap((f) => { const t = read(f)?.match(LOADS); return t ? [`${f}: loads a picture (${t[0]}). Only the people in the city may have picture textures: docs/PEOPLE_TEXTURES.md`] : []; });

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(f) && statSync(f).isFile()), read = (f) => existsSync(f) ? readFileSync(f, 'utf8') : null, found = [];
  for (const name of files) { const b = readFileSync(name), picture = isPicture(name, b); if (picture || name.startsWith('public/people/')) found.push({ name, KB: b.length / 1e3, picture, size: PLACE.test(name) ? measure(b) : null }); }
  const wrong = [...wrongPictures(found, read, JSON.parse(readFileSync('tools/limits.json')).peopleTextures), ...wrongLoaders(files, read)], fine = found.filter((f) => PLACE.test(f.name)).length;
  for (const w of wrong) console.log(`picture: ${w}`); console.log(wrong.length ? `${wrong.length} things to repair` : `No pictures in ${files.length} files${fine ? `, except ${fine} textures of the people, small enough and with their records` : ''}.`); process.exitCode = wrong.length ? 1 : 0;
}
