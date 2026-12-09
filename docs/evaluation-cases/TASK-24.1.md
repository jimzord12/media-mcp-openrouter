# Evaluation Case: TASK-24.1

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-24.1 - A-deploy-stops-before-any-change-when-a-read-call-or-the-migration-run-is-not-as-expected.md`, read at `c724e626909db0e391f45984576ffc3976e12e39` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-24.1 - A-deploy-stops-before-any-change-when-a-read-call-or-the-migration-run-is-not-as-expected.md |
| Starting commit | `280af93895965cdf4793a5e923f52388099c6e73` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/northflank-deploy.test.mjs`, the tests of clauses C1 to C10 (as amended by later Tasks) |
| Read at | `c724e626909db0e391f45984576ffc3976e12e39` |
| Number of tests | 466 (run at the Task's commit) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round: Round 1, 6 findings (0 to be fixed) |
| First Assignment started | 2026-12-09T13:02Z |
| The Milestone's pull request | #82 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 77172 | not reported | 233 s |
| Tester, Blind Test Writing | opus | 109175 | not reported | 588 s |
| Implementer, Code Writing | opus | 59470 | not reported | 147 s |
| Referee, Referee Round 1 | opus | 26321 | not reported | 23 s |
