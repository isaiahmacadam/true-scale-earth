// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How every kind of tree looks on a day of the year: leaves, autumn colour and blossom. The kinds are YEARS in pipeline/species.py.
// Dates are days of the year for a mild coast at 49 degrees north. A city elsewhere can shift them with `seasonShift` in its city.json.
// out: leaves open from, all open. turn: colour begins, is full. fall: leaves begin to drop, all down. bloom: opens, full, begins to drop,
// gone; most: the largest share of the crown in blossom; thin: how much of a spray stays free between the flowers. young: the colour of new leaves where it is not light green: never redder than green, or the low sun makes fall of it. Only a kind known for its red spring has `red`: purple then, green by the middle of June.
// bud: what shows on the bare twigs before the leaves, as [colour, begins, at its best, how thick]: swelling buds, catkins, or flowers without
// petals. It goes when the leaves cover it.
// Sources: cherries by UBC Botanical Garden (botanicalgarden.ubc.ca, "Cherry Blossoms Through the Season"); maples, katsura, willows and
// magnolias in flower in Vancouver by the Master Gardeners (mgabc.org, 21 April 2023, a late spring); bigleaf maple and the first leaves of
// willow, alder and cottonwood on the islands nearby (April 2024); the order in which trees come into leaf by the University of Washington
// (hortlib, after Lechowicz 1984) and the Woodland Trust's Nature's Calendar; horse chestnut, dogwood, rowan, locust by UBC. The exact days
// in between, the colours of buds and the days of autumn are our reading of these, not measurements.
export const KINDS = [
  { name: 'evergreen' },
  { name: 'linden', out: [102, 128], turn: [272, 304], fall: [296, 330], tint: '#c9b04a', bud: ['#93a14c', 72, 88, .6] },
  { name: 'maple with yellow flowers', out: [100, 126], turn: [276, 302], fall: [300, 330], tint: '#f0bf2c', bloom: [86, 97, 108, 120], petal: '#c8d448', thin: .55, bud: ['#c3cc4a', 80, 96, 1] },
  { name: 'red maple', out: [98, 124], turn: [270, 296], fall: [301, 330], tint: '#d4452a', bud: ['#916a62', 60, 78, .75], young: '#9eb34e' },
  { name: 'orange', out: [98, 124], turn: [266, 292], fall: [296, 326], tint: '#e5802a', bud: ['#a3a052', 74, 90, .6] },
  { name: 'beech', out: [108, 132], turn: [282, 308], fall: [308, 342], tint: '#b3813c', bud: ['#94794f', 74, 92, .65] },
  { name: 'plum blossom', out: [80, 104], turn: [276, 300], fall: [296, 322], tint: '#a8432c', bloom: [48, 62, 76, 90], petal: '#f7d3df', bud: ['#b5667a', 36, 48, .5] },
  { name: 'early cherry', out: [96, 120], turn: [264, 288], fall: [288, 314], tint: '#e2722c', bloom: [78, 88, 98, 108], petal: '#fbe3ea', bud: ['#c9748c', 64, 78, .6], young: '#a0b655' },
  { name: 'late cherry', out: [96, 122], turn: [266, 292], fall: [292, 318], tint: '#e3853a', bloom: [96, 108, 122, 134], petal: '#f3a9c4', bud: ['#b8606c', 78, 92, .8], young: '#9fb254' },
  { name: 'white blossom', out: [94, 118], turn: [280, 304], fall: [304, 332], tint: '#c8502c', bloom: [82, 92, 102, 114], petal: '#fbfaf4', bud: ['#c2c6a0', 68, 82, .6] },
  { name: 'magnolia', out: [104, 128], turn: [280, 304], fall: [302, 328], tint: '#c39a45', bloom: [74, 88, 102, 114], petal: '#f3cfdc', bud: ['#b3b096', 30, 66, .5] },
  { name: 'dogwood', out: [98, 122], turn: [268, 292], fall: [296, 322], tint: '#c0392f', bloom: [108, 120, 138, 152], petal: '#fdf8ee', bud: ['#b9b97a', 78, 94, .6] },
  { name: 'needles that fall', out: [84, 112], turn: [286, 312], fall: [312, 340], tint: '#d99a34' },
  { name: 'katsura', out: [86, 110], turn: [264, 286], fall: [284, 312], tint: '#eda83a', bud: ['#966c62', 70, 82, .7], young: '#9eb466' },
  { name: 'hornbeam', out: [90, 114], turn: [284, 306], fall: [306, 340], tint: '#d9a934', bud: ['#b4b452', 76, 88, .9] },
  { name: 'oak', out: [108, 134], turn: [286, 312], fall: [312, 346], tint: '#a9713a', bud: ['#98904e', 78, 95, .65], young: '#a4ba54' },
  { name: 'plane', out: [106, 136], turn: [284, 310], fall: [308, 342], tint: '#b3904a', bud: ['#9c9a58', 78, 95, .6] },
  { name: 'horse chestnut', out: [82, 104], turn: [268, 292], fall: [288, 318], tint: '#b9772e', bloom: [112, 122, 136, 148], petal: '#fbf3e6', most: .3, bud: ['#8f6a3c', 66, 80, .7] },
  { name: 'birch', out: [92, 116], turn: [270, 296], fall: [292, 324], tint: '#e8c23a', bud: ['#b5a94c', 76, 90, .8] },
  { name: 'ash', out: [112, 138], turn: [262, 284], fall: [288, 320], tint: '#d9b13a', bud: ['#8f7a48', 76, 92, .85] },
  { name: 'elm', out: [104, 128], turn: [278, 304], fall: [300, 330], tint: '#dcb43c', bud: ['#a9bd58', 78, 94, .9] },
  { name: 'late into leaf', out: [116, 144], turn: [274, 298], fall: [294, 324], tint: '#e0c244', bud: ['#8d9150', 78, 96, .6] },
  { name: 'willow', out: [72, 98], turn: [282, 310], fall: [316, 350], tint: '#cfc04c', bud: ['#c9c65a', 46, 64, .9] },
  { name: 'alder and cottonwood', out: [88, 112], turn: [282, 306], fall: [304, 334], tint: '#d2b444', bud: ['#8a7560', 48, 68, .7] },
  { name: 'crabapple', out: [88, 112], turn: [278, 302], fall: [300, 328], tint: '#d39a3e', bloom: [104, 114, 126, 138], petal: '#fae0e8', bud: ['#b8bd72', 74, 86, .7] },
  { name: 'hawthorn and rowan', out: [82, 106], turn: [272, 296], fall: [294, 322], tint: '#cf6a2c', bloom: [122, 132, 146, 158], petal: '#fbf8ee', most: .6, bud: ['#9fb055', 66, 80, .7] },
  { name: 'ginkgo and tulip tree', out: [94, 120], turn: [284, 304], fall: [306, 326], tint: '#f2c52e', bud: ['#a3b34e', 80, 93, .6] },
  { name: 'sweetgum and tupelo', out: [104, 130], turn: [270, 300], fall: [306, 340], tint: '#b8382c', bud: ['#a7a852', 78, 94, .6] },
  { name: 'red oak', out: [106, 132], turn: [284, 308], fall: [312, 346], tint: '#a9482c', bud: ['#8f8052', 78, 94, .65], young: '#a2b752' },
  { name: 'small maple', out: [88, 112], turn: [276, 302], fall: [302, 328], tint: '#dc4e28', bud: ['#94705e', 72, 84, .7], young: '#9eb452' },
  { name: 'redbud', out: [112, 136], turn: [276, 300], fall: [298, 324], tint: '#dcb03e', bloom: [102, 112, 126, 138], petal: '#d684b2', bud: ['#a84a78', 80, 96, .7] },
  { name: 'white in early summer', out: [96, 120], turn: [274, 298], fall: [298, 326], tint: '#c65a34', bloom: [134, 146, 162, 175], petal: '#fbf9ec', most: .7, bud: ['#a9ae62', 80, 93, .6] },
  { name: 'maple red in spring', out: [100, 126], turn: [276, 302], fall: [300, 330], tint: '#d98a34', bloom: [86, 97, 108, 120], petal: '#c8d448', thin: .55, bud: ['#a8604e', 80, 96, 1], young: '#5c2930', red: true },
];
const FRESH = [.47, .80, .17], ramp = (d, a, b) => { const t = Math.min(1, Math.max(0, (d - a) / (b - a))); return t * t * (3 - 2 * t); };
const linear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });

// one kind on one day. leaf: share of the leaves on the tree; tint, turned: autumn or fresh spring colour and how much of it;
// bloom: share of the tree in blossom; bud, budding: how thickly buds or catkins sit on the twigs, and their colour; petals, leaves: how thickly they lie on the ground below; lying: the colour of the leaves there
export function look(kind, day) {
  const k = KINDS[kind] || KINDS[0]; if (!k.out) return { leaf: 1, tint: [0, 0, 0], turned: 0, bloom: 0, petal: [1, 1, 1], petals: 0, leaves: 0, lying: [0, 0, 0], bud: 0, budding: [0, 0, 0] };
  const turned = ramp(day, ...k.turn), young = ramp(day, k.out[0], k.out[0] + 4) * (1 - ramp(day, k.out[1], k.out[1] + 32)), down = ramp(day, ...k.fall), b = k.bloom, late = day < 90 ? day + 365 : day, most = k.most || 1, u = k.bud;                 // fallen leaves lie into the new year
  return {
    leaf: ramp(day, ...k.out) * (1 - down), tint: turned ? linear(k.tint) : k.young ? linear(k.young).map((c) => c * 1.5) : FRESH, turned: turned || young * (k.red ? 1 : .55),
    lying: linear(k.tint).map((c, i) => c + ([.075, .040, .018][i] - c) * .85 * ramp(late, k.fall[0] + 12, k.fall[1] + 12)),       // brown and wet before long
    bloom: b ? ramp(day, b[0], b[1]) * (1 - ramp(day, b[2], b[3])) * most : 0, petal: b ? linear(k.petal) : [1, 1, 1],
    petals: b ? ramp(day, b[1], b[2] + 3) * (1 - ramp(day, b[3], b[3] + 10)) * most : 0,
    leaves: ramp(late, k.fall[0], k.fall[0] + 16) * (1 - .65 * ramp(late, k.fall[1], k.fall[1] + 40)) * (1 - ramp(late, 400, 440)),      // a thin wet layer stays below the bare trees until March
    bud: u ? ramp(day, u[1], u[2]) * (1 - ramp(day, k.out[0] + 4, k.out[1] - 4)) * u[3] : 0, budding: u ? linear(u[0]) : [0, 0, 0],
  };
}

// Trees of one kind are not all on the same day: some run this many days early, some late.
export const SPREAD = 6, ROWS = 4;
// For the graphics card: a column for each kind and ROWS rows for the early trees, then the same for the late ones.
export function table(day, shift = 0, out = new Float32Array(KINDS.length * ROWS * 2 * 4)) {
  const n = KINDS.length;
  [SPREAD, -SPREAD].forEach((early, half) => KINDS.forEach((_, i) => {
    const s = look(i, day - shift + early), at = (row) => ((half * ROWS + row) * n + i) * 4;
    out.set([...s.tint, s.turned], at(0)); out.set([...s.petal, s.bloom], at(1)); out.set([s.leaf, s.petals, s.leaves, KINDS[i].thin || 0], at(2)); out.set([...s.budding, s.bud], at(3));
  }));
  return out;
}
