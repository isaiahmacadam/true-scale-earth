# Credits

**True Scale Earth was created by Isaiah Macadam** in 2026. This credit has to stay in every copy and every changed version, see [LICENSE-EXCEPTION.md](LICENSE-EXCEPTION.md).

This project stands on open data and open code. Please keep these credits when you reuse it. The game shows the data credits under "About and sources".

## City data: Vancouver

- **Streets, buildings, shorelines, street furniture:** © OpenStreetMap contributors, available under the [Open Database License](https://www.openstreetmap.org/copyright), through the Overture Maps Foundation, release 2026-12-16.0.
- **Some building outlines:** Microsoft Building Footprints (Open Database License) and City of Vancouver, through Overture Maps. See [Overture's sources](https://docs.overturemaps.org/attribution/).
- **Heights of ground, roofs and trees:** CanElevation LiDAR Point Clouds, Natural Resources Canada, surveyed 2016. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
- **Street trees, lamps and other city records:** City of Vancouver open data, downloaded 2026-12-23. Contains information licensed under the [Open Government Licence – Vancouver](https://opendata.vancouver.ca/pages/licence/).
- **Where streets are worn and dirty:** City of Vancouver, 3-1-1 service requests from January 2022 to December 2026, downloaded 2026-12-25, counted by block, under the same licence. What lies on a sidewalk, and how much of it: the City's [street litter audit of 2023](https://vancouver.ca/files/cov/street-litter-audit-survey-report-2023.pdf), read only.
- **Which buildings have shops:** City of Vancouver storefronts inventory, as above, and Overture Maps places ([CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/), with some places from Foursquare, Copyright 2024 Foursquare Labs, Inc., Apache License 2.0).
- **Heights across the harbour, West Vancouver to Deep Cove:** High Resolution Digital Elevation Model Mosaic, Natural Resources Canada. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
- **Forest, rock and water on the mountains:** © ESA WorldCover project, contains modified Copernicus Sentinel data (2021) processed by the ESA WorldCover consortium, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Simplified to a dot every 20 m.
- **Snow lines through the year:** read off Copernicus Sentinel-2 pictures. Contains modified Copernicus Sentinel data 2019 to 2025.
- **Mountains outside the detailed area:** Terrain Tiles by Mapzen. Canada terrain data contains information licensed under the Open Government Licence – Canada. United States 3DEP and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration.
- **Fronts of the old streets, Gastown to Chinatown and Hastings Street:** drawn by hand after looking at the [Vancouver Heritage Site Finder](https://www.heritagesitefinder.ca) of the Vancouver Heritage Foundation, at [Canada's Historic Places](https://www.historicplaces.ca), and at photographs on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Streets_in_Vancouver), among them by LeandroSerafim, Xicotencatl, Spudgun67, eekim, Hinto, Yuet Man Lee and Canadian2006. No photo and no text of theirs is in the game or in this repository. Each building in `cities/vancouver/models/` names its page or photo, see [docs/OLD-STREETS.md](docs/OLD-STREETS.md).

None of these organisations endorses this project.

## Public artworks

These works stand visibly in public and are shown as part of the city. They belong to their artists. Our models of them are **not** covered by the open licences of this project: ask the artist before you use them for anything else. If you are the artist and don't want your work shown, open an issue, and a plain shape takes its place.

- **Digital Orca**, Douglas Coupland, 2009
- **Olympic Cauldron** at Jack Poole Plaza, made for VANOC, 2010
- **The Drop**, Inges Idee, 2009
- **Fountain of the Pioneers**, George Tsutakawa, 1969
- **Angel of Victory** at Waterfront Station, Coeur de Lion MacCarthy, 1921
- **The Crab** at the museum in Vanier Park, George A. Norris, 1968
- **LightShed** in Coal Harbour, Liz Magor, 2004
- **Search** in Devonian Harbour Park, J. Seward Johnson Jr., 1975
- **Japanese Canadian War Memorial** in Stanley Park, James Anderson Benzie, 1920
- **Shakespeare Monument** in Stanley Park, J. F. Watson, 1935
- **Pauline Johnson Memorial** in Stanley Park, put up by the Women's Canadian Club, 1922; we don't know who carved it
- **A-maze-ing Laughter** at English Bay, Yue Minjun, 2009
- **Girl in a Wetsuit** in Stanley Park, Elek Imredy, 1972
- **Harry Jerome** in Stanley Park, Jack Harman, 1986
- **Engagement** at Sunset Beach, Dennis Oppenheim, 2005
- **217.5 Arc x 13** at Sunset Beach, Bernar Venet, 2005
- **Glass mosaic at 580 Granville Street**, B. C. Binning, 1958, inside the building and seen from the street through its glass
- **Waiting for Low Tide**, Don Vaughan, 1996
- **Street Light**, Bernie Miller and Alan Tregebov, 1997
- **Time Top**, Jerry Pethick, 2006
- **Figure of Diana** on the Vogue Theatre, Bud Graves, 1941, remade in the 1960s. The switch `PLAIN` in `vogue-theatre.js` takes it away
- **Brush with Illumination** off David Lam Park, Buster Simpson, 1998
- **A False Creek** on the piers of Cambie Bridge, Rhonda Weppler and Trevor Mahovsky, 2012
- **Welcome to the Land of Light**, letters on the railing at the foot of Drake Street, Henry Tsang, 1997, renewed in 2022 (two lines of the text only)
- **Red Horizontal**, benches at David Lam Park, Gisele Amantea, 2005 (without its photos)
- **Untitled fountain** (the lotus) near Davie Street, Al McWilliams, 2000
- **Coopers Mews**, Alan Storey, 2002

## Music

- **While you fly:** Erik Satie, Gymnopédie no. 1 (1888), played by Robin Alciatore, about 2008. Piece and recording are in the public domain, the recording was given by [Musopen](https://musopen.org). Taken 2026-12-23 from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg) (SHA-1 `96b2343c81047abd9723488d8540b5a2af688233`) and made smaller: `ffmpeg -i in.ogg -ac 1 -ar 24000 -map_metadata -1 -b:a 48k -f mp3 public/music/gymnopedie-1.bin`.
- **The gulls' voices**, all in the public domain, taken 2026-12-24, single calls cut out, freed of low noise, brought to one loudness, `-ac 1 -ar 24000 -b:a 56k`:
- `public/sounds/gull-call.bin`: herring gull, recorded by avphillips on Long Island, 1999, public domain, [Gull 1](https://commons.wikimedia.org/wiki/File:Gull_1.ogg) (SHA-1 `028e3f7d5efaf5e24dba4b52da0b406b5f40b755`).
- `public/sounds/gull-laugh.bin`: herring gull, recorded by avphillips in Maine, 1998, public domain, [Gull 2](https://commons.wikimedia.org/wiki/File:Gull_2.ogg) (SHA-1 `2998f441314257207567acb7a505e31d27c80983`).
- `public/sounds/gull-answer.bin`: Gull 1 again, and a western gull, U.S. National Park Service, 2008, public domain, [Western Gull, Golden Gate](https://commons.wikimedia.org/wiki/File:Western_Gull_Golden_Gate_National_Recreation_Area.ogg) (SHA-1 `5d07a420a0a4324b8813c966cc8f2414c0c70eb4`).
- **Everything else** is made in code, in `src/sound/`: our own tunes and very old folk tunes.

## Recorded sounds

- **Wheels of the bike and scooter on asphalt and smooth paths,** recorded on board a bike by Joseph Sardin, [BigSoundBank](https://bigsoundbank.com/licenses.html), CC0 1.0. Taken 2026-12-24, cut, evened out and made smaller to 9.6 s:
  - `public/sounds/bike-asphalt.bin`: [Bike on a road (MTB)](https://bigsoundbank.com/bike-on-a-road-mtb-s1282.html) by Joseph Sardin, CC0
- **All other sounds** are made in code, in `src/sound/`.
Older works whose copyright has run out, shown after the originals: the lions at the Lions Gate Bridge, the Harding memorial, the Joe Fortes and the King Edward VII fountain and the bust of David Oppenheimer by Charles Marega, Robert Burns by George Lawson, Lord Stanley by Sydney March, the Queen Victoria fountain by James Blomfield.

## Code and fonts

- [three.js](https://threejs.org), MIT licence, © three.js authors
- [Vite](https://vite.dev), MIT licence, used to build the game
- The way the picture is enlarged to fill a sharp screen follows [AMD FidelityFX Super Resolution 1](https://gpuopen.com/fidelityfx-superresolution/), MIT licence, © Advanced Micro Devices. The code in `src/world/finish.js` is our own
- [Figtree](https://github.com/erikdkennedy/figtree) and [Barlow Condensed](https://github.com/jpt/barlow), SIL Open Font License 1.1, packaged by Fontsource
- The body of the people in the streets starts from the base human of [MakeHuman](http://www.makehumancommunity.org) and MPFB2, given to the public domain ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)). `tools/people/` averages and reshapes it, so it shows nobody real
- The shape of the runner, a guest who is shown only with `?person=new`, starts from two models generated with Mint Modeler: [Female Athlete Character](https://mint.gg/free-3d-models/female-athlete-character) and [Southeast Asian Woman Head](https://mint.gg/free-3d-models/southeast-asian-woman-head), both given to the public domain ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)). Refitted, mirrored and simplified in `tools/people/runner.obj` and `pack-person.mjs`

The full licence texts of the code and fonts that ship with the game are in [public/licences.txt](public/licences.txt).

## Textures of the people

Each picture in `public/people/` has a record beside it that says who made it, how, and under which licence. Work that came from somebody else also stands here, with the name of the file, the author, the link and the licence.

- `runner.webp`, face and hair of the runner: made from six views of [Southeast Asian Woman Head](https://mint.gg/free-3d-models/southeast-asian-woman-head), generated with Mint Modeler, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

## People

Thank you to everyone who helped: name or GitHub name, and what you did.

- [Isaiah Macadam](https://github.com/isaiahmacadam): creator, direction and maintenance
