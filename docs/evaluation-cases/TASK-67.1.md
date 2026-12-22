# Evaluation Case: TASK-67.1

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-67.1 - A-jobs-uploads-are-held-by-the-job-until-it-leaves-reserved.md`, read at `5435a7f` |
| Task Way | Contract First |
| Task Contract | The Task's entry, its notes: the approved Task Contract with its Examination |
| Starting commit | `848bf6b` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | Every test of `shared/tests/integration/video-job-uploads.spec.ts`, `shared/tests/integration/video-job-upload-fault.spec.ts`, `shared/tests/integration/video-job-upload-locks.spec.ts` and `shared/tests/unit/fake-image-check.spec.ts`; in `shared/tests/unit/video-fingerprint.spec.ts`, the five tests of "videoRequestFingerprint with upload references" |
| Read at | `5435a7f` |
| Number of tests | 37 (20, 4, 5, 3 and 5) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round; Round 1: 4 findings |
| First Assignment started | 2026-12-22T10:34Z |
| The Milestone's pull request | #126 |
| The Manager's model | not reported in the repository: the session's rules keep it out of pushed files |
| The Team lead's model | not reported in the repository: the session's rules keep it out of pushed files; sent to the Manager by message |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 150,326 | not reported | 211 s |
| Tester, Blind Test Writing | opus | 181,596 | not reported | 386 s |
| Implementer, Code Writing | opus | 119,697 | not reported | 205 s |
| Referee, Round 1 | opus | 69,606 | not reported | 126 s |
