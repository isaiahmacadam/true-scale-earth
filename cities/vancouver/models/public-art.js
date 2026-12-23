// Public artworks as plain shapes of the right size, in the right place. Their titles and artists are in places.json.
// A detailed model needs the artist's permission first, see DECISIONS.md. Positions: OpenStreetMap. Sizes: LiDAR and photos.
// 3D made with: Claude Opus 5.6
const frost = { c: '#b4cbc9', r: .18, glow: .45 }, steel = { c: '#8b9295', r: .4, m: .6 }, stone = { c: '#8b8c88', r: .9 };

export const at = { x: 360, y: 550, radius: 200 };

const ring = (x, y, r, n = 8) => Array.from({ length: n }, (_, k) => [x + Math.cos((k + .5) / n * 2 * Math.PI) * r, y + Math.sin((k + .5) / n * 2 * Math.PI) * r]);
// a plain six-sided pillar of frosted glass on a low base, softly lit after dark: it says that something stands here and copies
// nothing. [x, y], ground height, height and radius of the work, radius of the base
function stand(s, [x, y], z, h, r, base) {
  s.prism(ring(x, y, base, 6), z - .3, z + .3, stone, { solid: true }); const low = ring(x, y, r, 6), high = ring(x, y, r * .72, 6), top = z + h; s.solid(low, top);
  low.forEach((p, i) => { const k = (i + 1) % 6, q = low[k], a = high[i], b = high[k]; s.panel([...p, z + .3], [...q, z + .3], [...b, top], [...a, top], frost); s.rod([...p, z + .3], [...a, top], .035, steel, 4); for (let v = 1; v < 5; v++) { const m = (c, d) => [c[0] + (d[0] - c[0]) * v / 5, c[1] + (d[1] - c[1]) * v / 5, z + .3 + (h - .3) * v / 5]; s.rod(m(p, a), m(q, b), .018, steel, 3); } }); s.face(high.map((p) => [...p, top]), frost);
}

export function build(s) {
  stand(s, [314, 581], 18, 7.6, 1, 2);                // Digital Orca, Douglas Coupland, 2009
  stand(s, [245, 529], 16.35, 10.4, 1.5, 2.6);          // Olympic Cauldron, 2010
  stand(s, [495, 532], 8.95, 20, 1.5, 1.8);           // The Drop, Inges Idee, 2009
}
