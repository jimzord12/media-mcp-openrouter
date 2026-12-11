# Evaluation Case: TASK-65.1

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-65.1 - Build-images-are-kept-for-at-least-30-days.md`, read at `30d4db4` |
| Task Way | Contract First |
| Task Contract | The Task's entry, its notes: the approved Task Contract, clauses Q1 to Q8 |
| Starting commit | `01ef741` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `tests/prune-build-images.test.mjs`: every test; `tests/build-image-retention-comments.test.mjs`: every test; `tests/deploy-runbook.test.mjs`: the four tests whose names hold `TASK-65.1` or `R4` |
| Read at | `30d4db4` |
| Number of tests | 86 (77, 5 and 4) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 2 |
| The Milestone's Review | 1 Round; Round 1: 1 finding |
| First Assignment started | 2026-12-11T19:55:00Z |
| The Milestone's pull request | #111 |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | not reported in the repository: the session's rules keep it out of pushed files; sent to the Manager by message |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus, medium | 129,729 | not reported | 436 s |
| Tester, Blind Test Writing | opus, medium | 162,719 | not reported | 409 s |
| Implementer, Code Writing | opus, medium | 62,609 | not reported | 139 s |
| Referee, Round 1 | opus, medium | 30,412 | not reported | 39 s |
| Tester, rework after Round 1 | opus, medium | 37,991 | not reported | 46 s |
| Referee, Round 2 | opus, medium | 28,906 | not reported | 31 s |
