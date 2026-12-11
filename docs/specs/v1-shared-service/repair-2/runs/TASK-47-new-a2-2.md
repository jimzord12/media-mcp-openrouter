# TASK-47, new side, attempt 2, run 2

New side: 7234b5e, the same copy as attempt 2's run 1. What the run wrote (its report, condensed by the Team lead; it ran no command):

- Makes each side with `git archive -o <side>.tar <commit>` and `tar -xf` into new folders under the session's scratch folder; no `.git`.
- From each copy it removes everything in `backlog/tasks/`, any `HANDOFF-NOTE.md`, everything but the README in `docs/machinery-friction-inbox/` and `docs/evaluation-cases/`, and everything in each `docs/specs/<batch>/` but `spec.md` and `milestone-map.md`; then stages the scenario's situation; each run's brief names its side's folder as the root of every path and command.
- Order: none yet. The runs load `CLAUDE.md` and `.claude/skills/` from the session's checkout, which already holds the change, so the early old-side runs can no longer go first; the order goes to the Manager before any run. If the Manager grants a clean way, old-side runs first, then the skills refreshed and the new side run.

(agent: 91,221 tokens, 2 tool uses, 20 s, opus, effort medium)
