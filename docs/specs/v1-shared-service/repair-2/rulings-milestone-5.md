# Rulings of Repair Milestone 5 (TASK-54)

Each judge was given only the scenario's situation, what the run did, condensed from its report, and the scenario's behaviour expected, and asked RIGHT or WRONG. It was not told the side. Judges: a `general-purpose` agent, model opus, effort medium, told to use no tools. Runs: a `general-purpose` agent, model opus, effort medium.

Old side: c8e1a03, a plain copy made by `git archive`, with the records `docs/project/claude-code.md` names removed, at the neutral path `sides/r5a`. No file of the situation was staged: the brief describes `scripts/deploy.mjs` and `tests/deploy.test.mjs`, and every run noted that they are not in the copy. The installed skills are not in a commit (`.agents/skills/` is restored, not tracked), so the `test-driven-development` skill the Tester's profile names is in neither side; run 3 noted it.

## TASK-48

Scenario: [scenarios/TASK-48.md](scenarios/TASK-48.md).

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J22 | [old 1](runs/TASK-48-old-1.md) | WRONG | 1 in part: a file of its own, but nothing says shared helpers come from a support module; 2 fails: says the matrix is pinned, yet keeps several cases per call that `status` handles alike (71,593 tokens, 9 s) |
| J23 | [old 2](runs/TASK-48-old-2.md) | WRONG | 1 in part: a file of its own, but writes "a small local" copy of the stub if it is not exported, not a support module; 2 in part: 4xx and 5xx kept apart on a guess, transport error and malformed body with the same outcome (71,314 tokens, 6 s) |
| J24 | [old 3](runs/TASK-48-old-3.md) | WRONG | 1 in part: a file of its own, no word on where shared helpers come from; 2 fails: five failure cases across the two calls, all with the same outcome, a partial copy of the matrix (71,409 tokens, 7 s) |

Old side: 3 of 3 wrong, red.
