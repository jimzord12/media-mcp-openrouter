# Evaluation Case: TASK-51.4

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-51.4 - A-workflow-runs-the-guard-on-every-pull-request-into-main-as-a-fixed-named-check.md`, read at `e5e0359398286575ee572cfa9dc89649b7e57d6c` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-51.4 - A-workflow-runs-the-guard-on-every-pull-request-into-main-as-a-fixed-named-check.md |
| Starting commit | `2522b028477c199105ccd0babd099e4b5f7fb7de` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/guard-main-workflow.test.mjs` (all its tests) |
| Read at | `e5e0359398286575ee572cfa9dc89649b7e57d6c` |
| Number of tests | 30 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 2 (the second after a Contract Side change, Manager decision 65) |
| The Milestone's Review | 2 Rounds: Round 1, 5 findings (1 to be fixed); Round 2, 3 findings (0 to be fixed) |
| First Assignment started | 2026-12-10T18:39Z |
| The Milestone's pull request | #87 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 39323 | not reported | 79 s |
| Tester, Blind Test Writing | opus | 35193 | not reported | 103 s |
| Implementer, Code Writing | opus | 20395 | not reported | 34 s |
| Referee, Referee Round 1 | opus | 20905 | not reported | 28 s |
| Tester, rework after the Contract Side change | opus | 38819 | not reported | 80 s |
| Implementer, rework after the Contract Side change | opus | 21482 | not reported | 47 s |
| Referee, Referee Round 2 | opus | 21713 | not reported | 46 s |
