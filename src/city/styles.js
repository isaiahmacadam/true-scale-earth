// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Must match pipeline/styles.py. BAY is the window bay width in metres for each facade style.
export const STYLE = { condo: 0, glassoffice: 1, slab: 2, brick: 3, stucco: 4, house: 5, ribbon: 6, shed: 7, stone: 8 };
export const BAY = [3.6, 1.5, 3.4, 2.7, 3.3, 3.1, 2.6, 6.0, 3.2];
// a second colour for concrete towers: the panels under the windows and the balconies. 0 is none
export const TRIM = [null, '#e9e8e2', '#e6dcc0', '#9fbfd2', '#5f8fb4', '#d9b9b0', '#9fb096', '#5f453c', '#b98f5c', '#54524e'];
// The paint of window frames, corner boards and gables on old houses, by the number in the file (0: none is written down). The first seven are for frames, a gable takes any. Shades of the Vancouver Heritage Foundation's palette, see paint.json
export const PAINTS = [null, '#e8d9bd', '#d6c49c', '#39493f', '#616669', '#738478', '#a98848', '#6b2f2b', '#5b4436', '#432722', '#8c7355', '#844c35'];
export const paintOf = (k) => (PAINTS[k] ? [1, 3, 5].map((i) => parseInt(PAINTS[k].slice(i, i + 2), 16)) : null);
export const BELOW = 50;                                       // m, how far down a wall can reach under the street it is measured from
