# Evaluation Case: TASK-51.3

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-51.3 - A-guard-script-refuses-a-batch-head-into-main-whose-head-commit-carries-no-version-tag.md`, read at `e5e0359398286575ee572cfa9dc89649b7e57d6c` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-51.3 - A-guard-script-refuses-a-batch-head-into-main-whose-head-commit-carries-no-version-tag.md |
| Starting commit | `b40dfd28682faf7f5eafe10406adbc67eb079f02` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/guard-main.test.mjs` (all its tests); `tests/guard-main-edges.test.mjs` (all its tests, added in Harden for this Task's criteria) |
| Read at | `e5e0359398286575ee572cfa9dc89649b7e57d6c` |
| Number of tests | 47 (42 and 5) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 2 Rounds: Round 1, 5 findings (1 to be fixed); Round 2, 3 findings (0 to be fixed) |
| First Assignment started | 2026-12-10T18:30Z |
| The Milestone's pull request | #87 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 42902 | not reported | 96 s |
| Tester, Blind Test Writing | opus | 61204 | not reported | 240 s |
| Implementer, Code Writing | opus | 29600 | not reported | 74 s |
| Referee, Referee Round 1 | opus | 21776 | not reported | 42 s |
