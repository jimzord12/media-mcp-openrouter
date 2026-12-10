---
id: TASK-25.4
title: migrate.js --check reports the applied migration count and changes nothing
status: In Progress
assignee: []
created_date: '2026-12-10T23:08:56Z'
updated_date: '2026-12-10T23:36:46Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 102000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 4 of Milestone 3 (TASK-25). Spec 4.2 'Deployment hardening', row 'Connection check'. Criterion L9 (and L10's Delivery part). Files: shared/src/db/migrate.ts, shared/src/db/client.ts; tests: a new shared/tests/integration/migrate-check.spec.ts. Depends on Task 3 (same pool options). appliedMigrationCount already answers 0 when the migrations table does not exist.
Way: Contract First. Way Signals: 1 yes (a command and its output lines that the owner runs in Pre-launch and the runbook names); 2 no; 3 yes (what a failed connection prints: only the error class); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 --check on an empty database prints connected and 0 applied, and exits 0. Proof: shared/tests/integration/migrate-check.spec.ts
- [ ] #2 --check on a database with pending migrations applies none: the schema and the migrations table are unchanged, inside a read-only transaction. Proof: the same spec
- [ ] #3 --check uses the same pool options as the service (Task 3). Proof: the same spec, a production run against the plaintext test server fails on TLS
- [ ] #4 A failed connection exits 1 and prints only the error's class, never the URL, a credential or the server's message. Proof: the same spec, marker strings in the URL and a refused port
- [ ] #5 Without --check the entry point still runs the migrations as today. Proof: the same spec
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit f27e04e67e083d6bf8b1550681edfe987c7dd78b, 2026-12-10T23:36Z (UTC).
<!-- SECTION:NOTES:END -->
