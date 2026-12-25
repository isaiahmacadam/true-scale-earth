// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Pictures are refused everywhere, except textures for the people in the city: one folder, two formats, small, with a record. docs/PEOPLE_TEXTURES.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { isPicture, measure, onCard, wrongLoaders, wrongPictures } from '../tools/check-images.mjs';

const limit = JSON.parse(readFileSync(new URL('../tools/limits.json', import.meta.url))).peopleTextures;
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; }, chunk = (kind, data) => Buffer.concat([Buffer.from(kind), u32(data.length), data, Buffer.alloc(data.length & 1)]);
const webp = (w, h, { flags = 0, more = [] } = {}) => { const x = Buffer.alloc(10); x[0] = flags; x.writeUIntLE(w - 1, 4, 3); x.writeUIntLE(h - 1, 7, 3); const all = Buffer.concat([Buffer.from('WEBP'), chunk('VP8X', x), ...more]); return Buffer.concat([Buffer.from('RIFF'), u32(all.length), all]); };
const lossy = (w, h) => { const d = Buffer.alloc(20); d.set([0, 0, 0, 0x9d, 1, 0x2a]); d.writeUInt16LE(w, 6); d.writeUInt16LE(h, 8); const all = Buffer.concat([Buffer.from('WEBP'), chunk('VP8 ', d)]); return Buffer.concat([Buffer.from('RIFF'), u32(all.length), all]); };
const lossless = (w, h) => { const d = Buffer.alloc(20); d[0] = 0x2f; d.writeUInt32LE((w - 1 | (h - 1) << 14) >>> 0, 1); const all = Buffer.concat([Buffer.from('WEBP'), chunk('VP8L', d)]); return Buffer.concat([Buffer.from('RIFF'), u32(all.length), all]); };
const ktx2 = (w, h, format = 0) => { const b = Buffer.alloc(120); b.set([0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 13, 10, 26, 10]); b.writeUInt32LE(format, 12); b.writeUInt32LE(w, 20); b.writeUInt32LE(h, 24); b.writeUInt32LE(1, 36); return b; };
const RECORD = { for: 'face', by: 'Robin Example', made: 'Painted by hand in Krita 5.2, over the unwrapped head', source: 'own work', licence: 'CC0-1.0', shows: 'nobody real' };
// one or more files as the check sees them: [name, bytes, record or null, KB]
function check(list, extra = {}) {
  const texts = { 'CREDITS.md': '', ...extra }, files = []; for (const [name, b, record = RECORD, KB = 50] of list) { files.push({ name, KB, picture: isPicture(name, b), size: measure(b) }); if (record) { const f = name.replace(/\w+$/, 'json'); texts[f] = JSON.stringify(record); files.push({ name: f, KB: 1, picture: false, size: null }); } }
  for (const f of Object.keys(extra)) if (f.startsWith('public/people/')) files.push({ name: f, KB: 1, picture: false, size: null }); return wrongPictures(files, (f) => texts[f] ?? null, limit);
}

test('a small texture for a person with a full record goes in', () => {
  assert.deepEqual(check([['public/people/face-01.webp', webp(512, 512)]]), []); assert.deepEqual(check([['public/people/clothes.ktx2', ktx2(2048, 2048), { ...RECORD, for: 'atlas', on: ['phone', 'computer'] }]]), []);
  const theirs = { ...RECORD, source: 'https://example.org/skin', looked: '2026-12-24', licence: 'CC-BY-4.0', by: 'Someone Else' }, at = 'public/people/skin-01.webp';
  assert.equal(check([[at, webp(256, 256), theirs]]).length, 1, 'work of others is credited'); assert.deepEqual(check([[at, webp(256, 256), theirs]], { 'CREDITS.md': '- skin-01.webp: Someone Else, https://example.org/skin, CC BY 4.0' }), []);
});
test('work under the MIT licence brings its copyright line and the whole licence text along', () => {
  const at = 'public/people/coat-01.webp', line = 'Copyright (c) 2020 Someone', theirs = { ...RECORD, source: 'https://example.org/coat', looked: '2026-12-25', licence: 'MIT', by: 'Someone' }, credit = { 'CREDITS.md': '- coat-01.webp: Someone, https://example.org/coat, MIT' }, text = `MIT License\n\n${line}\n\nPermission is hereby granted, free of charge, to any person`;
  const wrong = (record, more) => check([[at, webp(256, 256), record]], { ...credit, ...more }).length;
  assert.equal(wrong(theirs), 1); assert.equal(wrong({ ...theirs, copyright: line }), 1); assert.equal(wrong(theirs, { 'public/licences.txt': text }), 1); assert.equal(wrong({ ...theirs, copyright: line }, { 'public/licences.txt': line }), 1); assert.equal(wrong({ ...theirs, copyright: line }, { 'public/licences.txt': text }), 0);
});
test('the same picture is refused everywhere else, in other formats, and inside other files', () => {
  const b = webp(512, 512); for (const f of ['public/face-01.webp', 'public/people/more/face-01.webp', 'cities/vancouver/models/wall.webp', 'src/world/face.webp', 'packs/game/face.webp', 'public/data/vancouver/face.bin', 'public/people/Face 01.webp']) assert.equal(check([[f, b, null]]).length, 1, f);
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)]), png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(200)]);
  for (const f of ['public/people/face-01.png', 'public/people/face-01.jpg']) assert.equal(check([[f, f.endsWith('png') ? png : jpg, null]]).length, 1, f); assert.ok(check([['public/people/face-01.webp', jpg]]).length, 'a JPEG with another name'); assert.ok(isPicture('src/world/person-form.js', Buffer.from(`const A = '${'data:image/'}webp;base64,${'A'.repeat(60)}';`)));
  assert.equal(check([], { 'public/people/notes.json': '{}' }).length, 1, 'a record without its texture');
});
test('a record says who, how, from where, under which licence, and that it shows nobody real', () => {
  const at = 'public/people/face-01.webp', b = webp(512, 512); assert.equal(check([[at, b, null]]).length, 1);
  for (const k of ['for', 'by', 'made', 'source', 'licence', 'shows']) assert.ok(check([[at, b, { ...RECORD, [k]: undefined }]]).length, k); for (const licence of ['CC-BY-NC-4.0', 'CC-BY-SA-4.0', 'royalty free']) assert.equal(check([[at, b, { ...RECORD, licence }]]).length, 1, licence);
  const photo = { ...RECORD, shows: 'made from photos of a person who agreed' }; assert.equal(check([[at, b, photo]]).length, 1); assert.deepEqual(check([[at, b, { ...photo, consent: 'Signed on 2026-12-20, kept by the person who made the texture' }]]), []);
  assert.equal(check([[at, webp(512, 512, { more: [chunk('EXIF', Buffer.alloc(20))] })]]).length, 1, 'hidden notes'); assert.equal(check([[at, webp(512, 512, { more: [chunk('ANIM', Buffer.alloc(6))] })]]).length, 1, 'a moving picture');
});
test('64 KB is the goal, and more needs a reason that somebody measured', () => {
  const at = 'public/people/face-01.webp', b = webp(512, 512); assert.deepEqual(check([[at, b, RECORD, 64]]), []); assert.equal(check([[at, b, RECORD, 65]]).length, 1); assert.deepEqual(check([[at, b, { ...RECORD, why: 'Pores and brows hold at one metre. At 64 KB the brows smear. No change in frame time with 40 people' }, 90]]), []);
  assert.equal(check([[at, b, { ...RECORD, why: 'x'.repeat(50) }, limit.mostKB + 1]]).length, 1); assert.equal(check([['public/people/a.ktx2', ktx2(4096, 512)]]).length, 1); assert.equal(check([['public/people/a.ktx2', ktx2(512, 512, 157)]]).length, 1, 'only for some devices');
});
test('the budget counts memory on the graphics card, not the size of the file', () => {
  assert.deepEqual([limit.phoneMB, limit.computerMB], [16, 64]); assert.ok(Math.abs(onCard(measure(webp(1024, 1024))) - 5.6) < .1); assert.ok(Math.abs(onCard(measure(lossy(512, 512))) - 1.4) < .1); assert.ok(Math.abs(onCard(measure(lossless(512, 256))) - .7) < .01); assert.ok(Math.abs(onCard(measure(ktx2(1024, 1024))) - 1.4) < .1);
  const faces = (n, side, record = RECORD) => Array.from({ length: n }, (_, i) => [`public/people/face-${i}.webp`, webp(side, side), record, 20]); assert.deepEqual(check(faces(11, 512)), []); assert.match(check(faces(12, 512)).join(), /on a phone: 16\.8 MB/); assert.equal(check(faces(3, 1024)).length, 1);
  assert.deepEqual(check(faces(12, 512, { ...RECORD, on: ['computer'] })), []); assert.equal(check(faces(12, 1024, { ...RECORD, on: ['computer'] })).length, 1);
  assert.deepEqual(check(faces(30, 512), { 'public/people/load.json': '{ "atOnce": { "phone": 8, "computer": 40 } }' }), []); assert.equal(check(faces(30, 512), { 'public/people/load.json': '{ "atOnce": { "phone": 12, "computer": 40 } }' }).length, 1); assert.equal(check(faces(1, 512), { 'public/people/load.json': '{ "atOnce": { "phone": -1 } }' }).length, 1);
});
test('only the code of the people loads a picture', () => {
  const src = { 'src/world/person.js': "new TextureLoader().load('people/face-01.webp')", 'src/world/figures.js': 'createImageBitmap(b)', 'src/city/styles.js': "new THREE.TextureLoader().load(u)", 'cities/town/models/wall.js': "const wall = 'people/face-01.webp';", 'src/core/surfaces.js': 'new DataTexture(d, 4, 4)' };
  assert.deepEqual(wrongLoaders(Object.keys(src), (f) => src[f]).map((w) => w.split(':')[0]), ['src/city/styles.js', 'cities/town/models/wall.js']);
});
