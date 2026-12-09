---
id: TASK-24.7
title: restart passes only once the rollout completes and /readyz answers ready
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:16Z'
updated_date: '2026-12-09T15:21:13Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 68000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 7 of Milestone 2 (TASK-24). Spec 4.1 mode: restart. Criterion P11 (restart), P12 for this path. Files: scripts/northflank-deploy.mjs, .github/workflows/release.yml (operate job); tests: tests/northflank-deploy.test.mjs, tests/release-workflow.test.mjs.
Way: Contract First. Way Signals: 1 yes; 2 yes (production); 3 yes; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 restart calls the restart endpoint, then polls until the deployment is COMPLETED and the public /readyz answers ready, for at most 5 minutes; FAILED or the timeout fails the run. Proof: node --test tests/northflank-deploy.test.mjs with a mocked API, origin and clock
- [ ] #2 Its own job in release.yml runs it for mode: restart; no body, token, ID or origin is printed. Proof: the same tests and tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Criterion 2 reworded from 'The operate job' to 'Its own job in release.yml' (the Manager's decision 55).

Task start: commit 8e9671ea0a3aed691ce26d4951d1107a7051f8a9, 2026-12-09T15:21:12Z. The Engineers' worktrees start here too.
<!-- SECTION:NOTES:END -->
