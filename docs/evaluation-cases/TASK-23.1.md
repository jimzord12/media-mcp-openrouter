# Evaluation Case: TASK-23.1

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-23.1 - ci.yml-can-be-called-by-another-workflow-without-sharing-its-concurrency-group.md`, read at `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-23.1 - ci.yml-can-be-called-by-another-workflow-without-sharing-its-concurrency-group.md |
| Starting commit | `5c27cbc0610f06f62228367f6683981ecce7a251` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/ci-workflow.test.mjs` (all its tests) |
| Read at | `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Number of tests | 15 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 3 Rounds: Round 1, 9 findings; Round 2, 6 findings; Round 3, 6 findings |
| First Assignment started | 2026-12-07T21:07Z |
| The Milestone's pull request | #75 (merged into `batch/v1-shared-service` as `f47603d`, a squash merge) |
| The Manager's model | claude-fable-5-2 |
| The Team lead's model | claude-fable-5-2, then claude-opus-5-5 from 2026-12-08 about 11:20 UTC (the owner switched the session's model) |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 79755 | not reported | 30 s |
| Tester, Blind Test Writing | opus | 81048 | not reported | 53 s |
| Implementer, Code Writing | opus | 77409 | not reported | 35 s |
| Referee, Referee Round 1 | opus | 75936 | not reported | 13 s |
