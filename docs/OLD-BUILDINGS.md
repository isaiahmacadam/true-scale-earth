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
| `quarry` | rough-faced blocks, each a little different, round doors and arches |
| `cartouche` | a carved shield between scrolls and leaves |
| `sash` | the frame of a sash window in front of its pane |
| `sheet` | a flat wall of any outline, for the plain end of a building behind its cornice |

The cornices themselves are a list of points, how far out and how high, for `Front.cornice`. It turns every corner. Smooth stone or glazed clay in even courses is `FINISH.ashlar`.

Each file gives `base(s)` and `part` with `far`, `near` and `fine` (the theatres, the hospital and the drill hall `parts`, a list of them). `old-buildings.js`, `old-banks.js`, `sinclair-centre.js`, `sinclair-cordova.js`, `theatres.js`, `st-pauls-hospital.js` and `beatty-drill-hall.js` join the far shapes of the buildings in their lists, so a whole group costs one draw call from afar. A group is held to the limits of one landmark (160,000 triangles), so keep neighbours together and start a new group when one is full. Add a building to the list of its group and its building id to `landmarks.json` with that group as `"model"`. If `cities/vancouver/street/` has an entry for the same building, delete it.

Three more helpers: `clockface.js` draws a dial with Roman numerals and hands that show the time in the game. `wash.js` lays the light of small lamps on a wall after dark, in any colour: give it the lamps and the pieces of wall they shine on. With `veil` a strong light also takes over the colour of the wall. `neon.js` draws bent glass tubes that glow after dark, all tubes of a building in one drawing, also blinking, running or worn ones, and raised letters (`channel`) with a tube along their edge (`edge`).

## The buildings

| Building | Built | File | Measured | Estimated |
|---|---|---|---|---|
| The old department store, Granville and West Georgia Street | 1913, 1926, 1949, architects Burke, Horwood and White | `old-department-store.js` | ledges, window sills, cornices, balustrade, roofs, canopies, footbridge | eleven bays on Granville and fifteen on Seymour Street, the walls and loading doors towards the lane, papered windows, the lamps left on under the canopies |
| The temple bank, 698 West Hastings Street | 1908, architects Darling and Pearson | `temple-bank.js` | height of ledges, columns, cornice and windows, places of the columns | depth of the carving, the hall behind the glass, the lamps |
| The street clock on its corner | 1906, E. Howard & Co. of Boston, here since 1994 | `temple-bank.js` | height and dials | the works inside, the scrolls on its post. Its hands show the time in the game |
| The bank at 500 Granville Street, now a school | 1916, architects Somervell and Putnam, widened in the 1920s | `pender-bank.js` | ledges, tall windows, piers, copper roof edge | the two doors, the windows of the southern half, the pattern in the bronze frames, the rooms behind the glass |
| The ten-storey block at 470 Granville Street | 1912, architects Gould and Champney | `terra-cotta-block.js` | storeys, window grid, bands, shields, granite piers, cornice | which shop stands where, the lobby, the sheds on the roof, the wall to the lane |
| The bank tower, 675 West Hastings Street | 1929 to 1931, architect S. G. Davenport | `stone-tower.js` | outline and height of every step, windows, small arches, bands, the great arch | the east side, the lane at street level, the hall behind the glass, depth of the carving. Only its western half was ever built |
| The white marble bank, 580 Granville Street | 1958, architects McCarter & Nairne | `marble-bank.js` | outline, storeys, underside of the block, canopy, the mosaic's length | windows on both streets, roof edge, places of the columns, fields and colours of the mosaic, the shops, the lane side |
| The old post office, West Hastings and Granville Street, part of Sinclair Centre | 1905 to 1910, architect David Ewart | `old-post-office.js` | outline, ledges, roofs, tower, dome, lantern, every bay, column and dormer on Hastings Street | the back, the carving, what stands behind the windows. Its evening lights follow a photo of 2007 |
| The offices at Hastings and Howe Street, part of Sinclair Centre | 1908 to 1911, architect Thomas Hooper | `howe-offices.js` | outline, cornice, parapets, windows, hoods, arches, the round corner | the carving of the portal, the doors, the back. The green awnings are those of 2007 |
| The federal building, Granville and West Cordova Street, part of Sinclair Centre | 1937 to 1939, architects McCarter & Nairne and T. W. Fuller | `federal-building.js` | outline, cornice, roof, every window on both streets, arches, discs, carved panels | the court side, the lower openings on Granville Street, the word on its sign |
| The customs warehouse, West Cordova and Howe Street, part of Sinclair Centre | 1911 to 1913, architect David Ewart | `customs-warehouse.js` | outline, cornice, roof, bays, windows, hoods, capitals, awnings | the court side, the door behind its canopy, the size of the round dormers |
| The glass court between the four | 1986, architects Henriquez and Toby Russell Buckwell | `sinclair-court.js` | roofs and dome | its three glass fronts, what is seen behind them |
| The walk in front of the Granville Street side, over West Cordova Street to Granville Square | early 1970s, with the square | `granville-walk.js` | heights and widths, every step in its walls, both stairs, the landing | the thickness of the deck, the room over the roadway, its supports, the pier, railings except beside the bridge, lamps, the finish of the concrete |
| The clock tower at 736 Granville Street | 1912 | `granville-clock.js` | width, the twelve rows of seven windows above the shops, sills, canopy, main roof, clock tower and mast | depth of the carving, clock diameter, colours, south side from the north, back, rooms, blinds and lights |
| The Orpheum, 884 Granville Street | 1927, architect B. Marcus Priteca, side entrance of the 1970s and 1980s | `orpheum-theatre.js` | outline, roofs, chimney, canopies, everything on the Granville front, the upright sign and its frame, the folds of the glass wall, the brick corner at Smithe and Seymour Street | the far half of the hall on Seymour Street, the side towards its neighbours, the rooms behind the doors, how bright each lamp is |
| The Vogue, 918 Granville Street | 1941, architects Kaplan and Sprachman | `vogue-theatre.js` | outline, roof, stage house, canopy, sign tower, ribs, ornaments, letters, board | the hall inside the doors, the shop, the sides and the back |
| The ballroom, 868 Granville Street | 1930, architect H. H. Gillingham | `granville-ballroom.js` | outline, roofs, the whole front with its brick, trim, windows and tiles, canopies, tiled openings, ticket windows, the neon | the rooms behind the glass, the wall on the lane, which windows are lit |
| Four hotels, 1006, 1018, 1046 and 1060 Granville Street, and the shops between them | 1910 to 1912, architects Parr & Fee | `granville-hotels.js` with `parts/hotels-row.js`, `parts/hotels-corner.js`, `parts/hotels-street.js`, `parts/hotels-shops.js`, `parts/hotels-parts.js` | outlines, roofs, light wells, every window on both streets, cornices and brackets, ledges, doors and canopies, the hanging signs | the windows in the light wells and on the lane, the depth of the mouldings, curtains, all rooms behind the glass, the glazing of 1036 and 1050, the hoarding |
| St. Paul's Hospital, 1081 Burrard Street, its front | 1912 and 1913, architect Robert F. Tegen, north wing 1931 and south wing 1940, architects Gardiner and Mercer | `st-pauls-hospital.js` with `hospital-wings.js`, `hospital-centre.js`, `hospital-yard.js`, `hospital-brick.js` | outline, roofs, towers, canopy, every window on Burrard Street and on Comox Street as far as the stair hall, belts, bands, arches, balconies, crosses, the saint | the outer side of the south wing (the mirror image of Comox Street), the link behind the trees, all that faces the back court, the shrubs, the arrangement of the stars |
| Beatty Street Drill Hall, 620 Beatty Street, with its tanks and guns | 1899 to 1901, architect Thomas William Fuller | `beatty-drill-hall.js` with `drill-hall-front.js`, `drill-hall-ends.js`, `drill-hall-yard.js`, `drill-hall-tanks.js`, `drill-hall-parts.js` | outline, towers, chimneys, roofs and gables, every window, belt and door on Beatty Street, Dunsmuir Street and towards the park, the fire escape, both tanks, one gun | the whole back wall, the sides of the gatehouse over the roof, the second gun, the wall side of the tanks, what is lit at night |
| Hotel, 801 West Georgia Street | 1927, architects Robert T. Garrow and John Graham | `hotel-1927.js` with `parts/georgia-walls.js`, `parts/georgia-roof.js`, `parts/georgia-street.js`, `parts/georgia-parts.js` | outlines, storeys, every window on both streets, ledges, vases, carved shields, balustrade, canopies, letters, flag poles, the upright sign, the heights of the roofs | curtains, all rooms behind the glass, the ground floor on Howe Street behind its trees, the garden and rooms on the roof, the windows at the back and towards the neighbour |
| Heritage Hall, 3102 Main Street | 1914 to 1916, architect Archibald Campbell Hope, built as Postal Station C; tower clock of 1915 by J. B. Joyce & Co., Whitchurch; a hall for everybody since 1983, new slate roof 2021 to 2023 | `heritage-hall.js` with `parts/hall-walls.js`, `parts/hall-tower.js`, `parts/hall-roof.js`, `parts/hall-street.js`, `parts/hall-parts.js` | outline, every window, pier, ledge and roof edge towards East 15th Avenue and on the tower, slopes and heights of all roofs, the pavilions, the dials, the flagpole, height and place of the hood over the entrance, the raised beds | the windows, doors and carving towards Main Street, which no open photo shows from the front, the side to the lane and the low part behind, the exact shape of the winged beasts, plants, curtains and all rooms |
| Seaforth Armoury, 1650 Burrard Street | 1935 and 1936, architects McCarter and Nairne, for the Seaforth Highlanders of Canada; strengthened from 2012 to 2016 | `seaforth-armoury.js` with `parts/seaforth-gable.js`, `parts/seaforth-north.js`, `parts/seaforth-towers.js`, `parts/seaforth-hall.js`, `parts/seaforth-street.js`, `parts/seaforth-parts.js` | outline, both fronts to the street and to the north with every window, step, ledge and pipe that can be seen, the towers, chimneys and dormers, slopes and heights of all roofs, the entrance with its stag, hedges and cypresses | the shade of white today, windows behind the trees, the end wall in the south, everything towards the yard in the east except its outline and heights, the great door, the bird on the weather vane, the lamps and which rooms are lit |
| Killarney Manor, 2890 Point Grey Road | 1956, 60 apartments on four storeys, a fifth set back on the roof | `killarney-manor.js` with `parts/killarney-walls.js`, `parts/killarney-entrance.js`, `parts/killarney-stairs.js`, `parts/killarney-garden.js`, `parts/killarney-parts.js`; its shrubs in `greenery.json` | outline, heights and roofs; in the court towards Point Grey Road and at the northern ends of both wings every window, hood, sill and balcony, the round canopy, columns, door, fan window, stair window, lamps, steps and railings, the path, the gate posts and the wall as far as eight metres from them | the windows towards Bayswater Street, Tatlow Park and West 2nd Avenue, which repeat those of the front, the back door, the walls of the top storey, how deep the stair hall is, the wall further along the street, the low shrubs along the walls, curtains and which windows are lit |

The two theatres, the ballroom and the four hotels carry names of our own on their signs, and the boards announce events of our own. The kneeling Diana on the Vogue is a work of art, see [CREDITS.md](../CREDITS.md): `PLAIN` in its file takes it away.

The hospital still works in these buildings; it moves to a new one in 2027, and what becomes of the old front is open. `lightsOn` in `hospital-yard.js` holds the days of the Lights of Hope: in 2026 they were lit on 12 November ([Destination Vancouver](https://www.destinationvancouver.com/events/listings/St-Pauls-Lights-of-Hope-2611121700)), the last day, 7 January, is a guess. The names of donors on the real stars are left out.

The drill hall is still used by the military. Its boards carry no name, emblem or date of a regiment. `blocks` in `drill-hall-parts.js` draws hand-broken stone under old paint, `segment` in `gothic.js` a window with a low arch, and `vehicle` in `drill-hall-tanks.js` gives a machine a frame of its own, with wheels, turned bodies and a track that runs round them.

The old department store has stood empty since 2025: its windows stay dark, the floodlights over the ledge are off and the boards at its corners carry no name.

Dates and architects: [Wikipedia](https://en.wikipedia.org/wiki/Bay_Building_(Vancouver)), [Heritage Site Finder](https://www.heritagesitefinder.ca/location/674-granville-st-vancouver-bc). The banks: [698 West Hastings](https://www.heritagesitefinder.ca/location/686-w-hastings-st-vancouver-bc), [its marker](https://www.hmdb.org/m.asp?m=33025), [500 Granville](https://heritagesitefinder.ca/location/640-w-pender-st-vancouver-bc), [its report to the council](https://council.vancouver.ca/021105/ph2.htm), [470 Granville](https://en.wikipedia.org/wiki/Rogers_Building_(Vancouver)), 675 West Hastings ([a report to the council](https://council.vancouver.ca/20200310/documents/rr2.pdf), [Wikipedia](https://en.wikipedia.org/wiki/Royal_Bank_Tower_(Vancouver))), Sinclair Centre ([Wikipedia](https://en.wikipedia.org/wiki/Sinclair_Centre), [Heritage Vancouver](https://heritagevancouver.org/top10-watch-list/2018/7-sinclair-centre/), [the offices](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=4154), [the warehouse](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=4153)), 580 Granville ([Heritage Site Finder](https://heritagesitefinder.ca/location/580-granville-st-vancouver-bc), [its mosaic](https://evelazarus.com/bc-binnings-secret-mural/)), the Orpheum ([Canada's Historic Places](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=7645), [its sign](https://www.vancouverneon.com/page_q/orpheum.htm)), the Vogue ([Canada's Historic Places](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=5117), [Wikipedia](https://en.wikipedia.org/wiki/Vogue_Theatre_(Vancouver)), [its Diana](https://evelazarus.com/in-and-out-of-vogue/)). Heights: the federal laser scan of 2016. Outlines: OpenStreetMap. St. Paul's Hospital: [Heritage Site Finder](https://heritagesitefinder.ca/location/1081-burrard-st-vancouver-bc), [Heritage Vancouver](https://heritagevancouver.org/top10-watch-list/2020/st-pauls-burrard-building-6/), the drill hall ([historicplaces.ca](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=4344), [Wikipedia](https://en.wikipedia.org/wiki/Beatty_Street_Drill_Hall), [Heritage Site Finder](https://www.heritagesitefinder.ca/location/620-beatty-st-vancouver-bc)).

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

The banks, from Wikimedia Commons. None of the photos is in the game either. On 24 December 2026 every bank but 580 Granville was compared again with exactly these photos and texts: columns, bays and windows were counted, arches, steps and cornices compared by eye, and they agree.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| [Birks Building Vancouver 01.JPG](https://commons.wikimedia.org/wiki/File:Birks_Building_Vancouver_01.JPG) | Xicotencatl | 2015 | CC BY-SA 4.0 | 698 West Hastings: six columns on Granville, the row of openings and brackets under the cornice, the street clock |
| [Birks Cdn Bank of Commerce Vancouver.jpg](https://commons.wikimedia.org/wiki/File:Birks_Cdn_Bank_of_Commerce_Vancouver.jpg) | Canadian2006 | 2011 | CC BY-SA 3.0 | both its fronts, canopy and clock, its neighbour at 688 West Hastings |
| [Birks store in Vancouver.jpg](https://commons.wikimedia.org/wiki/File:Birks_store_in_Vancouver.jpg) | Mike | 2006 | CC BY 2.0 | the corner, the two columns on Hastings, the clock and its dials |
| [SFUBusiness Segal.JPG](https://commons.wikimedia.org/wiki/File:SFUBusiness_Segal.JPG) | SFU Business | 2010 | CC BY-SA 3.0 | 500 Granville from the corner: seven bays, bronze panels, round shields, lanterns, colour of the stone |
| [Segal Graduate School of Business 01.JPG](https://commons.wikimedia.org/wiki/File:Segal_Graduate_School_of_Business_01.JPG) | Xicotencatl | 2015 | CC BY-SA 4.0 | 500 Granville beside its neighbours |
| [Rogers Building Vancouver 02.JPG](https://commons.wikimedia.org/wiki/File:Rogers_Building_Vancouver_02.JPG) | Xicotencatl | 2015 | CC BY-SA 4.0 | 470 Granville from the corner: eleven and nine windows a floor, shields, capitals, cornice |
| [Rogers Building, Vancouver.jpg](https://commons.wikimedia.org/wiki/File:Rogers_Building,_Vancouver.jpg) | Jason V | 2006 | CC BY 2.0 | its granite piers and shop windows |
| [Royal Bank Building Vancouver 04.JPG](https://commons.wikimedia.org/wiki/File:Royal_Bank_Building_Vancouver_04.JPG) | Xicotencatl | 2015 | CC BY-SA 4.0 | 675 West Hastings from below: steps, rows of windows, small arches along the edges |
| [Royal Bank Building Vancouver 01.JPG](https://commons.wikimedia.org/wiki/File:Royal_Bank_Building_Vancouver_01.JPG) | Xicotencatl | 2015 | CC BY-SA 4.0 | its upper floors from the south |
| [RBC WHastings.jpg](https://commons.wikimedia.org/wiki/File:RBC_WHastings.jpg) | Bobanny | 2007 | public domain | its side towards the lane |

The street level of 675 West Hastings follows a text: the [City's report on its protection of 2020](https://council.vancouver.ca/20200310/documents/rr2.pdf) names the high base with its round-arched windows of double height, the great arched entrance and the cast metal lights at the office door.

580 Granville has no photo with an open licence yet. In writing are the block of white Vermont marble, the elliptical columns of black granite, the glass hall, the length of the mosaic of 44 feet and its 200,000 pieces ([Vancouver Heritage Foundation](https://www.heritagesitefinder.ca/location/580-granville-st-vancouver-bc)), its size of about 500 square feet and its place opposite the entrance ([Eve Lazarus](https://evelazarus.com/bc-binnings-secret-mural/)). Size and storeys come from the laser scan. **Guessed:** the number of windows, their frames, the pierced roof edge, and the fields and colours of the mosaic. A photo of your own would settle it.

Sinclair Centre, from Wikimedia Commons. The names of the four photos of 2007 are mixed up there, so go by what they show.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| [WinchBuilding.jpg](https://commons.wikimedia.org/wiki/File:WinchBuilding.jpg) | Bobanny | 2007 | public domain | the offices at Howe Street, at dusk |
| [CustomsExaminingWarehouse.jpg](https://commons.wikimedia.org/wiki/File:CustomsExaminingWarehouse.jpg) | Bobanny | 2007 | public domain | the federal building, with a steel gallery that is gone since, and the low stepped wall of the walk |
| [OldPostOffice.jpg](https://commons.wikimedia.org/wiki/File:OldPostOffice.jpg) | Bobanny | 2007 | public domain | the customs warehouse |
| [FederalBuilding.jpg](https://commons.wikimedia.org/wiki/File:FederalBuilding.jpg) | Bobanny | 2007 | public domain | the old post office on Granville Street with its evening lights |
| [Vancouver Former Main Post Office.jpg](https://commons.wikimedia.org/wiki/File:Vancouver_Former_Main_Post_Office.jpg) | Xicotencatl | 2012 | CC BY-SA 3.0 | the old post office from the corner: tower, dials, round hoods, every bay, column and dormer of one side |
| [Sinclair Centre Vancouver 02.JPG](https://commons.wikimedia.org/wiki/File:Sinclair_Centre_Vancouver_02.JPG) | Xicotencatl | 2015 | CC BY-SA 4.0 | both sides of the old post office and the federal building |
| [Sinclair Centre in Vancouver.jpg](https://commons.wikimedia.org/wiki/File:Sinclair_Centre_in_Vancouver.jpg) | Tmv | 2023 | CC BY-SA 4.0 | the corner today: no awnings, rough blocks, scrolls over the arches |
| [Sinclair Centre (47313104112).jpg](https://commons.wikimedia.org/wiki/File:Sinclair_Centre_(47313104112).jpg) | GoToVan | 2019 | CC BY 2.0 | the corner in winter |

The walk over West Cordova Street (`granville-walk.js`). Its heights and widths come from the same laser tile of August 2018 as those of the clock tower below. That it still stands: the [federal project brief for Sinclair Centre, 2021, page 26](https://buyandsell.gc.ca/cds/public/2021/05/28/62f52e7f803854782926b48d018cc44b/appendix_f_-_project_brief_part_2_-_main.pdf#page=29). The square it leads to is of the early 1970s: [Notable structures of Vancouver, 2017, page 10](https://seabc.ca/wordpress/files/notable_structures/Vancouver_Notable_Structures_IABSE_SEABC_2017.pdf#page=10) and the [register of the Vancouver Public Library](https://localhistory.vpl.ca/link/buildings1036). Estimated: the room it leaves over the roadway, 4.2 m. The ledge it rests on lies 3.9 m above the road in the scan, and no posted height was found. A photo of the sign on the bridge would settle it. The three flights beside the bridge have their heights and widths from the scan. Their open railings, and the thin edge of the upper flight, 25 to 30 cm below its steps: [a photo by Bohao Zhao, 24 December 2012, CC BY 3.0](https://commons.wikimedia.org/wiki/File:Waterfront_Station_-_panoramio.jpg), seen on 30 December 2026, at its lower left. It doesn't show what is below the two lower flights. That they are thin and open below too is an estimate, and so is the railing on the side along the wall of the square. A photo from West Cordova Street would settle both.

The clock tower at 736 Granville Street. The outline comes from OpenStreetMap through Overture Maps, December 2026. The year and shop types come from the City of Vancouver property records and Storefronts Inventory, December 2026. The lettering and shop signs are invented. The 22.9 m front fits between the two neighbouring walls. Natural Resources Canada’s [CanElevation](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) collection for Lower Mainland 2016 (Open Government Licence – Canada) includes [a laser tile from 2018](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/pointclouds_nuagespoints/BC/Lower_Mainland_2016/bc_092g025_3_4_2_xyes_8_utm10_2018.copc.laz) whose sampled GPS times fall on 28 August. The main roof is at 82.2 m in city coordinates, the clock roof at 103.8 m and the tip of the mast at 112 m. The dial radius of 3.6 m is an estimate from the width of the case. The red and blue tubes were lit in the 2007 and 2012 photos and are still visible in August 2026. Their use today is an estimate. The runs of lit offices follow the 2012 evening view, about a quarter of the 84 front windows. The south court is inferred from the north.

Photos on Wikimedia Commons, seen 26 December 2026.

| Photo | By | Date | Licence | What it showed |
|---|---|---|---|---|
| [Front in daylight](https://commons.wikimedia.org/wiki/File:Vancouver_Block_736_Granville_Street_Vancouver_BC_V6Z_1G3_Canada.jpg) | Spudgun67 | 2026-08-17 | CC0 | Seven bays, projecting piers with alternating high and low courses, recessed tablets, pale sashes, streaks on the ledges, blinds and shop divisions |
| [Street level](https://commons.wikimedia.org/wiki/File:Vancouver_block_01.jpg) | Xicotencatl | 2013-09-21 | CC BY-SA 3.0 | Six canopy ties, curved centre, banded piers with garlands and scrolls, three lights in each green transom with a wider middle light over the door, thin letters with flared ends, arched door glass, brass rails and number above |
| [Front at night](https://commons.wikimedia.org/wiki/File:Vancouver_Block_-_736_Granville_Street%2C_Vancouver%2C_BC_-_2012.JPG) | Filip Conev | 2012-09-29 | CC BY-SA 3.0 | Light across the two lower bands and in some offices, lit tubes on the dark clock |
| [From the north](https://commons.wikimedia.org/wiki/File:Vancouver_Block_03.JPG) | Xicotencatl | 2012-09-22 | CC BY-SA 3.0 | Two windows across the short side, smooth grey-green paint, ledge below the top floor and pale window bars |
| [Upper storeys](https://commons.wikimedia.org/wiki/File:Vancouver_Block.jpg) | Xicotencatl | 2015-06-20 | CC BY-SA 4.0 | Six groups of three lights above three groups of four windows in the court, two floors set back above the cornice, six inner pendants, corner scrolls and capped parapet blocks |
| [North court](https://commons.wikimedia.org/wiki/File:VancouverBlock.jpg) | Attributed to Bobanny | 2007-04-20 (EXIF) | Public domain | Painted wings and recessed wall, red and blue light on the hands and hour marks |
| [Clock at dusk](https://commons.wikimedia.org/wiki/File:Clock_%288051417762%29.jpg) | Tony Hisgett | 2012-09-21 | CC BY 2.0 | Blue quarter hours and centres of the hands, orange-red outlines on the hands and eight other marks, faint red on the stone around the dark dial |
| [Clock case](https://commons.wikimedia.org/wiki/File:Vancouver_Block_04.JPG) | Xicotencatl | 2012-09-22 | CC BY-SA 3.0 | Raised rim, thin pale tubes on the twelve boxes and hands when unlit, framed corner reliefs and egg moulding |
| [Inside the clock](https://commons.wikimedia.org/wiki/File:The_Vancouver_Block_clock_tower_-_Flickr_-_jmv.jpg) | jmv | 2005-02-19 | CC BY 2.0 | Inner ring and square openings for the minutes |
| [Tower and roof](https://commons.wikimedia.org/wiki/File:Vancouver_Block_%28248990779%29.jpeg) | Ian Spence | 2018-03-11 | CC BY 3.0 | Pale dial, black spokes, railings, brackets under the cornice and flag |

The two theatres, from Wikimedia Commons.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| [Vancouver - Orpheum Theatre 01.jpg, 02, 03](https://commons.wikimedia.org/wiki/File:Vancouver_-_Orpheum_Theatre_02.jpg) | Joe Mabel | 2010 | CC BY-SA 3.0 | the Orpheum's front on Granville: arch, screen, pediment, cornice, sign and its steel frame |
| [Vancouver - Orpheum Theatre - underside of canopy.jpg](https://commons.wikimedia.org/wiki/File:Vancouver_-_Orpheum_Theatre_-_underside_of_canopy.jpg) | Joe Mabel | 2010 | CC BY-SA 3.0 | the lamps under its canopy |
| [Orpheum vancouver granville st.JPG](https://commons.wikimedia.org/wiki/File:Orpheum_vancouver_granville_st.JPG) | SamGusway | 2012 | CC BY-SA 3.0 | the front at night |
| [Orpheum vancouver granville 2.JPG](https://commons.wikimedia.org/wiki/File:Orpheum_vancouver_granville_2.JPG) | SamGusway | 2012 | CC BY-SA 3.0 | the same from further away |
| [Orpheum vancouver granville st marquee.JPG](https://commons.wikimedia.org/wiki/File:Orpheum_vancouver_granville_st_marquee.JPG) | SamGusway | 2012 | CC BY-SA 3.0 | canopy and letter board |
| [Orpheum vancouver sign.JPG](https://commons.wikimedia.org/wiki/File:Orpheum_vancouver_sign.JPG) | SamGusway | 2012 | CC BY-SA 3.0 | the upright sign: letters, tubes, bulbs |
| [Orpheum vancouver smithe n seymour.JPG](https://commons.wikimedia.org/wiki/File:Orpheum_vancouver_smithe_n_seymour.JPG) | SamGusway | 2012 | CC BY-SA 3.0 | the brick corner, the glass folds, the hall on Seymour Street |
| [Orpheum vancouver smithe n seymour 2.JPG](https://commons.wikimedia.org/wiki/File:Orpheum_vancouver_smithe_n_seymour_2.JPG) | SamGusway | 2012 | CC BY-SA 3.0 | the same from further along Smithe Street |
| [Orpheum on Granville Street (4825458435).jpg](https://commons.wikimedia.org/wiki/File:Orpheum_on_Granville_Street_(4825458435).jpg) | Geoff Peters | 2010 | CC BY 2.0 | its place in the street |
| [Orpheum Theatre (Ticket Booth - Seymour-Smithe side) - 2012.JPG](https://commons.wikimedia.org/wiki/File:Orpheum_Theatre_(Ticket_Booth_-_Seymour-Smithe_side)_-_2012.JPG) | Filip Conev | 2012 | CC BY-SA 3.0 | the entrance on Smithe Street |
| [Lights of Granville Street 9.png](https://commons.wikimedia.org/wiki/File:Lights_of_Granville_Street_9.png) | Andreagh | 2011 | CC BY-SA 3.0 | the sign lit |
| [2016 366 9 Saturday night (24175441462).jpg](https://commons.wikimedia.org/wiki/File:2016_366_9_Saturday_night_(24175441462).jpg) | Edna Winti | 2016 | CC BY 2.0 | both signs lit, the red light on the Vogue |
| [Vogue Theatre 2026.JPG](https://commons.wikimedia.org/wiki/File:Vogue_Theatre_2026.JPG) | Canmenwalker | 2026 | CC BY 4.0 | the Vogue as it is today |
| [Vogue Theatre (33053886814).jpg, (33053891194).jpg](https://commons.wikimedia.org/wiki/File:Vogue_Theatre_(33053886814).jpg) | Jeff Hitchcock | 2016 | CC BY 2.0 | tower, board, ribs, ornaments |
| [Vancouver - Vogue 01.jpg, Vancouver - Vogue pano 01.jpg](https://commons.wikimedia.org/wiki/File:Vancouver_-_Vogue_01.jpg) | Joe Mabel | 2010 | CC BY-SA 3.0 | the figure and the tower, the front in its row |
| [Vogue Theatre Vancouver 01.JPG, 02.JPG, Vogue Theater Vancouver 01.jpg](https://commons.wikimedia.org/wiki/File:Vogue_Theatre_Vancouver_01.JPG) | Xicotencatl | 2012 and 2013 | CC BY-SA 3.0 | the front from both sides |

The ballroom at 868 Granville Street, from Wikimedia Commons. The large picture of 2010 was straightened and fitted to points of the laser scan of 2016, so sizes on the front could be read from it to about 10 cm. Date and architect: [Heritage Site Finder](https://heritagesitefinder.ca/location/868-granville-st-vancouver-bc), more in the [conservation plan](https://rezoning.vancouver.ca/applications/800-876-granville-st/conservation-plan.pdf) of the project for this block, which keeps the front. Which shops stand empty: the City's list of 2026.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| [Vancouver - Commodore Building pano 01.jpg](https://commons.wikimedia.org/wiki/File:Vancouver_-_Commodore_Building_pano_01.jpg) | Joe Mabel | 2010 | CC BY-SA 3.0 | the whole front, every measurement on it |
| [Commodore Ballroom in Vancouver.JPG](https://commons.wikimedia.org/wiki/File:Commodore_Ballroom_in_Vancouver.JPG) | Deinocheirus | 2013 | CC BY-SA 3.0 | the front from the right, the red window frames, the depth of the canopies |
| [Commodore.jpg](https://commons.wikimedia.org/wiki/File:Commodore.jpg) | houseoftext | 2006 | CC BY-SA 2.0 | the entrance at night |
| [The fabulous commodore ballroom neon (3683353819).jpg](https://commons.wikimedia.org/wiki/File:The_fabulous_commodore_ballroom_neon_(3683353819).jpg) | Ben Aston | 2009 | CC BY 2.0 | the lines and colours of the neon |
| [Commodore Ballroom.jpg](https://commons.wikimedia.org/wiki/File:Commodore_Ballroom.jpg) | Rocknrollvice | 2011 | CC BY-SA 3.0 | the light under the canopy on a wet night |
| [Vogue Theatre National Historic Site of Canada.jpg](https://commons.wikimedia.org/wiki/File:Vogue_Theatre_National_Historic_Site_of_Canada.jpg) | Socratic | 2012 | CC BY-SA 3.0 | the entrance |
| [Vogue Theatre Vancouver 01.JPG](https://commons.wikimedia.org/wiki/File:Vogue_Theatre_Vancouver_01.JPG) | Xicotencatl | 2012 | CC BY-SA 3.0 | the Vogue's sign tower with the figure on top, from the side |

The four hotels in the 1000 block of Granville Street, from Wikimedia Commons. The camera of each photo was solved together with points of the laser scan of 2016, so windows and mouldings could be read to about 5 to 10 cm. Dates and architects: [cultural heritage study of Granville Street](https://syc.vancouver.ca/projects/granville-street-planning/granville-street-planning-cultural-heritage-study.pdf) and the [history of the hotel at the corner](https://www.historichotels.org/hotels-resorts/hotel-belmont-vancouver-mgallery/history). Today's colours, signs and shops were looked at on newer photos and in the City's list of storefronts of 2026. 1020 burned in 2023 and is an empty lot.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| [Vancouver Hotel Barron Comfort Inn 2010.jpg](https://commons.wikimedia.org/wiki/File:Vancouver_Hotel_Barron_Comfort_Inn_2010.jpg) | Canadian2006 | 2010 | CC BY-SA 3.0 | the corner hotel on both streets |
| [Vancouver Glenaird Hotel 2010.jpg](https://commons.wikimedia.org/wiki/File:Vancouver_Glenaird_Hotel_2010.jpg) | Canadian2006 | 2010 | CC BY-SA 3.0 | 1018: windows, cornice, street level |
| [Vancouver, BC - Samesun Backpackers 04.jpg](https://commons.wikimedia.org/wiki/File:Vancouver,_BC_-_Samesun_Backpackers_04.jpg) | Joe Mabel | 2010 | CC BY-SA 3.0 | 1018 from the left, the depth of the cornice |
| [Vancouver Regal Hotel 2010.jpg](https://commons.wikimedia.org/wiki/File:Vancouver_Regal_Hotel_2010.jpg) | Canadian2006 | 2010 | CC BY-SA 3.0 | 1046 from the right with its painted wall, the glass bays of 1050 |
| [Vancouver, BC - Hotel Regal 04.jpg](https://commons.wikimedia.org/wiki/File:Vancouver,_BC_-_Hotel_Regal_04.jpg) | Joe Mabel | 2010 | CC BY-SA 3.0 | 1046 from the left, the hanging signs, the wooden slats of 1036 |
| [Vancouver Hotel Vogue 2010.jpg](https://commons.wikimedia.org/wiki/File:Vancouver_Hotel_Vogue_2010.jpg) | Canadian2006 | 2010 | CC BY-SA 3.0 | 1060: windows, cornice, canopy, side wall and light well |

The Labour Temple at 411 Dunsmuir Street and the Odd Fellows Hall at 505 Hamilton Street, from Wikimedia Commons. Solved in the same way, three photos and the laser scan of 2016 together for each hall. Dates and architects: [Labour Temple](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=10664) and [Odd Fellows Hall](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=6508) in the Canadian Register of Historic Places. No photo shows the rooms or the back walls: those are estimated.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| [Labor Temple (front - south side) 411 Dunsmuir St, Vancouver. 2020 Dec 14.jpg](https://commons.wikimedia.org/wiki/File:Labor_Temple_(front_-_south_side)_411_Dunsmuir_St,_Vancouver._2020_Dec_14.jpg) | Luke Shwart | 2020 | CC BY-SA 4.0 | the front on Dunsmuir Street, the entrance with its two columns |
| [Labor Temple (east side) 411 Dunsmuir St, Vancouver. 2020 Dec 14.jpg](https://commons.wikimedia.org/wiki/File:Labor_Temple_(east_side)_411_Dunsmuir_St,_Vancouver._2020_Dec_14.jpg) | Luke Shwart | 2020 | CC BY-SA 4.0 | the side on Homer Street, the glass part behind |
| [Labor Temple (SW corner) 411 Dunsmuir St, Vancouver. 2020 Dec 14.jpg](https://commons.wikimedia.org/wiki/File:Labor_Temple_(SW_corner)_411_Dunsmuir_St,_Vancouver._2020_Dec_14.jpg) | Luke Shwart | 2020 | CC BY-SA 4.0 | the side to the lane, the rounded corner |
| [International Order of Odd Fellows Hall (front - east side) 505 Hamilton St. Vancouver. 2020 Dec 14.jpg](https://commons.wikimedia.org/wiki/File:International_Order_of_Odd_Fellows_Hall_(front_-_east_side)_505_Hamilton_St._Vancouver._2020_Dec_14.jpg) | Luke Shwart | 2020 | CC BY-SA 4.0 | the long side on Hamilton Street |
| [International Order of Odd Fellows Hall (north side) 505 Hamilton St. Vancouver. 2020 Dec 14.jpg](https://commons.wikimedia.org/wiki/File:International_Order_of_Odd_Fellows_Hall_(north_side)_505_Hamilton_St._Vancouver._2020_Dec_14.jpg) | Luke Shwart | 2020 | CC BY-SA 4.0 | the front on Pender Street: entrance, three linked rings, balcony |
| [International Order of Odd Fellows Hall (NE corner) 505 Hamilton St. Vancouver. 2020 Dec 14.jpg](https://commons.wikimedia.org/wiki/File:International_Order_of_Odd_Fellows_Hall_(NE_corner)_505_Hamilton_St._Vancouver._2020_Dec_14.jpg) | Luke Shwart | 2020 | CC BY-SA 4.0 | both fronts, the curved gables |

Heritage Hall, 3102 Main Street, from Wikimedia Commons. Both photos solved for their camera together with the laser scan of 2016, so that windows and ledges are right to about 10 cm. Dates and people from the [Vancouver Heritage Site Finder](https://www.heritagesitefinder.ca/location/3102-main-st-vancouver-bc) and [Wikipedia](https://en.wikipedia.org/wiki/Heritage_Hall_(Vancouver)), the repair of the roof from the [Copper Development Association](https://archive.copper.org/applications/architecture/awards/2023/heritage-hall-envelope-seismic-upgrade/), read 24 December 2026. The roof was red tile in 2010 and is dark slate since the repair: the model shows it as it is now. Looked at only.

| Photo | What it showed |
|---|---|
| [Heritage Hall Vancouver 2026.jpg](https://commons.wikimedia.org/wiki/File:Heritage_Hall_Vancouver_2026.jpg) by Canmenwalker, CC BY 4.0 | the whole front on 15th Avenue, the tower, stones, windows and lamps, the slate roofs |
| [Heritage Hall.JPG](https://commons.wikimedia.org/wiki/File:Heritage_Hall.JPG) by Iota 9, CC BY-SA 3.0 | dial, louvres, garlands and capitals, both pavilions, the hood over the entrance from the side, before the repair |

Killarney Manor, 2890 Point Grey Road. The photos belong to those who took them and are not open: looked at only, none is kept here. Four of them, one by night, solved for their camera together, most points within 5 cm. Year and number of apartments from the same pages, read 25 December 2026.

| Photo | What it showed |
|---|---|
| [ten photos on blurealty.com](https://www.blurealty.com/buildings/killarney-manor/), taken on 9 and 16 November 2021 by the date inside the files, photographer not named | the court from the street and from halfway, the gate posts and the wall, windows, balconies, canopy, roof storey, trees and shrubs in autumn |
| a photo by night, sent by a contributor, date not known | the entrance: steps, railings, columns, door, side windows, fan window, stair window with its landings, lantern and wall lamps, where their light falls |

Seaforth Armoury, 1650 Burrard Street, from Wikimedia Commons. Both photos solved for their camera together with the laser scan of 2016, so that windows and ledges are right to about 15 cm. It was cream in 2007 and white in 2012: the model shows it white. Dates and architects from [Canada's Historic Places](https://historicplaces.ca/en/rep-reg/place-lieu.aspx?id=9494), [Wikipedia](https://en.wikipedia.org/wiki/Seaforth_Armoury) and the [Vancouver Heritage Site Finder](https://www.heritagesitefinder.ca/location/1650-burrard-st-vancouver-bc), read 24 December 2026. The stag's head over the entrance is our own simplified drawing, without the regiment's motto. `turned` in `seaforth-parts.js` draws round walls that are shaded smoothly and leaves windows open in them. Looked at only.

| Photo | What it showed |
|---|---|
| [Seaforth Armoury WLM2012.JPG](https://commons.wikimedia.org/wiki/File:Seaforth_Armoury_WLM2012.JPG) by MRDXII, CC BY-SA 3.0 | the whole front on Burrard Street and the side to the north, the entrance, lawn, hedges and cypresses |
| [Seaforth Armoury.jpg](https://commons.wikimedia.org/wiki/File:Seaforth_Armoury.jpg) by Bobanny, public domain | the same from further north, before it was painted white: pipes, balcony, chimney, the flag on its pole |

The hotel of 1927 at 801 West Georgia Street, from Wikimedia Commons. Three photos solved together with the laser scan of 2016. Its architects were [Robert T. Garrow and John Graham](https://en.wikipedia.org/wiki/Rosewood_Hotel_Georgia). The model shows it as on the photos of 2012 to 2015. Estimated: the rooms behind the shop windows, the ground floor on Howe Street behind its trees, the garden and the rooms on the roof, the back and the side to the neighbour. The name on its signs is our own.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| [Hotel Georgia Vancouver 02.JPG](https://commons.wikimedia.org/wiki/File:Hotel_Georgia_Vancouver_02.JPG) | Xicotencatl | 2015 | CC BY-SA 4.0 | both street sides from the crossing, solved for its camera: the colours, the flags, the sign from its edge |
| [Hotel Georgia - 801 West Georgia Street, Vancouver, BC - 2012.JPG](https://commons.wikimedia.org/wiki/File:Hotel_Georgia_-_801_West_Georgia_Street,_Vancouver,_BC_-_2012.JPG) | Filip Conev | 2012 | CC BY-SA 3.0 | the front on West Georgia Street, solved for its camera |
| [Hotel Georgia Vancouver 01.jpg](https://commons.wikimedia.org/wiki/File:Hotel_Georgia_Vancouver_01.jpg) | Xicotencatl | 2013 | CC BY-SA 3.0 | the side on Howe Street, solved for its camera |
| [Hotel Georgia Vancouver 2.jpg](https://commons.wikimedia.org/wiki/File:Hotel_Georgia_Vancouver_2.jpg) | Xicotencatl | 2012 | CC BY-SA 3.0 | the side on Howe Street from nearer, the top floor |
| [Hotel Georgia Vancouver.JPG](https://commons.wikimedia.org/wiki/File:Hotel_Georgia_Vancouver.JPG) | Xicotencatl | 2012 | CC BY-SA 3.0 | the roofs from Granville Street |
| [Vancouver Hotel Georgia 2011.jpg](https://commons.wikimedia.org/wiki/File:Vancouver_Hotel_Georgia_2011.jpg) | Canadian2006 | 2011 | CC BY-SA 3.0 | the carved shields between the windows on Howe Street, the canopy round the corner |
| [Hotel Georgia 801 West Georgia Vancouver BC CA IM2 0784.JPG](https://commons.wikimedia.org/wiki/File:Hotel_Georgia_801_West_Georgia_Vancouver_BC_CA_IM2_0784.JPG) | Unixandthings | 2012 | CC BY-SA 3.0 | the letters on the canopy, the tall windows with their railings, the poles of the flags |
| [Hotel Georgia 801 West Georgia Vancouver BC CA IM2 0785.JPG](https://commons.wikimedia.org/wiki/File:Hotel_Georgia_801_West_Georgia_Vancouver_BC_CA_IM2_0785.JPG) | Unixandthings | 2012 | CC BY-SA 3.0 | the upright sign |
| [Hotel Georgia 801 West Georgia Vancouver BC CA IM2 0787.JPG](https://commons.wikimedia.org/wiki/File:Hotel_Georgia_801_West_Georgia_Vancouver_BC_CA_IM2_0787.JPG) | Unixandthings | 2012 | CC BY-SA 3.0 | a vase on the ledge, the bricks |
| [Hotel Georgia light up with heart (49779282608).jpg](https://commons.wikimedia.org/wiki/File:Hotel_Georgia_light_up_with_heart_(49779282608).jpg) | GoToVan | 2020 | CC BY 2.0 | the lamps at night |

St. Paul's Hospital, from Wikimedia Commons.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| [Vancouver - St. Paul's Hospital 01.jpg, 02, 03, 04](https://commons.wikimedia.org/wiki/File:Vancouver_-_St._Paul%27s_Hospital_03.jpg) | Joe Mabel | 2010 | CC BY-SA 3.0 | both gables, the Comox side, the court with the emergency entrance, the pavilion |
| [Vancouver - St. Paul's Hospital detail 01.jpg, 02](https://commons.wikimedia.org/wiki/File:Vancouver_-_St._Paul%27s_Hospital_detail_02.jpg) | Joe Mabel | 2010 | CC BY-SA 3.0 | the stair hall with its tall arch, the stone balconies |
| [Vancouver - St Paul's Hospital pano 01.jpg](https://commons.wikimedia.org/wiki/File:Vancouver_-_St_Paul%27s_Hospital_pano_01.jpg) | Joe Mabel | 2010 | CC BY-SA 3.0 | the whole front in one picture, beds, benches and steps |
| [St Pauls Hospital Vancouver.JPG](https://commons.wikimedia.org/wiki/File:St_Pauls_Hospital_Vancouver.JPG) | Deinocheirus | 2013 | CC BY-SA 3.0 | the front from the south: niche, cornice, west tower, steps and name |
| [Lights of Hope 2015 (23200834535).jpg](https://commons.wikimedia.org/wiki/File:Lights_of_Hope_2015_(23200834535).jpg) | GoToVan | 2015 | CC BY 2.0 | the wall of stars after dark |
| [St Paul's Hospital Lights of Hope (4217719900).jpg, (4217717874).jpg](https://commons.wikimedia.org/wiki/File:St_Paul%27s_Hospital_Lights_of_Hope_(4217719900).jpg) | Ruth Hartnup | 2009 | CC BY 2.0 | the stars, the blue strings on the gable, the burst above it |
| [St. Paul's hospital lights (3124881340).jpg](https://commons.wikimedia.org/wiki/File:St._Paul%27s_hospital_lights_(3124881340).jpg) | Geoff Peters | 2008 | CC BY 2.0 | the same from across the street |

The drill hall, from Wikimedia Commons.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| [Beatty Street Drill Hall 2026.JPG](https://commons.wikimedia.org/wiki/File:Beatty_Street_Drill_Hall_2026.JPG) | Canmenwalker | 2026 | CC BY 4.0 | the whole hall from above the park: roofs, vents, chimneys, gable |
| [BeattyStDrillHallI.jpg, II](https://commons.wikimedia.org/wiki/File:BeattyStDrillHallI.jpg) | Bobanny | 2006 | public domain | the corner at Dunsmuir Street, the wing with its battlements, the Sherman |
| [Beatty St opening 1901.jpg](https://commons.wikimedia.org/wiki/File:Beatty_St_opening_1901.jpg) | unknown | 1901 | public domain | the front on the day it opened, before the walls were painted |
| [E Company 72nd Seaforth Highlanders 1913](https://commons.wikimedia.org/wiki/File:E_Company_72nd_Seaforth_Highlanders_outside_Beatty_Street_drill_hall_Vancouver_1913._(50270662706).jpg) | shared by tormentor4555 | 1913 | public domain | the arch of the door and its stones |
| [Battle snow (40695011012).jpg](https://commons.wikimedia.org/wiki/File:Battle_snow_(40695011012).jpg) | Hubert Figuière | 2012 | CC BY-SA 2.0 | the wing behind the Ram |
| [Ram Mk II 01.jpg to 06.jpg](https://commons.wikimedia.org/wiki/File:Ram_Mk_II_01.jpg) | Bloopityboop | 2026 | CC BY-SA 4.0 | the Ram from the street and the front |
| [M4A3E8 01.jpg to 03.jpg](https://commons.wikimedia.org/wiki/File:M4A3E8_01.jpg) | Bloopityboop | 2026 | CC BY-SA 4.0 | the Sherman from the front and the back |
| [64 pounder muzzle loading naval gun 01.jpg to 03.jpg](https://commons.wikimedia.org/wiki/File:64_pounder_muzzle_loading_naval_gun_01.jpg) | Bloopityboop | 2026 | CC BY-SA 4.0 | the gun at Dunsmuir Street and its carriage |

Four more photos on Flickr, all rights reserved, were looked at only: [front in summer](https://www.flickr.com/photos/ambrosiano_julien/39705057982), [front in winter](https://www.flickr.com/photos/ffwoodycooks/52928627870), [gable on Dunsmuir Street](https://www.flickr.com/photos/ambrosiano_julien/27957760249), [side towards the park](https://www.flickr.com/photos/rockinroddy/33337637023).

The neon signs of Granville Street between Robson and Nelson (`granville-neon.js`), from Wikimedia Commons, looked at on 24 December 2026. Not confirmed by any of them, so a guess: the narrow boxes at 881, the row of boxes at 855, the tall script at 919, the arcade sign at 906, the arrow of the bowling sign.

| Photo | By | Year | What it showed |
|---|---|---|---|
| [2026 FIFA World Cup on Granville Street at night.jpg](https://commons.wikimedia.org/wiki/File:2026_FIFA_World_Cup_on_Granville_Street_at_night.jpg) | Northwest | 2026 | the street at night: which signs are lit, the red line at 929 |
| [Lights of Granville Street 2.jpg, 5, 8](https://commons.wikimedia.org/wiki/File:Lights_of_Granville_Street_2.jpg) | Andreagh | 2009 | the blue hotel sign with the light on its roof, the round pizza sign at Nelson Street |
| [Granville Street night view 2018.jpg](https://commons.wikimedia.org/wiki/File:Granville_Street_night_view_2018.jpg) | Wpcpey | 2018 | the row of signs from further away |
| [Night Scene of Granville Street.jpg](https://commons.wikimedia.org/wiki/File:Night_Scene_of_Granville_Street.jpg) | not checked | 1946 | the bowling sign |

Burrard Bridge (`burrard-bridge.js`, `burrard-steel.js`, `burrard-railing.js`). Place, planes and heights of its steel come from the 2016 federal laser scan, dates and the restoration of 2017 from [Heritage Vancouver](https://heritagevancouver.org/pdf_media/HVS-Burrard-Bridge-heritage-restoration-2017-10-19.pdf). Looked at only.

| Photo | By | Year | What it showed |
|---|---|---|---|
| [Burrard Bridge 04.JPG, 01, 02](https://commons.wikimedia.org/wiki/File:Burrard_Bridge_04.JPG) | Xicotencatl | 2016 | the main span with both piers |
| [Burrard Bridge from the east.jpg](https://commons.wikimedia.org/wiki/File:Burrard_Bridge_from_the_east.jpg) | Ymblanter | 2019 | the truss from the water |
| [Burrard ne approach.jpg](https://commons.wikimedia.org/wiki/File:Burrard_ne_approach.jpg) | not checked | 2008 | a gateway, the laced portal behind it |
| [Bike space on Burrard Street Bridge (4748016442).jpg](https://commons.wikimedia.org/wiki/File:Bike_space_on_Burrard_Street_Bridge_(4748016442).jpg) | Robert Ashworth | 2010 | a gateway and the balustrade before the fence |
| [Burrard Bridge, Vancouver (2012) - 1.JPG](https://commons.wikimedia.org/wiki/File:Burrard_Bridge,_Vancouver_(2012)_-_1.JPG) | Another Believer | 2012 | a lantern on its tower |
| [Burrard Street Bridge in Night.JPG, in the Evening.JPG](https://commons.wikimedia.org/wiki/File:Burrard_Street_Bridge_in_Night.JPG) | Jayaddev | not checked | amber light on the piers and the towers |
| [Burrard Street Bridge May 2011.jpg](https://commons.wikimedia.org/wiki/File:Burrard_Street_Bridge_May_2011.jpg) | Matthew Grapengieser | 2011 | the truss |
| [Giving Hope Today - Burrard Street Bridge, Vancouver.jpg](https://commons.wikimedia.org/wiki/File:Giving_Hope_Today_-_Burrard_Street_Bridge,_Vancouver.jpg) | Enoch Leung | 2024 | the fence of tall bars |
| [Under the Buurrard Bridge vancouver , canada - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Under_the_Buurrard_Bridge_vancouver_,_canada_-_panoramio.jpg) | bynyalcin | 2012 | the concrete approach from below |

Granville Bridge (`granville-bridge.js`, `parts/granville-steel.js`, `parts/granville-edge.js`). Axis, piers, road and lamps come from the 2016 federal laser scan, the length of the seven steel spans from [Teratec](https://www.teratec.ca), the path of 2025 from the [City of Vancouver](https://vancouver.ca/streets-transportation/granville-bridge-connector.aspx), read 24 December 2026. The laser sees no columns below the road, so the 23 m between the frames over Anderson Street are a guess, after those at Beach Avenue. The federal wordmark and the event banners of the real gateway are left out. Looked at only.

| Photo | By | Year | What it showed |
|---|---|---|---|
| [Granville Street Bridge 2018.jpg](https://commons.wikimedia.org/wiki/File:Granville_Street_Bridge_2018.jpg) | Wpcpey | 2018 | the whole arch |
| [Granville Street Bridge, Vancouver (7960614894).jpg](https://commons.wikimedia.org/wiki/File:Granville_Street_Bridge,_Vancouver_(7960614894).jpg) | InSapphoWeTrust | 2012 | the arch and its great pier |
| [Underside of Granville Bridge from the Sandbar restaurant 01.jpg, 02](https://commons.wikimedia.org/wiki/File:Underside_of_Granville_Bridge_from_the_Sandbar_restaurant_01.jpg) | Joe Mabel | 2010 | rivets, joints and beams below the road |
| [Granville Street Bridge from below.jpg, from the south.jpg](https://commons.wikimedia.org/wiki/File:Granville_Street_Bridge_from_below.jpg) | Ymblanter | 2019 | the steel from below; lamp, railing and sidewalk |
| [Granville Crossing (3605683534).jpg](https://commons.wikimedia.org/wiki/File:Granville_Crossing_(3605683534).jpg) | Kenny Louie | 2009 | the railing |
| [Granville Bridge (7037234567).jpg](https://commons.wikimedia.org/wiki/File:Granville_Bridge_(7037234567).jpg) | GoToVan | 2012 | railing, lamp and banners |
| [Granville Island Sign (4720461608).jpg](https://commons.wikimedia.org/wiki/File:Granville_Island_Sign_(4720461608).jpg) | Geoff Peters | 2010 | gateway, letters and frames by day |
| [Granville Island sign, Vancouver (2012).JPG](https://commons.wikimedia.org/wiki/File:Granville_Island_sign,_Vancouver_(2012).JPG) | Another Believer | 2012 | the same, and the willows |
| [Granville Island information booth (6071383801).jpg](https://commons.wikimedia.org/wiki/File:Granville_Island_information_booth_(6071383801).jpg) | Ruth Hartnup | 2011 | the ivy on its lattice |
| [Vancouver under the granville bridge. (11678985495).jpg](https://commons.wikimedia.org/wiki/File:Vancouver_under_the_granville_bridge._(11678985495).jpg) | alyssa BLACK | 2013 | the light below at night |
| [The Granville Bridge, Vancouver (6937965933).jpg](https://commons.wikimedia.org/wiki/File:The_Granville_Bridge,_Vancouver_(6937965933).jpg) | Reg Natarajan | 2012 | the lamps at night |

`src/world/lattice.js` makes beams of plates, crossed flat bars and rivets for any old steel bridge. `later()` shows them as closed boxes from afar.
