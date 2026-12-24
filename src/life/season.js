// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How every kind of tree looks on a day of the year: leaves, autumn colour and blossom. The kinds are YEARS in pipeline/species.py.
// Dates are days of the year for a mild coast at 49 degrees north. A city elsewhere can shift them with `seasonShift` in its city.json.
// out: leaves open from, all open. turn: colour begins, is full. fall: leaves begin to drop, all down. bloom: opens, full, begins to drop, gone.
export const KINDS = [
  { name: 'evergreen' },
  { name: 'soft yellow', out: [100, 126], turn: [272, 304], fall: [296, 330], tint: '#c9b04a' },
  { name: 'yellow', out: [102, 130], turn: [276, 302], fall: [300, 330], tint: '#f0bf2c' },
  { name: 'red', out: [96, 124], turn: [270, 296], fall: [301, 330], tint: '#d4452a' },
  { name: 'orange', out: [96, 122], turn: [266, 292], fall: [296, 326], tint: '#e5802a' },
  { name: 'brown', out: [108, 136], turn: [282, 308], fall: [308, 342], tint: '#b3813c' },
  { name: 'plum blossom', out: [80, 104], turn: [276, 300], fall: [296, 322], tint: '#a8432c', bloom: [48, 62, 76, 90], petal: '#f7d3df' },
  { name: 'early cherry', out: [96, 120], turn: [264, 288], fall: [288, 314], tint: '#e2722c', bloom: [78, 88, 98, 108], petal: '#fbe3ea' },
  { name: 'late cherry', out: [98, 124], turn: [266, 292], fall: [292, 318], tint: '#e3853a', bloom: [96, 108, 122, 134], petal: '#f3a9c4' },
  { name: 'white blossom', out: [94, 118], turn: [280, 304], fall: [304, 332], tint: '#c8502c', bloom: [82, 92, 102, 114], petal: '#fbfaf4' },
  { name: 'magnolia', out: [104, 128], turn: [280, 304], fall: [302, 328], tint: '#c39a45', bloom: [74, 88, 102, 114], petal: '#f3cfdc' },
  { name: 'dogwood', out: [98, 122], turn: [268, 292], fall: [296, 322], tint: '#c0392f', bloom: [122, 134, 152, 166], petal: '#fdf8ee' },
  { name: 'needles that fall', out: [84, 112], turn: [286, 312], fall: [312, 340], tint: '#d99a34' },
];
const FRESH = [.62, .80, .22], ramp = (d, a, b) => { const t = Math.min(1, Math.max(0, (d - a) / (b - a))); return t * t * (3 - 2 * t); };
const linear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });

// one kind on one day. leaf: share of the leaves on the tree; tint, turned: autumn or fresh spring colour and how much of it;
// bloom: share of the tree in blossom; petals, leaves: how thickly they lie on the ground below; lying: the colour of the leaves there
export function look(kind, day) {
  const k = KINDS[kind] || KINDS[0]; if (!k.out) return { leaf: 1, tint: [0, 0, 0], turned: 0, bloom: 0, petal: [1, 1, 1], petals: 0, leaves: 0, lying: [0, 0, 0] };
  const turned = ramp(day, ...k.turn), young = ramp(day, k.out[0], k.out[0] + 4) * (1 - ramp(day, k.out[1], k.out[1] + 32)), down = ramp(day, ...k.fall), b = k.bloom, late = day < 90 ? day + 365 : day;                 // fallen leaves lie into the new year
  return {
    leaf: ramp(day, ...k.out) * (1 - down), tint: turned ? linear(k.tint) : FRESH, turned: turned || young * .55,
    lying: linear(k.tint).map((c, i) => c + ([.075, .040, .018][i] - c) * .85 * ramp(late, k.fall[0] + 12, k.fall[1] + 12)),       // brown and wet before long
    bloom: b ? ramp(day, b[0], b[1]) * (1 - ramp(day, b[2], b[3])) : 0, petal: b ? linear(k.petal) : [1, 1, 1],
    petals: b ? ramp(day, b[1], b[2] + 3) * (1 - ramp(day, b[3], b[3] + 10)) : 0,
    leaves: ramp(late, k.fall[0], k.fall[0] + 16) * (1 - ramp(late, k.fall[1], k.fall[1] + 40)),
  };
}

// Trees of one kind are not all on the same day: some run this many days early, some late.
export const SPREAD = 6, ROWS = 3;
// For the graphics card: a column for each kind and ROWS rows for the early trees, then the same for the late ones.
export function table(day, shift = 0, out = new Float32Array(KINDS.length * ROWS * 2 * 4)) {
  const n = KINDS.length;
  [SPREAD, -SPREAD].forEach((early, half) => KINDS.forEach((_, i) => {
    const s = look(i, day - shift + early), at = (row) => ((half * ROWS + row) * n + i) * 4;
    out.set([...s.tint, s.turned], at(0)); out.set([...s.petal, s.bloom], at(1)); out.set([s.leaf, s.petals, s.leaves, 0], at(2));
  }));
  return out;
}
