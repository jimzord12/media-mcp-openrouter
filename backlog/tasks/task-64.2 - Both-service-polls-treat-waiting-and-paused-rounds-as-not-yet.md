---
id: TASK-64.2
title: Both service polls treat waiting and paused rounds as not yet
status: In Progress
assignee: []
created_date: '2026-12-11T16:56:27Z'
updated_date: '2026-12-11T17:07:34Z'
labels:
  - batch:v1-deploy-fix
dependencies:
  - TASK-64.1
parent_task_id: TASK-64
ordinal: 125000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Spec docs/specs/v1-deploy-fix/spec.md section 4 (rollout poll in runRollout, restart poll in waitForRestart), through the one reading TASK-64.1 adds. Files: scripts/northflank-deploy.mjs; tests in tests/northflank-deploy.test.mjs and tests/northflank-deploy-restart.test.mjs. Task Way: Contract First. Way Signals: 1 no, it changes no interface another Task uses (it uses TASK-64.1's); 2 no; 3 yes, what a caller sees when a poll fails (rollout-poll (body), rollout (status), restart-poll (image)) must stay as today; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The rollout poll prints 'rollout: waiting, <s> s' or 'rollout: paused, <s> s' for waiting and paused rounds and goes on, bounded by the existing limit; it passes only on COMPLETED with instances 1 or more (C6; tests: the C6 cases)
- [ ] #2 The restart poll does the same, asks /readyz only on COMPLETED with instances 1 or more, counts a waiting round as rollout seen in progress and a paused round not (C7; tests: the C7 cases)
- [ ] #3 Unknown answers end each poll as today: body for a missing or invalid field (instances included), status for a status string outside the four, image for another image on any round (C6, C7; tests: the unknown and image cases)
- [ ] #4 No reason, time or other body text is printed by either poll (C8; test: marker strings asserted absent)
- [ ] #5 npm test passes; the only existing expectation changed is 'no status.deployment' in ROLL_BODY_FAILURES, moved to C6's not-yet tests (C10; proof: npm test and the diff of the test files)
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 1ef59b5 on task-64-read-service-as-reported, 2026-12-11T17:07:34Z.
<!-- SECTION:NOTES:END -->
