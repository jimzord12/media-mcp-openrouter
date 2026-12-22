# Evaluation Case: TASK-67.5

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-67.5 - Smoke-checks-12-to-17-prove-a-fake-job-live.md`, read at `5435a7f` |
| Task Way | Contract First |
| Task Contract | The Task's entry, its notes: the approved Task Contract with its Examination |
| Starting commit | `65e4f9f` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | Every test of `shared/tests/integration/smoke-live-video.spec.ts` and `shared/tests/integration/smoke-live.spec.ts`; in `tests/release-workflow.test.mjs`, the S4, S5 and R4 tests of each job's steps, the three S6 tests of the smoke step's env names, and the S6 test that release.yml never sets the smoke tests' own names |
| Read at | `5435a7f` |
| Number of tests | 111 (50, 54 and 7) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round; Round 1: 4 findings |
| First Assignment started | 2026-12-22T11:41Z |
| The Milestone's pull request | #126 |
| The Manager's model | not reported in the repository: the session's rules keep it out of pushed files |
| The Team lead's model | not reported in the repository: the session's rules keep it out of pushed files; sent to the Manager by message |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 221,978 | not reported | 393 s |
| web-fetch, one documentation page for the contract's Examination (the host did not resolve) | not reported | 9,391 | not reported | 4 s |
| Tester, Blind Test Writing | opus | 269,548 | not reported | 892 s |
| Implementer, Code Writing | opus | 135,835 | not reported | 572 s |
| Referee, Round 1 | opus | 118,606 | not reported | 419 s |
