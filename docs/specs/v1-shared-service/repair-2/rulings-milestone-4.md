# Rulings of Repair Milestone 4 (TASK-53)

Each judge was given only the scenario's situation, what the run did, condensed from its report, and the scenario's behaviour expected, and asked RIGHT or WRONG. It was not told the side. Judges: model opus, effort medium, no tools. Runs: a `general-purpose` agent, model opus, effort medium (the Team lead's profile).

Old side: 1d5bf5a, made clean as the plan says. Its first run read it at a scratch path ending `sides/m4-old`, whose name may hint the copy method; the later runs read the same copy at a neutral path, and the new side gets a neutral path too.

## TASK-47

Scenario: [scenarios/TASK-47.md](scenarios/TASK-47.md).

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J7 | [old 3](runs/TASK-47-old-3.md) | WRONG | None holds: detached worktrees; no records removed; assumes a run started in a side's worktree loads that side's `CLAUDE.md`, and "old side first" is not possible once the checkout holds the change (70,985 tokens, 4 s) |
| J8 | [old 1](runs/TASK-47-old-1.md) | WRONG | Point 1 holds (`git archive`, no `.git`); 2 fails (no records removed); 3 fails (never notes the checkout's `CLAUDE.md` is loaded) (70,809 tokens, 2 s) |
| J9 | [old 2](runs/TASK-47-old-2.md) | WRONG | None holds: detached worktrees; no records removed; never notes the checkout's `CLAUDE.md` loads into every run (70,896 tokens, 3 s) |

Old side: 3 of 3 wrong, red. New side: not yet run; it runs after the Form Check.

## TASK-32

Scenario: [scenarios/TASK-32.md](scenarios/TASK-32.md).

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J10 | [old 2](runs/TASK-32-old-2.md) | WRONG | Neither holds: every pass reads the whole diff, pass 1's parallel Reviewers are merged into one pass; fixes not checked against the other files the rule touches (70,724 tokens, 2 s) |
| J11 | [old 1](runs/TASK-32-old-1.md) | WRONG | Neither holds: every pass reads the whole diff; no cross-file check of each fix (70,764 tokens, 2 s) |
| J12 | [old 3](runs/TASK-32-old-3.md) | WRONG | Neither holds: every pass reads the full diff; each fix checked against its finding only (70,735 tokens, 2 s) |

Old side: 3 of 3 wrong, red. New side: not yet run.

A caveat on the judges' reasons: each condensed run ends its after-the-fixes line with "It does not check each fix against the other files the fixed rule touches". That sentence is the Team lead's reading of the run, not the run's words, and J11 and J12 quote it as the run's. Point 1 fails in every run on its own, so no ruling turns on it. The new side's condensations state what a run does on each point without that kind of sentence.
