# Real buildings from open photos

The shapes of ordinary buildings come from the map and the laser scan. How they look is mostly a guess. This page turns guesses into facts, one block at a time, in any city. It needs no 3D work.

**One good photo is worth more than twenty small ones.** Four photos from high up settled 57 buildings beside a park in Vancouver. Finding them, placing the camera and writing it all down took an agent under half an hour. Low houses behind trees are hard to see that way. For those, take the block street by street.

## 1. Choose a block

`npm run tasks -- --live` lists them. "One block" is a piece of street with up to 12 fronts, "One photo from high up" a whole neighbourhood. Each has a file of its own, so nobody gets in your way.

## 2. Find photos that you may use

- **The city's own records** first: year, kind of home, heritage list, permits, planning papers. They name the material, but rarely the shade. Never keep the names of owners.
- **Wikimedia Commons** for photos. A program reads the pages of categories (`/wiki/Category:`) and files (`/wiki/File:`), beginning with the category of the neighbourhood and those for aerial photos of the city. Its `robots.txt` closes the search and the interface under `/w/`, and `/wiki/Special:`.
- **A program looks only where programs are welcome.** Read the site's terms and all of its `robots.txt` before the first request. Send one request at a time, say openly what you are and never pretend to be a browser, and wait as long as the site asks. Does it name your kind of AI and refuse it? Then stay away. We lost 70 facts because programs had read sites that didn't want them. Flickr is closed to programs, so an agent neither searches there nor opens a link to it. A person can look and say what they see.
- Never Google Street View or Google Earth.
- Write down the page of the photo, who took it, and when. Photos stay out of the project.
- Look at a photo that a stranger sent only as [PHOTO_LINKS.md](PHOTO_LINKS.md) says.

## 3. Find the right building

From the street, a house number, a corner or a neighbour that you know tells you. From high up, let the program tell you. It needs only the files that are in the repository:

```
pip install numpy scipy shapely pyproj pillow
python tools/match_photo.py vancouver near 49.2915,-123.1410,150
python tools/match_photo.py vancouver fit photo.jpg --from -2100,300,60 --towards -900,200 --wide 50 "-1438,747@310,388,512" "-1426,788@402,455,-" ...
python tools/match_photo.py vancouver who photo.jpg 640,410 802,377
```

1. `near` lists the buildings around a place: a point inside each, `lat,lon` for your file, and the heights of its roofs.
2. Find five or six of them on the photo that you are sure about, near and far, left and right. Give `fit` the dots of their left edge, right edge and top, and `-` for what is hidden. Which roof do you mean, the tower or the hall below it? Add its height: `-1488,161,56@...`.
3. It finds where the camera stood, and draws our outlines over the photo. **Look at that picture.** Go on only when it says that everything fits.
4. `who` names the building at any dot, and the one behind it.

**It doesn't fit?** An edge that misses alone is often hidden behind a neighbour: give `-` for it. Otherwise two towers are mixed up, or a height is wrong in our map. So begin with the edges and add the tops later, and try it without the building that misses most. A height that is wrong is a find of its own: report it.

## 4. Read the colour

- Take the colour from a wall in even light, not from the sunny side or the shade. Photos are too strong: write it a little greyer. Brick comes out much too red, and evening sun turns white into cream.
- Compare it with a neighbour whose colour is known.
- Only what you see. The wall that the photo doesn't show, brick or plaster from far above, doors and balconies stay empty. You saw the row but not this house? Then it isn't seen.
- From more than about 2 km away, or where our outline doesn't sit on clear edges, a photo proves nothing.
- An old photo may show an old coat of paint. Its year stays with the fact, and a newer photo wins.

## 5. Write it down

One row for each building, in the file and with the first line that the ask names. An empty cell is fine, a wrong one isn't.

| It counts as | When |
|---|---|
| known | two photos by two people show the same |
| seen once | one photo. The game uses it, and goes on asking for a second one |
| a guess | nobody has seen it. It stays plain and fits its neighbours |

Do you know more than the wall? Doors and house numbers go into `cities/<city>/street/<area>.json` ([STREET-LEVEL.md](STREET-LEVEL.md)), the front of an apartment tower into `cities/<city>/fronts.json`, which explains itself in its first lines. Both are work of their own, apart from the rows.

## 6. Look again

`npm run tasks` checks the rows. Whoever builds the map puts them into the city. If you can build it yourself, stand where the photographer stood (`node tools/look-around.mjs`) and hold both pictures side by side.

**Is the same thing wrong on a whole row of buildings?** Then it is the rule that is wrong, not the houses. Improve the rule by kind and decade, in a pull request of its own.

Then name your three least certain rows. Look once more, or leave them out.
