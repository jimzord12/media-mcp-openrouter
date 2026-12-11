---
id: TASK-64.1
title: >-
  Every first read of the service tells a paused service from a waiting or
  unknown one
status: In Progress
assignee: []
created_date: '2026-12-11T16:56:17Z'
updated_date: '2026-12-11T16:57:05Z'
labels:
  - batch:v1-deploy-fix
dependencies: []
parent_task_id: TASK-64
ordinal: 124000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Spec docs/specs/v1-deploy-fix/spec.md sections 3 and 4 (the one reading; the first reads of deploy, rollback and restart). Files: scripts/northflank-deploy.mjs; tests in tests/northflank-deploy.test.mjs and tests/northflank-deploy-restart.test.mjs. Gives the running fixtures SERVICE(), ROLL and serviceBody deployment.instances: 1 (C10). Task Way: Contract First. Way Signals: 1 yes, the shared reading is used by TASK-64.2 and the printed read line is read by the operator in the workflow log; 2 no, no auth, money or deletion; 3 yes, what a caller sees when the first read refuses (read-service (body), service-state (paused)); 4 yes, every criterion is testable before the code; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 deploy and rollback read S1 and S3 as paused, print 'read service: HTTP 200, deployment paused' and pass (C1, C2, C3; tests: the C1 to C3 deploy and rollback tests)
- [ ] #2 deploy and rollback stop with 'read-service (body); service not changed' on S2 and on each unknown case of spec section 4, with no POST or PATCH (C4; tests: one per case per mode)
- [ ] #3 restart prints the paused read line and refuses S1, S3 and COMPLETED with instances 0 with 'service-state (paused); service not changed'; S2 and each unknown case end 'read-service (body)'; COMPLETED with instances 1 still restarts (C5; tests: the C5 restart tests)
- [ ] #4 No reason, time or other body text is printed by the first reads (C8; test: marker strings in the new answers, asserted absent from the output)
- [ ] #5 npm test at the root passes, with no test removed and no existing assertion changed beyond C10's fixture change (C10; proof: npm test and the diff of the two test files)
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit d9f6727 on task-64-read-service-as-reported, 2026-12-11T16:57:05Z.
<!-- SECTION:NOTES:END -->
