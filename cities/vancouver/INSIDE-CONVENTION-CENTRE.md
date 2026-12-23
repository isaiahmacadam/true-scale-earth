# The inside of the convention centre: a job for somebody who wants to help

Nobody can walk into the West Building yet. From outside you look through the glass at true floors, a long wood wall, stairs, columns and warm light, and everything behind the wood wall is empty. This page holds what is known, so that you can build the rooms without starting from nothing. Read `AGENTS.md` and `docs/PATTERNS.md` first.

## What stands already

| File in `models/` | What it is |
|---|---|
| `convention-centre.js` | Roof planes, the outline of the glass (`GLASS`), the view in (`inside`) |
| `convention-centre-harbour.js` | Terraces, shops and columns over the seawall, the service level below |
| `convention-centre-grounds.js` and its helpers | Banks, stairs, plaza and paths around the building |

Useful pieces: `under(x, y)` gives the height of the ceiling at any point, `EAST(t, o, z)` a point along the harbour side, and `shift(line, d)` moves a line sideways.

## Heights

All in metres above sea level, as in the whole game.

| Level | Height | How it is known |
|---|---|---|
| Service level at the water | 3.5 | Laser scan 2016 and photos |
| Seawall walk | 8.8 to 9.45 | Laser scan 2016 |
| Lobby at Burrard Street | 14.05 | Laser scan 2016, paving in front of the doors |
| Lobby at Thurlow Street | 16.42 | Laser scan 2016, paving in front of the doors |
| Level 1, main floor | 18.05 | Laser scan 2016, the terraces on the same level |
| Level 2 | about 25.3 | Laser scan of the terrace, compared with a photo from 2022 |
| Level 3 | about 33.5 | Laser scan of the terrace |
| Exhibition halls | about 7 | **A guess:** the ceiling is 9.1 m high and has to fit under level 1 |

Floor to floor heights are not published. If you find a better source, write it down here.

## What the rooms are

Sizes come from the centre's own [floor plan brochure](https://vancouverconventioncentre.com/wp-content/uploads/2026/11/VCC-Floorplan-Brochure_2026_RGB.pdf) and [floor plans](https://vancouverconventioncentre.com/facility/floor-plans-specs/). The drawings belong to the centre: take facts from them, never copy them.

- **Level 1.** Wide foyers run round the outside along the glass, the rooms lie in the middle without windows.
  - City Foyer, street side: the long hallway from Burrard to Thurlow, about 17 m deep, with two long openings down to the halls.
  - Ballroom Foyer, plaza side: 1,654 m², a wedge that is widest at the street, with the grand staircase up.
  - Burrard Foyer, 1,289 m², and Ocean Foyer, 858 m², along the harbour.
  - The ballroom: 95.6 by 51.2 m in four parts. **Its ceiling comes down toward the water from 16.8 m to 10.5 m**, and its north end is one leaning glass wall with thick round columns that lean with it.
  - Small rooms, 40 to 220 m² each, with ceilings of 4.6 to 5.2 m.
- **Level 2.** Walkways round the open air above the ballroom: City Foyer 602 m², Burrard Foyer 1,525 m², Ocean Foyer 750 m² with a terrace.
- **Level 3.** Only the north-east corner: a foyer of 549 m² and a terrace of 211 m², the best view in the building.
- **Exhibition level.** Three halls in a row, all 91.4 m deep, 59.4, 73.2 and 91.4 m long. Two rows of fat round columns, each opening into four steel arms like a tree.

Leave kitchens, service corridors, loading areas and staff rooms out. Close them with a plain wall or a locked door.

## What it looks like

- **Walls** of small blocks of warm wood, stacked with shadow gaps. They must never read as brick.
- **Ceilings** of long wood slats with black gaps, running out past the glass.
- **Floors:** pale stone in the lobbies, grey and beige carpet in a plank pattern upstairs, bare polished concrete in the halls.
- **Ballroom lights:** dozens of small upright box lanterns at many heights, cream by day, amber when lit.
- **Rails** of clear glass.

Open photos to look at. Look only: no picture goes into the game, and no texture is made from one.

- [Ballroom, 2017](https://commons.wikimedia.org/wiki/File:A%20Ballroom%20With%20a%20View%20%2835273337400%29.jpg), Dennis Sylvester Hurd, CC0
- [Ballroom by day, 2018](https://commons.wikimedia.org/wiki/File:Vancouver%20Convention%20Centre%20West%20Building%20Hall%20Interior%20201803.jpg), Ed Uthman, CC BY 2.0
- [Harbour foyer, 2019](https://commons.wikimedia.org/wiki/File:Vancouver%20Convention%20Centre%20%2848867978743%29.jpg), GoToVan, CC BY 2.0
- [Exhibition hall, 2024](https://commons.wikimedia.org/wiki/File:Everything%20Electric%20Canada%202024%20%2853981201032%29.jpg), GoToVan, CC BY 2.0
- [Exhibition foyer, 2016](https://commons.wikimedia.org/wiki/File:Vancouver%20Convention%20Centre%20%2833846367233%29.jpg), Jeff Hitchcock, CC BY 2.0
- [Burrard lobby at night, 2015](https://commons.wikimedia.org/wiki/File:Vancouver%20Convention%20Centre%20Entrance%20night%20view%202015.jpg), Nick Lau, CC BY-SA 2.0

Artworks inside belong to living artists and First Nations. Don't copy them, not even roughly: use a plain round stone, a plain plinth or a plain frame. The same goes for the centre's logo and the names of sponsors.

## In which order

One patch for each step, each one good enough to stay on its own.

1. The foyers of level 1 as one ring you can ride round, from the Burrard doors to the Thurlow doors. Open the doors in the glass (`s.solid` along `GLASS` holds players out today).
2. The ballroom with its sloping ceiling, leaning glass and lanterns.
3. Level 2, then level 3, with the stairs and escalators between them.
4. The exhibition level with its own doors to the lower street.

## Rules that matter here

- A landmark file may weigh 15 KB compressed, and a landmark 160,000 triangles and 16 draw calls. The building uses about 54,000 triangles today. Put the rooms into files of their own that load only when the player comes near: the program has no room left for them at the start.
- It must not rain inside. Give the rooms roofs with `s.roofs`.
- The view in from the seawall and from the street must stay at least as good as it is now.
- Not known yet: heights of the foyer ceilings, what level 3 looks like inside, the meeting rooms. Own photos from people who were there would help most, as links.
