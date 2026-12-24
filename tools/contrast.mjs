// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How much light and shade a picture has, see docs/LIGHT.md. tools/views.mjs prints it for every viewpoint.
// px: the picture as red, green, blue, alpha, 0 to 255. Returns the light (0 to 1, as a meter sees it) of its darkest tenth, its middle and
// its brightest tenth, and how many times brighter the last is than the first.
export function contrast(px) {
  const line = (v) => (v /= 255) < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, l = new Float32Array(px.length / 4); for (let i = 0; i < l.length; i++) l[i] = .2126 * line(px[i * 4]) + .7152 * line(px[i * 4 + 1]) + .0722 * line(px[i * 4 + 2]);
  l.sort(); const n = Math.max(1, l.length / 10 | 0), mean = (a) => a.reduce((s, v) => s + v, 0) / a.length, dark = mean(l.subarray(0, n)), bright = mean(l.subarray(-n)); return { dark, middle: l[l.length >> 1], bright, times: bright / Math.max(dark, .002) };
}
// Daylight pictures below this are lit too evenly, or show nothing but open ground and sky
export const FLAT = 12;
