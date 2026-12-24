# Old stores, banks and offices

Downtown's grand buildings from 1900 to 1930 live from what stands out of their walls: columns, ledges, a heavy cornice, a balustrade. `src/world/classical.js` holds these parts, so that each building is a short file with measurements in it. It works together with `front.js` (walls and windows) and `gothic.js` (`plan`, round and pointed openings). For how to measure, count, compare and mark guesses, see [CHURCHES.md](CHURCHES.md): it is the same for both.

| Part in `classical.js` | What it draws |
|---|---|
| `column` | a column: foot, grooved shaft that grows thinner, capital with leaves (Corinthian) or, with `order: scrolls`, with scrolls (Ionic) |
| `pilaster` | the flat pier beside it, also round a corner |
| `lathe` | any round body from its outline: a bollard, a vase, a baluster |
| `brackets` | the row of blocks under a cornice |
| `balustrade` | foot, rail and turned balusters between two posts |
| `panel` | a raised frame on a wall, with a garland if you like |
| `scrolls`, `roll` | an Ionic capital, and one stone roll with spiral ends, also for wreaths and brackets |
| `console` | a scrolled bracket under a door hood or a balcony |
| `courses` | a wall of big blocks with deep joints, with its doors and windows left out |
| `sheet` | a flat wall of any outline, for the plain end of a building behind its cornice |

The cornices themselves are a list of points, how far out and how high, for `Front.cornice`. It turns every corner. Smooth stone or glazed clay in even courses is `FINISH.ashlar`.

Each file gives `base(s)` and `part` with `far`, `near` and `fine`. `old-buildings.js` and `old-banks.js` join the far shapes of the buildings in their lists, so a whole group costs one draw call from afar. A group is held to the limits of one landmark (160,000 triangles), so keep neighbours together and start a new group when one is full. Add a building to the list of its group and its building id to `landmarks.json` with that group as `"model"`. If `cities/vancouver/street/` has an entry for the same building, delete it.

## The buildings

| Building | Built | File | Measured | Estimated |
|---|---|---|---|---|
| The old department store, Granville and West Georgia Street | 1913, 1926, 1949, architects Burke, Horwood and White | `old-department-store.js` | ledges, window sills, cornices, balustrade, roofs, canopies, footbridge | eleven bays on Granville and fifteen on Seymour Street, the walls and loading doors towards the lane, papered windows, the lamps left on under the canopies |
| The temple bank, 698 West Hastings Street | 1908, architects Darling and Pearson | `temple-bank.js` | height of ledges, columns, cornice and windows, places of the columns | depth of the carving, the hall behind the glass, the lamps |
| The street clock on its corner | 1906, E. Howard & Co. of Boston, here since 1994 | `temple-bank.js` | height and dials | the works inside, the scrolls on its post. Its hands show the time in the game |
| The bank at 500 Granville Street, now a school | 1916, architects Somervell and Putnam, widened in the 1920s | `pender-bank.js` | ledges, tall windows, piers, copper roof edge, the two doors | the pattern in the bronze frames, the rooms behind the glass |
| The ten-storey block at 470 Granville Street | 1912, architects Gould and Champney | `terra-cotta-block.js` | storeys, window grid, bands, shields, granite piers, cornice | which shop stands where, the lobby, the sheds on the roof, the wall to the lane |
| The bank tower, 675 West Hastings Street | 1929 to 1931, architect S. G. Davenport | `stone-tower.js` | outline and height of every step, windows, small arches, bands, the great arch | the east side, the lane at street level, the hall behind the glass, depth of the carving. Only its western half was ever built |
| The white marble bank, 580 Granville Street | 1958, architects McCarter & Nairne | `marble-bank.js` | storeys, windows on both streets, roof edge, canopy, two of the columns | the other columns, the shops, the lane side, how high the mosaic hangs |

It has stood empty since 2025: its windows stay dark, the floodlights over the ledge are off and the boards at its corners carry no name.

Dates and architects: [Wikipedia](https://en.wikipedia.org/wiki/Bay_Building_(Vancouver)), [Heritage Site Finder](https://www.heritagesitefinder.ca/location/674-granville-st-vancouver-bc). The banks: [698 West Hastings](https://www.heritagesitefinder.ca/location/686-w-hastings-st-vancouver-bc), [its marker](https://www.hmdb.org/m.asp?m=33025), [500 Granville](https://heritagesitefinder.ca/location/640-w-pender-st-vancouver-bc), [its report to the council](https://council.vancouver.ca/021105/ph2.htm), [470 Granville](https://en.wikipedia.org/wiki/Rogers_Building_(Vancouver)), 675 West Hastings ([a report to the council](https://council.vancouver.ca/20200310/documents/rr2.pdf), [Wikipedia](https://en.wikipedia.org/wiki/Royal_Bank_Tower_(Vancouver))), 580 Granville ([Heritage Site Finder](https://heritagesitefinder.ca/location/580-granville-st-vancouver-bc), [its mosaic](https://evelazarus.com/bc-binnings-secret-mural/)). Heights: the federal laser scan of 2016. Outlines: OpenStreetMap.

## Photos looked at

The store, all from [Wikimedia Commons](https://commons.wikimedia.org/). None of them is in the game.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| Bay Building, Vancouver.jpg | Northwest | 2025 | CC BY 4.0 | the corner of Granville and Georgia Street, canopies, louvres |
| Former Hudson's Bay Company department store 674 Granville Street Vancouver BC V6C 3J3 Canada.jpg | Spudgun67 | 2026 | CC0 | the street storey, shut and papered over, the boards without a name |
| The Bay Vancouver 2006.jpg | Mike from Vancouver, Canada | 2006 | CC BY 2.0 | cornice, attic windows, capitals, corner post |
| Hudson's Bay Company Vancouver.jpg | Xicotencatl | 2015 | CC BY-SA 4.0 | columns and window bays from below |
| Thebay-downtownvancouver.jpg | Arnold C | 2006 | with attribution | the corner of Seymour and Georgia Street |
| HudsonBayCompany.jpg | Dennislo | 2005 | public domain | the building at night, floodlit in those years |

The banks, from Flickr. None of them is in the game either.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| [186090163](https://www.flickr.com/photo.gne?id=186090163) | Mike W. | 2006 | CC BY-SA 2.0 | the temple bank from the corner: heights, columns, windows |
| [5729349880](https://www.flickr.com/photo.gne?id=5729349880) | Mike W. | 2011 | CC BY-SA 2.0 | both its fronts, its neighbour at 688 West Hastings |
| [5939201578](https://www.flickr.com/photo.gne?id=5939201578) | flightlog | 2011 | CC BY 2.0 | Ionic columns, brackets, canopy |
| [5168949090](https://www.flickr.com/photo.gne?id=5168949090) | Heritage Vancouver Society | 2010 | CC BY-NC-ND 2.0 | the street clock |
| [4281442913](https://www.flickr.com/photo.gne?id=4281442913) | Mike W. | 2010 | CC BY-SA 2.0 | the clock and its dials |
| [22652524420](https://www.flickr.com/photo.gne?id=22652524420) | Rob | 1908 to 1910 | public domain mark | old postcard: fourteen openings on Granville |
| [134509092](https://www.flickr.com/photo.gne?id=134509092) | jmv | 2006 | CC BY 2.0 | 470 Granville from the corner: windows, bands, shields, cornice |
| [495859972](https://www.flickr.com/photo.gne?id=495859972) | Mike W. | 2007 | CC BY-SA 2.0 | a capital and the granite of the piers |
| [15871219532](https://www.flickr.com/photo.gne?id=15871219532) | pkdon50 | 1916 and 1926, put together 2014 | CC BY 2.0 | 500 Granville before and after it was widened |
| [37773541106](https://www.flickr.com/photo.gne?id=37773541106) | Jeff Hitchcock | 2017 | CC BY 2.0 | the windows of 500 Granville from inside |
| [143709792](https://www.flickr.com/photo.gne?id=143709792) | jmv | 2006 | CC BY 2.0 | 675 West Hastings from the corner: steps, rows of windows, small arches |
| [7373416096](https://www.flickr.com/photo.gne?id=7373416096) | Can Pac Swire | 2012 | CC BY-NC 2.0 | its front on Hastings, the great arch, lanterns |
| [24089901025](https://www.flickr.com/photo.gne?id=24089901025), [23463122043](https://www.flickr.com/photo.gne?id=23463122043) | Mike McHolm | not checked | CC BY-ND 2.0 | its lane side, a window |
| [4287232160](https://www.flickr.com/photo.gne?id=4287232160) | Mike W. | 2010 | CC BY-SA 2.0 | its top |
| [5659426645](https://www.flickr.com/photo.gne?id=5659426645) | Mike W. | 2011 | CC BY-SA 2.0 | 580 Granville from the corner of Dunsmuir: windows, roof edge, canopy, columns |
| [53548189062](https://www.flickr.com/photo.gne?id=53548189062) | Ted McGrath | 2023 | CC BY-NC-SA 2.0 | the whole mosaic |
| [23459153630](https://www.flickr.com/photo.gne?id=23459153630) | Robert B. Moffatt | 2009 | CC BY-SA 2.0 | a part of the mosaic |
