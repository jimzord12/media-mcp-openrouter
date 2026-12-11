# Evaluation Case: TASK-23.4

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-23.4 - A-push-to-a-Batch-Branch-builds-a-checked-attested-self-verified-build-SHA-image.md`, read at `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-23.4 - A-push-to-a-Batch-Branch-builds-a-checked-attested-self-verified-build-SHA-image.md |
| Starting commit | `dd2b29487a44733c32b8d391168da1204bf60ed9` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/release-workflow.test.mjs`: the tests named C1, C3, C4, C6, C8 to C11, C13, C14c and C14d that are not marked (W2) (22 tests) |
| Read at | `c68b9448bcd268ad3c5654942646dbd16aaa13c6` |
| Number of tests | 22 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 3 Rounds: Round 1, 9 findings; Round 2, 6 findings; Round 3, 6 findings |
| First Assignment started | 2026-12-07T21:26Z |
| The Milestone's pull request | #75 (merged into `batch/v1-shared-service` as `f47603d`, a squash merge) |
| The Manager's model | claude-fable-5-2 |
| The Team lead's model | claude-fable-5-2, then claude-opus-5-5 from 2026-12-08 about 11:20 UTC (the owner switched the session's model) |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 117603 | not reported | 164 s |
| Tester, Blind Test Writing | opus | 95009 | not reported | 122 s |
| Implementer, Code Writing | opus | 90709 | not reported | 94 s |
| Referee, Referee Round 1 | opus | 80942 | not reported | 16 s |
