# Shops and cafés: Venables to Kitchener

- State: open
- Size: medium
- Reach: area
- 3D: no
- After: nothing
- Files: `packs/vancouver/commercial-drive/shops/north.json`

People love to find "their" café. For every shop, café and restaurant, write what it really is and what it is known for, and invent a name that is fun. Read [Give a city its local character](../../../../CONTRIBUTING.md#give-a-city-its-local-character) first.

The city counts its shop fronts every year: [Storefronts Inventory](https://opendata.vancouver.ca/explore/dataset/storefronts-inventory/) has each address with its type of business and says which ones are empty. Start there.

The file has a list `shops`. One entry: `{"no": 1700, "street": "Commercial Drive", "at": [east, north], "type": "cafe", "name": "invented name", "line": "what it is known for"}`. Positions are metres from the city's origin. Name the source and the year once, under `_help` at the top of the file.

The real name must appear nowhere, also not in a link, a commit or the pull request.

**Good place to stop:** after any block.

## Done when

- [ ] Every shop front in this stretch is in the file, with a type from the survey.
- [ ] No invented name could be mistaken for the real business. A chain has the same name everywhere.
- [ ] Fronts that stand empty stay empty.
- [ ] `npm run check` passes.
