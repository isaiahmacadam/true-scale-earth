// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// No pictures are stored in this project: surfaces, signs and icons are made in code, and photos stay where they are, as links.
// Looks at file names and at the first bytes of every tracked file, and for pictures tucked inside text or 3D models.
// usage: node tools/check-images.mjs             exits with an error when it finds one
import { execFileSync } from 'node:child_process'; import { readFileSync, existsSync } from 'node:fs';

const NAME = /\.(png|jpe?g|jfif|gif|webp|avif|heic|heif|bmp|tiff?|ico|svg|psd|ktx2?|dds|hdr|exr|tga|basis|mp4|mov|webm|avi)$/i, INSIDE = /data:(image|video)\/[a-z0-9.+-]+(;[a-z0-9=-]+)*;base64,[A-Za-z0-9+/]{40}|"mimeType"\s*:\s*"image\//i;
const START = [[0x89, 0x50, 0x4e, 0x47], [0xff, 0xd8, 0xff], [0x47, 0x49, 0x46, 0x38], [0x49, 0x49, 0x2a, 0], [0x4d, 0x4d, 0, 0x2a], [0xab, 0x4b, 0x54, 0x58], [0x44, 0x44, 0x53, 0x20], [0x76, 0x2f, 0x31, 1]];
export const isPicture = (name, b) => NAME.test(name) || START.some((s) => s.every((v, i) => b[i] === v)) || (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') || b.toString('latin1', 4, 8) === 'ftyp' || (!/check-images\.mjs$/.test(name) && b.length < 5e7 && !b.subarray(0, 4000).includes(0) && INSIDE.test(b.toString('latin1'))) || (/\.glb$/i.test(name) && b.includes('image/'));

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(f)), bad = files.filter((f) => isPicture(f, readFileSync(f)));
for (const f of bad) console.log(`picture: ${f}`); console.log(bad.length ? `${bad.length} files to remove. This repository stores no images or videos. Make looks with code, and share photos as links: see CONTRIBUTING.md.` : `No pictures in ${files.length} files.`); process.exitCode = bad.length ? 1 : 0;
