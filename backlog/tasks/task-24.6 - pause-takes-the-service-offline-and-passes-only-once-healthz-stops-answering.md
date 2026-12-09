---
id: TASK-24.6
title: pause takes the service offline and passes only once /healthz stops answering
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:16Z'
updated_date: '2026-12-09T14:51:32Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 67000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 6 of Milestone 2 (TASK-24). Spec 4.1 mode: pause. Criterion P11 (pause), P12 for this path. Files: scripts/northflank-deploy.mjs, .github/workflows/release.yml (operate job); tests: tests/northflank-deploy.test.mjs, tests/release-workflow.test.mjs.
Way: Contract First. Way Signals: 1 yes (extends the script interface and the workflow); 2 yes (production, the rollback of a Release); 3 yes (a failing pause is what the caller sees); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pause calls the pause endpoint; a 2xx or an already-paused answer (409) goes on to the /healthz check, any other answer fails. Proof: node --test tests/northflank-deploy.test.mjs
- [ ] #2 It passes once the public /healthz stops answering 200 within 2 minutes, and fails otherwise. Proof: the same test with a mocked origin and clock
- [ ] #3 The operate job runs it for mode: pause; no body, token, ID or origin is printed. Proof: the same tests and tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 661d353b6f9c13b2b4cc658bf75d3a79403cd157, 2026-12-09T14:51:32Z. The Engineers' worktrees start here too.
<!-- SECTION:NOTES:END -->
