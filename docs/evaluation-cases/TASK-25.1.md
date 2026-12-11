# Evaluation Case: TASK-25.1

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-25.1 - Production-refuses-to-start-without-upload-storage-settings-unless-memory-storage-is-allowed.md`, read at `b3a2ee3e5e1850e7f5fd13e40f70cb3a42b69045` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-25.1 - Production-refuses-to-start-without-upload-storage-settings-unless-memory-storage-is-allowed.md |
| Starting commit | `bc7a57c59448e085621cf08fe3587c9bb9136fc3` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `shared/tests/unit/config-storage.spec.ts` |
| Read at | `b3a2ee3e5e1850e7f5fd13e40f70cb3a42b69045` |
| Number of tests | 42 |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 2 Rounds: Round 1, 7 findings (2 to be fixed); Round 2, 5 findings (0 to be fixed) |
| First Assignment started | 2026-12-10T23:09Z |
| The Milestone's pull request | #92 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 48302 | not reported | 85 s |
| Tester, Blind Test Writing (two runs, the first stopped on a missing contract) | opus | 67800 | not reported | 161 s |
| Implementer, Code Writing | opus | 33303 | not reported | 81 s |
| Referee, Referee Round 1 | opus | 24026 | not reported | 38 s |
