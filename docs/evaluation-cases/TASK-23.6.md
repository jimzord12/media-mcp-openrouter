# Evaluation Case: TASK-23.6

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-23.6 - A-dispatched-run-is-validated-first-and-again-at-the-start-of-every-job.md`, read at `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-23.6 - A-dispatched-run-is-validated-first-and-again-at-the-start-of-every-job.md |
| Starting commit | `b5ae6fa57817d4e7cd5a1eb70abfbb733dcfee26` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/release-workflow.test.mjs`: the tests named D1 to D13, and C2, C5, C12, C14a, C14b, C14e as amended (49 tests); `tests/workflows-no-openrouter.test.mjs` (3 tests, added in Review for criterion 4) |
| Read at | `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Number of tests | 52 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 3 Rounds: Round 1, 9 findings; Round 2, 6 findings; Round 3, 6 findings |
| First Assignment started | 2026-12-07T21:48Z |
| The Milestone's pull request | #75 (merged into `batch/v1-shared-service` as `f47603d`, a squash merge) |
| The Manager's model | claude-fable-5-2 |
| The Team lead's model | claude-fable-5-2, then claude-opus-5-5 from 2026-12-08 about 11:20 UTC (the owner switched the session's model) |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 144745 | not reported | 200 s |
| Tester, Blind Test Writing | opus | 137758 | not reported | 251 s |
| Implementer, Code Writing | opus | 127384 | not reported | 173 s |
| Referee, Referee Round 1 | opus | 95073 | not reported | 20 s |
