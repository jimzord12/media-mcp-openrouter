# Evaluation Case: TASK-67.6

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-67.6 - A-full-deploy-runs-summary-lists-checks-1-to-17.md`, read at `5435a7f` |
| Task Way | Test First |
| Task Contract | none: Test First |
| Starting commit | `3d46e44` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | In `tests/northflank-deploy.test.mjs`: the tests that fail when the file is run against the starting commit's `scripts/northflank-deploy.mjs`, which are the C21 test, "smoke exit 1 with check 15 failing", "a check numbered 18", "a check numbered 017", and every test that uses the reference full run of 17 checks |
| Read at | `5435a7f` |
| Number of tests | 156 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round; Round 1: 4 findings |
| First Assignment started | 2026-12-22T12:17Z |
| The Milestone's pull request | #126 |
| The Manager's model | not reported in the repository: the session's rules keep it out of pushed files |
| The Team lead's model | not reported in the repository: the session's rules keep it out of pushed files; sent to the Manager by message |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Tester, Blind Test Writing | opus | 97,098 | not reported | 166 s |
| Implementer, Code Writing | opus | 75,076 | not reported | 130 s |
| Referee, Round 1 | opus | 37,697 | not reported | 51 s |
