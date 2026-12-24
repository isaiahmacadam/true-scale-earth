# How to help

This guide is for people and for their AI agents. The same rules apply to both. The person who submits is responsible for the result. AI help of any kind must come from a model in [APPROVED_MODELS.md](APPROVED_MODELS.md): Claude Opus 5.6, GPT Astra 6.3, Claude Fable above 5.2, or later. You need no AI to share a detail or a photo.

What we'd love most is **real details**: the right railing, the true colour of a door, the lamp that really hangs there. **Quality over quantity:** everything that goes in is world class, without compromise, however small. If a piece doesn't get there at its size, make it smaller, or simpler with less detail, and get that exactly right. So pick one ask and stay with it, and go on only when it passes [the comparison below](#world-class-at-its-size). We decline large bulk submissions.

**This repository stores no images or videos.** Surfaces, signs and icons are made with code, and photos are shared as links. That keeps the project small and quick to download, and photos stay with the people who took them. A check refuses picture files, also ones hidden inside other files.

## Ways to help

1. **Photo links, no code.** Open a new issue, choose "Photo links", and paste links to photos you took. If you like, say where, when and in which direction you were looking. Please don't upload picture or video files. We look at the photos to get shapes and colours right. They never go into the game. See [Which photo links we open](#which-photo-links-we-open).
2. **Code or data.** Make your change in your own copy (a "fork") and offer it to us (a "pull request"). Small, finished changes get accepted fastest. For anything big, open an issue first. New here? Run `npm run tasks` for small tasks that are ready to start, or look for issues labelled "good first issue".

**Lend us your AI agent.** Work that is ready to start is cut into small tasks. Run `npm run tasks`, pick one, claim it with the form "I want to help", and give your agent the text in [packs/README.md](packs/README.md). It uses your own account and usage, and you stay in charge of the result.

**A small, fun start:** what do people in your city do together outdoors? Add it to `cities/<city>/events.json`: a kind of event the game knows (`run`, `dogs`, `taichi`, `yoga`, `swim`), the days, hours and season, a path or a lawn where it fits, and an invented name. `node --test tests/events.test.js` tells you whether the list can be read.

**Or tell us a joke only locals get:** `cities/<city>/lines.json` holds what people say in passing. Tease the habits everybody shares: the weather, the rent, the bridge that is always blamed. Never how somebody looks, speaks or lives, and no real people or businesses. `node --test tests/lines.test.js` checks the file.

**How a city grows:** the core first, then its neighbourhoods. A small centre that a local would recognise comes before anything around it. A neighbourhood opens once the core is that far and the neighbourhood touches finished ground. [Build a city](docs/BUILD_A_CITY.md) has all the stages, the mistakes we made, and how to start a new city.

## World class at its size

You choose how big your piece is. The line for how good it is stays where it is, for everybody, the maintainer included. That is good news for a small start: one true door handle passes, and a whole block that is nearly right doesn't.

**Put it beside a real photo.** Stand in the game where the photo was taken, at eye level, with the same view and light, and look at both at the size of a phone. Link the photo and say where you stood, so that a reviewer can do the same. Then ask:

1. **Would somebody who knows the place recognise it at once,** without being told?
2. **Is anything there wrong?** A detail that is missing is fine. One that is false isn't: a guessed ornament, a wrong colour, windows in the wrong rhythm.
3. **Does it hold from two metres, from across the street and from far away,** by day, in the evening and in rain? No gaps, nothing that floats, flickers, repeats visibly or blurs.
4. **Does it look at home beside the best thing near it** in the game, and better than what was there before?
5. **Does it still run smoothly?** `npm run speed` passes.

**People are drawn in a style of their own,** and are not meant to look like a photo: clear faces and hair, clothes with structure, natural proportions ([better-people](packs/game/tasks/better-people.md)). For them, question 1 asks whether somebody would say "well made" at once, and question 2 whether anything looks odd: plastic skin, a dead look, a sliding foot, wrong proportions. A real photo still shows how cloth falls and how a step goes. Questions 3 to 5 stay the same.

Work that isn't a picture has the same line. A fact names its exact place, its date and its source. A sound could be taken for the real one with closed eyes. Code does what it says, has a test, and is as simple as it can be.

**One answer is no? Then make the piece smaller or simpler, and try again:**

| Instead of | Send |
|---|---|
| A block of ten fronts that are nearly right | One front that is right, down to the door |
| A front with guessed ornaments | A plain front with the true colour, material and window rhythm |
| Twenty new people | One person, finished, from the face to the step |
| Ten sounds that are nearly real | The one that is |

Nobody is turned away for sending something small. If you are stuck, say in the pull request which question you can't answer with yes yet, and somebody helps.

## Fit in, or improve the pattern

Many people and their agents build one world here. It stays beautiful, fast and easy to go on with only if everything fits together.

- **Everybody builds with what is there:** the [patterns](docs/PATTERNS.md) and templates, the shared shapes and materials in `src/`, the [data format](docs/DATA_FORMAT.md) and the checks. Look for the nearest example first, and copy how it does things. Don't add a second way of doing something.
- **You know a better way?** Wonderful. Send a pull request that improves only that pattern, framework, technology or mechanic. It says why the new way is better, with numbers or pictures, changes everything that used the old way, and updates the guide and the template. Two trusted helpers agree. New places that use it come afterwards.
- **Big changes start with the form "Idea":** a new library, a new kind of vehicle, or another way to store the city. The maintainer decides about libraries and the core.
- **Leave it easy for the next one:** names that say what they mean, a short note where something isn't obvious, and the guide updated when it is no longer true.

**One person per task.** Claim it before you start. [How claims work](docs/REVIEWS.md#one-person-per-task)

## Which photo links we open

1. **Best:** [Wikimedia Commons](https://commons.wikimedia.org) or [Mapillary](https://www.mapillary.com). Anyone can check them, and they stay online. Flickr works too.
2. **Also fine:** a Google Drive folder, or Dropbox links to single photos. Set them so that anyone with the link can view, without signing in.
3. **Welcome too:** Google Photos and iCloud links. For now a person opens these by hand, so an answer takes longer.

**Only the link is needed.** A pin on a map, the address, the direction you were facing, the month and year, and notes all help, and all are optional. So is location data (GPS) inside the photo. If nobody can tell where a photo was taken, it waits until someone recognises the place. For true colours, take photos by day under a cloudy sky, because sun and street lamps change them.

**Where to go?** `npm run photos` and the map on the Contribute page show the places that we know least about, busy ones first. The list comes from the city's files, so a place leaves it once we have learned enough. Stay in public places, don't photograph homes up close, and don't make people the subject.

We don't open other sites, shortened links from other services, ZIP files or videos. In a folder, photos must be JPEG, PNG or WebP. An iPhone often saves HEIC: choose Settings, Camera, Formats, Most Compatible, or export as JPEG.

**Before you share a folder**

- The link is public, because everyone can read the issue. Make a new folder that holds only these photos.
- Google Drive can show your name and email address to people who open the link. Look at any link in a private browser window first, and you see what others see.
- Photos can contain the place where they were taken, so a public link can show where you live. Leave out photos taken at or near your home. In Google Photos, you can switch off "Share photo locations" for an album.
- Avoid faces and number plates, or blur them.
- Send only photos that you took, or that you have the right to share.
- Keep the photos online until we answer. After that you may delete them. Some links end by themselves, so we write down what we learn, such as "dark red brick, seen in May 2026", while the link still works.

## Before you submit

Read level 3 of [DECISIONS.md](DECISIONS.md) and the rows of level 2 about your subject. Then run these in this order. The times are for a computer with 4 processors.

| Command | What it does | Takes about |
|---|---|---|
| `npm ci` | installs what the project needs | 10 seconds |
| `npm test` | tests the rules of the game | 3 minutes |
| `npm run build` | makes the finished website, which the next two look at | 5 seconds |
| `npm run check -- --as-on-main` | checks pictures, sources, names and sizes, then rides through the whole city | 20 minutes |
| `npm run speed` | counts what the graphics card has to draw | 5 minutes |

While you work, `npm run check -- --as-on-main --no-rides` leaves out the rides and takes about a minute. If you changed only texts, sounds or tests, that and `npm test` are enough, and the rest runs on GitHub.

The same checks run by themselves on every pull request, free of charge. `main` still has some faults, and you are only stopped by what is new or has become worse. To see the same on your computer, put `node tools/on-main.mjs` in front, as in `node tools/on-main.mjs node tools/check.mjs --as-on-main --no-rides`. When something is found, it runs the check on `main` too and names only what comes from your change. A pull request is read once the rest passes. Other contributors and trusted helpers decide, not one person: [Who lets what in](docs/REVIEWS.md) says how many have to agree. Please review one entry for each one that you send. A submission that skips this list may be closed, with a short note on what is missing.

- [ ] It does one thing, follows a [pattern](docs/PATTERNS.md), and you tried it in the game.
- [ ] Every new fact about the real world has a source and a date. Guesses are marked as guesses.
- [ ] No picture or video files, real business names, logos, private details or keys. That includes your commit messages and the text of the pull request: leave out links to your chats with an AI, other people's names and email addresses. Everybody can read them, and GitHub keeps them.
- [ ] Nothing comes from Google Street View, Google Earth or another source that doesn't allow it.
- [ ] The line "AI model" in the form names every AI that helped, or says `none`. For 3D made with AI, your commits and the landmark file name it too. All of them are in [APPROVED_MODELS.md](APPROVED_MODELS.md).
- [ ] If you changed how something looks, link to a before and an after picture.
- [ ] If you changed how something is drawn, do the [efficiency pass](#efficiency-pass) and paste its table. If you have a graphics card, add the frame rate before and after, and your device. It may cost at most 5%, and the [budgets](docs/PATTERNS.md#budgets) are firm.
- [ ] Menus work with a keyboard, text is easy to read, and movement respects "reduce motion".

## Efficiency pass

Every AI model does this as a step of its own, once the work looks right and before it is submitted. People are welcome to do it too. It is only needed when you changed what is drawn or what gets downloaded.

1. **Measure before and after:** on `main`, run `npm run build` and `npm run speed -- --save before.json`. On your change, run `npm run build` and `npm run speed -- --against before.json`. It prints a table with triangles, draw calls, memory and program size for the pull request. Keep `before.json` out of your commit. The frame time comes from `npm run speed -- --fps`, on a computer with a graphics card.
2. **Remove what nobody can see:** faces inside walls, below the ground or behind other parts, and detail smaller than a pixel from where people stand.
3. **Merge and reuse:** one shape for parts that never move, one shape for all copies, and the materials that exist already.
4. **Simplify what is far away,** and give every object a drawing distance.
5. **Load late** what isn't needed at the start.
6. **Look again** from the same spots as before. It must still look the same. If it doesn't, put the detail back and save somewhere else.

The checks compare the result with the [budgets](docs/PATTERNS.md#budgets). Being below them is not a reason to skip the pass.

## Where things are

| Folder | What is in it |
|---|---|
| `src/` | The game. It knows nothing about any single city. |
| `cities/<city>/` | What people record about a city: area, sources, landmarks, hand-made models |
| `pipeline/` | Python steps that turn open data into city files |
| `public/data/<city>/` | The finished city files. The pipeline writes them, so never edit them by hand. [Format](docs/DATA_FORMAT.md) |
| `packs/` | Open work: neighbourhoods and topics, cut into tasks |
| `templates/` | Working examples to copy, explained in [docs/PATTERNS.md](docs/PATTERNS.md) |
| `tests/`, `tools/` | Tests and checks |

All positions are real metres: x east, y north, z up, from the city's origin.

## How accurate is a building?

Each building climbs these levels one at a time. Say in your pull request which level you bring it to. The level says how much detail there is, never how good it is: a building at level 1 is simple and exactly right.

1. **Structure:** outline, height and roof shape from a laser scan.
2. **Appearance:** real colours and materials, checked against a dated photo or record.
3. **Detail:** real windows, shop fronts and roof parts.
4. **Photo model:** a model computed from many photos, placed in real coordinates and compared with the laser scan. Write down the largest difference you found.

## Keep it true

People use this game to get to know real places, so nobody may misrepresent one. Every place is welcome, also a small town without a laser scan.

**How sure are we?** `public/places.json` gives every area one label, and the game can show it:

| Label | What it means |
|---|---|
| **Measured** | Buildings and ground were compared with an official laser scan |
| **Mapped** | Outlines come from official maps, heights were not measured |
| **Estimated** | Shapes come from photos and descriptions |

Look for a scan before you settle for less. Canada publishes [free ones](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) for many small towns too, including Tofino and Port Hardy.

**The rules**

- **Shapes:** `python tools/check_shapes.py <city>` downloads the official scan and compares. The middle roof height of a building may be at most 2 m off, and 95% of the open ground at most 1 m.
- **Sizes:** every kind of object has a normal size in [tools/classes.json](tools/classes.json), so a house can't be as small as a car. Players can only ride the vehicles listed there.
- **Exceptions:** a real thing that breaks a rule, such as a giant roadside statue or a tower newer than the scan, goes in `cities/<city>/exceptions.json` with a reason, a source and a date.
- **Facts:** each one has a source and a date, or is marked as a guess.
- **Looks:** colours and styles need links to photos by at least two different people, listed as `photos` with `link`, `by`, `date`, `seen` (when you looked) and `learned` (what the photo shows, in your own words).
- **Plants:** each city gets the trees that grow in its climate, from official tree data where it exists. Planted exotics are fine where they really stand.
- **Names:** `places.json` records who added what. A place counts as **checked** only when a second person who knows it well confirms it in public, with a link.
- **Start small:** your first pull requests improve a building or a street. Whole places come after that.
- **Checks stay apart:** a change to a check, a limit or a normal size goes in its own pull request, never together with a place.

**What the automatic checks can't see:** wrong colours or materials, something left out, an invented source or photo, changes since the scan, and stories or customs that are false or disrespectful. People check those, so say clearly what you are unsure about.

**When something is wrong anyway,** use the form "A real detail, or something wrong". Once a report is confirmed, the label drops one step until it is fixed. The maintainer can hide a place or put back its last checked version within minutes. Honest mistakes are normal. We stop accepting work from anyone who misrepresents a place on purpose more than once.

## A report stands for a kind of fault

When somebody reports a fault, it is an example. Find the cause, fix it where it starts, look for the same fault on the whole map, and add a check so that it can't come back. These checks came from players:

| What a player saw | The check that looks everywhere |
|---|---|
| Bridges and walkways ending in mid-air | `python pipeline/check_decks.py` |
| A lookout floating above its tower | `node tools/check-floating.mjs` |
| A port that sank under water | `python pipeline/check_land.py` |
| Bridge lamps standing in the water below the bridge | `node tools/check-standing.mjs` |
| Road lines that cross, lamps or parked cars in a lane, raised strips inside a crossing | `python pipeline/check_lanes.py` |
| Dips and bumps that swallow the bike | `node tools/check-roads.mjs` and `node tools/check-ride.mjs` |
| Holes and dead ends on the seawall | `python pipeline/check_quays.py` and `node tools/check-quays.mjs` |
| A jump that gets stuck in a building | `node tools/check-jumps.mjs` |
| Docks that carried nobody, floors that were not there | `node tools/check-standing.mjs` |
| Trains, track or tunnel mouths on the wrong side of the ground | `node tools/check-rails.mjs` |
| Rocks, trees or lamps that come up through a ramp, a dock or a bridge | `node tools/check-through.mjs` |
| Surfaces that flicker | `node tools/check-flicker.mjs` finds the spots, `node tools/check-overlap.mjs` finds two things built in one place |
| A missing wall | `node tools/check-walls.mjs` finds landmarks that one can look into. Openings that belong there are named with a reason in `cities/<city>/open-backs.json` |
| An autopilot that rides into a wall | `node tools/check-autopilot.mjs` |
| A view that made somebody queasy | `node --test tests/head.test.js` |
| A camera or a vehicle that shakes | `node --test tests/calm.test.js` measures every movement faster than 3.5 times a second |
| A helicopter that hangs on a wall or can't be set down | `node tools/check-hover.mjs` flies it into the city, round it, and down at 150 places |
| Sidewalks that dip or bulge, benches on a slope, trees in the road, dark lines in the paving | `node tools/check-ground.mjs` looks at every 2 m of ground and at every object |
| Edges with a drop and no railing, wall, stone or planting | `node tools/check-edges.mjs` looks at every square metre that somebody can stand on. Edges that are open in reality go into `cities/<city>/open-edges.json`, with the reason |
| Places where the bike gets stuck, falls through or bounces | `node tools/check-roam.mjs` sends a robot cyclist down every street, path, ramp and dock, and off them |
| Rain that falls through a roof or a glass hall | `node tools/check-rain.mjs` stands in covered and open places from `cities/<city>/covered.json` while it rains, and `node --test tests/shelter.test.js` |
| Buttons on a phone that cover each other, or something only a keyboard can do | `node --test tests/touch.test.js`, and `node tools/check-touch.mjs`, which plays with a finger only |
| A menu that stays open after a click beside it, or a click that closes it and also does something in the game | `node tools/check-menus.mjs`, which opens every menu with a mouse and with a finger |
| A tablet or phone that is turned while playing: the picture upside down, cut off, or touches in the wrong place | `node --test tests/turned.test.js`, and `node tools/check-turn.mjs`, which turns the device every way, back and forth |
| Something that a game controller cannot do, or a hint that names the wrong button | `node --test tests/pad.test.js`, and `node tools/check-pad.mjs`, which plays with a simulated controller only |
| A place that is lit evenly and looks flat | `node tools/views.mjs <folder>` says `FLAT?`. What to do: [docs/LIGHT.md](docs/LIGHT.md) |
| Something that looked right yesterday | `node tools/views.mjs <folder> <earlier folder>` photographs fixed viewpoints and names the ones that changed. Look at each of those |

## Keep the view comfortable

Nobody should feel queasy. This holds for every way of getting around:

- On foot the camera never rolls, and the horizon stays level wherever it can.
- Bobbing and shaking stay so small that you notice them only when they are gone.
- The camera makes no sudden move that the player did not cause. Every move starts and stops softly.
- Nothing shakes, neither the camera nor a vehicle. Rough ground is a place, not a clock: use `uneven()` and `Springs` in `src/play/springs.js`, so that a vehicle rolls softly over bumps that lie there, and stands still when it stands. Danger is told by heavy controls, a sinking nose and a change of sound.
- Anything beyond what the player steers is optional. The setting "Steady camera" switches all of it off: bobbing, the bumps of rough ground, leaning into corners, the wider view at speed, the look up and down stairs, the opening flight and the autopilot. It is on from the start for people whose device asks for reduced motion. A new effect of this kind must follow that setting too.

## Look at a place before it goes in
A check only finds what somebody thought of. So every new area, and every place whose ground, paths or shore changed, is also looked at, at a rider's eye height:
1. Add the streets and paths of the area to `cities/<city>/inspect.json`. Seawall sections are included by themselves.
2. Build the game with `npm run build`, install the browser driver with `npm install --no-save playwright`, then run `node tools/look-around.mjs <folder> --routes <words from the names>`. It rides along and saves pictures ahead and to the sides, twelve on a sheet, each with its coordinates. Keep that folder outside the repository.
3. Look at every sheet. Ask of each picture: does the ground bend or run into the water, does something float, sink, stick through or stop halfway, does it stand where people walk or face the wrong way, would someone who lives here believe it?
4. Look again with `--hour 22` and with `--weather rain`.
5. Run `node tools/check-ground.mjs` and `node tools/check-roam.mjs`. `SHOW=30` lists more places. To look at one of them, use `--at x,y,heading`.
A fault that you see and no check finds needs a new check.

## Make a better model

People, cars, boats, the seaplane, the helicopter, the bike and scooter, dogs, sea animals, trees and street furniture can all be replaced by something better. People and cars need it most. Each kind is a slot in [tools/models.json](tools/models.json): which files it has, what has to keep working, and how many triangles it may have.

1. Claim the task for that kind in [packs/game/tasks/](packs/game/tasks/), one kind at a time.
2. Change only the files of the slot, and keep the names that they export. The new model then shows up everywhere in the game.
3. Look at old and new side by side: `npm run compare-models -- people`. It needs [Playwright](https://playwright.dev), which it asks for, and writes `models.html`, which is never committed.
4. Do the [efficiency pass](#efficiency-pass) and open a pull request. GitHub makes the same page by itself, under "Artifacts" on the summary of the check "Models", so a reviewer can judge it in a minute: close by, from afar, by day and in the evening, on a computer and on a phone.

It goes in when it looks clearly better close by, no worse from afar, stays under the limit, and is [world class at its size](#world-class-at-its-size). One part of a model, finished, is a good size.

## Improve one building

1. Find the building's entry in `cities/<city>/landmarks.json`, or add one under its map name.
2. Set its colour, roof and style. The styles are in `pipeline/styles.py`.
3. For a hand-made model, copy `templates/landmark.js` to `cities/<city>/models/` and list its name under `_models`. `convention-centre.js` is a good example. Start the file with a comment that names the sources, their dates, what you measured, and which AI model made it: `3D made with: Claude Opus 5.6`, or `by hand`.
4. Run the pipeline steps that use it, then the checks.

## Give a city its local character

A city is more than its buildings. Every city follows the same short list, so that people find the kind of places that really are there.

**Shops and restaurants**

- [ ] The type of business and what it is known for are real, at the real address, with a source and a date.
- [ ] The name is invented: a playful twist on the original, by meaning or by sound. A well-known place is a parody that a local recognizes at a glance: the same look, making fun of it. Colours, style of lettering and layout of the sign may be close to the real one. Two things are always your own: the name, and the drawing of the emblem. Never copy, trace or rebuild a real logo, and never use the real name. Nobody may take it for the real shop. The maintainer has the last word.
- [ ] All places of a chain share one invented name. Look in the city's `shops.json` whether the chain has one already. That file has one entry per name: `name`, `kind` (a type from `src/city/shopfronts.js`), `line` (what it says below the name), `source`, `date`, and `at`, a list of places: street, house number, x, y and, if it differs there, the text on the sign. A well-known place may also have `front`, its own sign: `board`, `ink` and `frame` (colours), `font` (a lettering from `FONTS` in `src/city/shopfronts.js`), `case` (`upper` or `lower`), `space` between the letters, `stripes`, `emblem` (your own drawing as SVG paths in a box 100 high and `wide` wide: `d`, `ink` and, for a line instead of a filled shape, `line`), `awning`: false, `always`: true (never closes), and joke `posters` for its windows (`paper`, `ink` and up to four lines of `text`; `few` is the most that hang in one front). `neutral`: true next to `name` turns the sign into an ordinary one, in case a company complains. Jokes go at our own habits, never at the people who work there, and never say anything bad about the business. Then run `python3 pipeline/11_shops.py`.
- [ ] The real name appears nowhere in the project, also not in comments.

**Things to find**

- [ ] It is local: a custom, a story, food, art, music, nature or a small oddity. Not something that any city has.
- [ ] It has a source and a date, and the text is in your own words.
- [ ] It is shown with respect. Use the name that the people whose culture it is use themselves. Don't copy sacred or ceremonial things, or works of First Nations, without permission. Other artworks that stand visibly in public may be shown as they look: name title, artist and year, list the work in [CREDITS.md](CREDITS.md), leave out logos, and give it a switch that puts a plain shape in its place, like `PLAIN` in `cities/vancouver/models/public-art.js`.

**Yearly races**

- [ ] The course follows the published streets and is listed in `races.geojson`, the date rule in `races.json`. `python pipeline/10_races.py` turns both into what the game shows.
- [ ] A race has a plain name, such as "Spring 10K". No sponsors, no event brands, and nothing that suggests an organiser supports the game.
- [ ] Arches, flags and signs are our own design. Don't copy an organiser's map drawing, medal or bib.

Landmarks, streets, parks and stations keep their real names.

Two examples from Vancouver: where a street really has an ice cream shop known for unusual flavours, the game has one too, called something like "The Odd Scoop". And if there were a café named after a bird that gets up early, ours could be "The Second Mouse", on every corner where that café has a shop. The totem poles at Brockton Point are named as the work of First Nations carvers, with the Nation and the carver where a source gives them, and they are never a toy or a joke.

## Add a city

Open an issue with the form "I want to help" first, so that two people don't build the same place. Then follow the stages in [Build a city](docs/BUILD_A_CITY.md). These are the steps for the first two.

1. Copy `templates/city/` to `cities/<city>/`. In `city.json`, set the origin, the area and a coordinate system in metres.
2. List every data source in `sources.json` with its owner, survey date, licence and link. Its licence must allow anyone to reuse and share the data.
3. Install the Python packages with `pip install -r pipeline/requirements.txt`, then run the steps in number order with `CITY=<city>`.
4. Add local character, as described above.
5. Add the city to `public/places.json` with an honest label, and its tallest building to `city.json` as `tallest`.
6. Run all checks. Five more look at the shapes in the rebuilt data. The first four need the files that the Python steps leave on your computer, so `npm run check` can't include them:
   - `python pipeline/check_decks.py`: bridges, raised tracks and footbridges with impossible shapes
   - `python pipeline/check_land.py`: land that lies below the water
   - `python pipeline/check_lanes.py`: road paint that crosses, and posts or parked cars that stand in a lane
   - `python pipeline/check_quays.py`: the edge and height of the seawall, compared with the scan
   - `node tools/check-quays.mjs`: rides and walks every seawall section from end to end

   A finished city must stay under 500 MB.

Some steps still contain rules made for Vancouver, such as which neighbourhoods have brick buildings. Move such a rule into the city's own folder when you need a different one.

## Licence of what you submit

By submitting, you agree that your code is shared under the GNU Affero General Public License with our extra permission for game engines, and your city data under the Open Database License, and that you have the right to share it.

We thank everyone whose work goes in by name in [CREDITS.md](CREDITS.md). Add yourself in your pull request, or leave it out if you prefer. Please follow our [code of conduct](.github/CODE_OF_CONDUCT.md).
