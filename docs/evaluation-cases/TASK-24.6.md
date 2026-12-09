# Evaluation Case: TASK-24.6

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-24.6 - pause-takes-the-service-offline-and-passes-only-once-healthz-stops-answering.md`, read at `c724e626909db0e391f45984576ffc3976e12e39` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-24.6 - pause-takes-the-service-offline-and-passes-only-once-healthz-stops-answering.md |
| Starting commit | `661d353b6f9c13b2b4cc658bf75d3a79403cd157` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/northflank-deploy.test.mjs`, the tests of clauses C47 to C56; `tests/release-workflow.test.mjs`, the U1 to U5 tests and the clauses its Part C amended |
| Read at | `c724e626909db0e391f45984576ffc3976e12e39` |
| Number of tests | 187 (172 and 15 added by the Task, run at its commit) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round: Round 1, 6 findings (0 to be fixed) |
| First Assignment started | 2026-12-09T14:51Z |
| The Milestone's pull request | #82 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 214067 | not reported | 583 s |
| Tester, Blind Test Writing | opus | 204605 | not reported | 835 s |
| Implementer, Code Writing | opus | 93570 | not reported | 173 s |
| Referee, Referee Round 1 | opus | 42591 | not reported | 44 s |
