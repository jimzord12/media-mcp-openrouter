# Evaluation Case: TASK-51.2

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-51.2 - A-workflow-runs-the-link-check-on-every-pull-request-and-push-to-main-that-touches-Markdown.md`, read at `e5e0359398286575ee572cfa9dc89649b7e57d6c` |
| Task Way | Test First |
| Task Contract | None: Test First; the Task's criteria are the shared input |
| Starting commit | `697d89b2d814ffc05d8e4b2b0743a5ac69269b48` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/docs-workflow.test.mjs` (all its tests) |
| Read at | `e5e0359398286575ee572cfa9dc89649b7e57d6c` |
| Number of tests | 10 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 2 Rounds: Round 1, 5 findings (1 to be fixed); Round 2, 3 findings (0 to be fixed) |
| First Assignment started | 2026-12-10T18:25Z |
| The Milestone's pull request | #87 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Tester, Blind Test Writing | opus | 36842 | not reported | 96 s |
| Implementer, Code Writing | opus | 18947 | not reported | 32 s |
| Referee, Referee Round 1 | opus | 17890 | not reported | 37 s |
