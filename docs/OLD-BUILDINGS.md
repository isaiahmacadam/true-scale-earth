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
| The bank at 500 Granville Street, now a school | 1916, architects Somervell and Putnam, widened in the 1920s | `pender-bank.js` | ledges, tall windows, piers, copper roof edge, the two doors | the pattern in the bronze frames, the rooms behind the glass |
| The ten-storey block at 470 Granville Street | 1912, architects Gould and Champney | `terra-cotta-block.js` | storeys, window grid, bands, shields, granite piers, cornice | which shop stands where, the lobby, the sheds on the roof, the wall to the lane |
| The bank tower, 675 West Hastings Street | 1929 to 1931, architect S. G. Davenport | `stone-tower.js` | outline and height of every step, windows, small arches, bands, the great arch | the east side, the lane at street level, the hall behind the glass, depth of the carving. Only its western half was ever built |
| The white marble bank, 580 Granville Street | 1958, architects McCarter & Nairne | `marble-bank.js` | storeys, windows on both streets, roof edge, canopy, two of the columns | the other columns, the shops, the lane side, how high the mosaic hangs |
| The old post office, West Hastings and Granville Street, part of Sinclair Centre | 1905 to 1910, architect David Ewart | `old-post-office.js` | outline, ledges, roofs, tower, dome, lantern, every bay, column and dormer on Hastings Street | the back, the carving, what stands behind the windows. Its evening lights follow a photo of 2007 |
| The offices at Hastings and Howe Street, part of Sinclair Centre | 1908 to 1911, architect Thomas Hooper | `howe-offices.js` | outline, cornice, parapets, windows, hoods, arches, the round corner | the carving of the portal, the doors, the back. The green awnings are those of 2007 |
| The federal building, Granville and West Cordova Street, part of Sinclair Centre | 1937 to 1939, architects McCarter & Nairne and T. W. Fuller | `federal-building.js` | outline, cornice, roof, every window on both streets, arches, discs, carved panels | the court side, the lower openings on Granville Street, the word on its sign |
| The customs warehouse, West Cordova and Howe Street, part of Sinclair Centre | 1911 to 1913, architect David Ewart | `customs-warehouse.js` | outline, cornice, roof, bays, windows, hoods, capitals, awnings | the court side, the door behind its canopy, the size of the round dormers |
| The glass court between the four | 1986, architects Henriquez and Toby Russell Buckwell | `sinclair-court.js` | roofs and dome | its three glass fronts, what is seen behind them |
| The Orpheum, 884 Granville Street | 1927, architect B. Marcus Priteca, side entrance of the 1970s and 1980s | `orpheum-theatre.js` | outline, roofs, chimney, canopies, everything on the Granville front, the upright sign and its frame, the folds of the glass wall, the brick corner at Smithe and Seymour Street | the far half of the hall on Seymour Street, the side towards its neighbours, the rooms behind the doors, how bright each lamp is |
| The Vogue, 918 Granville Street | 1941, architects Kaplan and Sprachman | `vogue-theatre.js` | outline, roof, stage house, canopy, sign tower, ribs, ornaments, letters, board | the hall inside the doors, the shop, the sides and the back |
| St. Paul's Hospital, 1081 Burrard Street, its front | 1912 and 1913, architect Robert F. Tegen, north wing 1931 and south wing 1940, architects Gardiner and Mercer | `st-pauls-hospital.js` with `hospital-wings.js`, `hospital-centre.js`, `hospital-yard.js`, `hospital-brick.js` | outline, roofs, towers, canopy, every window on Burrard Street and on Comox Street as far as the stair hall, belts, bands, arches, balconies, crosses, the saint | the outer side of the south wing (the mirror image of Comox Street), the link behind the trees, all that faces the back court, the shrubs, the arrangement of the stars |
| Beatty Street Drill Hall, 620 Beatty Street, with its tanks and guns | 1899 to 1901, architect Thomas William Fuller | `beatty-drill-hall.js` with `drill-hall-front.js`, `drill-hall-ends.js`, `drill-hall-yard.js`, `drill-hall-tanks.js`, `drill-hall-parts.js` | outline, towers, chimneys, roofs and gables, every window, belt and door on Beatty Street, Dunsmuir Street and towards the park, the fire escape, both tanks, one gun | the whole back wall, the sides of the gatehouse over the roof, the second gun, the wall side of the tanks, what is lit at night |

The two theatres carry names of our own on their signs, and the boards announce events of our own. The kneeling Diana on the Vogue is a work of art, see [CREDITS.md](../CREDITS.md): `PLAIN` in its file takes it away.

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
| [4528297385](https://www.flickr.com/photo.gne?id=4528297385) | Venture Vancouver | 2010 | CC BY-ND 2.0 | the old post office from Hastings Street: every bay, column, ledge and dormer |
| [7373414578](https://www.flickr.com/photo.gne?id=7373414578), [7373417298](https://www.flickr.com/photo.gne?id=7373417298) | Can Pac Swire | 2012 | CC BY-NC 2.0 | its tower, dials, corner hoods |
| [286486161](https://www.flickr.com/photo.gne?id=286486161) | Kumi Kush | 2006 | CC BY-NC 2.0 | the tower and the corner |
| [2311033759](https://www.flickr.com/photo.gne?id=2311033759) | Hisakazu Watanabe | 2008 | CC BY-SA 2.0 | the corner and Granville Street |
| [115180383](https://www.flickr.com/photo.gne?id=115180383) | Imran Ali | 2006 | CC BY-NC-ND 2.0 | the tower |
| [20241760432](https://www.flickr.com/photo.gne?id=20241760432) | Miguel Garcia | 2015 | CC BY-NC-ND 2.0 | the roofs from above |

Sinclair Centre, from Wikimedia Commons. The names of the four photos of 2007 are mixed up there, so go by what they show.

| Photo | By | Year | Licence | What it showed |
|---|---|---|---|---|
| [WinchBuilding.jpg](https://commons.wikimedia.org/wiki/File:WinchBuilding.jpg) | Bobanny | 2007 | public domain | the offices at Howe Street, at dusk |
| [CustomsExaminingWarehouse.jpg](https://commons.wikimedia.org/wiki/File:CustomsExaminingWarehouse.jpg) | Bobanny | 2007 | public domain | the federal building, with a steel gallery that is gone since |
| [OldPostOffice.jpg](https://commons.wikimedia.org/wiki/File:OldPostOffice.jpg) | Bobanny | 2007 | public domain | the customs warehouse |
| [FederalBuilding.jpg](https://commons.wikimedia.org/wiki/File:FederalBuilding.jpg) | Bobanny | 2007 | public domain | the old post office on Granville Street with its evening lights |
| [Sinclair Centre in Vancouver.jpg](https://commons.wikimedia.org/wiki/File:Sinclair_Centre_in_Vancouver.jpg) | Tmv | 2023 | CC BY-SA 4.0 | the corner today: no awnings, rough blocks, scrolls over the arches |
| [Sinclair Centre (47313104112).jpg](https://commons.wikimedia.org/wiki/File:Sinclair_Centre_(47313104112).jpg) | GoToVan | 2019 | CC BY 2.0 | the corner in winter |

The two theatres, from Wikimedia Commons, and one from Flickr.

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
| [Vogue Theatre National Historic Site of Canada.jpg](https://commons.wikimedia.org/wiki/File:Vogue_Theatre_National_Historic_Site_of_Canada.jpg) | Socratic | 2012 | CC BY-SA 3.0 | the entrance |
| [8183865794](https://www.flickr.com/photo.gne?id=8183865794) | Can Pac Swire | 2012 | Creative Commons, kind not checked | the Vogue's front |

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

The neon signs of Granville Street between Robson and Nelson (`granville-neon.js`), from Flickr, where each page names its photographer, and from Wikimedia Commons. Looked at only, kinds of licence not checked.

| Photo | What it showed |
|---|---|
| [53471695477](https://www.flickr.com/photo.gne?id=53471695477) | the tall red handwriting at 919, January 2024 |
| [53541702744](https://www.flickr.com/photo.gne?id=53541702744) | the arcade sign at 906 and its supports |
| [54932577743](https://www.flickr.com/photo.gne?id=54932577743) | the row of boxes at 855 |
| [54945197381](https://www.flickr.com/photo.gne?id=54945197381) | the five boxes at 881 at night |
| [54784871072](https://www.flickr.com/photo.gne?id=54784871072) | the hotel signs at 1006 and 1018, the lamps on the roof, the red light on the wall |
| [54429432614](https://www.flickr.com/photo.gne?id=54429432614) | the round pizza sign at Nelson Street |
| [7742979516](https://www.flickr.com/photo.gne?id=7742979516) | the bowling arrow at 838, 2012 |
| [2026 FIFA World Cup on Granville Street at night.jpg](https://commons.wikimedia.org/wiki/File:2026_FIFA_World_Cup_on_Granville_Street_at_night.jpg) | the street in 2026: which signs are lit, the red line at 929 |

Burrard Bridge (`burrard-bridge.js`, `burrard-steel.js`, `burrard-railing.js`). Place, planes and heights of its steel come from the 2016 federal laser scan, dates and the restoration of 2017 from [Heritage Vancouver](https://heritagevancouver.org/pdf_media/HVS-Burrard-Bridge-heritage-restoration-2017-10-19.pdf). Looked at only.

| Photo | What it showed |
|---|---|
| [Burrard Bridge 04.jpg](https://commons.wikimedia.org/wiki/File:Burrard_Bridge_04.JPG) | the main span with both piers, 2016 |
| [Burrard Street Bridge in Night.JPG](https://commons.wikimedia.org/wiki/File:Burrard_Street_Bridge_in_Night.JPG) | amber light on the piers and the towers |
| [37006860102](https://www.flickr.com/photo.gne?id=37006860102) | the trusses below the road, the smaller piers, the fence, the opening in the great pier |
| [36781193850](https://www.flickr.com/photo.gne?id=36781193850) | the truss and the balustrade from the water |
| [4238359507](https://www.flickr.com/photo.gne?id=4238359507) | everything below the road: which beams are laced, crosses, deep beams across |
| [37942322941](https://www.flickr.com/photo.gne?id=37942322941) | the laced posts and the round lamps at night |

`src/world/lattice.js` makes beams of plates, crossed flat bars and rivets for any old steel bridge. `later()` shows them as closed boxes from afar.
