// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Read first what went wrong before: docs/COMMON_FAULTS.md#buildings
// TEMPLATE: a timber boathouse look for many buildings. A building type is one look for all facades of that kind. It lives
// in three files that must match:
// 1. `name` and its number, and `palette`: STYLES and PALETTE in pipeline/styles.py, and a rule in pick() that says who gets it;
// 2. `name` with the same number, and `bay`: STYLE and BAY in src/city/styles.js;
// 3. `facade`: one more `else if (st == number)` in FACADE in src/core/materials.js, and BAY[] there one longer.
// Then add its colours' source and date to the pull request, and run the pipeline from step 9.
export default {
  name: 'boathouse', bay: 4.2,                         // metres from one window to the next
  palette: ['#7d6a55', '#8c4a3a', '#5d6e73', '#a39a86'],
  // w: the window as left, bottom, right, top in metres. lay: the wall's surface. sc: metres that one tile of it covers.
  // mull: width of a pane. fc: frame colour. blank: no window here.
  facade: (n, layer) => `else if (st == ${n}) { w = vec4(.9, 1., bw - .9, 2.2); lay = ${layer('siding')}; sc = 2.; mull = (bw - 1.8) / 3.; fc = vec3(.75, .74, .7); if (h21(vec2(ci, seed)) < .25) blank = true; }`,
};
