# Evaluation Case: TASK-66.2

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-66.2 - A-text-request-is-reserved-atomically-against-the-limits.md`, read at `30ec46f` |
| Task Way | Contract First |
| Task Contract | The Task's entry, its notes: the approved Task Contract with its Examination |
| Starting commit | `56869a3` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | Every test of `shared/tests/integration/video-job-active.spec.ts`, `shared/tests/integration/video-job-concurrency.spec.ts`, `shared/tests/integration/video-job-reservation.spec.ts`, `shared/tests/integration/video-job-support.spec.ts`, `shared/tests/unit/config-generation-limits.spec.ts` and `shared/tests/unit/video-fingerprint.spec.ts`. Not counted: the two lines the Task added to `shared/tests/unit/config.spec.ts`, a file of earlier work |
| Read at | `30ec46f` |
| Number of tests | 79 (14, 3, 27, 13, 10 and 12) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round; Round 1: 5 findings |
| First Assignment started | 2026-12-12T01:10:50Z |
| The Milestone's pull request | #116 |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | not reported in the repository: the session's rules keep it out of pushed files; sent to the Manager by message |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 91,806 | not reported | 240 s |
| Tester, Blind Test Writing | opus | 136,740 | not reported | 494 s |
| Implementer, Code Writing | opus | 74,272 | not reported | 186 s |
| Referee, Round 1 | opus | 29,460 | not reported | 75 s |
