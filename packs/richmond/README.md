# Richmond, British Columbia

Stage 0 [city data check](../../docs/BUILD_A_CITY.md#start-a-new-city), 2026-12-29.
Start at Richmond Centre and Richmond–Brighouse Station. The first question for a walk through the area is whether a person leaving the station can follow a continuous public path across No. 3 Road to the shopping centre.

Stage 2 has [eight modelled places](STAGE-2.md#progress) awaiting an independent recognition check.

The [city configuration](../../cities/richmond/city.json), [six point clouds](../../cities/richmond/lidar_tiles.txt) and [source credits](../../cities/richmond/sources.json) cover the first square. Run `python pipeline/check_place.py richmond` from the project root to check the configuration. The map of stage 1, the first streets, is in `public/data/richmond/`. It was built on 2026-12-30 from the 2016 scan and Overture 2026-12-16.0, with the heights of 92 newer buildings in [heights.json](../../cities/richmond/heights.json).

## Position

Proposed square in NAD83(CSRS) / UTM zone 10N ([EPSG:3157](https://epsg.io/3157), metres), the same grid as [Vancouver](../../cities/vancouver/city.json). The origin is a design choice. The [regional marker](../regions/lower-mainland.json) is approximate.

| Field | Value |
| --- | --- |
| Origin, east and north | 489900, 5445900 |
| Extent, west to east | 488900 to 490900 |
| Extent, south to north | 5444900 to 5446900 |
| Bounding box in degrees, rounded outwards (west, south, east, north) | -123.152308, 49.156824, -123.124822, 49.174849 |
| Centre, latitude and longitude | 49.165837, -123.138562 |

This gives five 400 m cells per side. Transforming the origin and two 1 km offsets with pyproj gives 1000.40 m on the ground in each direction and grid north within 0.11° of true north. The square ends 8,900 m south of the Vancouver extent. As a cross-check, [TransLink stop 99904 in a GTFS snapshot](https://github.com/olivier-deschenes/browser-transit-overlay/blob/113ad74ad5e7fa322d277ba4a10548725268bf23/data/translink_gtfs/stops.txt) falls 160 m east and 234 m north of the origin. That checks the choice of area only. Survey the actual station doors separately.

## Heights

Two surveys cover all of the square. Every file below was downloaded and read on 2026-12-29, cut to the square. Both come as six [BCGS sheets](https://github.com/wattyven/VanShade/blob/e796ca4f165b4fc1eb142741ae2deaa307cb5cbd/src/elevation/bcgs.ts):

| Latitude | West to east, with divisions at 123.150° W and 123.125° W |
| --- | --- |
| 49.1625° to 49.1750° N | `092g015_3_1_4`, `092g015_3_2_3`, `092g015_3_2_4` |
| 49.1500° to 49.1625° N | `092g015_3_1_2`, `092g015_3_2_1`, `092g015_3_2_2` |

| | CanElevation, federal | LidarBC, provincial |
| --- | --- | --- |
| Kind | Points | 1 m grids of ground (`dem`) and surface (`dsm`) |
| Flown | 2016-09-12, by the federal [height model record](https://datacube.services.geo.ca/stac/api/collections/hrdem-lidar/items/BC-Lower_Mainland_2016-1m). The points were all measured on one Monday, 19:11 to 19:51 UTC, which fits that date | 2024-02-17, by the file names only |
| Density | 9.1 first returns per m² on average, median 8 | One value per m² |
| Classes | Only 1 (unclassified) and 2 (ground). Buildings, water and noise are not marked | None |
| Heights measured from | CGVD2013, by the [product page](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947). The files themselves say "unknown" | CGVD2013 (EPSG:6647), written in every file |
| Empty | 1.4% of the square metres | Surface 0.03%, ground 13.2% |

- **CanElevation:** in the [Lower Mainland 2016 folder](https://canelevation-lidar-point-clouds.s3.ca-central-1.amazonaws.com/?list-type=2&prefix=pointclouds_nuagespoints/BC/Lower_Mainland_2016/bc_092g015_3_), take `bc_<sheet>_xyes_8_utm10_20170714.copc.laz`. The 2017 in the name is not the year of the flight.
- **LidarBC:** under `https://nrs.objectstore.gov.bc.ca/gdwuts/092/092g/2024/`, take `dem/bc_<sheet>_xli1m_utm10_20240217_20240217.tif` and `dsm/bc_<sheet>_xli1m_utm10_20240217_20240217_dsm.tif`.
- **The two agree on the ground.** Where both have it, the median difference is 0.08 m (2024 against the lowest 2016 ground point in each square metre), and 96% of the square metres are within 0.3 m.
- **Gaps in 2016:** two of the largest, 3,800 and 1,900 m², are Minoru Lakes, since water returns no points. One of 3,600 m² around east 489929, north 5445788 is not explained yet.
- **Gaps in the 2024 ground:** 92% of them lie inside building outlines. Fill them from the ground around the building before measuring its height.
- **Use both.** 2016 has the points that the pipeline reads. 2024 shows what was built since. See [Changes since the scan](#changes-since-the-scan).

The [downloader](../../pipeline/01_download.py) fetches the federal points only for elevation. Compare the 2024 grids separately before accepting roofs and ground. The 2016 point classes lack water returns labelled as water, so check the Minoru Lakes shoreline against mapped water.

## Licences

| Source | Licence | May it go in? |
| --- | --- | --- |
| CanElevation | [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada), by its product page | Yes, by the [country register](../world/countries.json) |
| LidarBC | Open Government Licence – British Columbia, by the [provincial catalogue](https://catalogue.data.gov.bc.ca/dataset/lidarbc-open-lidar-data-portal) | Yes: version 2.0 is on the [OSMF list](https://osmfoundation.org/wiki/OGL_Canada_and_local_variants) |
| [OpenStreetMap](https://www.openstreetmap.org/copyright), also through Overture | ODbL 1.0 | Yes. Overture also has 53 outlines from Microsoft here, so keep the source of each outline |
| City of Richmond maps | [Terms of use](https://www.richmond.ca/__shared/assets/disclaimer-terms35379.pdf): own internal and personal use, no commercial republishing without written consent, erase the data after use | **No.** No open licence was found, and Richmond is not on the OSMF list |

All read on 2026-12-29 against the [project licence rules](../../docs/DATA_SOURCES.md#licences). The source list credits the open datasets. It excludes municipal layers. No survey files are bundled here.

## Streets, water and building outlines

Overture release 2026-12-16.0 and live OpenStreetMap, both read for the box above on 2026-12-29. [The downloader](../../pipeline/01_download.py) gets the same Overture layers.

- **Buildings are drawn.** Overture has 1,813 outlines, 1,760 of them from OpenStreetMap. Live OpenStreetMap has one building more. 1,320 outlines have a height. Of the 1,247 that could be compared, 52 are more than 3 m off the 2024 roof, so take heights from the scan.
- **Station to mall: a continuous path is mapped.** From the station entrance it crosses No. 3 Road at traffic lights with tactile paving and reaches mall entrance 5 after about 75 m. The kerbs are mapped, but not whether they are lowered. The rail line and its platform are mapped as a bridge above the street.
- **The mall and its new towers are separate outlines.** They stand 20 m or more apart. The seven towers are along Minoru Boulevard and south of the mall.
- **Paths through buildings:** 26 paths cross an outline for more than 5 m and are not marked as covered or indoors. The longest are at east 489584, north 5446865 (165 m) and east 489644, north 5446173 (114 m). They may be real passages or roof paths, so look at each before routing.
- **Minoru Park:** the paths within 25 m of the lakes connect to each other and to the station. Construction is changing some of them, see below.
- **Minoru Boulevard:** a bike lane or a separate path is mapped north of Granville Avenue. South of it, the first 100 m have none mapped, and the next 550 m inside the square say nothing about bikes. Check these on site.

## Trees, lamps, bike lanes and building years

Nothing from the City can be used yet, see [Licences](#licences). An [independent GIS inventory](https://github.com/pipeworx-io/mcp-richmond-bc#datasets-city-of-richmond-arcgis-server-anonymous) names layers on the City's server, but gives no right to use them. To open this up, ask the City for written consent or an open licence.

Until then, OpenStreetMap has in the square:

| | Mapped | Missing |
| --- | --- | --- |
| Trees | 5,633 points | None names a species, so species would be a guess |
| Street lamps | 39 | Far too few for the whole square |
| Bike lanes | On the main streets | See Minoru Boulevard above |
| Building years | 5 | Nearly all |

## Seasons

As days of the year. All four dates are estimates.

| Season | Proposed day | Source |
| --- | --- | --- |
| Blossom | 90 (31 March) | The City's [cherry tree map](https://corportal1.richmond.ca/portal/apps/MapJournal/index.html?appid=d6dadc8be706456fa2c3751b3ded8922) says the third week of March to mid-April. This is about the middle |
| Summer | 213 (1 August) | July 17.96 °C and August 18.00 °C are the warmest months |
| Winter | 1 (1 January) | December 3.57 °C and January 4.13 °C are the coldest months |
| Autumn | 299 (26 October) | Regional estimate from [Vancouver’s configuration](../../cities/vancouver/city.json), checked 2026-12-29. Confirm peak colour with dated local observations at Minoru Park |

Temperatures are daily means for 1981 to 2010 at [Vancouver Int'l A](https://api.weather.gc.ca/collections/climate-normals/items?CLIMATE_IDENTIFIER=1108447&NORMAL_ID=1), the airport station on Sea Island in Richmond.

## Ten views to check with residents

Start with the station facing the shopping centre. These are proposed viewpoints, pending photos and access checks. The civic sites come from the [City directory](https://github.com/arshmalkana/slotscoutBC/blob/2a4bec05e01f2308cc289a780c234976d907965f/raw/2026-10/bylaws/city-of-richmond/pages/home.capture.json) captured 2026-10-19.

1. Richmond–Brighouse Station from across No. 3 Road
2. Richmond Centre entrance looking back towards the station
3. City Hall forecourt
4. Minoru Chapel from the park path
5. Minoru Park waterside path
6. Minoru Arenas entrance
7. Minoru Centre for Active Living pool frontage
8. Cultural Centre and Library entrance
9. Richmond Art Gallery approach
10. Richmond Museum entrance

## Changes since the scan

Found by comparing the 2016 and 2024 heights inside the outlines. What stands there today still needs a dated photo or permit.

- **68 outlines are more than 4 m higher in 2024 than in 2016.** Among them are Minoru Centre for Active Living, Brighouse Fire Hall No. 1 and the towers by the mall. The 2016 points alone would leave them out or too low.
- **Three towers by the mall were unfinished in the 2024 scan.** They stand along Minoru Boulevard between about north 5445890 and 5446010. OpenStreetMap gives each 15 storeys, but the scan shows typical heights of only 12, 14 and 21 m, so don't take their final heights from it. The 9-storey one south of them stood at 33 m, and the three furthest south at 43 to 45 m.
- **18 outlines have nothing standing on them in 2024.** They were built since, or are wrong. The largest are around east 490784, north 5445739 and east 490801, north 5445040.
- **Minoru Park is being rebuilt.** By the [City's notice of 6 October 2026](https://www.richmond.ca/city-hall/news/2026/minorupark06oct2026.htm), work south of Minoru Lakes began in October 2026 and should end in summer 2027. It widens the drainage channel, adds a pond, replaces the foot bridges and changes paths. Neither scan shows this, so leave that part until it is finished.

The provisional building height check uses 45 m, the upper end measured for the three southern towers in the 2024 surface grid. This is an estimate for flagging buildings to inspect. Check taller roofs against current evidence before publishing the map. Do not cap their modelled heights at 45 m.
