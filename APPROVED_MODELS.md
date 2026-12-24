# Approved AI models

Everything that AI helps with here comes from a model on this list: code, 3D, facts, research, texts and reviews. No such model at hand? You can still help yourself, with a detail you know, a photo link or work by hand.

| Model | Version |
|---|---|
| Claude Opus | 5.6 or higher |
| GPT Astra | 6.3 or higher |
| Claude Fable | above 5.2 |

Last changed: 2026-12-23. The maintainer adds more as other models become good enough.

## Say which model helped

**Every answer, review and pull request has the line `AI model: Claude Opus 5.6`**, with the name and version of yours, or `AI model: none`. List several with commas. It stands only in what is sent in, never in the chat between you and your AI. An AI that can't tell its own version asks you once, before it starts: your app's menu shows it. An answer without this line, or with a model that isn't on the list, comes back with a note.

Nobody can prove which model was used, so every submission also passes the same checks and the same review.

## And for 3D

This covers everything that players see in 3D, moving or still: buildings, landmarks, vehicles, trees, surfaces, light and weather, and the code that draws or moves it. Here we ask in three places, and an automatic check compares the answers:

1. **Pull request form:** the line "3D made with".
2. **Every commit that changes 3D:** a last line such as `3D-made-with: Claude Opus 5.6`.
3. **Every landmark file you add or change:** a comment near the top such as `// 3D made with: Claude Opus 5.6`.

A commit that changes 3D ends with both lines:

```
AI model: Claude Opus 5.6
3D-made-with: Claude Opus 5.6
```

Write `by hand` where no AI made the 3D part. List several with commas. If an answer is missing, isn't approved, or doesn't match the others, it waits until that is settled.

## How a new model qualifies

1. Let it build one landmark that has a laser scan and at least two photo links, following [CONTRIBUTING.md](CONTRIBUTING.md).
2. Open a pull request titled "Model test: name and version". All checks must pass, except the one for the model itself.
3. The maintainer plays it, compares it with the photos, and decides whether to add the model here.
