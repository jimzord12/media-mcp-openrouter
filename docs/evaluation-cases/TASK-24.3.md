# Evaluation Case: TASK-24.3

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-24.3 - The-run-summary-shows-the-version-both-digests-the-start-time-the-schema-state-and-each-smoke-check.md`, read at `c724e626909db0e391f45984576ffc3976e12e39` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-24.3 - The-run-summary-shows-the-version-both-digests-the-start-time-the-schema-state-and-each-smoke-check.md |
| Starting commit | `d984f5e5f4c11fa3ef482398d268faf3682b2667` (the Engineers' worktrees started at `8a3666380df8d19a451d7a43c028810784bfd45d`, which adds only the start record) |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/northflank-deploy.test.mjs`, the tests of clauses C19 to C30, with `tests/fixtures/northflank-deploy/journal-deploy.json` and `journal-rollback.json` |
| Read at | `c724e626909db0e391f45984576ffc3976e12e39` |
| Number of tests | 279 (added by the Task, run at its commit) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round: Round 1, 6 findings (0 to be fixed) |
| First Assignment started | 2026-12-09T13:35Z |
| The Milestone's pull request | #82 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing (with writing the approved text to a file) | opus | 94901 | not reported | 318 s |
| Tester, Blind Test Writing | opus | 177880 | not reported | 750 s |
| Implementer, Code Writing | opus | 64362 | not reported | 168 s |
| Referee, Referee Round 1 | opus | 27709 | not reported | 23 s |
