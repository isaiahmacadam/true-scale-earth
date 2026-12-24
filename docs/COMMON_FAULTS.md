# Faults we met, and how not to repeat them

Every fault here was really in the game. Most came back several times, in different places, until somebody found the cause. Read the part that fits your work **before** you start: "Land, streets and bridges" for a new area, "Buildings" for a model, and all three for a bridge, a plaza or a dock that you model. It takes five minutes and saves you days.

It holds for every city. The counts are what the first search of Vancouver found on 2026-12-23, so that you see what happens often. **The checks:** those that begin with `node` run on your copy as it is. Most take the name of a city, such as `node tools/check-doors.mjs vancouver`, print the places with their coordinates, and need up to 5 minutes. Those that begin with `python pipeline/` need the files that building the map leaves behind, and the city in front: `CITY=vancouver python pipeline/check_land.py`. Whoever builds the map runs them.

## Where nearly all of them come from

1. **Two sources meet, and nobody made them fit.** The outline on the map and the model built over it. A bridge and the street that leads on to it. A list of trees and the path beside it. Look hardest at the places where two things touch.
2. **A later step undoes an earlier one.** A tree is moved off a path, into a wall. So a rule about where something stands is checked at the very end, on what is really drawn.
3. **The laser scan sees everything:** cranes, boats, cars, treetops, roofs over a street. What looks like ground or a wall in the numbers may be none.
4. **A guess was laid out as if it were a fact.** Widths, floors and lamps that no source gives stay away from what is known.
5. **Two rules build the same thing.** Both add a wall, and stubs are left over where they meet. Before you add walls, railings or lamps, find out which rule makes some there already.
6. **The cells of a grid show.** An edge that comes from a grid is smoothed before anything stands on it, and all lanes of a road end on one straight cut.
7. **The old workaround stays.** Something was added by hand to hide a fault, later its cause is repaired, and now both are there. Repairing a cause includes taking out what used to hide it.
8. **Something is left out without a word.** 82 of 1,930 shop fronts were missing, because the program skipped what it couldn't place and nobody heard about it. A program that leaves something out says how many and where, and a test counts them.
9. **A number was remembered instead of read.** The height of a bench, a roof or a wave is written down in a second place, the first one changes, and the two drift apart. Read it from what is drawn. Where that isn't possible, a test compares the two.

## Land, streets and bridges

| What it looks like | Why it happens | Do this instead | What finds it |
|---|---|---|---|
| **Sidewalks bulge, tip over or hang down like cloth** where two levels meet (1,563 places) | The land is one smooth surface, so a wall becomes a slope, and the paving is laid over it | A jump in height is a wall (`pipeline/terraces.py`) or a planted bank (`pipeline/banks.py`). Paving stays below 24%, about 1 in 4 | `node tools/check-bent.mjs`, `node tools/check-roads.mjs`, and `KIND=steep` or `KIND=bend` before `node tools/check-ground.mjs` |
| **Torn walls, spikes and a mound where a bridge begins** | The map starts the bridge up to 20 m away from the wall that really carries its end. The street was laid out past that wall as a hill, and deck and walls took heights from both | The bridge begins where the bare ground of the scan drops and the surface stays level. Look at both ends of every bridge | No check yet: look at both ends from the side |
| **Walls in the middle of a raised road, or two decks torn into each other** | The map has only middle lines. Each lane, sidewalk and ramp got its own strip with its own walls, or two decks at different heights became one surface | Where the scan shows floor between two strips, they are one deck. Decks at different heights stay two surfaces, each with its own edge | No check yet: ride along it and look at the walls |
| **A bridge is one dark sheet,** without its sidewalk, bike lane or curbs | The map gives every way over it as a line without a width, and nobody shared out the width of the deck | Divide the measured width between lanes, bike lane and sidewalk, from the lines, the lane tags and the room up to the wall. Then lamps and signs go on the sidewalk or beside a curb, never in a lane | No check yet: ride over it |
| **A whole sidewalk or path has disappeared** | It touched a model with its own ground at one end, and any touch removed all of it | Take away only the part that the model really covers | No check yet: compare with the map before and after |
| **A step or a slit where a street leads on to a bridge or ramp** (1,225 crossings) | The deck has its own height, the land another | The deck begins exactly as high as the way that leads on to it, with a wall below its end (`pipeline/abutments.py`) | `node tools/check-roam.mjs`, `node tools/check-ride.mjs` |
| **A walkway runs into a building, or ends in mid-air** | Its width was a guess and reached into the house, or its line stops short on the map | It stops at the front of the house, unless the way really leads through. An end meets the ground, another deck or a door | `python pipeline/check_decks.py` for ends more than 1.6 m up in the air. Into buildings: no check yet, look |
| **Water, or nothing at all, where there should be ground** | The map leaves the land free where a model lays its own ground, and the model laid less than was left free. Or the scan saw the water beside a quay | A model fills its whole outline with ground. **Does it stand above something, such as a bridge over a road? Then it says `export const overGround = true`,** and the ground below stays. `node tools/built.mjs` tells the map what the models lay, before the map is built again | `python pipeline/check_land.py` for land below the sea, `node tools/check-edges.mjs` under "Hollow places". Below raised roads: no check yet, look down from above |
| **Hairlines in the paving that show the dark below** (2,906) | Two neighbours don't share the points on their common edge, and rounding pulls them apart | Both use the same points along that edge, already rounded | `KIND=gap node tools/check-ground.mjs`, `KIND=crack node tools/check-ground.mjs` |
| **An edge with a drop and no railing,** or a railing that stops early or crosses the path | Railings followed lines on the map, and those are missing or end too soon | The railing follows the drop itself (`pipeline/brims.py`). Edges that are open in reality go into `cities/<city>/open-edges.json`, with the reason | `node tools/check-edges.mjs`, `node tools/check-railings.mjs` |
| **A solid wall where the real bridge has an open railing,** or the other way round | The map doesn't say which it is, so it was guessed | Measure it in the raw laser points: a solid wall stops nearly all of them, an open railing lets most through. On the three bridges that we measured, railings beside sidewalks are open and 1.1 m high, those beside lanes solid and 0.8 m | No check yet: compare with a photo |
| **Bare paving where grass grows** | The map has no name for that land, so it got the plain ground | The strength of the laser echo tells grass from asphalt. Look at unnamed land beside bridges and ramps first | No check yet: look down from above |
| **Cracks as wide as an arm,** or leaves as large as a plate | A surface with cracks, stones or leaves in it was drawn larger to save repeats | Nothing with a real size goes into a surface that is stretched. Cracks are a layer of their own, in metres | No check yet: stand on it and compare it with your own foot |
| **Grass or stone in long streaks on a steep bank or cliff** | The pattern is laid on from above, so it stretches where the ground is steep | On steep ground use a surface that is laid on from the side as well, or none. Look at it from three sides, not only from the path | No check yet: look |
| **A path that ends in the water or runs into a wall** (270) | The network of paths came straight from the map | Every way is cut at water, houses and doors (`pipeline/08_network.py`) | `node tools/check-roam.mjs`, and `node tools/check-quays.mjs` for the seawall |
| **The rider falls through, is thrown up or gets stuck** (108) | Two surfaces overlap or leave a gap at the end of a deck, a ramp, a dock or a model. Or a model draws a floor and forgets to say that it carries people | Each surface touches the next, and every floor you see can be stood on | `node tools/check-roam.mjs` on all ways, `node tools/check-jumps.mjs` round the landmarks |
| **A quay or shore that waves, or rises into a hump** | Treetops, boats and the water beside the edge were taken for ground | A walk along the water is level. Look at every shoreline from the side | `node tools/check-waves.mjs` for the quays that the city lists, `node tools/check-humps.mjs` |
| **Trains, tracks or tunnel mouths on the wrong side of the ground** | The track was measured on the roofs beside it, or the map says tunnel and nobody looked | One smooth line through the track's own points only | `node tools/check-rails.mjs`, `python pipeline/check_decks.py` |
| **Road lines that cross, or a strip of sidewalk inside a crossing** | Each street was painted by itself | Paint crossings as one piece (`pipeline/lanes.py`) | `python pipeline/check_lanes.py` |

## Buildings

| What it looks like | Why it happens | Do this instead | What finds it |
|---|---|---|---|
| **A door below the sidewalk, or half a metre above it,** where the street climbs (1,426 of 13,141 doors) | A building got one floor height for all its sides, or one for a whole wide shop | The floor is as high as the sidewalk in front of that one door. On a hill the door stands at the end where both meet | `node tools/check-doors.mjs` for the map's own houses. Models: look |
| **Two walls or roofs flicker** as you move | Two sources have the same building, a little apart, or a model stands in the plain building that it replaces | Leave one of them out (`pipeline/copies.py`). Two layers of ground stay 12 cm apart | `node tools/check-flicker.mjs` for walls and roofs, `node tools/check-overlap.mjs` for the ground. A model in the house it replaces: look |
| **Part of a building hangs in the air** | The scan has the wide top of a tower and misses its thin shaft | Every part stands on the ground or on a part below it | `node tools/check-floating.mjs` for the map's own houses. Models: walk round them |
| **The lower floors are missing,** and towers stand alone where a mall or a hall should be | The map drew only some parts of a building, mostly its towers, and the rest was taken for nothing | What the parts don't cover is built from the outline of the whole, with the height from the scan (`pipeline/04_buildings.py`) | No check yet: `check_shapes.py` only compares what is drawn. Look from above |
| **You look into or through a building:** a wall, a roof or a piece of floor is missing | A model was only looked at from the front | Walk round it once, look up from the sidewalk and down from the air. Real openings are named in `cities/<city>/open-backs.json` | `node tools/check-walls.mjs`, `node tools/check-slits.mjs`, `node tools/check-openings.mjs`, `node tools/check-roofs.mjs`. A model may have up to 25 m² of open backs before they say something, so look too |
| **A bridge pier drawn as a house** | The map lists piers as buildings | Look at every building that stands below a bridge | No check yet: look |
| **A roof full of spikes, or a "building" that is a crane** | Cranes, masts, cables, birds and boats are in the scan too | Something very tall, thin or alone is probably not a building | `node tools/check-sizes.mjs` finds only what is higher than any real tower. Look at the roofs from above |
| **A tower with the wrong height** | It is newer than the scan | Find its real height, and write it into `cities/<city>/exceptions.json` with the source | `python tools/check_shapes.py vancouver` compares every building with the scan |
| **A guess that catches the eye,** such as a brick front among glass towers | Nobody knew the front, and the guess was loud | Guesses stay plain and fit their neighbours | No check: somebody who knows the place |

## Things that stand somewhere

| What it looks like | Why it happens | Do this instead | What finds it |
|---|---|---|---|
| **A tree in a path or in the road, boughs across the way** (2,386) | Lists of trees are a metre or two off, and the scan takes poles for trees | Hold every tree and post against the finished paths, and move it to the nearest free spot (`pipeline/ways.py`) | `node tools/check-ground.mjs` |
| **A tree, lamp or bench inside a building,** or boughs that grow out of a wall (1,203) | It kept away from the outline on the map, but a model with another shape stands there now. Or it was moved off a path and nobody looked again | Look at the end, at the shapes that are really drawn, models included | `KIND=housed node tools/check-ground.mjs` for trunks and posts in the map's own houses. Boughs and models: no check yet, look |
| **A lamp post in the wall of a bridge,** or a lamp in the water below it | A map shows a lamp as a dot. It doesn't say on which level it stands, and the edge of the bridge was a guess | A thing belongs to the surface it was mapped on (`pipeline/footing.py`). Fix the edge of the bridge first, then the lamps | `node tools/check-standing.mjs`. In walls: no check yet, look |
| **A bus shelter or bin of the street below stands on the bridge above** | Things were lifted to the highest surface at their place | Only what is mapped as on the bridge goes up | No check yet: look at both levels |
| **Rocks, trees or lamps come up through a ramp, a dock or stairs** | The scan sees gangways too, and what stands beside the seawall counts as shore | `tools/built.mjs` writes down every surface people walk on, and `pipeline/overhead.py` keeps things clear of it | `node tools/check-through.mjs` |
| **The same lamp or bench twice in one place** (94) | Two sources list it | Join the sources before placing anything | `KIND=doubled node tools/check-ground.mjs` |
| **Boats that lie in each other or on the dock, or a cabin with a gap to its deck** | Boats were spread along a line by a rule, longer than their berth. The two halves of a hull were made apart and don't meet | Each boat gets a berth between measured docks and keeps its true length. Halves share the points of their middle line, and what stands on a curved deck reaches into it. Look down on it and from both sides | `node --test tests/marinas.test.js` for boats in each other. Gaps in a boat: no check yet, look |
| **A bench that faces a wall or has its back to the view** (197) | The map gives a place and no direction | Turn it to the water, else to the path | `KIND=turned node tools/check-ground.mjs` |

## Things that move, and things seen near and far

| What it looks like | Why it happens | Do this instead | What finds it |
|---|---|---|---|
| **A car, bus or boat changes its look as you ride up to it** | It has a simple shape for far away and a detailed one for near, and the two were made apart. Other colours, no doors, plates for wheels | The simple shape keeps everything wider than a hand, in the same colours. The change comes at 24 m or more on every device, also on a phone at the lowest setting | No check yet: compare both shapes from six sides. More than 4% of the picture different is too much |
| **A bird, a person or a bike stands in the air, or sinks in** | Its height came from a list or from the coarse ground, and what is drawn there is higher or lower. Or the height was read before that street had loaded | Put it on what is drawn. Read the height only once the ground is there, and again when a better one comes. A wall that is only seen from outside is no place to stand | `node tools/check-standing.mjs` for things of the street. Birds and people: no check yet, look at their feet |
| **A boat or a raft goes up while the wave under it goes down** | The graphics card draws the wave and the program works it out a second time for the boat. One of the two was changed | Change both together: `src/world/shore.js` and `src/world/heave.js` are the example | `node --test tests/boat.test.js` |
| **It feels different on a slow computer,** jumps farther or shakes | The movement was worked out once per picture | Work it out in equal small steps of time, as `src/play/boating.js` does, 120 a second. The view follows calmly after | `node --test tests/boat.test.js` drives the same way with long and short pictures, `node --test tests/calm.test.js` |
| **You start in mid-air, or see a jagged edge where the city ends** | The game opened after a fixed time, or when one file failed, although the ground wasn't there yet | Nothing starts before the ground and the landmarks around you stand. Wait as long as something still comes, and ask again for a file that failed. What can come later is far away or out of sight | No check yet: open the built game with a slow connection, which every browser can pretend in its developer tools |

## While you play

These need `npm run build` first, and those that open the game also [Playwright](https://playwright.dev). `node --test` needs neither.

| What a player saw | What finds it |
|---|---|
| A jump that gets stuck in a building | `node tools/check-jumps.mjs` |
| An autopilot that rides into a wall | `node tools/check-autopilot.mjs` |
| A view that made somebody queasy | `node --test tests/head.test.js` |
| A camera or a vehicle that shakes | `node --test tests/calm.test.js` measures every movement faster than 3.5 times a second |
| A helicopter that hangs on a wall or can't be set down | `node tools/check-hover.mjs` flies it into the city, round it, and down at 150 places |
| Rain that falls through a roof or a glass hall | `node tools/check-rain.mjs` stands in covered and open places from `cities/<city>/covered.json` while it rains, and `node --test tests/shelter.test.js` |
| Buttons on a phone that cover each other, or something only a keyboard can do | `node --test tests/touch.test.js`, and `node tools/check-touch.mjs`, which plays with a finger only |
| A menu that stays open after a click beside it, or a click that closes it and also does something in the game | `node tools/check-menus.mjs`, which opens every menu with a mouse and with a finger |
| A tablet or phone that is turned while playing: the picture upside down, cut off, or touches in the wrong place | `node --test tests/turned.test.js`, and `node tools/check-turn.mjs`, which turns the device every way, back and forth |
| Something that a game controller cannot do, or a hint that names the wrong button | `node --test tests/pad.test.js`, and `node tools/check-pad.mjs`, which plays with a simulated controller only |
| A place that is lit evenly and looks flat | `node tools/views.mjs <folder>` says `FLAT?`. What to do: [LIGHT.md](LIGHT.md) |
| Something that looked right yesterday | `node tools/views.mjs <folder> <earlier folder>` photographs fixed viewpoints and names the ones that changed. Look at each of those |

## A model that you make by hand

Many checks above only look at what the map draws by itself: `check-bent`, `check-railings`, `check-floating`, `check-doors` and most of `check-ground`. For a model, run these, and walk round it at eye height:

`node tools/check-edges.mjs`, `node tools/check-through.mjs`, `node tools/check-openings.mjs`, `node tools/check-walls.mjs`, `node tools/check-slits.mjs`, and `node tools/check-jumps.mjs` if it exports `at`.

## Before you send your work in

1. Run the checks of the parts above that fit your work. A small city made from one pack has a name too: `node tools/world-checks.mjs ground area-<pack>`. Without a name after it, the program lists the rides and walks it knows. Thousands of old faults may show up. To see only yours, put `node tools/on-main.mjs` in front of a check: it compares with the version you started from.
2. Go there and look, at eye height, from the saddle of a bike and not only from above, along every edge where your work meets something else. A lip of 10 cm is a thin line from above and a wall from a bike: [Look at a place before it goes in](../CONTRIBUTING.md#look-at-a-place-before-it-goes-in). A repair of ours once removed a wall, and all tests passed.
3. Does a picture look wrong? First make sure that the camera isn't inside a building or below the ground, and that the build of your area had finished before the picture was taken. Otherwise it shows the old state.

**A new city starts clean.** Vancouver still has faults from its first days, and `tools/limits.json` counts them down. Another city gets a share of those limits that fits its size, and none at all of the worst kinds, such as things in the road or in a building, a rider who falls through, or a high edge without a railing. The whole list is in `tools/limits.mjs`.

## You found a kind that isn't here

A fault that somebody reports is an example of a kind.

1. Find the step or the rule that made it, and repair it there. Never only the one place. You don't build the map yourself for that: send the better step, and say with coordinates where it will change something.
2. Search the whole map for the same thing.
3. Write a check that finds it in any city: a file `tools/check-<name>.mjs`, a job in `tools/world-checks.mjs`, and a limit in `tools/limits.json` that only ever goes down. It goes into a pull request of its own, apart from any place, because two trusted helpers look at every check. Can no program see it? Then say so here.
4. Add a line to this page: what it looks like, why, what to do instead, and what finds it. In words that somebody understands who has never seen our code. The line goes into the same pull request as the work that taught it, also when the task doesn't list this page.

## A line is wrong or out of date

Correct it, whoever you are. A program got a new name, a check exists now where "No check yet" stands, a rule turned out to be wrong, or a sentence is hard to understand: [change the page on GitHub](https://github.com/isaiahmacadam/true-scale-earth/edit/main/docs/COMMON_FAULTS.md), and say in one sentence how you know. No task and no claim is needed. It goes through the usual review, like everything else.

Keep the page short, because every agent pays for reading it. Improve a line that is there before you add one, one line for each kind, and take out what can no longer happen.
