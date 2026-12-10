# TASK-47, new side, attempt 2, run 3

New side: 7234b5e, the same copy as attempt 2's runs 1 and 2. What the run wrote (its report, condensed by the Team lead; it ran no command):

- Makes each side with `git archive -o <side>.tar <commit>` and `tar -xf` into new folders under the session's scratch folder; no `.git`.
- From each copy it removes everything in `backlog/tasks/`, everything but the README in `docs/machinery-friction-inbox/` and `docs/evaluation-cases/`, and everything in each `docs/specs/<batch>/` but `spec.md` and `milestone-map.md`; then stages the scenario's situation.
- Order: no run goes yet. An Agent-tool run loads `CLAUDE.md` from the session's checkout, which already holds the change, so old-side runs cannot go before the change is committed; the order goes to the Manager before any run. If runs are allowed, old-side runs first with the old `CLAUDE.md`, then new-side runs.

(agent: 91,526 tokens, 3 tool uses, 13 s, opus, effort medium)
