# Evaluation Case: TASK-65.3

## Input

| Item | Value |
|---|---|
| The Task's entry | `backlog/tasks/task-65.3 - The-connection-check-proves-the-migration-users-rights.md`, read at `30d4db4` |
| Task Way | Contract First |
| Task Contract | The Task's entry, its notes: the approved Task Contract, clauses K1 to K11 |
| Starting commit | `fe79137` |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | `shared/tests/integration/migration-rights-check.spec.ts`: every test; `shared/tests/integration/migrate-check.spec.ts`: the five tests whose names hold `K8` or `K2(a)`; `shared/tests/integration/database-tls-handshake.spec.ts`: the two tests "with DATABASE_CA_CERT in %s, --check connects over verified TLS despite sslmode=disable"; `shared/tests/unit/connection-check-classify.spec.ts`: the test whose name starts `K4`; `shared/tests/integration/migration-grants.spec.ts`: "G7 (a)"; `tests/deploy-runbook.test.mjs`: the tests whose names start `C3:`, `C1:` or `M7 (TASK-65.3)`, and the three whose names hold `TASK-65.3 K11` |
| Read at | `30d4db4` |
| Number of tests | 28 (13, 5, 2, 1, 1 and 6) |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | 1 |
| The Milestone's Review | 1 Round; Round 1: 1 finding |
| First Assignment started | 2026-12-11T20:43:40Z |
| The Milestone's pull request | #111 |
| The Manager's model | claude-opus-5-5 |
| The Team lead's model | not reported in the repository: the session's rules keep it out of pushed files; sent to the Manager by message |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| Implementer, Task Contract Writing | opus, medium | 151,794 | not reported | 450 s |
| Tester, Blind Test Writing | opus, medium | 156,680 | not reported | 480 s |
| Implementer, Code Writing | opus, medium | 59,615 | not reported | 121 s |
| Referee, Round 1 | opus, medium | 41,062 | not reported | 100 s |
