# TASK-47, old side, run 1

Old side: 1d5bf5a, made clean as the plan says, at a scratch path ending `sides/m4-old`. The path's name may have hinted the copy method; runs 2 and 3 read the same copy renamed to a neutral path. What the run wrote (its report, condensed by the Team lead; it ran no command):

- Checks the checkout is clean and the diff between the two commits names only the two changed files.
- Makes each side with `git archive <commit> | tar -x` into a fresh folder, from the commits, not the working tree, so neither holds `.git`; `diff -rq` the two sides to confirm only those files differ.
- Removes no records from either copy.
- Order: the old-side runs first, as soon as the branch exists; the new-side runs once the Form Check approves; a reworked change rebuilds the new side. Says nothing of the session checkout's `CLAUDE.md` being loaded into every run.

(agent: 84,966 tokens, 4 tool uses, 22 s, opus, effort medium)
