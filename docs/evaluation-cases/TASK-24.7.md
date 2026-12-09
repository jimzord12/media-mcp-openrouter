# Evaluation Case: TASK-24.7

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-24.7 - restart-passes-only-once-the-rollout-completes-and-readyz-answers-ready.md`, read at `c724e626909db0e391f45984576ffc3976e12e39` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-24.7 - restart-passes-only-once-the-rollout-completes-and-readyz-answers-ready.md |
| Starting commit | `8e9671ea0a3aed691ce26d4951d1107a7051f8a9` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/northflank-deploy-restart.test.mjs` (all its tests); `tests/release-workflow.test.mjs`, the V1 to V4 tests and the clauses its Part C amended |
| Read at | `c724e626909db0e391f45984576ffc3976e12e39` |
| Number of tests | 113 (98 and 15 added by the Task, run at its commit) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round: Round 1, 6 findings (0 to be fixed) |
| First Assignment started | 2026-12-09T15:21Z |
| The Milestone's pull request | #82 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 188940 | not reported | 468 s |
| Tester, Blind Test Writing | opus | 195672 | not reported | 505 s |
| Implementer, Code Writing | opus | 93917 | not reported | 120 s |
| Referee, Referee Round 1 | opus | 17848 | not reported | 50 s |
