---
id: TASK-25.6
title: Public /readyz answers without a reason
status: In Progress
assignee: []
created_date: '2026-12-10T23:08:57Z'
updated_date: '2026-12-11T00:01:05Z'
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
- [ ] #1 Not ready answers 503 with exactly {status: not_ready}: no reason. Proof: shared/tests/integration/readyz.spec.ts, an empty database and an unreachable one
- [ ] #2 The reason still reaches the log. Proof: the same spec, captured log
- [ ] #3 Ready answers 200 with exactly {status: ready}. Proof: the same spec
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit c7451dee6c44744e8b5b241243f13238be1ced65, 2026-12-11T00:01Z (UTC).
<!-- SECTION:NOTES:END -->
