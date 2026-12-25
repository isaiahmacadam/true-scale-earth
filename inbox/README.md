# The inbox for reports

In the game, "Report something" makes a report out of a picture, a note and a few facts. This small program receives them, so that players need no account anywhere. It runs at Cloudflare on the free plan, apart from the website. Only the maintainer can read what arrives.

`INBOX` in `src/settings.js` holds its address. The game sends to it from the website only. In every other copy, and wherever `INBOX` is empty, players share, copy or post their reports themselves.

| File | What it does |
|---|---|
| `worker.js` | Takes reports, and gives them out to whoever has the key |
| `rules.js` | What a report may contain, how many fit, and after how many days they are deleted |
| `page.js` | The page on which the maintainer reads them |
| `check.mjs` | Leaves a report, reads it and deletes it again, as the workflow does after each upload |

## What it keeps

The kind, the note, the picture and the list of facts, exactly as the sheet in the game showed them, and when it arrived. No address, no cookie, no name. To stop somebody from flooding it, it counts reports from each address in memory for at most an hour and never writes that down. Everything is deleted after 180 days, or earlier when the maintainer presses "Done".

## Switching it on

1. The project's secrets on GitHub need `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, the same two as for the website, and `INBOX_KEY`: a password of at least 16 characters that the maintainer makes up. It opens the page on which reports are read.
2. Run the workflow "Inbox" once. It ends with the address, and with a check that a report arrives and that nobody reads it without the key.
3. Write that address into `INBOX` in `src/settings.js`, with a slash at the end. The page's own rules then let it send there, and nowhere else.

A copy of this project with a city of its own sets its own address in `FROM` in `wrangler.json`, otherwise its players can't send anything.

## Trying it out

`npx wrangler dev --config inbox/wrangler.json --var "FROM:http://localhost:5173" --env-file <a file with KEY=...>` runs it on your own computer.
