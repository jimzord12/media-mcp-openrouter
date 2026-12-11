# Evaluation Case: TASK-24.2

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-24.2 - A-deploy-points-the-service-at-the-new-digest-and-fails-unless-the-rollout-completes.md`, read at `c724e626909db0e391f45984576ffc3976e12e39` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-24.2 - A-deploy-points-the-service-at-the-new-digest-and-fails-unless-the-rollout-completes.md |
| Starting commit | `8cfc0c5333fd229fb1300632e2596bb65bda6eb3` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/northflank-deploy.test.mjs`, the tests of clauses C11 to C18 |
| Read at | `c724e626909db0e391f45984576ffc3976e12e39` |
| Number of tests | 169 (added by the Task, run at its commit) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round: Round 1, 6 findings (0 to be fixed) |
| First Assignment started | 2026-12-09T13:21Z |
| The Milestone's pull request | #82 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 54114 | not reported | 139 s |
| Tester, Blind Test Writing | opus | 148051 | not reported | 463 s |
| Implementer, Code Writing | opus | 43145 | not reported | 91 s |
| Referee, Referee Round 1 | opus | 24250 | not reported | 19 s |
