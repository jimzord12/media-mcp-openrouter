# Evaluation Case: TASK-24.8

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-24.8 - logs-reports-error-lines-their-times-and-peak-memory-from-since-and-names-its-ending.md`, read at `c724e626909db0e391f45984576ffc3976e12e39` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-24.8 - logs-reports-error-lines-their-times-and-peak-memory-from-since-and-names-its-ending.md |
| Starting commit | `6f4a7cdc973b2dcde558b6b2bd616042bff09aa4` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/northflank-deploy-logs.test.mjs` (all its tests, but the "Harden isErrorLine" and "Review walk 11" and "Review walk 12" tests, which Harden and Review added); `tests/release-workflow.test.mjs`, the L1 to L4 tests and the clauses its Part C amended |
| Read at | `c724e626909db0e391f45984576ffc3976e12e39` |
| Number of tests | 102 (94 and 8 added by the Task, run at its commit) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round: Round 1, 6 findings (0 to be fixed) |
| First Assignment started | 2026-12-09T15:42Z |
| The Milestone's pull request | #82 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing (across the account's usage limit, with the Team lead's revision) | opus | 246677 | not reported | 422 s after the limit; before it not reported |
| Tester, Blind Test Writing | opus | 197113 | not reported | 696 s |
| Implementer, Code Writing | opus | 112656 | not reported | 239 s |
| Referee, Referee Round 1 | opus | 17692 | not reported | 51 s |
