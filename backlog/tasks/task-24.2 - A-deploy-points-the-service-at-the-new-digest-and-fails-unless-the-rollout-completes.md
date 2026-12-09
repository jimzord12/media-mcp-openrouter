---
id: TASK-24.2
title: >-
  A deploy points the service at the new digest and fails unless the rollout
  completes
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:15Z'
updated_date: '2026-12-09T13:21:31Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 63000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 2 of Milestone 2 (TASK-24). Spec 4.1 mode: deploy, script step 3.5. Criterion P4 (its image-change, resume and rollout parts), P12 for these paths. Files: scripts/northflank-deploy.mjs; tests: tests/northflank-deploy.test.mjs.
Way: Contract First. Way Signals: 1 yes (extends 24.1's script interface); 2 yes (changes the production service); 3 yes (a failed rollout is what the caller sees); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Only after the migration's SUCCESS, the service is patched to the new image by digest, then resumed. Proof: node --test tests/northflank-deploy.test.mjs, the call order
- [ ] #2 Resume answering 409 counts as success; any other non-2xx fails the run. Proof: the same test
- [ ] #3 The rollout is polled for at most 10 minutes: COMPLETED passes, FAILED or the timeout fails the run. Proof: the same test with an injected clock
- [ ] #4 No body, token or ID is printed on any of these paths. Proof: the same test, marker strings
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 8cfc0c5333fd229fb1300632e2596bb65bda6eb3, 2026-12-09T13:21:31Z.
<!-- SECTION:NOTES:END -->
