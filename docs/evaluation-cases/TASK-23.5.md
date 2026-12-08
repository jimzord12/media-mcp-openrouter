# Evaluation Case: TASK-23.5

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-23.5 - The-push-build-prunes-build-SHA-images-beyond-the-newest-five-and-never-a-version-tagged-one.md`, read at `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-23.5 - The-push-build-prunes-build-SHA-images-beyond-the-newest-five-and-never-a-version-tagged-one.md |
| Starting commit | `fff3b4f3171ee55801022e64bb403fb38db1abc2` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/prune-build-images.test.mjs` (all its tests, 61, its "Edge case" test included); `tests/release-workflow.test.mjs`: the tests named W1, and C7, C14c marked (W2) (9 tests) |
| Read at | `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Number of tests | 70 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 3 Rounds: Round 1, 9 findings; Round 2, 6 findings; Round 3, 6 findings |
| First Assignment started | 2026-12-07T21:33Z |
| The Milestone's pull request | #75 (merged into `batch/v1-shared-service` as `f47603d`, a squash merge) |
| The Manager's model | claude-fable-5-2 |
| The Team lead's model | claude-fable-5-2, then claude-opus-5-5 from 2026-12-08 about 11:20 UTC (the owner switched the session's model) |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 118546 | not reported | 192 s |
| Tester, Blind Test Writing | opus | 150048 | not reported | 496 s |
| Implementer, Code Writing | opus | 111440 | not reported | 187 s |
| Referee, Referee Round 1 | opus | 82976 | not reported | 19 s |
