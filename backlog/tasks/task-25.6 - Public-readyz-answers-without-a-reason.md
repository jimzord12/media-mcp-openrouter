---
id: TASK-25.6
title: Public /readyz answers without a reason
status: Done
assignee: []
created_date: '2026-12-10T23:08:57Z'
updated_date: '2026-12-11T00:04:56Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 104000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 6 of Milestone 3 (TASK-25). Spec 4.2 'Deployment hardening', row '/readyz'. Criterion L3. Files: shared/src/app.ts; tests: a new shared/tests/integration/readyz.spec.ts, and existing tests that read the reason updated.
Way: Contract First. Way Signals: 1 yes (a public HTTP body, read by Northflank's readiness check and smoke check 1); 2 no; 3 yes (what a caller sees when the service is not ready); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Not ready answers 503 with exactly {status: not_ready}: no reason. Proof: shared/tests/integration/readyz.spec.ts, an empty database and an unreachable one
- [x] #2 The reason still reaches the log. Proof: the same spec, captured log
- [x] #3 Ready answers 200 with exactly {status: ready}. Proof: the same spec
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
# Task Contract: TASK-25.6, public /readyz answers without a reason (L3)
Approved by the Team lead on 2026-12-11.

Interface: `GET /readyz` on the app from `createApp` (shared/src/app.ts). Input: the result of the injected `checkReadiness()` (`Readiness` from shared/src/db/client.ts, unchanged: `{ ready: true }` or `{ ready: false, reason: 'database_unreachable' | 'migrations_pending' }`). In production it is `createReadinessCheck(db, expectedMigrationCount)`; the integration spec builds the app with that check over a real database (`buildTestApp({ checkReadiness })`, log read through the returned `log`).

Depends on (context, no new test): `createReadinessCheck` gives `migrations_pending` for a reachable database with fewer applied migrations than expected, `database_unreachable` when the query fails (database.spec.ts pins both); the `x-request-id` middleware and request log; the error handler for a `checkReadiness` that throws (observability.spec.ts, unchanged: still a JSON `{ error: ... }` body, 500 or the exposed AppError's status).

## Clauses

- **C1 Ready.** `checkReadiness()` → `{ ready: true }` (proof: a migrated test database). Status 200, `content-type` `application/json` (as today), body exactly `{ "status": "ready" }`: one key. No `not ready` log line.
- **C2 Not ready, no reason in the body.** `checkReadiness()` → `{ ready: false, reason }`, for each reason. Status 503, `content-type` `application/json` (as today), body exactly `{ "status": "not_ready" }`: one key, no `reason` key, and the reason string appears nowhere in the body text. Same body for both reasons. Proof cases: an empty database (no migrations applied → `migrations_pending`) and an unreachable one (pool at `postgres://nobody:none@127.0.0.1:1/none`, as database.spec.ts:66 → `database_unreachable`).
- **C3 The reason reaches the log.** In each C2 case the request writes exactly one record with `msg: 'not ready'`, level warn (pino `level: 40`), `reason` equal to the check's reason (`'migrations_pending'` / `'database_unreachable'`), and `requestId` equal to the response's `x-request-id`. Unchanged from today; pinned now because the body no longer carries it.
- **C4 Changed earlier expectation.** shared/tests/unit/app.spec.ts, "reports readiness from the database check" (lines 40-45): the 503 body expectation changes from `{ status: 'not_ready', reason: 'migrations_pending' }` to `{ status: 'not_ready' }`. Its 200 status assertion stays.

Nothing else changes: no new error code, no change to `Readiness`, `createReadinessCheck`, headers, `/healthz`, or the request log line.

Code change (Implementer, shared/src/app.ts only): the 503 branch returns `c.json({ status: 'not_ready' }, 503)`; the warn line stays.

## Criteria → clauses

- #1 Not ready answers 503 with exactly {status: not_ready}, empty and unreachable database → C2, C4
- #2 The reason still reaches the log → C3
- #3 Ready answers 200 with exactly {status: ready} → C1

Tests: new shared/tests/integration/readyz.spec.ts for C1-C3 (one case each for ready, empty database, unreachable database; C3's assertions sit in the two C2 cases); C4 in the existing unit test.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit c7451dee6c44744e8b5b241243f13238be1ced65, 2026-12-11T00:01Z (UTC).

Referee Rounds: 1 (green, joined at d4eb216). Tests shown failing at c7451de: the two 503 cases and the unit body check failed on the extra reason key; C1 and C3 keep today's behaviour.
<!-- SECTION:NOTES:END -->
