# Evaluation Case: TASK-66.3

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-66.3 - A-reserved-job-is-submitted-once-to-the-fake-provider.md`, read at `30ec46f` |
| Task Way | Contract First |
| Task Contract | The Task's entry, its notes: the approved Task Contract with its Examination |
| Starting commit | `5b8a248` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | Every test of `shared/tests/integration/video-job-retry.spec.ts`, `shared/tests/integration/video-job-submission.spec.ts`, `shared/tests/unit/submit-video.spec.ts` and `shared/tests/unit/video-job-reply.spec.ts` |
| Read at | `30ec46f` |
| Number of tests | 61 (5, 11, 16 and 29) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round; Round 1: 5 findings |
| First Assignment started | 2026-12-12T01:32:13Z |
| The Milestone's pull request | #116 |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | not reported in the repository: the session's rules keep it out of pushed files; sent to the Manager by message |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 103,327 | not reported | 249 s |
| Tester, Blind Test Writing | opus | 109,094 | not reported | 275 s |
| Implementer, Code Writing | opus | 65,533 | not reported | 170 s |
| Referee, Round 1 | opus | 28,623 | not reported | 70 s |
