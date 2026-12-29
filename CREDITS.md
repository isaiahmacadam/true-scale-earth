# Credits

**True Scale Earth was created by Isaiah Macadam** in 2026. This credit has to stay in every copy and every changed version, see [LICENSE-EXCEPTION.md](LICENSE-EXCEPTION.md).

This project stands on open data and open code. Please keep these credits when you reuse it. The game shows the data credits under "About and sources".

## City data: Vancouver

- **Streets, buildings, shorelines, street furniture:** © OpenStreetMap contributors, available under the [Open Database License](https://www.openstreetmap.org/copyright), through the Overture Maps Foundation, release 2026-12-16.0.
- **Some building outlines:** Microsoft Building Footprints (Open Database License) and City of Vancouver, through Overture Maps. See [Overture's sources](https://docs.overturemaps.org/attribution/).
- **Heights of ground, roofs and trees:** CanElevation LiDAR Point Clouds, Natural Resources Canada, surveyed 2016. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
- **Shape and heights of the tower at 320 Granville Street:** LidarBC, Province of British Columbia, surveyed 26 August 2025. Contains information licensed under the [Open Government Licence – British Columbia](https://www2.gov.bc.ca/gov/content/data/policy-standards/data-policies/open-data/open-government-licence-bc).
- **Small roof surveys and Olympic Village cycleway.** [LidarBC point clouds at Olympic Village](https://nrs.objectstore.gov.bc.ca/gdwuts/092/092g/2025/pointcloud/bc_092g025_3_2_4_xyes_8_utm10_20250826_20250826.laz), Province of British Columbia, surveyed 26 August 2025. [Individual survey tiles](cities/vancouver/heights.json) are listed with the buildings. Contains information licensed under the [Open Government Licence – British Columbia](https://www2.gov.bc.ca/gov/content/data/policy-standards/data-policies/open-data/open-government-licence-bc).
- **The walk, the wall and the bank at Brockton Point, and a bank at English Bay:** [Vancouver Area Bare Earth LiDAR 2022](https://open-data-portal-metrovancouver.hub.arcgis.com/datasets/d510200c39294832aa7dffab716adfa2), Metro Vancouver, surveyed from 4 April to 27 September 2022. Contains information licensed under the [Open Government Licence – Metro Vancouver](https://open-data-portal-metrovancouver.hub.arcgis.com/pages/Open%20Government%20Licence).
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


Microsoft Rocketbox Avatar Library, adapted meshes, movements and colour maps
https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9

MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


## Vancouver pedestrians

- van-001.webp and pacer from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_03), MIT.
- van-002.webp and pacer from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_03), MIT.
- van-003.webp and pacer from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_03), MIT.
- van-004.webp and pacer from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_03), MIT.
- van-005.webp and kiln from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_02), MIT.
- van-006.webp and kiln from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_02), MIT.
- van-007.webp and kiln from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_02), MIT.
- van-008.webp and kiln from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_02), MIT.
- van-009.webp and kiln from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_02), MIT.
- van-010.webp and Sports_Female_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_02), MIT.
- van-011.webp and Sports_Female_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_02), MIT.
- van-012.webp and Sports_Female_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_02), MIT.
- van-013.webp and Sports_Female_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_02), MIT.
- van-014.webp and Sports_Male_04 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_04), MIT.
- van-015.webp and Sports_Male_04 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_04), MIT.
- van-016.webp and Female_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_12), MIT.
- van-017.webp and Female_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_12), MIT.
- van-018.webp and Female_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_12), MIT.
- van-019.webp and Female_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_12), MIT.
- van-020.webp and Male_Adult_10 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_10), MIT.
- van-021.webp and Male_Adult_10 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_10), MIT.
- van-022.webp and Male_Adult_10 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_10), MIT.
- van-023.webp and Male_Adult_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_01), MIT.
- van-024.webp and Male_Adult_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_01), MIT.
- van-025.webp and cedar from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_07), MIT.
- van-026.webp and cedar from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_07), MIT.
- van-027.webp and west from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_18), MIT.
- van-028.webp and west from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_18), MIT.
- van-029.webp and alder from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_14), MIT.
- van-030.webp and alder from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_14), MIT.
- van-031.webp and Female_Adult_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_01), MIT.
- van-032.webp and Female_Adult_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_01), MIT.
- van-033.webp and Female_Adult_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_01), MIT.
- van-034.webp and Female_Adult_03 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_03), MIT.
- van-035.webp and Female_Adult_03 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_03), MIT.
- van-036.webp and Female_Adult_03 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_03), MIT.
- van-037.webp and Female_Adult_05 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_05), MIT.
- van-038.webp and Female_Adult_05 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_05), MIT.
- van-039.webp and Female_Adult_06 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_06), MIT.
- van-040.webp and Female_Adult_08 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_08), MIT.
- van-041.webp and Female_Adult_08 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_08), MIT.
- van-042.webp and Female_Adult_08 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_08), MIT.
- van-043.webp and Female_Adult_10 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_10), MIT.
- van-044.webp and Female_Adult_13 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_13), MIT.
- van-045.webp and Female_Adult_13 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_13), MIT.
- van-046.webp and Female_Adult_17 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_17), MIT.
- van-047.webp and Female_Adult_17 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_17), MIT.
- van-048.webp and Female_Adult_17 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_17), MIT.
- van-049.webp and Male_Adult_17 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_17), MIT.
- van-050.webp and Male_Adult_17 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_17), MIT.
- van-051.webp and Male_Adult_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_02), MIT.
- van-052.webp and Male_Adult_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_02), MIT.
- van-053.webp and Male_Adult_06 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_06), MIT.
- van-054.webp and Male_Adult_06 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_06), MIT.
- van-055.webp and Male_Adult_11 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_11), MIT.
- van-056.webp and Male_Adult_11 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_11), MIT.
- van-057.webp and Male_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_12), MIT.
- van-058.webp and Male_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_12), MIT.
- van-059.webp and Male_Adult_13 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_13), MIT.
- van-060.webp and Male_Adult_13 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_13), MIT.
- van-061.webp and Male_Adult_15 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_15), MIT.
- van-062.webp and Male_Adult_15 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_15), MIT.
- van-063.webp and Male_Adult_16 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_16), MIT.
- van-064.webp and Male_Adult_16 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_16), MIT.
- van-065.webp and Male_Adult_16 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_16), MIT.
- van-066.webp and Male_Adult_19 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_19), MIT.
- van-067.webp and Male_Adult_19 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_19), MIT.
- van-068.webp and Male_Adult_20 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_20), MIT.
- van-069.webp and Male_Adult_20 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_20), MIT.
- van-070.webp and Female_Adult_09 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_09), MIT.
- van-071.webp and Female_Adult_09 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_09), MIT.
- van-072.webp and Female_Adult_09 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_09), MIT.
- van-073.webp and Female_Adult_09 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_09), MIT.
- van-074.webp and Female_Adult_15 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_15), MIT.
- van-075.webp and Female_Adult_15 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_15), MIT.
- van-076.webp and Female_Adult_15 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_15), MIT.
- van-077.webp and Female_Adult_15 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_15), MIT.
- van-078.webp and Male_Adult_05 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_05), MIT.
- van-079.webp and Male_Adult_05 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_05), MIT.
- van-080.webp and Male_Adult_05 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_05), MIT.
- van-081.webp and Male_Adult_05 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_05), MIT.
- van-082.webp and cedar from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_07), MIT.
- van-083.webp and cedar from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_07), MIT.
- van-084.webp and west from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_18), MIT.
- van-085.webp and west from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_18), MIT.
- van-086.webp and Male_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_12), MIT.
- van-087.webp and Male_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_12), MIT.
- van-088.webp and alder from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_14), MIT.
- van-089.webp and alder from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_14), MIT.
- van-090.webp and Business_Female_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Female_01), MIT.
- van-091.webp and Business_Female_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Female_02), MIT.
- van-092.webp and Business_Female_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Female_02), MIT.
- van-093.webp and Business_Female_03 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Female_03), MIT.
- van-094.webp and Business_Female_03 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Female_03), MIT.
- van-095.webp and harbour from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Female_04), MIT.
- van-096.webp and harbour from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Female_04), MIT.
- van-097.webp and Business_Male_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Male_01), MIT.
- van-098.webp and Business_Male_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Male_02), MIT.
- van-099.webp and Business_Male_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Male_02), MIT.
- van-100.webp and coal from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Male_03), MIT.
- van-101.webp and coal from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Male_03), MIT.
- van-102.webp and Business_Male_04 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Male_04), MIT.
- van-103.webp and Business_Male_05 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Male_05), MIT.
- van-104.webp and Business_Male_06 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Male_06), MIT.
- van-105.webp and ferry from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_07), MIT.
- van-106.webp and ferry from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_07), MIT.
- van-107.webp and Business_Female_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Female_01), MIT.
- van-108.webp and Chef_Female_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Chef_Female_01), MIT.
- van-109.webp and Construction_Female_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Construction_Female_01), MIT.
- van-110.webp and Construction_Male_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Construction_Male_01), MIT.
- van-111.webp and Delivery_Male_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Delivery_Male_01), MIT.
- van-112.webp and Gardener_Male_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Gardener_Male_01), MIT.
- van-113.webp and Medical_Female_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Medical_Female_01), MIT.
- van-114.webp and Medical_Male_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Medical_Male_01), MIT.
- van-115.webp and Security_Female_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Security_Female_01), MIT.
- van-116.webp and Male_Adult_03 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_03), MIT.
- van-117.webp and Male_Adult_09 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_09), MIT.
- van-118.webp and Female_Adult_11 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_11), MIT.
- van-119.webp and Female_Adult_04 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_04), MIT.
- van-120.webp and Male_Adult_04 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_04), MIT.
- van-121.webp and Female_Child_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Female_Child_01), MIT.
- van-122.webp and Female_Child_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Female_Child_01), MIT.
- van-123.webp and Female_Child_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Female_Child_01), MIT.
- van-124.webp and Female_Child_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Female_Child_01), MIT.
- van-125.webp and Female_Child_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Female_Child_02), MIT.
- van-126.webp and Female_Child_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Female_Child_02), MIT.
- van-127.webp and Female_Child_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Female_Child_02), MIT.
- van-128.webp and Male_Child_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Male_Child_01), MIT.
- van-129.webp and Male_Child_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Male_Child_01), MIT.
- van-130.webp and Male_Child_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Male_Child_01), MIT.
- van-131.webp and Male_Child_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Male_Child_01), MIT.
- van-132.webp and Male_Child_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Male_Child_02), MIT.
- van-133.webp and Male_Child_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Male_Child_02), MIT.
- van-134.webp and Male_Child_02 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Male_Child_02), MIT.
- van-135.webp and Sports_Female_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_01), MIT.
- van-136.webp and Sports_Female_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_01), MIT.
- van-137.webp and Sports_Female_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_01), MIT.
- van-138.webp and Sports_Female_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_01), MIT.
- van-139.webp and Sports_Male_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_01), MIT.
- van-140.webp and Sports_Male_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_01), MIT.
- van-141.webp and Sports_Male_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_01), MIT.
- van-142.webp and Sports_Male_01 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_01), MIT.
- van-143.webp and swim-rose from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_03), MIT.
- van-144.webp and swim-rose from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_03), MIT.
- van-145.webp and swim-ivy from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_08), MIT.
- van-146.webp and swim-ivy from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_08), MIT.
- van-147.webp and swim-iris from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Female_01), MIT.
- van-148.webp and swim-iris from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Female_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Business_Female_01), MIT.
- van-149.webp and swim-ash from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_05), MIT.
- van-150.webp and swim-ash from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_05), MIT.
- van-151.webp and swim-oak from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_10), MIT.
- van-152.webp and swim-oak from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_10), MIT.
- van-153.webp and swim-elm from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_12), MIT.
- van-154.webp and swim-elm from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Sports_Male_01), head from [the same library](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_12), MIT.
- van-155.webp and Male_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_12), MIT.
- van-156.webp and Male_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_12), MIT.
- van-157.webp and Female_Adult_17 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_17), MIT.
- van-158.webp and Female_Adult_17 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_17), MIT.
- van-159.webp and Male_Adult_05 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_05), MIT.
- van-160.webp and Male_Adult_05 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_05), MIT.
- van-161.webp and Female_Adult_09 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_09), MIT.
- van-162.webp and Female_Adult_09 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_09), MIT.
- van-163.webp and Police_Male_06 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Police_Male_06), MIT.
- van-164.webp and Police_Male_07 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Professions/Police_Male_07), MIT.
- van-165.webp and Male_Adult_13 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_13), MIT.
- van-166.webp and Male_Adult_13 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_13), MIT.
- van-167.webp and Male_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_12), MIT.
- van-168.webp and Male_Adult_12 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_12), MIT.
- van-169.webp and Male_Adult_09 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_09), MIT.
- van-170.webp and Male_Adult_04 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_04), MIT.
- van-171.webp and Male_Adult_20 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Male_Adult_20), MIT.
- van-172.webp and Female_Adult_15 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_15), MIT.
- van-173.webp and Female_Adult_15 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_15), MIT.
- van-174.webp and Female_Adult_09 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_09), MIT.
- van-175.webp and Female_Adult_09 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_09), MIT.
- van-176.webp and Female_Adult_17 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_17), MIT.
- van-177.webp and Female_Adult_13 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_13), MIT.
- van-178.webp and Female_Adult_11 from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_11), MIT.
- van-179.webp and cedar from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults/Female_Adult_07), MIT.
- Bay (van-180.webp and van-181.webp) from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars), MIT. Female_Adult_12 jacket and hands, Female_Adult_01 jeans and shoes, Sports_Female_02 head, f_walk_neutral_03 and f_idle_look_around_01 movements. Adapted with new hair, pack, colours and shaping in bay.mjs.
