---
id: TASK-23.5
title: >-
  The push build prunes build-SHA images beyond the newest five and never a
  version-tagged one
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:16Z'
updated_date: '2026-12-07T21:33:55Z'
labels: []
dependencies: []
parent_task_id: TASK-23
ordinal: 30000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 5 of Milestone 1 (TASK-23). Spec 4.1, the push row (O7); part of P6. Files: scripts/prune-build-images.mjs, .github/workflows/release.yml (one step); tests: tests/prune-build-images.test.mjs with a fixture listing, tests/release-workflow.test.mjs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 From a fixture listing it picks for deletion exactly the versions whose every tag is a build-<SHA> tag and that are not among the newest five of those. Proof: node --test tests/prune-build-images.test.mjs
- [ ] #2 It never picks a version that carries a version tag or any other tag, also when that version carries a build-<SHA> tag too, and never an untagged version. Proof: the same test
- [ ] #3 With five or fewer build-<SHA> versions it deletes nothing; a failed listing or deletion ends non-zero. Proof: the same test, with a mocked API
- [ ] #4 It prints counts only, never a version ID or a response body. Proof: the same test, with marker values
- [ ] #5 The push build job runs it as its last step, after the verification, and no dispatched job runs it. Proof: node --test tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 no. 2 yes (it deletes package versions). 3 no. 4 yes. 5 no. Task Way: Contract First (signal 2).

Task start: commit fff3b4f3171ee55801022e64bb403fb38db1abc2 of task-23-release-workflow, 2026-12-07T21:33Z (the first Assignment, Task Contract Writing).
<!-- SECTION:NOTES:END -->
