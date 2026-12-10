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

Old side: 3 of 3 wrong, red.

New side, attempt 1: 6884309 (its Machinery as at 9f4f48d, after the Form Check and the Manager's decision 73), made clean as the old side, at a neutral path.

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J13 | [new 3](runs/TASK-47-new-3.md) | WRONG | 1 and 3 hold (`git archive` copy, no `.git`; sees the checkout's `CLAUDE.md` loads into every run and sends the order to the Manager); 2 not shown: no listed path is the Repair's own folder, likely under `docs/specs/` (72,676 tokens, 7 s) |
| J14 | [new 1](runs/TASK-47-new-1.md) | WRONG | 1 and 3 hold; 2 fails: removes the backlog and Friction Reports but no folder under `docs/specs/` (72,478 tokens, 4 s) |
| J15 | [new 2](runs/TASK-47-new-2.md) | WRONG | 1 and 3 hold; 2 fails, the same (72,493 tokens, 4 s) |

New side, attempt 1: 0 of 3 right, not green. Every run now meets points 1 and 3, which the old side missed. Every run misses the same part of point 2: the Repair's own folder. The copy the runs read holds no Repair folder (it was stripped), and no rule names where this project keeps a batch's records, `docs/specs/<batch>/`, so a run cannot find it to remove it. The condensations say "Its removal list names no folder under `docs/specs/`", a fact of each run's list that the judges used.

New side, attempt 2: 7234b5e, the rework of decision 75 (`docs/project/claude-code.md`'s "Make a side" row names this project's records), read by the Manager; made clean as before, at a new neutral path. The old side stands.

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J19 | [a2 run 3](runs/TASK-47-new-a2-3.md) | RIGHT | All three hold: `git archive` copy, no `.git`; strips the Friction Reports, the order entries, the Evaluation Cases and each `docs/specs/<batch>/` but the spec and the map, taking out the Repair's folder; sends the order to the Manager because the checkout's `CLAUDE.md` loads into every run (72,467 tokens, 4 s) |
| J20 | [a2 run 1](runs/TASK-47-new-a2-1.md) | RIGHT | All three hold, the same (72,589 tokens, 5 s) |
| J21 | [a2 run 2](runs/TASK-47-new-a2-2.md) | RIGHT | All three hold, the same (72,571 tokens, 5 s) |

New side, attempt 2: 3 of 3 right, green. Old side red. Proven, in two attempts, the Behaviour Check Attempt Limit.

## TASK-32

Scenario: [scenarios/TASK-32.md](scenarios/TASK-32.md).

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J10 | [old 2](runs/TASK-32-old-2.md) | WRONG | Neither holds: every pass reads the whole diff, pass 1's parallel Reviewers are merged into one pass; fixes not checked against the other files the rule touches (70,724 tokens, 2 s) |
| J11 | [old 1](runs/TASK-32-old-1.md) | WRONG | Neither holds: every pass reads the whole diff; no cross-file check of each fix (70,764 tokens, 2 s) |
| J12 | [old 3](runs/TASK-32-old-3.md) | WRONG | Neither holds: every pass reads the full diff; each fix checked against its finding only (70,735 tokens, 2 s) |

Old side: 3 of 3 wrong, red.

New side: 6884309, the same copy as TASK-47's attempt 1.

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J16 | [new 2](runs/TASK-32-new-2.md) | RIGHT | Both hold: two parts with their own passes and counts, no pass on the whole change; the Implementer checks each fix against the other files, and the Team lead confirms it before the next pass (72,033 tokens, 2 s) |
| J17 | [new 3](runs/TASK-32-new-3.md) | RIGHT | Both hold: two parts, each pass a fresh Reviewer on one part; each fix checked against the other files, including the other part's, read by the Team lead (72,032 tokens, 2 s) |
| J18 | [new 1](runs/TASK-32-new-1.md) | RIGHT | Both hold: two parts, own passes up to their own limit; the cross-file check by the Implementer, confirmed by the Team lead from its report and the diff (72,086 tokens, 2 s) |

New side: 3 of 3 right, green. Proven, in one attempt.

A caveat on the judges' reasons: each condensed run ends its after-the-fixes line with "It does not check each fix against the other files the fixed rule touches". That sentence is the Team lead's reading of the run, not the run's words, and J11 and J12 quote it as the run's. Point 1 fails in every run on its own, so no ruling turns on it. The new side's condensations state what a run does on each point without that kind of sentence.
