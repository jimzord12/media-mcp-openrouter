# Evaluation Case: TASK-23.2

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-23.2 - release-validate.mjs-refuses-a-run-whose-ref-commit-actor-or-inputs-are-not-valid.md`, read at `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-23.2 - release-validate.mjs-refuses-a-run-whose-ref-commit-actor-or-inputs-are-not-valid.md |
| Starting commit | `83e8d84cfd4e5eb87375d56f67aa67d0655e271e` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/release-validate.test.mjs` (all its tests, its four "Edge case" tests included) |
| Read at | `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Number of tests | 52 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 3 Rounds: Round 1, 9 findings; Round 2, 6 findings; Round 3, 6 findings |
| First Assignment started | 2026-12-07T21:10Z |
| The Milestone's pull request | #75 (merged into `batch/v1-shared-service` as `f47603d`, a squash merge) |
| The Manager's model | claude-fable-5-2 |
| The Team lead's model | claude-fable-5-2, then claude-opus-5-5 from 2026-12-08 about 11:20 UTC (the owner switched the session's model) |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 99211 | not reported | 86 s |
| Tester, Blind Test Writing | opus | 122710 | not reported | 344 s |
| Implementer, Code Writing | opus | 89532 | not reported | 96 s |
| Referee, Referee Round 1 | opus | 81028 | not reported | 21 s |
