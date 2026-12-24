# Historic churches and other old buildings

Old churches need their true shape: a mapped outline with one height turns a spire into a tower block. `src/world/gothic.js` holds the parts that Gothic buildings share, so that each church is a short file with measurements in it.

## How a church is made

1. **Measure.** Ridges, eaves, flat roofs, towers and the tips of the spires come from the laser scan, the outline from OpenStreetMap. Where the two disagree, the scan decides.
2. **Count.** Doors, windows, buttresses and steps are counted on openly licensed photos, taken from several sides. Put the game's camera where the photographer stood and compare the two pictures side by side, by day and at night.
3. **Say what is a guess.** The head of each file names what was measured, what was seen on photos and what is estimated. The patterns in coloured glass are always our own, never a copy of the artist's.
4. **Three steps of detail.** Each file gives `base(s)`, which is solid walls, ground to walk on and lamps, and `part`, which has `far`, `near` and `fine`. `churches.js` joins the far shapes of all churches into one object, so the whole group costs one draw call from afar. Add a new church to its list and its building ids to `landmarks.json` with `"model": "churches"`. A church far from the others gets its own model, as `st-pauls-anglican.js` does, so that it is loaded only by those who come near.

| Part in `gothic.js` | What it draws |
|---|---|
| `plan` | a church's own directions, so that walls can be written in straight numbers |
| `ogive`, `flat`, `segment` | a pointed or a straight opening, or one with a low arch |
| `wall` | a wall with a sloping top or foot and any number of openings in it |
| `light` | a window: splayed sides, bars of stone, tracery, glass, sill and hood |
| `mould`, `orders`, `HOOD` | the steps and rolls round a doorway or window |
| `buttress`, `corbels`, `gablets` | supports against the wall, small blocks under the eave, small gables on a tower |
| `FINISH.shakes`, `FINISH.clinker` in `site.js` | small wooden shingles in rows of 11.5 cm for walls and roofs, dark hard-burnt brick with pale joints |
| `octagon`, `taper`, `cross`, `foil`, `rib`, `rod` | spires, crosses, round leaves in tracery, thin bars |

## The churches

| Church | Built | File | Measured | Estimated |
|---|---|---|---|---|
| Holy Rosary Cathedral, Dunsmuir and Richards Street | 1899 to 1900 | `holy-rosary.js` | roofs, both spires (93.7 and 68.9 m above sea level), terrace | the side towards Homer Street, the colours of the glass |
| Christ Church Cathedral, Burrard and West Georgia Street | 1889 to 1895, bell spire 2016 | `christ-church.js` | roofs, bell spire (52.6 m above sea level), terrace | the gable to Georgia Street behind its trees, the sides away from the streets, the glass of the spire |
| St. Andrew's-Wesley Church, Burrard and Nelson Street | 1931 to 1933 | `st-andrews-wesley.js` | roofs, tower (69.0 m above sea level) and its corner turrets | the sides away from the streets, the glass |
| St. Paul's Anglican Church with its hall, Jervis and Pendrell Street | 1905, the hall extended in 1929 | `st-pauls-anglican.js` with `jervis-church.js`, `jervis-hall.js` and `jervis-yard.js` | roofs, dormers, chimneys, cedars; every window towards Jervis Street, the porch and the front of the hall from photos whose camera was worked out | the sides away from the streets, most windows on Pendrell Street, the glass, every single shrub, the ramp's length |
| Coastal Church, 1160 West Georgia Street, with its second front on Alberni Street | 1918 to 1919 | `coastal-church.js` with `parts/coastal-fronts.js`, `parts/coastal-body.js` and `parts/coastal-parts.js` | roofs, skylight, steps, garden walls; every window, door, stone and letter of both street fronts from one photo of each street whose camera was worked out | the wall towards the hotel tower, where each pier of the side walls stands, the low roof beside the Alberni front, the glass, every single plant; the banners are our own design |

Dates, architects and materials: [Canadian Register of Historic Places](https://www.historicplaces.ca/) and the City of Vancouver's list of heritage sites. Heights: the federal laser scan of 2016. Outlines: OpenStreetMap.

## Photos that were compared

All from [Wikimedia Commons](https://commons.wikimedia.org/). To open one, search there for its name. None of them is in the project.

**Holy Rosary Cathedral**

| File on Commons | By | Taken | Licence | What it showed |
|---|---|---|---|---|
| Holy Rosary Cathedral Vancouver (29785801877).jpg | dronepicr | 2018 | CC BY 2.0 | the whole front, both towers |
| Holy Rosary Cathedral, Vancouver 2023c.jpg | Greenknight dv | 2023 | CC BY-SA 4.0 | which parts are lit after dark |
| Holy Rosery Cathedral 4.JPG | Iota 9 | 2009 | CC BY-SA 3.0 | front, mouldings |
| Holy Rosary Cathedral, Vancouver 2023a.jpg | Greenknight dv | 2023 | CC BY-SA 4.0 | corner of Dunsmuir and Richards |
| Holy Rosery Cathedral main entrances.JPG | Iota 9 | 2009 | CC BY-SA 3.0 | doors, rose window |
| Holy Rosary Cathedral - panoramio.jpg | Bohao Zhao | unknown | CC BY 3.0 | the Richards Street side |
| Holy Rosery Cathedral 1.JPG | Iota 9 | 2009 | CC BY-SA 3.0 | the tall tower |
| 2011-07-17 Vancouver 04.JPG | Gareth Wyn Jones | 2011 | CC BY-SA 4.0 | roofs from above |

**Christ Church Cathedral**

| File on Commons | By | Taken | Licence | What it showed |
|---|---|---|---|---|
| ChristChurchCathedral Vancouver BC CA 2011-05-12.JPG | Misterpartel | 2011 | CC0 | the Burrard Street side |
| Christ Church in Vancouver.JPG | Deinocheirus | 2009 | CC BY-SA 3.0 | the same from across the street |
| Christ Church Cathedral in Vancouver, British Columbia, Canada 3.jpg | Xue Dong | 2017 | CC BY-SA 4.0 | entrance, grey metal roof |
| Vancouver - Christ Church Cathedral 01.jpg | Joe Mabel | 2010 | CC BY-SA 3.0 | from Georgia and Burrard Street |
| Cathédrale Christ Church (2).jpg | Guerinf | 2024 | CC0 | the bell spire |
| Vancouver - Christ Church Cathedral 02.jpg | Joe Mabel | 2010 | CC BY-SA 3.0 | the steps |

**St. Andrew's-Wesley Church**

| File on Commons | By | Taken | Licence | What it showed |
|---|---|---|---|---|
| Vancouver (BC, Canada), St Andrew's Wesley United Church -- 2022 -- 1932.jpg and 1936.jpg | Dietmar Rabich | 2022 | CC BY-SA 4.0 | corner of Burrard and Nelson Street, the door in the tower |
| St Andrews Wesley Church, Vancouver 01.jpg | Torecles | 2008 | CC BY-SA 3.0 | the Nelson Street side |
| St. Andrews Wesley Church (Vancouver).jpg | Schlauwieeinfuchs | 2008 | public domain | the front |
| Vancouver - St. Andrews-Wesley Church 02.jpg and 04.jpg | Joe Mabel | 2010 | CC BY-SA 3.0 | the tower, the steps |
| St. Andrew's-Wesley United Church (33016498294).jpg | Jeff Hitchcock | 2016 | CC BY 2.0 | the main door |

**St. Paul's Anglican Church**

| Photo on Commons | By | Taken | Licence | What it showed |
|---|---|---|---|---|
| the church from the corner of Jervis and Pendrell Street | Iota 9 | 2010 | CC BY-SA 3.0 | porch, steps, notice box, garden, the gable to Jervis Street |
| St Paul's Anglican Church Vancouver BC, 2015.jpg | Leslie Buck | 2015 | CC BY-SA 4.0 | the whole front to Jervis Street, the hall behind its trees |

A few photos that are not openly licensed were only looked at, to count windows and check proportions. Years: [the history on the parish's own site](https://stpaulsanglican.bc.ca/history/) and [heritagesitefinder.ca](https://www.heritagesitefinder.ca/location/1130-jervis-st-vancouver-bc). The rhododendrons bloom in May and the hydrangeas in summer, by the date in the game.

**Coastal Church**

| Photo on Commons | By | Taken | Licence | What it showed |
|---|---|---|---|---|
| Coastal Church, Downtown Vancouver.jpg | Yuet Man Lee | 2025 | CC BY-SA 4.0 | the whole front to West Georgia Street, the cross; its camera was worked out |
| Coastal JJGTCA.jpg | JJGTCA | 2020 | CC BY-SA 4.0 | the doors, the steps, the flower tubs |
| Costal Church.jpg | Questing.666 | 2018 | CC BY-SA 4.0 | the front from the corner, the side of the entrance |

Photos that are not openly licensed were only looked at: the front on Alberni Street, the pink plaster of the north wall, the roof from above, and the strings of small bulbs on the edges, which show in photos of 2010 and 2011. Built from 1918 to 1919 for the First Church of Christ, Scientist, by the architects Matheson and De Guerre, with brick from Clayburn and stone from Haddington Island: [Canadian Register of Historic Places](https://www.historicplaces.ca/en/rep-reg/place-lieu.aspx?id=11022).
