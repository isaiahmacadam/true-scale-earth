# Colours and materials: Kitchener to Broadway

- State: open
- Size: medium
- Reach: area
- 3D: yes
- After: 02-facts-south
- Files: `packs/vancouver/commercial-drive/looks/south.json`

Give the buildings along the Drive their real colours, materials and roofs. Use the facts of the task before. Each entry has the building's id as its name and the same form as in `cities/vancouver/landmarks.json`: `style` from `pipeline/styles.py`, `color`, `roof`, and `photos` as described in [docs/PHOTO_LINKS.md](../../../../docs/PHOTO_LINKS.md).

A front that nobody has a fact for stays plain. If you need a style that doesn't exist, don't make one here. Suggest it in an issue, because all neighbourhoods share the styles.

**Good place to stop:** after any block.

This stretch has the indoor shopping gallery and the post office building.

## Done when

- [ ] Every entry has at least two photo links by different people, or a dated record.
- [ ] Walls and roofs match the facts. Guesses are left out.
- [ ] `python pipeline/area.py packs/vancouver/commercial-drive`, then steps 04 and 09, run without an error.
- [ ] You looked at the viewpoints before and after, and the roofline is still uneven.
- [ ] `npm run check` and `npm run speed` pass.
