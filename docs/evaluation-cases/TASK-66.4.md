# Evaluation Case: TASK-66.4

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-66.4 - A-key-change-waits-for-the-users-active-jobs.md`, read at `30ec46f` |
| Task Way | Contract First |
| Task Contract | The Task's entry, its notes: the approved Task Contract with its Examination |
| Starting commit | `da2e1e3` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `shared/tests/integration/key-change-active-jobs.spec.ts`: every test. Not counted: the tests the Task changed in `shared/tests/integration/key-store.spec.ts`, `shared/tests/integration/key-tools.spec.ts` and `shared/tests/integration/settings-page.spec.ts`, files of earlier work |
| Read at | `30ec46f` |
| Number of tests | 28 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round; Round 1: 5 findings |
| First Assignment started | 2026-12-12T01:48:14Z |
| The Milestone's pull request | #116 |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | not reported in the repository: the session's rules keep it out of pushed files; sent to the Manager by message |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 88,894 | not reported | 219 s |
| Tester, Blind Test Writing | opus | 127,226 | not reported | 521 s |
| Implementer, Code Writing | opus | 59,784 | not reported | 254 s |
| Referee, Round 1 | opus | 33,143 | not reported | 89 s |
