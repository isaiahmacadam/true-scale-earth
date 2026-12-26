# The test website and the real one

There are two websites, and two branches that they are made from.

| | Test | Real |
|---|---|---|
| Address | The test address, which the project's owner has | [truescale.earth](https://truescale.earth/) |
| Made from the branch | `test` | `main` |
| Goes online | A few minutes after each push to `test` | Once a day if nothing got worse than in the version that is online, or when the owner starts it |
| Who merges into it | Every agent that works for the project's owner | One agent as the gate, after the owner's yes. Contributors' work goes in [through reviews](REVIEWS.md) |
| What the start page says | "Test" and eight letters and numbers, the commit it was made from | "Version" and a number |
| Workflows | [test-site.yml](../.github/workflows/test-site.yml) builds it, [test-online.yml](../.github/workflows/test-online.yml) puts it online | [publish.yml](../.github/workflows/publish.yml) |

`test` is `main` plus everything that is finished and waits for a look. **Nothing goes from `test` to the real website by itself.** Both branches are public.

**You are a contributor?** Then you need none of this. Send your work in as [CONTRIBUTING.md](../CONTRIBUTING.md#before-you-submit) says: it goes to `main`, never to `test`.

## "Merge to test"

The owner says this to an agent whose work is finished. It covers this one push of that work to `test`, and nothing on `main`.

1. **Your work is on a branch of its own that began at `main`,** never at `test`. Otherwise it can't go into the game without everything else that waits there. Changes in `.github/` never go to `test`, only to `main`, because a workflow there could ask for the project's keys.
2. All of it is committed: `git status --short` says nothing.
3. Merge it, on a new branch that is only for this try: number 1, and one more for each try after that. The `&&` matter: when one step fails, nothing after it runs.

   ```
   git fetch origin && git switch --no-track -c to-test/<your branch>-1 origin/test && git merge --no-ff <your branch> -m "Test: <what one sees, in a few words>" -m "<the closing lines of your own commits, such as AI model>"
   ```

4. Try the whole, and send it only when both pass. `--atomic` sends both branches or neither.

   ```
   npm run build && npm test && git push --atomic origin to-test/<your branch>-1:test <your branch>
   ```

   It was refused? Then nothing has moved, and you never force it. Two lines say `[rejected]`: the one without "atomic push failed" is the reason. `test`: somebody was faster, so begin again at step 3 with the next number, which takes the newest `test`. Your own branch: that name on GitHub holds something that you don't have. Is it somebody else's work? Give yours a new name (`git branch -m <new name>`, while you are on it) and begin again at step 3. Your tool sends only one branch at a time? Then your own goes first, and `test` only after it went through. If `test` is refused after that, your branch is on GitHub already, but nobody can see it on the test website: begin again at step 3 at once, and until it went through, say that it isn't on test yet.
5. `git switch <your branch>`. Then watch the workflows "Test website" and "Test website online" to their end, and say what is new, where to look at it, and the letters on the start page.

**Two pieces of work changed the same lines?** Put both together if it is plain how, `git add` the files, `git commit`, and go on with step 4. If it isn't plain, `git merge --abort` and say which two they are.

A repair after that goes onto the same branch, and is merged into `test` again in the same way.

## What waits on test

Each line is one piece of work that was merged into `test` and isn't in `main` yet: its commit, and what one sees. It goes by the commits themselves, so nothing is missed when a branch was never sent or was renamed. It needs the whole history, and stops where that isn't there (`git fetch --unshallow` gets it).

```
git fetch origin && [ "$(git rev-parse --is-shallow-repository)" = false ] && T=$(git rev-parse origin/test) && M=$(git rev-parse origin/main) && echo "test is at $T, main is at $M" &&
git log --first-parent --merges --format=%H "$T" --not "$M" | while read -r m; do
  git rev-parse "$m^@" | tail -n +2 | while read -r work; do git merge-base --is-ancestor "$work" "$M" || echo "$work $(git log -1 --format=%s "$m")"; done
done
```

No line that begins with "test is at"? Then it didn't run, and an empty list means nothing.

## From test into the game

One agent does this, the gate. For each piece of work by itself, so that one that isn't ready holds up no other:

1. The owner has seen it on the test website and said yes to it. Something that nobody can see needs no look, only the yes.
2. A model from [APPROVED_MODELS.md](../APPROVED_MODELS.md) that didn't make it has read it.
3. A pull request goes from **the branch of that work** to `main`, never from `test`. All checks run there, and count. Its newest commit has to be the very one that the owner saw on the test website and the other model read. Is there a newer one? Then stop: it goes to `test` first, and points 1 and 2 begin again. It is merged with a merge commit and not squashed, because the list above goes by the commits, and with that commit named, so that nothing newer slips in (`gh pr merge --merge --match-head-commit <commit>`).
4. After that, `main` is merged into `test`, so that both agree again.

**Something is to go away again?**

- **From `test`:** the gate runs the command above once, and uses that one list and those two commits for all of this. It makes a new branch from the commit after "main is at", not from a `main` on its own computer, which may be old. It begins it with an empty commit (`git commit --allow-empty -m "Test: made anew"`), so that nobody can bring the old state back by accident, merges the commits of the list that shall stay, each with a `git merge --no-ff` of its own and the same "Test: ..." text, oldest first (the list has the newest on top), builds and tests it, and sends it with `git push --force-with-lease=test:<the commit after "test is at"> origin <new branch>:test`. This is refused if somebody has merged in the meantime, and it is the only time that `test` is forced.
- **From the real website:** "back" in publish.yml brings the last version back within minutes, and a commit that takes the change back follows on `main`.

**`test` doesn't exist yet?** The gate makes it once, as soon as both workflows are on `main`: `git fetch origin && git push origin origin/main:refs/heads/test`.

## What the test website doesn't have

It counts no visits and sends no reports, and no search engine lists it. The pages for contributors and for accuracy, and the photo page, are only on the real one, because they are made from what is online there.
