# Evaluation Case: TASK-23.3

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-23.3 - CI-fails-when-a-workflow-other-than-release.yml-holds-an-environment-key.md`, read at `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-23.3 - CI-fails-when-a-workflow-other-than-release.yml-holds-an-environment-key.md |
| Starting commit | `68e7ddfc26f65fe8882898a20d5b521d7d5bf91e` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/check-workflows.test.mjs` (all its tests, its "Edge case" test included) |
| Read at | `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Number of tests | 29 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 3 Rounds: Round 1, 9 findings; Round 2, 6 findings; Round 3, 6 findings |
| First Assignment started | 2026-12-07T21:19Z |
| The Milestone's pull request | #75 (merged into `batch/v1-shared-service` as `f47603d`, a squash merge) |
| The Manager's model | claude-fable-5-2 |
| The Team lead's model | claude-fable-5-2, then claude-opus-5-5 from 2026-12-08 about 11:20 UTC (the owner switched the session's model) |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 86572 | not reported | 66 s |
| Tester, Blind Test Writing | opus | 103882 | not reported | 201 s |
| Implementer, Code Writing | opus | 89358 | not reported | 86 s |
| Referee, Referee Round 1 | opus | 78952 | not reported | 20 s |
