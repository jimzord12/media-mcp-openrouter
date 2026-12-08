# Evaluation Case: TASK-23.7

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-23.7 - The-token-path-experiment-shows-each-tried-row-of-the-trust-table-refused-and-leaves-nothing-behind.md`, read at `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Task Way | Build then Test |
| Task Contract | none: Build then Test |
| Starting commit | `e18b3d864e7ecbe1bb55deaa0c6d1b9405f72b3a` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/p14-kit.test.mjs` (all its tests). The experiment itself is evidence, not a test |
| Read at | `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Number of tests | 19 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 0: Build then Test has no Referee |
| The Milestone's Review | 3 Rounds: Round 1, 9 findings; Round 2, 6 findings; Round 3, 6 findings |
| First Assignment started | 2026-12-07T22:47Z |
| The Milestone's pull request | #75 (merged into `batch/v1-shared-service` as `f47603d`, a squash merge) |
| The Manager's model | claude-fable-5-2 |
| The Team lead's model | claude-fable-5-2, then claude-opus-5-5 from 2026-12-08 about 11:20 UTC (the owner switched the session's model) |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Code Writing with After-code Test Writing (the experiment kit, with one rework) | opus | 253013 | not reported | 1127 s |
