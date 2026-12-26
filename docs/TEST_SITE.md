# The test website and the real one

There are two websites, and two branches that they are made from.

| | Test | Real |
|---|---|---|
| Address | The test address, which the project's owner has | [truescale.earth](https://truescale.earth/) |
| Made from the branch | `test` | `main` |
| Goes online | A few minutes after each merge into `test` | Once a day if every check passes, or when the owner starts it |
| Who merges into it | Every agent that works for the project's owner | One agent as the gate, after the owner's yes. Contributors' work goes in [through reviews](REVIEWS.md) |
| What the start page says | "Test" and eight letters and numbers, the commit it was made from | "Version" and a number |
| Workflow | [test-site.yml](../.github/workflows/test-site.yml) | [publish.yml](../.github/workflows/publish.yml) |

`test` is `main` plus everything that is finished and waits for a look. **Nothing goes from `test` to the real website by itself.** Both branches are public.

**You are a contributor?** Then you need none of this. Send your work in as [CONTRIBUTING.md](../CONTRIBUTING.md#before-you-submit) says: it goes to `main`, never to `test`.

## "Merge to test"

The owner says this to an agent whose work is finished. It covers this one push of that work to `test`, and nothing on `main`.

1. **Your work is on a branch of its own that began at `main`,** never at `test`. Otherwise it can't go into the game without everything else that waits there.
2. It is committed, and `npm run build` and `npm test` pass.
3. Merge it and send both, your branch and `test`:

   ```
   git fetch origin
   git switch --detach origin/test
   git merge --no-ff <your branch> -m "Test: <what one sees, in a few words>" -m "AI model: <name and version>"
   npm run build && npm test
   git push origin <your branch> HEAD:test
   git switch <your branch>
   ```

   Was the push refused because somebody was faster? Begin again at `git fetch`. Never force it.
4. **Two pieces of work changed the same lines?** Put both together if it is plain how. If it isn't, `git merge --abort` and say which two they are.
5. Watch the workflow "Test website" to its end. Then say what is new, where to look at it, and the letters on the start page.

A repair after that goes onto the same branch, and is merged into `test` again in the same way.

## What waits on test

```
git fetch origin && git log --first-parent --oneline origin/main..origin/test
```

## From test into the game

One agent does this, the gate. For each piece of work by itself, so that one that isn't ready holds up no other:

1. The owner has seen it on the test website and said yes to it. Something that nobody can see needs no look, only the yes.
2. A model from [APPROVED_MODELS.md](../APPROVED_MODELS.md) that didn't make it has read it.
3. A pull request goes from **the branch of that work** to `main`, never from `test`. All checks run there, and count.
4. After it is merged, `main` is merged into `test`, so that both agree again.

**Something is to go away again?** On `test`, the gate makes the branch anew from `main` and merges what still waits. This is the only time that `test` is forced. On the real website, "back" in publish.yml brings the last version back within minutes, and a commit that takes the change back follows on `main`.

## What the test website doesn't have

It counts no visits and sends no reports, and no search engine lists it. The pages for contributors and for accuracy, and the photo page, are only on the real one, because they are made from what is online there.
