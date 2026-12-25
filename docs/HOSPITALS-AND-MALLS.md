# Hospitals and malls

Big buildings of the last sixty years are stacks of flat-roofed blocks. A mapped outline with one height turns them into a single box. `cities/vancouver/models/parts/massing.js` builds them out of the blocks they really have.

## How one is made

1. **Measure.** Read every roof from the laser scan: its outline, its height, the boxes on top. Read the ground on each side too, most of these buildings stand on a slope.
2. **Write the blocks down**: `mass(F, s, [{ p: outline, z: roof, face, roof: style, rim }])`. Walls are drawn only where a block stands above its neighbour or the ground. Corners that miss each other by less than 20 cm are joined.
3. **Give each kind of wall a function** `face(f, u0, u1, z0, z1, block, edge, land)`. `land` is true where the wall reaches the ground. Count its floors and windows on a photo.
4. **Do the sidewalk last**: `shops()` for shops, `canopy()` in `src/world/lobby.js`, doors, lamps and signs. Look at it from a person's height.
5. **Say what is a guess** in the head of the file, and check with `tools/check-walls.mjs` and `tools/check-slits.mjs`, each with the name of the model.

| Part in `massing.js` | What it does |
|---|---|
| `mass` | blocks to walls, roofs, parapets and solid shapes. `whole: true`: rows of windows run through although a low neighbour covers a part of the wall |
| `turned` | a plan with its own axes along the street |
| `rows`, `columns` | where windows go, floor by floor and bay by bay |
| `barrel` | a long skylight with a round top |
| `standing` | the building in two versions: the real one within 600 m, further away one with flat windows that is always loaded. Draw everything in `draw(F, s)` and leave out small things with `F.far`. Eleven such buildings then cost under 1 MB for people elsewhere, instead of 5.6 |
| `shops` | `row()` for such a building: real shops nearby, one lighted pane for each from afar |

Hospitals keep their names, they are public places. Shops and malls carry invented ones.

## The buildings

| Building | File | Measured | Estimated |
|---|---|---|---|
| Vancouver General Hospital, Jim Pattison Pavilion | `parts/general-hospital-tower.js` in `general-hospital.js` | every step of the tower, the block to the north, the low roofs with glass barrels | sides that no photo shows |
| Vancouver General Hospital, Leon Judah Blackmore Pavilion | `parts/general-hospital-cross.js` in `general-hospital.js` | the four wings, the roof houses | the lower floors to the north |
| Diamond Health Care Centre | `parts/diamond-health-centre.js` in `general-hospital.js` | all roofs | three of four sides |
| Vancouver General Hospital, Heather Pavilion and the brick building beside it | `parts/general-hospital-granite.js` in `heather-street.js` | wings, eaves, roofs | the sides to the courts |
| 715 West 12th Avenue. It was missing on the map | `parts/general-hospital-health-centre.js` in `heather-street.js` | wings, court, middle | the back |
| Mount Saint Joseph Hospital, 3080 Prince Edward Street | `mount-saint-joseph.js` | every wing, all roofs | sides that no photo shows, the exact place of the Kingsway entrance |
| BC Cancer Research Centre, 675 West 10th Avenue | `parts/cancer-research-centre.js` in `heather-street.js` | both blocks, roof houses, fans, the round stair | **all colours**, size of the round windows, the ground floor |
| Mall with homes on its roof, Cambie Street and West 8th Avenue | `parts/village-roof-mall.js` in `broadway-and-cambie.js` | the homes and lawns on the roof, the shops below | the sides to 7th Avenue and Yukon Street |
| Mall under blue glass offices, Cambie Street and West Broadway | `parts/blue-glass-mall.js` in `broadway-and-cambie.js` | both glass blocks, the roof garden | the lane and 8th Avenue |
| 2220 to 2290 Cambie Street | `parts/cambie-parking-roof.js` in `broadway-and-cambie.js` | the parking roof with its trees, the round roof | the shop fronts |
| Mall with a green dome, East Broadway and Kingsway | `green-dome-mall.js` | parking roof, ramp, dome | the side to 10th Avenue |

## Photos and texts

Only looked at, never copied into the project.

| Photo | By | Licence | Used for |
|---|---|---|---|
| [VGH Health Centre 715](https://commons.wikimedia.org/wiki/File:VGH_Health_Centre_715.jpg) | Jason V from New Westminster | CC BY 2.0 | 715 West 12th Avenue |
| [VGH Heather Pavilion](https://commons.wikimedia.org/wiki/File:VGH_Heather_Pavilion.jpg) | Mike from Vancouver, Canada | CC BY 2.0 | granite, eaves, sash windows |
| [VanGenHospitalBroadway](https://commons.wikimedia.org/wiki/File:VanGenHospitalBroadway.jpg) | Canuckle | CC BY-SA 3.0 | the tower from the north |
| [VGH-2](https://commons.wikimedia.org/wiki/File:VGH-2.jpg) | Arnold C | free with attribution | the health care centre, east side |
| [VGH-1](https://commons.wikimedia.org/wiki/File:VGH-1.jpg) | Arnold C | free with attribution | the stepped tower |
| [Vancouver General Hospital 01 (5908481157)](https://commons.wikimedia.org/wiki/File:Vancouver_General_Hospital_01_%285908481157%29.jpg) | Mike from Vancouver, Canada | CC BY-SA 2.0 | the cross-shaped pavilion behind an older one |
| [Vancouver General Hospital 03 (5908482077)](https://commons.wikimedia.org/wiki/File:Vancouver_General_Hospital_03_%285908482077%29.jpg) | Mike from Vancouver, Canada | CC BY-SA 2.0 | granite, eaves, the tower |
| [Vancouver General Hospital 04 (5909040144)](https://commons.wikimedia.org/wiki/File:Vancouver_General_Hospital_04_%285909040144%29.jpg) | Mike from Vancouver, Canada | CC BY-SA 2.0 | brick building with its orange canopy, granite, both towers |
| [Vancouver General Hospital 05 (5909040604)](https://commons.wikimedia.org/wiki/File:Vancouver_General_Hospital_05_%285909040604%29.jpg) | Mike from Vancouver, Canada | CC BY-SA 2.0 | 715 West 12th Avenue, the bands |
| [Vancouver General Hospital 09 (5908485707)](https://commons.wikimedia.org/wiki/File:Vancouver_General_Hospital_09_%285908485707%29.jpg) | Mike from Vancouver, Canada | CC BY-SA 2.0 | the cross-shaped pavilion from its door |
| [Vancouver General Hospital 11 (5911593330)](https://commons.wikimedia.org/wiki/File:Vancouver_General_Hospital_11_%285911593330%29.jpg) | Mike from Vancouver, Canada | CC BY-SA 2.0 | walls beside the red sculpture |
| [Mount Saint Joseph Hospital main entrance](https://commons.wikimedia.org/wiki/File:Mount_Saint_Joseph_Hospital_main_entrance.jpg) | Yuet Man Lee | CC BY-SA 4.0 | the brick front |
| [Mt St Joe BC](https://commons.wikimedia.org/wiki/File:Mt_St_Joe_BC.jpg) | Canuckle | CC BY-SA 3.0 | the concrete wings |
| [Photo of 2024](https://commons.wikimedia.org/wiki/File:Kingsgate_Mall_2024.jpg) | Canmenwalker | CC BY 4.0 | the dome and the west side |
| [Photo of 2025](https://commons.wikimedia.org/wiki/File:Best_Buy_in_Vancouver_2025.JPG) | Canmenwalker | CC BY 4.0 | 2220 to 2290 Cambie Street |
| [W broadway Vancouver canada - panoramio](https://commons.wikimedia.org/wiki/File:W_broadway_Vancouver_canada_-_panoramio.jpg) | bynyalcin | CC BY 3.0 | both malls at Broadway and Cambie Street |
| [Cambie 10th 01 - panoramio](https://commons.wikimedia.org/wiki/File:Cambie_10th_01_-_panoramio.jpg) | Dracunculus | CC BY-SA 3.0 | the mall with homes on its roof, 515 West 10th Avenue |
| [West Broadway Vancouver BC 2018](https://commons.wikimedia.org/wiki/File:West_Broadway_Vancouver_BC_2018.jpg) | Wpcpey | CC BY-SA 4.0 | four office buildings in `street/fairview.json` |

The research centre is described in words only: [Spacing Vancouver](https://spacing.ca/vancouver/?p=27964) (68 round windows on the north and south side, half covered by level blinds, the glass stair on Heather Street) and [Canadian Consulting Engineer](https://canadianconsultingengineer.com/features/b-c-cancer-research-centre) (laboratory and office wing, two office floors for each laboratory floor, fans on the roof). An openly licensed photo of it would settle the colours.
