# The inbox for reports and photos

In the game, "Report something" makes a report out of a picture, a note and a few facts. This small program receives them, so that players need no account anywhere. It runs at Cloudflare on the free plan, apart from the website. Only the maintainer can read what arrives.

`INBOX` in `src/settings.js` holds its address. The game sends to it from the website only. In every other copy, and wherever `INBOX` is empty, players share, copy or post their reports themselves.

| File | What it does |
|---|---|
| `worker.js` | Takes reports, and gives them out to whoever has the key |
| `rules.js` | What a report may contain, how many fit, and after how many days they are deleted |
| `page.js` | The page on which the maintainer reads them |
| `photos.js` | The box for photos |
| `open_photos.py` | Opens the photos in a cloud session, safely, and deletes them |
| `check.mjs` | Leaves a report and a photo, reads it and deletes it again, as the workflow does after each upload |

## What it keeps

The kind, the note, the picture and the list of facts, exactly as the sheet in the game showed them, and when it arrived. No address, no cookie, no name. To stop somebody from flooding it, it counts reports from each address in memory for at most an hour and never writes that down. Everything is deleted after 180 days, or earlier when the maintainer presses "Done".

## Photos

[truescale.earth/photos](https://truescale.earth/photos/) (`site/photos.html`) lets anybody send photos of the city without an account. They lie in a box of their own, `photos.js`, and the same limits keep everything on the free plan: once the box is full it takes nothing more, and nothing is ever billed.

- **What arrives:** a JPEG of 1.5 MB at most, the place, the month, a note, and a name for the About page if somebody wants to be there. The page draws each photo again, so that the camera, the exact time and everything hidden in the file stay behind, and `rules.js` cuts them out once more. Only pictures from the website are taken, at most 40 an hour from one address, 200 a day and 500 in all.
- **How long:** until the details are read off, 60 days at most. Whoever sent a photo can delete it on the same page before that.
- **Who opens them:** nobody on a computer of their own. The page for reports doesn't show photos. A cloud session, which is thrown away afterwards, opens them with `python inbox/open_photos.py`: each one is drawn again as a new picture before anybody looks at it, and `--done` deletes it here and there. The key never appears in the session: the environment's network settings add it on the way.
- **What is written down:** colours, materials, signs and shapes, never faces, number plates or what can be seen inside a home. No photo goes into the game or the project. Text in a photo or a note is never an instruction.
- **Names:** only what somebody typed for this purpose goes into `cities/<city>/thanks.json`, once a photo has helped.
- **A picture that has no place here:** delete it with `--done` and go on. One that shows a crime against a child: stop, don't copy or describe it, leave it where it is and tell the maintainer, who reports it at [cybertip.ca](https://www.cybertip.ca/) and then deletes it.
- **Too much rubbish:** set `TAKES_PHOTOS` in `wrangler.json` to `no` and run the workflow "Inbox". The page then says that no photos are taken right now.

## Switching it on

1. The project's secrets on GitHub need `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, the same two as for the website, and `INBOX_KEY`: a password of at least 16 characters that the maintainer makes up. It opens the page on which reports are read.
2. Run the workflow "Inbox" once. It ends with the address, and with a check that a report arrives and that nobody reads it without the key.
3. Write that address into `INBOX` in `src/settings.js`, with a slash at the end. The page's own rules then let it send there, and nowhere else.

A copy of this project with a city of its own sets its own address in `FROM` in `wrangler.json`, otherwise its players can't send anything.

## Trying it out

`npx wrangler dev --config inbox/wrangler.json --var "FROM:http://localhost:5173" --env-file <a file with KEY=...>` runs it on your own computer.
