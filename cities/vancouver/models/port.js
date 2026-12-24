// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The container port east of the SeaBus terminal: seven cranes on the quay, the rows of stacked containers with the gantries that
// straddle them, trains on the tracks behind, and a container ship alongside. 3D made with: Claude Opus 5.6
// Measured in the federal laser scan (2016): the cranes, how high the containers stood in every bay, the gantries, and the ship with
// the height of each stack on its deck. The quay, the lanes and the lamp masts: OpenStreetMap, 2026-12. The port has been widened
// since the scan, so the outer 130 m in the west and 200 m in the east repeat the stacks beside them (a guess), and so does the yard
// north-east of the corner. The cranes' orange is from a photo of 2026; all other colours and the ship's design are our own, and
// nothing carries the name or mark of a company. Containers come and go every day: this is how one day looked.
import { BoxGeometry } from 'three';
import { Kit } from '../../../src/world/kit.js';
import { M, box, every, frame, ground, mix, nearby, ring, stamp } from '../../../src/world/station.js';

// along the quay from its north-western corner, and inland from its edge
const quay = frame([1454, 656], [1454, 656, 2125, 372]), at_ = (s, d, z) => quay(s, -d, z), ANGLE = Math.atan2(-284, 671);
const orange = { c: '#c2512a', r: .55, m: .1 }, rust = { c: '#a34a30', r: .6, m: .1 }, pale = { c: '#c9cdcc', r: .5, m: .1 }, cream = { c: '#d9d3bd', r: .6 }, black = { c: '#26292b', r: .8 }, navy = { c: '#25394c', r: .55 }, red = { c: '#7c2f28', r: .7 }, deck = { c: '#5b4a41', r: .85 }, white = { c: '#e3e5e2', r: .45 }, pane = { c: '#1a2329', r: .1, m: .3, glow: .5 }, lamp = { c: '#fff1d6', r: .3, glow: 1 }, painted = { c: '#ffffff', r: .62, m: .05, paint: 1 };
const TONES = ['#8c3b2e', '#a5492f', '#2f5673', '#23425c', '#6f7478', '#b9b7ae', '#3f6a55', '#c07a34', '#7a2f33', '#d3d0c6', '#4a7f96', '#8a6a4c', '#a5492f', '#2f5673'];
const LONG = 12.19, WIDE = 2.44, HIGH = 2.6, BAY = 12.9, ROW = 2.8;
// each strip of the yard: distance from the quay, start, and how many containers stand in every bay (one word for each row)
const YARD = [
  [51.6, 26.0, '444444444444444444414441440 436544445634461364306661560 446544445644462440406661560 446544445644462400403661560 440140041044001400400061100 000001100000101000000041000 001001100100110000000120002'],
  [51.6, 417.0, '04441444444414420444400444400004444444444440444 05661635655516100555300545600006666535366350536 04661305455516000505000545400004444505046050506 04661005055506001530001545000000000505006051506 14660004054506004520004345000000000504006054506 24450020040401014100214330000000000420205244425 02200001001210020201010220000000000001000000000'],
  [90.6, 28.0, '010122221012000002000010021 004010010402442000000000010 005000000500564000000000000 005000000500564000000000000 605100001500554000600000001 605100001500554000600000001 505300003501554000500000003'],
  [90.6, 418.0, '02000000002122010011102200201020011200211022010 04000003002240040001004404401020010200402044020 06060021000520050002002404402200020000405024250 06060020500540050000004401600200000000605046250 06060060500550050000005401660606000000605056656 06060060500550050001005515661606110001605056656 04001041000440040001004414441404110001404044444'],
  [126.2, 23.5, '4444433444044444444444104444 4566422466045644565664104616 4564522546045625543660104606 4244522544042425243460034304 4030044003040310003363004003 0031044013000300013343010013 0020000002000200002222010002'],
  [126.2, 417.5, '42444434444443400442424104244554554444454440444 62563105555453600661516106256666666655466460646 61563005565353604661516106350666666655366364636 61563005565353624661506144350646446655346364636 61513005565253624641516044230416116655216264626 43304014444043411421402044020402002434004041404 02002000020011121020211122010211111000011001001'],
  [166.2, 26.5, '002100021000212022001022201 004420044200343234014044401 604406044000343034064664462 603666036600060644066663460 654566545600050653565664461 655656556500160553566665063 444444444400040444444444040'],
  [166.2, 416.0, '12021012122101110011011210110011221111120112110 03000400332340110100133034031003003000301302031 12041404220040434534554444224345445411245240425 04244014444313254544554444442445445440445444445 64244204430444444445442340344454334546434450544 63244003244314044444444402324444444446244244424 40214401004024040444404102404440110444014044404'],
];
// the ship's bays from the stern, each across the deck from the water side to the quay
const SHIP = '45666666666666654 78888888888888887 67888877777887776 56766744443367665 77777888888887776 23448888888888888 67788888887877655 67788877777666655 77777755555888887 68877788888777877 67888888888888876 66777666666000000 67776777777767775 57777557777777758 77777777777777777 66666600000666666 66666666666666666 66666666666666666 55555500000355555 45544400000444444 55555555545444554 55554555444555544'.split(' ');
const MASTS = [[1007,-34],[1020,46],[1039,-128],[1047,106],[1083,-15],[1103,30],[117,121],[119,236],[140,154],[158,48],[210,234],[224,80],[233,223],[251,120],[265,49],[291,154],[297,234],[355,80],[369,48],[371,119],[400,233],[463,48],[475,154],[490,118],[501,79],[54,49],[554,48],[601,119],[629,237],[64,156],[654,153],[655,48],[679,79],[716,-145],[728,-97],[730,235],[747,118],[772,-3],[785,153],[814,235],[827,3],[841,79],[842,153],[85,81],[872,-101],[885,48],[932,120],[980,153],[983,79],[984,-145],[997,-101]];
// the gantries of the yard as they stood: [along the quay, inland, 1 = turned a quarter]
const GANTRIES = [[155, 64], [587, 64], [760, 64], [163, 99], [706, 99], [797, 102, 1], [174, 135, 1], [198, 138], [218, 138], [423, 138], [203, 174], [352, 174], [772, 173], [811, 173], [227, 207], [577, 207], [592, 207], [80, 64], [905, 99], [960, 174]];
// the cranes on the quay: [along it, older kind, arm down over the ship]
const CRANES = [[195, 1, 0], [229, 0, 0], [262, 0, 0], [410, 0, 0], [516, 0, 1], [679, 1, 0], [707, 1, 0]];

export const at = { x: 1890, y: 350, radius: 560 };

export function build(s) {
  const g = (S, d) => ground(s, at_, S, d), put = [], below = [], tone = (i) => TONES[Math.floor(Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1 * TONES.length)], stand = (S, d, z, i, under = false) => { const [x, y] = at_(S, d, 0); (under ? below : put).push({ x, y, z: z + HIGH / 2 - .02, a: ANGLE, tone: tone(i) }); };
  // a grid of stacks: only the containers that can be seen are drawn, the ones buried inside are left out
  const stacks = (S0, d0, rows, base, pitch, row, skip = () => false) => {
    const n = (r, b) => +(rows[r]?.[b] ?? 0); for (let b = 0; b < rows[0].length; b++) {
      if (skip(S0 + (b + .5) * pitch)) continue; for (let r = 0, from = -1; r <= rows.length; r++) {
        const h = n(r, b); if (h) for (let k = 1, z = base(S0 + (b + .5) * pitch, d0 + (r + .5) * row); k <= h; k++) if (k === h || n(r - 1, b) < k || n(r + 1, b) < k || n(r, b - 1) < k || n(r, b + 1) < k) stand(S0 + (b + .5) * pitch, d0 + (r + .5) * row, z + (k - 1) * HIGH, b * 97 + r * 31 + k * 7 + d0, k < h);
        if (h && from < 0) from = r; if (!h && from >= 0) { const top = Math.max(...rows.slice(from, r).map((q) => +q[b])), S = S0 + (b + .5) * pitch, d = d0 + from * row; s.solid(ring(at_, S - LONG / 2, S + LONG / 2, d + .18, d0 + r * row - .18), base(S, d) + top * HIGH); from = -1; }
      }
    }
  };
  for (const [d, S, words] of YARD) stacks(S, d, words.split(' '), g, BAY, ROW);
  stacks(740, -112.5, YARD[1][2].split(' ').map((q) => q.slice(0, 21)), g, BAY, ROW, (S) => S > 834 && S < 872); stacks(740, -66.5, YARD[7][2].split(' ').map((q) => q.slice(20, 34)), g, BAY, ROW);
  ship(s, stacks); cranes(s, g); nearby(s, [1650, 420], 2200, () => { trains(s, g, stand); gantries(s, g); masts(s, g); });
  // Nobody sees the floor of a container, nor the roof of one that carries another. There are thousands, drawn again for their shadows, so
  // these faces are left out, and the ones below reach up to the next. The six faces of a box: two ends, roof, floor, two sides.
  const open = (faces, high = HIGH - .04) => { const q = new BoxGeometry(LONG, high, WIDE).translate(0, (high - HIGH) / 2 + .02, 0), all = [...q.index.array]; q.setIndex(faces.flatMap((i) => all.slice(i * 6, i * 6 + 6))); return new Kit().add(q, painted).build(); };
  s.instances(open([0, 1, 2, 4, 5]), put); s.instances(open([0, 1, 4, 5], HIGH), below);
}

// containers on flat wagons, on the four tracks nearest the yard
function trains(s, g, stand) {
  const wagons = []; [[202.8, 262, 812], [207.7, 246, 800], [212.8, 252, 806], [217.1, 208, 815]].forEach(([d, a, b], i) => { for (const S of every(a, b, 16.3)) { const z = g(S, d) + .18, [x, y] = at_(S, d, 0); wagons.push({ x, y, z, a: ANGLE }); if (Math.abs(Math.sin(S * 3.7 + i)) > .12) stand(S, d, z + 1.12, S * 3 + i * 17); s.solid(ring(at_, S - 7.6, S + 7.6, d - 1.4, d + 1.4), z + 3.7); } });
  const k = new Kit(); k.box(14.8, .34, 2.5, black, 0, .93, 0); k.box(14.2, .3, .5, black, 0, .64, 0); for (const e of [-5.4, 5.4]) { k.box(2.5, .3, 2, black, e, .55, 0); for (const x of [-.85, .85]) k.box(.8, .8, 1.6, { c: '#4a4541', r: .6, m: .4 }, e + x, .42, 0); } s.instances(k.build(), wagons);
}

// The ship: 350 m long and 44 m wide, its hull drawn in cross sections from the stern to the bow
function ship(s, stacks) {
  const S0 = 327, D0 = -46.4, W = 43.6, mid = D0 + W / 2, top = 15.4, cut = [[0, .86, .5, 0], [14, .98, .86, 0], [40, 1, 1, 0], [255, 1, 1, 0], [290, .99, .86, 0], [312, .9, .62, .4], [330, .68, .34, 1.4], [343, .36, .12, 2.4], [350, .05, .02, 3]];
  const side = (e, z0, z1, k0, k1, m) => { for (let i = 1; i < cut.length; i++) { const [a, wa, na, ra] = cut[i - 1], [b, wb, nb, rb] = cut[i], h = (w, n, k) => mid + e * W / 2 * mix(n, w, k), za = z1 > 9 ? z1 + ra : z1, zb = z1 > 9 ? z1 + rb : z1, q = [at_(S0 + a, h(wa, na, k0), z0), at_(S0 + b, h(wb, nb, k0), z0), at_(S0 + b, h(wb, nb, k1), zb), at_(S0 + a, h(wa, na, k1), za)]; s.panel(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), m); } };
  for (const e of [1, -1]) { side(e, -2, 2.1, 0, .35, red); side(e, 2.1, 2.7, .35, .4, white); side(e, 2.7, top, .4, 1, navy); }
  const stern = (z0, z1, k0, k1, m) => { const h = (k) => W / 2 * mix(cut[0][2], cut[0][1], k); s.panel(at_(S0, mid - h(k0), z0), at_(S0, mid + h(k0), z0), at_(S0, mid + h(k1), z1), at_(S0, mid - h(k1), z1), m); }; stern(-2, 2.1, 0, .35, red); stern(2.1, top, .35, 1, navy);
  const [B, wb, nb, rb] = cut.at(-1), nose = (z0, z1, k0, k1, m) => { const h = (k) => W / 2 * mix(nb, wb, k); s.panel(at_(S0 + B, mid + h(k0), z0), at_(S0 + B, mid - h(k0), z0), at_(S0 + B, mid - h(k1), z1), at_(S0 + B, mid + h(k1), z1), m); }; nose(-2, 2.1, 0, .35, red); nose(2.1, 2.7, .35, .4, white); nose(2.7, top + rb, .4, 1, navy);
  const rim = [...cut.map(([a, w]) => [S0 + a, mid + W / 2 * w]), ...cut.map(([a, w]) => [S0 + a, mid - W / 2 * w]).reverse()]; s.slab(rim.map(([a, d]) => at_(a, d, top - .3)).reverse(), .2, { top: deck, edge: navy }); s.solid(rim.map(([a, d]) => at_(a, d, 0)), top + .4);
  // hatches, then the containers on them as they were stacked; between the bays stand the lashing bridges
  const words = Array.from({ length: 17 }, (_, r) => SHIP.map((q, b) => (b === 5 || b > 21 ? 0 : Math.min(7, +(q[r] ?? 0)))).join('')); stacks(328.6, D0 + .2, words, () => top + 1.3, 14.27, 2.54);
  const b_ = (a, b, c, d, z0, z1, m) => box(s, at_, a, b, c, d, z0, z1, m); SHIP.forEach((q, i) => { const a = 328.6 + i * 14.27; if (i === 5) return; b_(a + .9, a + 13.4, D0 + (i > 20 ? 6 : 1.4), D0 + W - (i > 20 ? 6 : 1.4), top - .1, top + 1.24, rust); if (i && i < 21) for (const z of [top + 5, top + 10]) b_(a - .45, a + .45, D0 + .6, D0 + W - .6, z, z + .25, pale); if (i && i < 21) for (const d of [D0 + .8, mid - 7, mid + 7, D0 + W - .8]) b_(a - .4, a + .4, d - .15, d + .15, top - .1, top + 10, pale); });
  // the house with the bridge across the whole width, and the funnel behind it
  const h = 401.6; b_(h, h + 11.4, mid - 15, mid + 15, top - .1, 41, white); b_(h + 2, h + 10.8, D0 + .3, D0 + W - .3, 41, 41.5, white); b_(h + 2.4, h + 10.4, D0 + 2, D0 + W - 2, 41.5, 44.2, pane); b_(h + 2, h + 10.8, D0 + 1.6, D0 + W - 1.6, 44.2, 44.7, white); for (let z = top + 3; z < 40; z += 2.9) for (const [a, e] of [[h - .06, 0], [h + 11.4, 0]]) for (const d of every(mid - 13.5, mid + 13.5, 3)) b_(a, a + .06, d - .5, d + .5, z, z + 1, pane);
  b_(h + 1, h + 4, mid - 3.2, mid + 3.2, 44.7, 51, navy); b_(h + 6.8, h + 7.2, mid - .2, mid + .2, 44.7, 56, white); b_(h + 6.6, h + 7.4, mid - 3, mid + 3, 52, 52.3, white); s.solid(ring(at_, h, h + 11.4, mid - 15, mid + 15), 45); const m = S0 + 338; b_(m - .25, m + .25, mid - .25, mid + .25, top, 30, white); b_(m - 1.4, m + 1.4, mid - .2, mid + .2, 26, 26.3, white);
  for (const [a, d, q, e] of [[331, -8, 300, 1.5], [331, -20, 292, 1.5], [664, -14, 702, 1.5], [672, -22, 716, 1.5], [420, -2.8, 392, 1.5]]) s.rod(at_(a, d, top - .6), at_(q, e, g0(s, q)), .07, cream, 4); for (const q of [300, 292, 702, 716, 392]) s.rod(at_(q, 1.5, g0(s, q) - .2), at_(q, 1.5, g0(s, q) + .75), .28, black, 8);
}
const g0 = (s, q) => ground(s, at_, q, 4);

// A crane on rails. In the kit, x runs along the quay, z out over the water, and y up. Heights are above the quay.
export function crane(old, down) {
  const k = new Kit(), m = old ? rust : orange, w = old ? 9.5 : 10.6, land = -23.5, sea = 5.2, up = old ? 41 : 46, peak = old ? 72 : 77, back = old ? -53 : -46, beam = (a, b, t, q = m) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); k.box(t, l, t, q, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(Math.hypot(d[0], d[2]), d[1]) * (Math.abs(d[2]) > Math.abs(d[0]) ? Math.sign(d[2]) : 0), 0, Math.abs(d[2]) > Math.abs(d[0]) ? 0 : -Math.atan2(d[0], d[1])); };
  for (const x of [-w, w]) {
    for (const z of [land, sea]) { beam([x, 2.2, z], [x, up + 2, z], 1.5); k.box(5.6, 1.5, 1.5, m, x * .93, 1.65, z); for (const q of [-1.9, 0, 1.9]) k.box(1, .92, .5, black, x * .93 + q, .47, z); }
    k.box(1.3, 1.9, sea - land, m, x, 14, (sea + land) / 2); k.box(1.2, 1.6, sea - land, m, x, up, (sea + land) / 2); beam([x, 15, land], [x, up - 1, sea], .75); beam([x, up + 2, sea], [x * .28, peak, sea - 1.5], 1.1); beam([x * .28, peak, sea - 1.5], [x * .8, up + 1, land], .6);
  }
  for (const z of [land, sea]) { k.box(2 * w, 1.6, 1.2, m, 0, 3.6, z); k.box(2 * w, 1.8, 1.3, m, 0, up, z); } k.box(2 * w * .28 + 1.4, 1, 1.4, m, 0, peak, sea - 1.5);
  // the fixed girder over the quay, the house with the winches, and the arm on its hinge
  const arm = old ? 56 : 68, g = up + 3.4, tilt = down ? 0 : 1.42, tip = [sea + 2 + Math.cos(tilt) * arm, g + Math.sin(tilt) * arm]; for (const x of [-2.7, 2.7]) { k.box(1.1, 2.1, sea + 2 - back, m, x, g, (sea + 2 + back) / 2); k.box(1.1, 2.1, arm, m, x, (g + tip[1]) / 2, (sea + 2 + tip[0]) / 2, -tilt); beam([x * .9, peak, sea - 1.5], [x, g + 1, back + 4], .3); const n = down ? [.45, .86] : [.7]; for (const q of n) beam([x * .9, peak, sea - 1.5], [x, mix(g, tip[1], q) + (down ? 1 : 0), mix(sea + 2, tip[0], q)], .3); }
  for (let q = back + 2; q < sea; q += 9.5) k.box(4.4, .8, .7, m, 0, g, q); for (let q = .08; q < 1.01; q += .153) k.box(4.4, .8, .7, m, 0, mix(g, tip[1], q), mix(sea + 2, tip[0], q)); k.box(old ? 10 : 15, 6, old ? 12 : 19, pale, 0, g + 4.2, old ? land + 6 : land - 7); k.box(old ? 10.4 : 15.4, .4, old ? 12.4 : 19.4, m, 0, g + 7.3, old ? land + 6 : land - 7); k.box(5.5, 2.6, 6, pale, 0, g + 2.4, back + 3.4);
  const cab = down ? 20 : -6; k.box(2.4, 2.6, 2.8, pane, 3.6, g - 3, cab); k.box(6, 1.3, 5, black, 0, g - 1.5, cab - 3); for (const x of [-1.1, 1.1]) for (const q of [-4.6, -1.4]) k.box(.09, down ? 13 : 24, .09, black, x, g - 1.6 - (down ? 6.5 : 12), cab + q); k.box(2.4, .8, 12, m, 0, g - (down ? 15 : 26), cab - 3);
  // stairs up one leg, lamps under the girders, and the red lights at the top
  for (let y = 3; y < up; y += 4.4) { k.box(1.15, .12, 3.4, pale, w + 1.2, y, land + 2.2); beam([w + 1.3, y, land + .8], [w + 1.3, y + 4.4, land + 3.6], .22, pale); } for (const x of [-w, 0, w]) for (const z of [land, sea]) k.box(1.4, .3, .5, lamp, x, up - 1, z + (z < 0 ? .8 : -.8)); k.box(.5, .5, .5, { c: '#ff3a2c', r: .3, glow: 1 }, 0, Math.max(tip[1], peak) + .5, down ? sea - 1.5 : tip[0]); return k.build();
}
function cranes(s, g) {
  for (const [old, down] of [[1, 0], [0, 0], [0, 1]]) (down ? stamp : (q, g_, l) => q.instances(g_, l))(s, crane(old, down), CRANES.filter((c) => c[1] === old && c[2] === down).map(([S]) => { const [x, y] = at_(S, 5.5, 0); return { x, y, z: g(S, 5.5), a: ANGLE + Math.PI }; }));
  for (const [S, old] of CRANES) for (const d of [.3, 29]) for (const e of [-1, 1]) { const w = old ? 9.5 : 10.6, z = g(S, 5.5); s.solid(ring(at_, S + e * w - 2.6, S + e * w + 2.6, d - .8, d + .8), z + 46); } for (const S of [195, 229, 262, 410, 516, 679, 707]) { const [x, y] = at_(S, 15, 0); s.lamp?.(x, y, g(S, 15), 30, { reach: 34, power: 1.6, glow: false }); }
}

// the gantries on tyres that lift containers on and off the stacks
function gantries(s, g) {
  const k = new Kit(); for (const z of [-12.6, 12.6]) { for (const x of [-4.2, 4.2]) { k.box(.9, 20.5, .8, orange, x, 11.6, z); for (const q of [-.8, .8]) k.cyl(.75, .75, .5, 10, black, x + q, .75, z, Math.PI / 2); } k.box(11, 1, 1, orange, 0, 1.9, z); k.box(8.4, .7, .6, orange, 0, 20.6, z); } for (const x of [-4.2, 4.2]) k.box(1.1, 1.7, 29, orange, x, 22.4, 0); k.box(7.8, 1.2, 4.4, black, 0, 23.8, 7); k.box(5, 1.9, 3.2, pale, .6, 25.3, 7); k.box(1.8, 2.2, 2.2, pane, 2.4, 20.2, 10.2); for (const x of [-2, 2]) for (const z of [6, 8]) k.box(.08, 6, .08, black, x, 20.4, z); k.box(12, .5, 2.3, orange, 0, 17.3, 7); k.box(3.4, 2.2, 1.3, pale, 0, 3.4, -13.4); for (const x of [-3, 3]) for (const z of [-11, 11]) k.box(.5, .2, .8, lamp, x, 21.4, z);
  s.instances(k.build(), GANTRIES.map(([S, d, q], i) => { const [x, y] = at_(S, d, 0); return { x, y, z: g(S, d), a: ANGLE + (q ? Math.PI / 2 : 0) + (i % 2 ? Math.PI : 0) }; })); for (const [S, d, q] of GANTRIES) for (const e of [-12.6, 12.6]) s.solid(q ? ring(at_, S + e - .7, S + e + .7, d - 5.5, d + 5.5) : ring(at_, S - 5.5, S + 5.5, d + e - .7, d + e + .7), g(S, d) + 22);
}

// tall masts with a ring of floodlights
function masts(s, g) {
  const k = new Kit(); k.cyl(.42, .2, 38, 8, M.steel, 0, 19, 0); k.cyl(1.5, 1.5, .3, 10, M.steel, 0, 37.8, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.box(.7, .5, .3, lamp, Math.cos(a) * 1.6, 37.4, Math.sin(a) * 1.6, 0, -a + Math.PI / 2); } k.box(1.5, 1.1, 1.5, M.concrete, 0, .4, 0);
  const all = MASTS.map(([S, d]) => { const [x, y] = at_(S, d, 0); return { x, y, z: g(S, d) }; }); s.instances(k.build(), all); s.sparks?.(all.map(({ x, y, z }) => [x, y, z + 37.4]), { c: '#ffe9c4', size: 6, power: 1.3 }); for (const { x, y, z } of all) { s.solid([[x - .7, y - .7], [x + .7, y - .7], [x + .7, y + .7], [x - .7, y + .7]], z + 37); s.lamp?.(x, y, z, 30, { reach: 40, power: 1.5, glow: false }); }
}
