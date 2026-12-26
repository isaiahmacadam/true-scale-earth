**What does this change, and where in the city?**

**Sources:** link and date for every new fact about the real world. Write "guess" where it is one.

**How sure are you?** What did you measure, what is a guess, and do you know this place yourself?

**Tried to prove it wrong:** <!-- If a place changed: five things you looked up again, against which source, and what came out, such as "height 12.4 m, scan 12.1 m". CONTRIBUTING.md, "Try to prove it wrong" -->

**Accuracy level**, for a building: 1 structure, 2 appearance, 3 detail, 4 photo model

**AI model:** <!-- Every AI that helped, with its version, such as Claude Opus 5.6, or "none". It must be in APPROVED_MODELS.md -->

**3D made with:** <!-- Only if 3D changed: "by hand", or the AI model and version, such as Claude Opus 5.6. It must match your commits, see APPROVED_MODELS.md -->

**Before and after:** if it looks different, picture links, or what to look at in the side-by-side page that the check "Models" makes for people, vehicles, animals and trees, and the link to the real photo that you compared it with and where you stood. Frame rate and device, if you could measure them.

**Efficiency pass**, if it changes what is drawn: paste the table from `npm run speed -- --against before.json`, and say in one line what you removed, merged or simplified.

**Learned something the next one should know?** One line for it is in `docs/COMMON_FAULTS.md`, in this pull request. Or "nothing new"

**Checks** (tick what you ran, and say below what failed or was left out)

- [ ] `npm test` passes
- [ ] `npm run build` and `npm run check -- --as-on-main` pass
- [ ] `npm run speed` passes, if it changes what is drawn
- [ ] I looked at it in the game, at eye level, above all where it meets what was there before ([faults we met](https://github.com/isaiahmacadam/true-scale-earth/blob/main/docs/COMMON_FAULTS.md))

**Rules**, for the people and agents who review it (docs/REVIEWS.md)

- [ ] It is [world class at its size](https://github.com/isaiahmacadam/true-scale-earth/blob/main/CONTRIBUTING.md#world-class-at-its-size): I compared it with a real photo at eye level, and all five answers are yes
- [ ] It is built with the patterns in docs/PATTERNS.md. Or it only improves a pattern, and adds nothing else
- [ ] My claim is in here as `Closes #` and its number, or `Part of #` if the task goes on, when it is a task from the list
- [ ] No picture or video files except textures for people with their records (`docs/PEOPLE_TEXTURES.md`), real business names, logos, private details, private links or keys
- [ ] Nothing from Google Street View, Google Earth or another source that doesn't allow it
- [ ] I agree to the [licence terms](https://github.com/isaiahmacadam/true-scale-earth/blob/main/CONTRIBUTING.md#licence-of-what-you-submit): My work stays mine and is shared under the open licences. Isaiah Macadam may also release it under other terms, including paid versions, for example to help fund the project.
- [ ] It fits DECISIONS.md. Or I asked for [a change of the standard](https://github.com/isaiahmacadam/true-scale-earth/issues/new?template=standard.yml), and here is the link:
- [ ] New exceptions have a real reason and a source, and `places.json` says what I added
