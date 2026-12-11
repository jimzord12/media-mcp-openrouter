# Evaluation Case: TASK-25.3

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-25.3 - Production-database-connections-always-use-verified-TLS.md`, read at `b3a2ee3e5e1850e7f5fd13e40f70cb3a42b69045` |
| Task Way | Contract First |
| Task Contract | The plan of backlog/tasks/task-25.3 - Production-database-connections-always-use-verified-TLS.md |
| Starting commit | `b305c982a9b6aef55a0152a447f0e02c7b0bf4cc` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `shared/tests/unit/database-tls.spec.ts`; `shared/tests/integration/database-tls-handshake.spec.ts` (added in Harden) |
| Read at | `b3a2ee3e5e1850e7f5fd13e40f70cb3a42b69045` |
| Number of tests | 86 (76 unit, 10 integration) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 2 Rounds: Round 1, 7 findings (2 to be fixed); Round 2, 5 findings (0 to be fixed) |
| First Assignment started | 2026-12-10T23:26Z |
| The Milestone's pull request | #92 (into `batch/v1-shared-service`) |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | claude-opus-5-5 |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus | 73501 | not reported | 181 s |
| Tester, Blind Test Writing | opus | 67033 | not reported | 203 s |
| Implementer, Code Writing | opus | 48649 | not reported | 119 s |
| Referee, Referee Round 1 | opus | 24478 | not reported | 41 s |
