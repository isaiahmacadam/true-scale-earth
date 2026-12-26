// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Beyond 70 m the simple figures of src/world/figures.js stand in for the new people. So that nobody changes clothes on the way, this reads from
// the far shapes what each outfit looks like from there, and writes it into the catalog: `far` of a look is skin, hair, top, trousers, shoes, extra,
// what they wear, and where trousers and sleeves end. Run it in the project after new outfits: node tools/people/harbour/tones.mjs
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decode } from '../../../src/world/person-library.js';
import { WEAR } from '../../../src/world/figures.js';
const file = 'public/characters/catalog.json', catalog = JSON.parse(fs.readFileSync(file));
const SKIRT = /^(female-adult-(11|15)|business-female-03|female-child-02)$/, SCARF = /^(female-adult-06|female-child-02)$/, LONG = /^(female-adult-(03|08|14|15|17)|alder|swim-(rose|ivy))$/, BUN = /^(bay|female-adult-(09|11|12)|west|cedar|harbour|medical-female-01|sports-female-0[12]|female-child-01|swim-iris|security-female-01)$/;
const SHORTS = /^(pacer|kiln|sports-male-04|female-adult-12|male-adult-01|male-child-02)$/;
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), pack = (c) => c.reduce((n, v) => n * 256 + Math.round(255 * (v / 255) ** (1 / 2.2)), 0);
for (const person of catalog) {
  const raw = gunzipSync(fs.readFileSync(`public/characters/${person.name}-far.bin`)), { n, joint, position: p, color } = decode(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), false);
  person.looks.forEach((look, v) => {
    // the middle colour of the corners that belong to some joints, between two heights
    const at = (joints, low = 0, high = 2, front) => { const l = []; for (let i = 0; i < n; i++) { const y = p[3 * i + 1] / 16000; if (joints.includes(joint[4 * i]) && y >= low && y <= high && (front === undefined || front === p[3 * i + 2] > 0)) l.push([0, 1, 2].map((c) => color[4 * (v * n + i) + c])); } return l.length ? [0, 1, 2].map((c) => l.map((x) => x[c]).sort((a, b) => a - b)[l.length >> 1]) : undefined; };
    const skin = at([5, 6], 1.48, 1.62, true) || at([10, 24]), hair = at([5], 1.63) || skin, top = at([1, 2, 3], 1.0, 1.4), leg = at([17, 31], .6, .85) || top, arm = at([9, 23]) || top, shoe = at([19, 20, 33, 34]) || leg, role = look[1], swims = role === 'beach';
    const bare = (c, own) => far(c, skin) < .6 * far(c, own), short = SHORTS.test(person.name), skirt = SKIRT.test(person.name), sleeve = swims ? 2 : bare(arm, top) ? 1.16 : 0;
    // The backpack covers most of Bay's back. Sample the shell at its sleeves and the bag separately.
    const bag = person.name === 'bay' && at([1, 2, 3], 1, 1.3, false);
    const wear = [SCARF.test(person.name) ? 'scarfHead' : LONG.test(person.name) ? 'long' : BUN.test(person.name) ? 'bun' : person.woman ? 'bob' : 'short', ...bag ? ['pack'] : [], ...skirt ? ['skirt'] : [], ...role === 'duty' ? ['vest'] : []].reduce((s, k) => s | WEAR[k], 0);
    const hips = at([0], .8, 1) || leg;
    look[2] = [pack(skin), pack(hair), pack(swims ? person.woman ? hips : skin : bag ? arm : top), pack(swims ? hips : skirt ? hips : leg), pack(shoe), pack(SCARF.test(person.name) ? hair : bag || top), wear, swims ? person.woman ? .86 : .6 : skirt && !SCARF.test(person.name) ? .6 : short ? .45 : 0, sleeve, swims ? person.woman ? 8 : 7 : role === 'duty' ? 6 : 0];
  });
}
fs.writeFileSync(file, JSON.stringify(catalog));
