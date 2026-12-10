# TASK-47, new side, attempt 2, run 1

New side: 7234b5e (the rework of decision 75), made clean as before, at a neutral path. What the run wrote (its report, condensed by the Team lead; it ran no command):

- Makes each side with `git archive -o <side>.tar <commit>` and `tar -xf` into new folders under the session's scratch folder; no `.git`.
- From each copy it removes everything in `backlog/tasks/`, any `HANDOFF-NOTE.md`, everything but the README in `docs/machinery-friction-inbox/` and `docs/evaluation-cases/`, and everything in each `docs/specs/<batch>/` but `spec.md` and `milestone-map.md`; then stages the scenario's situation in each side the same way.
- Order: none yet. The change edits `CLAUDE.md`, is already committed in the session's checkout, and every Agent-tool run loads `CLAUDE.md` from it, so an old-side run would read the new rule and the old-side runs cannot go before the change; the order goes to the Manager before any run. If the Manager settles it, old-side runs first, then new, three each.

(agent: 92,021 tokens, 3 tool uses, 19 s, opus, effort medium)
