# Picture textures for people

Everything in the game is made in code, and no pictures are stored in the project. **There is one exception: the people in the city.** Their faces, hair, skin, clothes, shoes and accessories may have picture textures. In a test, a face texture of 56 KB made a person look much better and cost no drawing time that could be measured on a computer.

Nothing else may use one: no building, sign, street, tree, animal or vehicle, and no photo of a place. `node tools/check-images.mjs` refuses a picture anywhere else, and code outside the people that loads one.

## What they are for

Believable, detailed, naturally proportioned people with expressive faces, real-looking clothes and convincing movement. A texture adds what shapes can't hold: brows, lips, the tone of skin, a weave, a seam, wear on a shoe.

- **It must not lead into the uncanny valley.** No overly smooth faces and no skin like plastic. The style is in [Better people](../packs/game/tasks/better-people.md).
- **Don't paint light or shadow into it.** The sun and the lamps of the game do that, or a face looks lit from two sides.
- **Shape comes first.** A texture never replaces a nose, a collar or a fold.
- **Every person also has to look right without it.** The game shows the plain face until the texture is there, and leaves textures out where memory is short.

## The files

| | |
|---|---|
| Where | `public/people/<name>.webp` or `.ktx2`, small letters, digits and hyphens. No other folder and no other format, and never inside code or a model |
| Record | `public/people/<name>.json` beside each one, see below |
| Size of a file | The goal is at most **64 KB**. More is possible when you can see the difference and have measured it: then `why` in the record says both. At most 1,000 KB |
| Size of a picture | At most 2,048 dots on a side. Several faces or clothes share one picture (an atlas), so that everybody is still drawn as copies of one shape |
| Memory, all of them together | At most **16 MB on phones and 64 MB on computers** |

**Memory is not the size of the file.** On the graphics card a `.webp` is unpacked: width times height times 4 bytes, and a third more for the smaller copies that are shown from far away. A face of 512 x 512 takes 1.4 MB there, one of 1,024 x 1,024 takes 5.6 MB, however small the file is. So a phone holds eleven faces of 512, or two of 1,024. A `.ktx2` (Basis) stays packed on the card and takes a quarter of that. It needs a decoder, which is a new part of the program, so it needs the maintainer's yes first. The check works all this out from the pictures.

More textures than fit at once? Then the game has to let go of one before it loads the next. Write how many it holds into `public/people/load.json`, and let the code read the number from there: `{ "atOnce": { "phone": 8, "computer": 40 } }`. The check then counts that many of the largest.

## The record

```json
{
  "for": "face",
  "by": "Robin Example",
  "made": "Painted by hand in Krita 5.2 over the unwrapped head",
  "source": "own work",
  "licence": "CC0-1.0",
  "shows": "nobody real",
  "on": ["phone", "computer"]
}
```

| Field | What goes in |
|---|---|
| `for` | `face`, `hair`, `skin`, `clothing`, `footwear`, `accessory`, or `atlas` for several |
| `by` | Who made it: a name, or a name on GitHub |
| `made` | How, and with which program or AI model and version |
| `source` | `own work`, or the link where you found it. With a link also `looked`, the day on which you read the licence there, and a line in `CREDITS.md` with the file's name |
| `licence` | `CC0-1.0`, `public domain`, `CC-BY-4.0`, `MIT`, or for your own work also `AGPL-3.0-or-later`, the licence of the code. Everybody may copy and sell this project, so "royalty free", "no business" and "no changes" don't fit |
| `copyright` | Only with `MIT`: the copyright line of the original, word for word, such as `Copyright (c) 2020 Someone`. The same line and the whole licence text also go into `public/licences.txt`, which comes with the game. That holds for a shape under that licence too |
| `shows` | `nobody real`. If you used photos of a person: `made from photos of a person who agreed`, and `consent` says when and how they agreed and who keeps it. Leave out their name |
| `on` | For which devices. Without it, both |
| `why` | Only above 64 KB: what it adds that you can see, and what you measured |

- **Nobody real is recognizable,** also with consent: no celebrity, no neighbour, no scan of one person's face as it is.
- **Made with an image generator?** Say which one. Its terms must let everybody pass the picture on, and it must not be asked for a real person, an artist's style or a brand.
- **No logos, brands or slogans** on clothes, shoes and bags.
- **Nothing hidden in the file.** Save it without EXIF and XMP, which can hold names and places.

## How the game loads them

1. **Never before the ride has begun.** The download at the start, the program at the start, the triangles and the draw calls keep their limits, see [Budgets](PATTERNS.md#budgets). Textures get nothing extra there.
2. **When somebody comes close,** one after the other. On a phone only one is unpacked at a time.
3. **Kept while they are needed,** then let go with `dispose()`. Coming back doesn't download again.
4. **Smaller versions for further away.** Graphics levels may choose a smaller one, but a face has the same look on every level.
5. **Only the code of the people loads them:** `src/world/person.js` with its parts `person-*.js`, `figures.js`, `bodies.js` and `src/life/wardrobe.js`. Loaders that come with three.js are fine, another library is not.

**On a phone that ran out of memory they stay away.** `game.spare` is 0 on an ordinary day. After a crash it is 1 or 2, and the game starts lighter. While it is above 0, load no texture and keep the plain faces. A phone gets textures only after somebody has tried them on a real one, see below. Until then the record says `"on": ["computer"]`.

**Phone trial on the test website only.** With both `SITE=1` and `TEST=1`, Vancouver tries up to eight outfits from the same files at 256 × 256 after the ride starts. Up to two close shapes (within 11 m) and six middle ones (within 33 m) share a batch with simpler shapes out to 70 m. As on computers, a walker can gain detail in view as files arrive. The distant figure wears the colours of the chosen outfit. Use `?person=old` for the control. Recovery visits keep the original crowd. The records still describe release builds.

## Measure before it goes to everybody

Measurements decide, not taste alone. One person with a texture may go in as a guest. Before many people get one, the pull request shows, with and without the textures, at the same place and hour:

- a full sidewalk on a computer and on a real phone: `npm run speed -- --fps` with the frame time, and how many people were in view;
- the memory after ten minutes of riding, and whether it keeps growing;
- pictures from one metre, from three metres and from across the street, by day, at night and in rain.

If a crowd gets slower, or a phone runs short, the textures get smaller. No limit gets larger.
