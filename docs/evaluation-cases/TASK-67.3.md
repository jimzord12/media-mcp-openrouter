# Evaluation Case: TASK-67.3

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-67.3 - The-real-submitVideo-sends-one-POST-videos.md`, read at `5435a7f` |
| Task Way | Contract First |
| Task Contract | The Task's entry, its notes: the approved Task Contract with its Examination |
| Starting commit | `84ae352` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | Every test of `shared/tests/unit/submit-video-real.spec.ts`, `shared/tests/integration/service-openrouter-submit.spec.ts` and `shared/tests/integration/video-job-logging.spec.ts`; in `shared/tests/unit/video-job-reply.spec.ts`, the meanings of a job rejected with 403 and with 413; in `shared/tests/integration/video-job-submission.spec.ts`, the four "records submit_unknown for the cause ... too" tests and the test of a job submitted while the provider is openrouter; in `shared/tests/integration/video-job-reservation.spec.ts`, the three tests of "while the provider is openrouter"; in `shared/tests/integration/fixture-completer.spec.ts`, "moves nothing while the provider is openrouter"; in `shared/tests/integration/generate-video-tool.spec.ts`, the two tests of "in openrouter mode"; in `shared/tests/integration/service-openrouter-client.spec.ts`, "leaves the provider to the config" |
| Read at | `5435a7f` |
| Number of tests | 77 (55, 2, 6, 2, 5, 3, 1, 2 and 1) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round; Round 1: 4 findings |
| First Assignment started | 2026-12-22T11:07Z |
| The Milestone's pull request | #126 |
| The Manager's model | not reported in the repository: the session's rules keep it out of pushed files |
| The Team lead's model | not reported in the repository: the session's rules keep it out of pushed files; sent to the Manager by message |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 201,242 | not reported | 298 s |
| Tester, Blind Test Writing | opus | 258,335 | not reported | 410 s |
| Implementer, Code Writing | opus | 104,797 | not reported | 210 s |
| Referee, Round 1 | opus | 92,142 | not reported | 138 s |
