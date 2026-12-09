# Evaluation Case: TASK-24.5

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-24.5 - A-rollback-deploys-an-earlier-versions-image-only-after-verifying-its-attestation.md`, read at `c724e626909db0e391f45984576ffc3976e12e39` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-24.5 - A-rollback-deploys-an-earlier-versions-image-only-after-verifying-its-attestation.md |
| Starting commit | `31d18ccb670ebd1ee19e2ade2407a0446709a0fb` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/northflank-deploy.test.mjs`, the tests of clauses C36 to C46; `tests/release-workflow.test.mjs`, the R tests and the clauses its Part C amended |
| Read at | `c724e626909db0e391f45984576ffc3976e12e39` |
| Number of tests | 214 (194 and 20 added by the Task, run at its commit) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round: Round 1, 6 findings (0 to be fixed) |
| First Assignment started | 2026-12-09T14:18Z |
| The Milestone's pull request | #82 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing (with the Team lead's revision) | opus | 252029 | not reported | 821 s |
| Tester, Blind Test Writing | opus | 235468 | not reported | 815 s |
| Implementer, Code Writing | opus | 100004 | not reported | 213 s |
| Referee, Referee Round 1 | opus | 19445 | not reported | 26 s |
