# True Scale Earth

Created by **Isaiah Macadam**\
[GitHub](https://github.com/isaiahmacadam) · [X](https://x.com/casualisaiah) · [Instagram](https://www.instagram.com/casualisaiah)

Ride or walk through a real city, built to true scale, in your web browser. There is nothing to install. The first city is Vancouver, Canada.

**Play:** https://truescale.earth/

## Why

So that anyone can explore a place in detail before going there, plan a visit, or go back to a street they grew up on. It is meant to make real travel better, not to replace it.

True Scale Earth was planned as open source from the start. The code, the city data and the checks are built so that anyone can read them, use them, improve them and add a city.

## How to play

| | Keyboard | Touch | Controller |
|---|---|---|---|
| Pedal, brake, steer | `W`, `S`, `A` and `D` | Left thumb, the further the faster | Left stick, the further the faster. Or `RT` and `LT` |
| Walk, run, sprint | `R` switches walk and run, `Shift` goes faster | How far the left thumb is pushed | How far the left stick is pushed, `RB` sprints |
| Sharp turn | `Q` and `E` | Left thumb past the edge of the ring | `LB` |
| Look around | Arrow keys, or hold a mouse button and drag. With "Lock camera to mouse" in the Settings, just move the mouse | Drag on the right | Right stick |
| Jump | `Space` | Jump button | `A` |
| 30 or 45 km/h | `R` | Vehicle button, then the speed | `X` |
| Boost | Hold `Shift` | Boost button | `RB` |
| Walk or ride | `F` | Vehicle button | D-pad left |
| Next way of getting around | `V` | Vehicle button | `Y` |
| Fly a seaplane, any at the docks by the convention centre | `V` to board and to get out, `W` for the run and the up arrow to take off, up and down arrows move the nose, `W` and `S` move the throttle and it stays there, `A` and `D` turn, `Q` and `E` turn steeply, both keys of a side turn steepest, `Space` held with the up or down arrow climbs or dives almost straight, as long as there is speed for it, `C` changes the view. It lands on water and on any ground, and takes off again from water and grass | Left thumb for the nose and turns, a throttle lever on the right, Bold for steep climbs and dives | `Y` to board and to get out, `RT` for the run, the left stick moves the nose and turns, `RT` and `LT` move the throttle, `A` held climbs and dives steeply, press the right stick to change the view |
| Fly the helicopter at the harbour heliport, behind the rail yard | `V` to board and to get out, `W` up, `S` down, let go to hover, up and down arrows fly ahead and back, `A` and `D` turn, `Q` and `E` bank and slide, both keys of a side bank steepest, `Space` held makes every move bolder, `Shift` goes much faster, `C` changes the view. It lands on anything flat: water, streets, roofs | Left thumb flies ahead, back and round, a lever on the right goes up and down and returns to hovering, Bold held makes every move bolder | `Y` to board and to get out, `RT` up, `LT` down, let go to hover, the left stick flies ahead, back and round, `LB` banks, `A` held makes every move bolder, `RB` goes much faster |
| Take a motorboat out: one lies at every dock you can walk onto, beside a coral sign | `V` to board, and to get out at any dock or beach, `W` to go, `S` to slow down and back up, `A` and `D` steer, `Q` and `E` steer hard, `Shift` goes much faster, `R` changes the speed, `C` changes the view. Up a beach it slides and stays | Left thumb goes and steers, the vehicle button gets you out | Left stick goes and steers, `RB` goes much faster, `Y` to get in and out |
| Swim: walk into the sea from any beach, or fall in anywhere | As on foot, `Shift` swims faster. `V` brings you back to the nearest land, `Space` climbs onto a dock, a raft or a low edge in front of you | Left thumb swims, two buttons at the top: Back to land and Climb out | Left stick swims, `RB` faster, `Y` back to land, `A` climbs out |
| Map, then tap a street to go there | `M` | Small map | `View` button, then move the map under the cross and press `A` |
| Flashlight or lamp, after dark | `L` | Vehicle button, then the light | D-pad up |
| Take in the view: everything on the screen steps aside until you move | `T` | Menu, then View | D-pad down |
| Sit down, beside a bench or a beach log | `T` | Tap Sit down | D-pad down |
| Pause, look around, and read where you are for a picture | `Esc` or `P` | Menu, then Pause | `Menu` button, then Pause |
| Back to the street | `Backspace` | Menu, then To street | `Menu` button, then To street |

Time of day, rain, graphics quality and resolution are in the menus at the top, on a phone behind the menu button. A phone always plays sideways: if its screen doesn't turn, the game does. On a phone, add the page to your home screen to play full screen.

A game controller works over Bluetooth in Safari and Chrome. Press a button on it and the game names its buttons. If nothing happens, Controls in the Settings says what is wrong: some apps that show a page inside their own window keep controllers away from it.

## Getting started

What we'd love most is **real details**: the right railing, the true colour of a door, the lamp that really hangs there. **Quality over quantity:** everything that goes in is world class, without compromise, however small. If a piece doesn't get there at its size, make it smaller, or simpler with less detail, and get that exactly right. [How we judge it](CONTRIBUTING.md#world-class-at-its-size)

- **See the city:** open https://truescale.earth/ on a computer, tablet or phone.
- **Help without writing code:** the [page for contributors](https://truescale.earth/contribute/) shows where photos are wanted.
- **Build with your own AI agent:** give it this repository and tell it to read [AGENTS.md](AGENTS.md) first. `npm run tasks` lists small tasks that are ready to start.
- **Write code yourself:** [CONTRIBUTING.md](CONTRIBUTING.md) has the rules and the checks.

**This repository stores no images or videos.** Everything you see in the game is made with code, and photos are shared as links. Only the people in the city may have small [picture textures](docs/PEOPLE_TEXTURES.md). That keeps the project small and leaves photos with the people who took them.

You need [Node.js](https://nodejs.org) 22 or newer to run it on your computer:

```
git clone https://github.com/isaiahmacadam/true-scale-earth
cd true-scale-earth
npm ci
npm run dev
```

Then open the address that it prints. The city data is included.

## What comes next

More landmarks and building fronts, and smoother ground along the seawall and in Stanley Park. Later the rest of Vancouver and other cities.

## Help build it

You don't need to write code. The most useful gift is a link to your own photos of a street or building, with the place and the date. The [page for contributors](https://truescale.earth/contribute/) shows where photos are wanted and what your own AI agent could build. The details are in [CONTRIBUTING.md](CONTRIBUTING.md).

## What is real and what is a guess

This is an early version. The map is about 60 square kilometres, water included: downtown, Stanley Park, False Creek, most of Kitsilano and the streets around Broadway.

- **Measured:** the ground, the position and height of buildings, streets, bridges and shorelines. They come from a 2016 laser scan and from open maps, in real metres. Street trees come from the city's own list. Where trees crowd a street, some are hidden, and a setting shows them all.
- **Mostly guessed:** colours and materials. Of 24,764 buildings, 473 have a recorded or checked colour or material. The other 98% have a believable guess. Windows and shop fronts are invented.
- **Made by hand:** more than 50 landmarks and places, such as the convention centre, BC Place and Science World. Other landmarks still have simple shapes.
- **Missing or rough:** almost all interiors, and the SkyTrain below the ground. Some bridge joints have small bumps. Newer buildings may be missing.
- **Tested on:** few devices so far. If it runs badly on yours, please tell us which device you have.

The game says where its data comes from under "About and sources".

## Privacy and comfort

No accounts, no ads, and nobody is tracked. Your settings stay on your own device, and so does what you write under "Report something" until you pass it on yourself. The sheet shows everything that goes along. "Send" on the website puts it into a private inbox at Cloudflare that only the maintainer reads. The inbox keeps no name and no address, and deletes everything after 180 days. The website's host, Cloudflare, sees visits as any host does, and its own measuring of visitors is switched off. We count visits with [GoatCounter](https://www.goatcounter.com), so that we know how many people come, and we count how often start is pressed. Once for each visit, after a minute or so of riding, we also count how smoothly the game ran, in coarse steps: pictures a second, stalls, graphics level, and the kind of device and browser. Each time the page opens we count whether the visit before it broke off, by kind of device and version of Safari. It sets no cookie and keeps no address, only sums: how many visits, starts, rides and breaks of each kind, from which countries and with which kinds of browser. It learns nothing else about what you do in the game, nor where in the city you are. If your browser asks for privacy (Global Privacy Control or Do Not Track), your visit isn't counted.

Dragging with the mouse and the arrow keys both look around. "Lock camera to mouse" in the Settings makes the view follow the mouse without holding a button, and it is off at first. The arrow keys can be switched off under Controls, and you can turn motion effects down. Keys can't be changed yet, but that is planned.

## Other commands

```
npm run build    makes the finished website in dist/
npm test         runs the tests
npm run check    runs the other checks (about 20 minutes)
npm run speed    counts what the graphics card has to draw (needs Chrome, after npm run build)
```

You only need the Python steps in `pipeline/` to rebuild a city, and they download many gigabytes.

## Licence

The code is under the [GNU Affero General Public License](LICENSE), with [additional terms](LICENSE-EXCEPTION.md): the credit "Created by Isaiah Macadam" stays visible in every copy, and game engines are allowed. The city data is under the [Open Database License](LICENSE-DATA.md). In short: use both for anything and keep the credits. If you publish something with our code in it, its whole source code has to be open under the same licence. [Using it in something of your own](CONTRIBUTING.md#using-it-in-something-of-your-own) says it in plain words. All sources are in [CREDITS.md](CREDITS.md). These licences don't cover names and logos, neither the project's own nor anyone else's.

Making a film? Go ahead. [Credit True Scale Earth, and don't present it as official](LICENSE-EXCEPTION.md#films-videos-streams-and-pictures).

Copyright © 2026 Isaiah Macadam and contributors.

Most of the code is written by AI agents and directed by people. This project is not connected to the City of Vancouver or to any place shown in the game.
