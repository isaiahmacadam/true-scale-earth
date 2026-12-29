# How to help

True Scale Earth was created by [Isaiah Macadam](https://github.com/isaiahmacadam) and grows with everyone who adds to it. Your own work is credited to you.

This guide is for people and for their AI agents. The same rules apply to both. The person who submits is responsible for the result. AI help of any kind must come from a model in [APPROVED_MODELS.md](APPROVED_MODELS.md): Claude Opus 5.6, GPT Astra 6.3, Claude Fable above 5.2, or later. You need no AI to share a detail or a photo.

What we'd love most is **real details**: the right railing, the true colour of a door, the lamp that really hangs there. **Quality over quantity:** everything that goes in is world class, without compromise, however small. If a piece doesn't get there at its size, make it smaller, or simpler with less detail, and get that exactly right. So pick one ask and stay with it, and go on only when it passes [the comparison below](#world-class-at-its-size). We decline large bulk submissions.

**This repository stores no images or videos.** Surfaces, signs and icons are made with code, and photos are shared as links. That keeps the project small and quick to download, and photos stay with the people who took them. A check refuses picture files, also ones hidden inside other files. There is one exception: the people in the city may have small textures, under the rules in [PEOPLE_TEXTURES.md](docs/PEOPLE_TEXTURES.md).

## Ways to help

1. **Photos, no code.** [Send them here](https://truescale.earth/photos/), no account needed. Or, if they are online already: open a new issue, choose "Photo links", and paste links to photos you took. If you like, say where, when and in which direction you were looking. Please don't upload picture or video files. We look at the photos to get shapes and colours right. They never go into the game. See [Which photo links we open](#which-photo-links-we-open).
2. **Code or data.** Make your change in your own copy (a "fork") and offer it to us (a "pull request"). Small, finished changes get accepted fastest. For anything big, open an issue first. New here? Run `npm run tasks` for small tasks that are ready to start, or look for issues labelled "good first issue".

**Or just tell your agent what you want.** Open a chat with it in a copy of this project and say "I want to build Kitsilano", "I want to fix this lamp" or "How can I help?". It knows the way from [AGENTS.md](AGENTS.md), answers your questions and looks after the rules.

**Lend us your AI agent.** Work that is ready to start is cut into small tasks. Run `npm run tasks`, pick one, claim it with the form "I want to help", and give your agent the text in [packs/README.md](packs/README.md). It uses your own account and usage, and you stay in charge of the result.

**A small, fun start:** what do people in your city do together outdoors? Add it to `cities/<city>/events.json`: a kind of event the game knows (`run`, `dogs`, `taichi`, `yoga`, `swim`), the days, hours and season, a path or a lawn where it fits, and an invented name. `node --test tests/events.test.js` tells you whether the list can be read.

**Or tell us a joke only locals get:** `cities/<city>/lines.json` holds what people say in passing. Tease the habits everybody shares: the weather, the rent, the bridge that is always blamed. Never how somebody looks, speaks or lives, and no real people or businesses. `node --test tests/lines.test.js` checks the file.

**Or something that happens to you there:** `cities/<city>/encounters.json` lists small encounters between animals and people. They come one at a time with long pauses, so every new one makes the city less predictable and never busier. `node --test tests/director.test.js` checks the file.

**Or dress it up for a day your people celebrate:** lights and decorations go up and come down by the date, one file for each holiday, `cities/<city>/festive/<id>.json`. Choose the days that belong to your city, not only the ones everybody knows. [docs/HOLIDAYS.md](docs/HOLIDAYS.md) shows how, and [Vancouver's list](packs/vancouver/holidays/README.md) is open, from Lunar New Year to Halloween.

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

**A standard is in your way?** Ask for a change with the form [Change a standard](https://github.com/isaiahmacadam/true-scale-earth/issues/new?template=standard.yml). Every rule here can be questioned, and [a person decides](docs/REVIEWS.md#a-standard-is-in-your-way). Until then a check may mark work that goes against it, so send in the part that fits meanwhile.

**One person per task.** Claim it before you start. [How claims work](docs/REVIEWS.md#one-person-per-task)

## Which photo links we open

1. **Best:** [Wikimedia Commons](https://commons.wikimedia.org) or [Mapillary](https://www.mapillary.com). Anyone can check them, and they stay online. [How an agent looks for photos](docs/REAL_BUILDINGS.md#2-find-photos-that-you-may-use) without bothering a site.
2. **Also fine:** a Google Drive folder, or Dropbox links to single photos. Set them so that anyone with the link can view, without signing in.
3. **Welcome too:** Google Photos, iCloud and Flickr links. A person opens these by hand, so an answer takes longer.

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
| `npm run build` | makes the finished website, which the next two look at | about a minute, or 5 seconds when neither the map nor the code for tiles has changed |
| `npm run check -- --as-on-main` | checks pictures, sources, names and sizes, then rides through the whole city | 20 minutes |
| `npm run speed` | counts what the graphics card has to draw | 5 minutes |

While you work, `npm run check -- --as-on-main --no-rides` leaves out the rides and takes 5 to 10 minutes on a small computer. For a long time it says nothing while it walks to every dock, so let it run. If you changed only texts, sounds or tests, that and `npm test` are enough, and the rest runs on GitHub.

The same checks run by themselves on every pull request, free of charge. `main` still has some faults, and you are only stopped by what is new or has become worse. To see the same on your computer, put `node tools/on-main.mjs` in front, as in `node tools/on-main.mjs node tools/check.mjs --as-on-main --no-rides`. When something is found, it runs the check on `main` too and names only what comes from your change. A pull request is read once the rest passes. Other contributors and trusted helpers decide, not one person: [Who lets what in](docs/REVIEWS.md) says how many have to agree. Please review one entry for each one that you send. A submission that skips this list may be closed, with a short note on what is missing.

- [ ] It does one thing, follows a [pattern](docs/PATTERNS.md), and you tried it in the game.
- [ ] Every new fact about the real world has a source and a date. Guesses are marked as guesses.
- [ ] No picture or video files (except [textures for people](docs/PEOPLE_TEXTURES.md), each with its record), real business names, logos, private details or keys. That includes your commit messages and the text of the pull request: leave out links to your chats with an AI, other people's names and email addresses. Everybody can read them, and GitHub keeps them.
- [ ] Nothing comes from Google Street View, Google Earth or another source that doesn't allow it.
- [ ] The line "AI model" in the form names every AI that helped, or says `none`. For 3D made with AI, your commits and the landmark file name it too. All of them are in [APPROVED_MODELS.md](APPROVED_MODELS.md).
- [ ] If you changed how something looks, link to a before and an after picture.
- [ ] If you changed how something is drawn, do the [efficiency pass](#efficiency-pass) and paste its table. If you have a graphics card, add the frame rate before and after, and your device. It may cost at most 5%, and the [budgets](docs/PATTERNS.md#budgets) are firm.
- [ ] Menus work with a keyboard, text is easy to read, and movement respects "reduce motion".

## Try to prove it wrong

Accuracy comes first, so whoever builds a place tests it like somebody who doubts it. Agents do this by themselves, before the work is sent in.

1. **Which data is there?** Look for official lists, scans and maps of what you built: outlines, heights, trees, lamps, crossings. What they know is used, not drawn by eye.
2. **Compare all of it.** `python tools/check_shapes.py <city>` holds buildings and ground against the laser scan, `python tools/check_lists.py <city>` holds trees and lamps against the city's lists. Your place must not add a line to what they find on `main`.
3. **Then pick five things at random,** not the five you are sure of: a height, a position, a colour, a number of windows, a tree. Go back to the source, not to your notes, and try to show that each is wrong. Is it a small piece? Then take everything there is. How far off is still right stands in [One world](docs/ONE_WORLD.md#shapes-match-what-was-measured).
4. **One was wrong? Repair it, look for the same mistake in the rest, and pick five new ones,** until five in a row are right. It was wrong before you came? Repair it too, or report it, and don't count it as right.
5. **Write down the last five** in the pull request, each with its source and both values: "height of the corner house 12.4 m, scan 12.1 m". Something can't be checked? Say so and mark it as an estimate. That is a good answer.

A reviewer repeats one of the five, and the two checks run again on GitHub.

## Version numbers

Nobody writes a version number. When the website is built, `tools/number.mjs` counts them from the project's history:

- **The game**, such as `Version 1.51`: every change that is taken in raises the last number by one. The maintainer raises the first one for a great step, in `package.json`. The last one never starts over.
- **Every city** counts only the changes in `cities/<city>/` and `public/data/<city>/`, and keeps its own date, because every city grows at its own pace. A new city counts from its first day.

So put what belongs to one city into that city's folders. Then it counts for the right place. Your line in [CHANGELOG.md](CHANGELOG.md) is what players read under "What's new". A build on your own computer says `Test` and the short name of its last commit instead of a number.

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
4. **Photo model:** a model computed from many photos ([photogrammetry](docs/DATA_SOURCES.md#photogrammetry)), placed in real coordinates and compared with the laser scan. Write down the largest difference you found.

## Keep it true

People use this game to get to know real places, so nobody may misrepresent one. Every place is welcome, also a small town without a laser scan. [One world, many regions](docs/ONE_WORLD.md) says on one page what lets all of them fit together.

**How sure are we?** `public/places.json` gives every area one label, and the game can show it:

| Label | What it means |
|---|---|
| **Measured** | Buildings and ground were compared with an official laser scan |
| **Mapped** | Outlines come from official maps, heights were not measured |
| **Estimated** | Shapes come from photos and descriptions |

Look for a scan before you settle for less. Canada publishes [free ones](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) for many small towns too, including Tofino and Port Hardy.

**The rules**

- **Shapes:** `python tools/check_shapes.py <city>` downloads the official scan and compares. The middle roof height of a building may be at most 2 m off, and 95% of the open ground at most 1 m.
- **Trees and lamps:** where the city publishes a list, they stand where it says. `python tools/check_lists.py <city>` compares: in no square of 100 m may more than a quarter be missing.
- **Sizes:** every kind of object has a normal size in [tools/classes.json](tools/classes.json), so a house can't be as small as a car. Players can only ride the vehicles listed there.
- **Exceptions:** a real thing that breaks a rule, such as a giant roadside statue or a tower newer than the scan, goes in `cities/<city>/exceptions.json` with a reason, a source and a date.
- **Facts:** each one has a source and a date, or is marked as a guess.
- **Looks:** colours and styles need links to photos by at least two different people, listed as `photos` with `link`, `by`, `date`, `seen` (when you looked) and `learned` (what the photo shows, in your own words).
- **No street prettier than it is, and none worse:** where people have little, show it as it is, with dignity: worn walls, closed shutters, belongings on the sidewalk, and the people as neighbours, never as a joke or a sight. No flower boxes, café tables or fresh paint that aren't there. How it is done for East Hastings in Vancouver: [docs/OLD-STREETS.md](docs/OLD-STREETS.md).
- **Plants:** each city gets the trees that grow in its climate, from official tree data where it exists. Planted exotics are fine where they really stand.
- **Names:** `places.json` records who added what. A place counts as **checked** only when a second person who knows it well confirms it in public, with a link.
- **Start small:** your first pull requests improve a building or a street. Whole places come after that.
- **Checks stay apart:** a change to a check, a limit or a normal size goes in its own pull request, never together with a place.

**What the automatic checks can't see:** wrong colours or materials, something left out, an invented source or photo, changes since the scan, and stories or customs that are false or disrespectful. People check those, so say clearly what you are unsure about.

**When something is wrong anyway,** use the form "A real detail, or something wrong". Once a report is confirmed, the label drops one step until it is fixed. The maintainer can hide a place or put back its last checked version within minutes. Honest mistakes are normal. We stop accepting work from anyone who misrepresents a place on purpose more than once.

## A report stands for a kind of fault

When somebody reports a fault, it is an example. Find the cause, fix it where it starts, look for the same fault on the whole map, and add a check so that it can't come back.

**[Faults we met, and how not to repeat them](docs/COMMON_FAULTS.md)** lists every kind so far: what it looks like, why it happens, what to do instead, and which check finds it. Read the part that fits your work before you start. Did your work teach you something new? One line for it goes into the same pull request, so the page grows by itself and the next person starts where you stopped. Is a line there wrong or out of date? [Anybody can correct it](docs/COMMON_FAULTS.md#a-line-is-wrong-or-out-of-date).

## Keep the view comfortable

Nobody should feel queasy. This holds for every way of getting around:

- On foot the camera never rolls, and the horizon stays level wherever it can.
- Bobbing and shaking stay so small that you notice them only when they are gone.
- The camera makes no sudden move that the player did not cause. Every move starts and stops softly.
- Nothing shakes, neither the camera nor a vehicle. Rough ground is a place, not a clock: use `uneven()` and `Springs` in `src/play/springs.js`, so that a vehicle rolls softly over bumps that lie there, and stands still when it stands. Danger is told by heavy controls, a sinking nose and a change of sound.
- Anything beyond what the player steers is optional. The setting "Steady camera" switches all of it off: bobbing, the bumps of rough ground, leaning into corners, the wider view at speed, the look up and down stairs, the one deep breath while taking in the view, the opening flight and the autopilot. It is on from the start for people whose device asks for reduced motion. A new effect of this kind must follow that setting too.

## Look at a place before it goes in
A check only finds what somebody thought of. So every new area, and every place whose ground, paths or shore changed, is also looked at, at a rider's eye height:
1. Add the streets and paths of the area to `cities/<city>/inspect.json`. Seawall sections are included by themselves.
2. Build the game with `npm run build`, install the browser driver with `npm install --no-save playwright`, then run `node tools/look-around.mjs <folder> --routes <words from the names>`. It rides along and saves pictures ahead and to the sides, twelve on a sheet, each with its coordinates. Keep that folder outside the repository.
3. Look at every sheet. Ask of each picture: does the ground bend or run into the water, does something float, sink, stick through or stop halfway, does it stand where people walk or face the wrong way, would someone who lives here believe it?
4. Look again with `--hour 22` and with `--weather rain`.
5. Run `node tools/check-ground.mjs` and `node tools/check-roam.mjs`. `SHOW=30` lists more places. To look at one of them, use `--at x,y,heading`.
A fault that you see and no check finds needs [a new check](docs/COMMON_FAULTS.md#you-found-a-kind-that-isnt-here).

## Make a better model

People, cars, boats, the seaplane, the helicopter, the bike and scooter, dogs, sea animals, trees and street furniture can all be replaced by something better. `npm run tasks -- --give large --live` picks one that is free and says why it is worth the time. Each kind is a slot in [tools/models.json](tools/models.json): which files it has, what has to keep working, and how many triangles it may have.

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
6. Run all checks. Eight more look at the shapes in the rebuilt data. The first seven need the files that the Python steps leave on your computer, so `npm run check` can't include them:
   - `python pipeline/check_decks.py`: bridges, raised tracks and footbridges with impossible shapes
   - `python pipeline/check_bridges.py`: the places where bridges, ramps and raised walkways meet the ground, houses and each other
   - `python pipeline/check_land.py`: land that lies below the water
   - `python pipeline/check_sunk.py`: level ground that sinks towards the wall of a house, compared with the laser scan
   - `python pipeline/check_lanes.py`: road paint that crosses, and posts or parked cars that stand in a lane
   - `python pipeline/check_quays.py`: the edge and height of the seawall, compared with the scan
   - `python pipeline/check_treetops.py`: trees on roofs and plazas that stand there as rooms with windows
   - `node tools/check-quays.mjs`: rides and walks every seawall section from end to end

   A finished city must stay under 500 MB.

Some steps still contain rules made for Vancouver, such as which neighbourhoods have brick buildings. Move such a rule into the city's own folder when you need a different one.

## Using it in something of your own

Go ahead. It is free, also for paid work, and you don't have to ask.

**What the licences ask for:** the credit "Created by Isaiah Macadam" stays where people can see it, with its link, and your version says that it is a changed one. If you publish something with our code in it, also as a website, its whole source code is open to its users under the same licence, not only the part that came from here. So whoever buys it may pass it on. A game engine such as Unreal or Unity is excepted. City data that you changed and publish is shared under its own licence. Films, streams and pictures of the game are welcome, also for money, with a credit line and not presented as official. What you use only for yourself asks for nothing. The exact words count: [code](LICENSE), [additional terms](LICENSE-EXCEPTION.md), [city data](LICENSE-DATA.md). Models of public artworks, and what others made, are listed in [CREDITS.md](CREDITS.md).

**What we'd love, and nobody has to do:** did you make something better, such as a smoother wave or a truer tree? Send it back here, so that everyone who builds on it gets it too. And did you build something that belongs on our map, such as the houses of your own street? We'd love to have it, and you'd be credited by name. Your agent may offer that, and prepare it for you. It is a friendly question and no more. Whoever has given something, or says no, isn't asked again. To remember that, your agent keeps a small file, `.invite.json`, in your copy of the project. It is never sent anywhere, and you can delete it.

## Licence of what you submit

By submitting, you agree that your code is shared under the GNU Affero General Public License with our extra permission for game engines, and your city data under the Open Database License, a texture for people under the licence that its record names, and that you have the right to share it. You keep the rights to your work, and you also allow Isaiah Macadam to release it as part of True Scale Earth under other terms, including paid versions, for example to help fund the project.

We thank everyone whose work goes in by name in [CREDITS.md](CREDITS.md). Add yourself in your pull request, or leave it out if you prefer. Please follow our [code of conduct](.github/CODE_OF_CONDUCT.md).
