# Light and shade

**Never light a place evenly. Never overdo it either.** Some contrast is what makes a street, a room or a landmark look real and beautiful. This holds for everything you build, inside and outside.

## What the game does by itself

You add no lamps for any of this, and it costs you nothing:

- **Sunny days:** the sun, its shadows, and blue shade.
- **Grey and rainy days:** light comes softly from above. Under a roof, an awning, a tree or a car it is darker, down to about half (`veiled()` in `src/core/shared.js`).
- **Shade is never one even tone.** Between tall buildings it is darker than on open ground, it opens up with height, and it is darkest at the foot of a wall (`skyOpen()`, `wallOpen()`).
- **Sunlit walls light the shade across the street** and make it a little warmer (`thrown()`). The game works out where the sun falls for the whole city each time the sun has moved (`src/world/shade.js`).
- **The edge of a shadow** is sharp close to what casts it and soft far below a tower (`castFar()`).
- **Every date has its own clear sky** (`src/life/skies.js`): where the clouds are, how golden a sunrise is, and on some mornings a little mist on the water. The same date always looks the same.
- **Fog** is a weather that people choose. It lies low, so towers and bridges stand out of it, it is thinner in the streets, and it lifts towards noon (`fogged()` in `src/core/shared.js`). Everything that uses `patch()` is in it by itself. A shader of your own calls `haze()` last, and one that only draws a light multiplies it by `exp(-fogOn(cameraPosition, place))`.
- **Where things touch** there is a narrow soft shade (`src/world/finish.js`), except on phones.
- **At night** street lamps and shop windows light what is near them, and the rest stays dark. Lamps make pools on the ground, and the light fades up the walls beside them (`src/world/lamps.js`, `lampLight()`). Unlit rooms are nearly black, and no two lit ones are the same. Dark paint is not a black hole: its smooth coat mirrors a little of the street (`node tools/check-dark-fronts.mjs`).

It works on true shapes only. So build the roof, the ledge and the awning, with their undersides, and don't paint shade onto a surface.

## Hints that you can measure

`node tools/views.mjs <folder>` compares the brightest tenth of each picture with its darkest tenth, in the light that a meter would see. It says `FLAT?` by day below 12 times. We measured the same in 24 photos of this city and 11 of rooms:

| Picture | Brightest against darkest tenth | Darkest tenth | Middle |
|---|---|---|---|
| Street, sunny | 35 to 160 times | .003 to .02 | .04 to .21 |
| Street, cloudy | 13 to 180 times, mostly over 25 | .004 to .03 | .10 to .47 |
| Room by day | 70 times and more | .001 to .013 | .01 to .24 |

1 is white, 0 is black. A view over open ground or water may stay below, a street or a room may not.

- **One strong source.** Say where the light comes from: the sun, a glass roof, a window, a row of lamps. It fades away from there.
- **By daylight, undersides get half the light of the tops, or less.** That goes for soffits, awnings and the bottoms of stairs. A ceiling with lamps that shine up at it is the exception.
- **A lamp that is on lights something.** Its light is seen on the wall or floor below, and falls off within a few metres.
- **Things stand on their shade.** Shelves, desks, columns and cars are darkest where they meet the floor.
- **Walls give their colour back.** Next to warm stone the shade is a little warm.
- **Nothing large is pure black or pure white.** You can still see what is in the shade.
- **Colours stay calm.** Most real things are muted. A wall of pure red or blue looks like a toy.

## When a place looks flat

1. Look at it at noon, on a cloudy day and at night. A fault that shows at one hour only is about light, not about your model.
2. Is its colour too pale? White paint is about .75, concrete .35, asphalt .08. Nothing is 1.
3. Is there a `glow` that should be a lamp? An even glow on a wall is the most common cause. Let it fade from where the lamp hangs, as the Marine Building does.
4. Is the underside missing? Then there is nothing that could lie in shade.
5. Only then change the light itself, and for every place at once: `src/world/sky.js` for the day, `src/world/lamps.js` for the night. Never for one place alone.

How rooms are lit: [ROOMS.md](ROOMS.md).
