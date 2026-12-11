# Evaluation Case: TASK-64.2

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-64.2 - Both-service-polls-treat-waiting-and-paused-rounds-as-not-yet.md`, read at `c4f824c` |
| Task Way | Contract First |
| Task Contract | The Task's entry, its notes: "Task Contract: TASK-64.2", clauses P1 to P8 |
| Starting commit | `1ef59b5` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/northflank-deploy.test.mjs`: the tests whose names start `TASK-64.2` or `TASK-64 edge`; `tests/northflank-deploy-restart.test.mjs`: the tests whose names start `TASK-64.2` or `TASK-64 edge` |
| Read at | `c4f824c` |
| Number of tests | 25 (19 from Build: 10 and 9; 6 from Harden: 4 and 2) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round; Round 1: 1 finding |
| First Assignment started | 2026-12-11T17:07:34Z |
| The Milestone's pull request | #102 |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus, medium | 81,054 | not reported | 143 s |
| Tester, Blind Test Writing | opus, medium | 91,849 | not reported | 248 s |
| Implementer, Code Writing | opus, medium | 37,875 | not reported | 66 s |
| Referee, Round 1 | opus, medium | 24,922 | not reported | 41 s |
