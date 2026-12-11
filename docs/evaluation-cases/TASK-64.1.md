# Evaluation Case: TASK-64.1

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-64.1 - Every-first-read-of-the-service-tells-a-paused-service-from-a-waiting-or-unknown-one.md`, read at `c4f824c` |
| Task Way | Contract First |
| Task Contract | The Task's entry, its notes: "Task Contract: TASK-64.1", clauses K1 to K9 |
| Starting commit | `d9f6727` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/northflank-deploy.test.mjs`: the tests whose names start `TASK-64.1`; `tests/northflank-deploy-restart.test.mjs`: the tests whose names start `TASK-64.1` |
| Read at | `c4f824c` |
| Number of tests | 52 (35 and 17) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round; Round 1: 1 finding |
| First Assignment started | 2026-12-11T16:57:05Z |
| The Milestone's pull request | #102 |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus, medium | 80,000 | not reported | 132 s |
| Tester, Blind Test Writing | opus, medium | 87,673 | not reported | 184 s |
| Implementer, Code Writing | opus, medium | 52,843 | not reported | 127 s |
| Referee, Round 1 | opus, medium | 22,719 | not reported | 40 s |
