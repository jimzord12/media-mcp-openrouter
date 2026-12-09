---
id: TASK-24.8
title: >-
  logs reports error lines, their times and peak memory from since, and names
  its ending
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:17Z'
updated_date: '2026-12-09T15:42:25Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 69000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 8 of Milestone 2 (TASK-24). Spec 4.1 mode: logs and its three endings. Criterion P11 (logs), P12 for this path. Files: scripts/northflank-deploy.mjs, .github/workflows/release.yml (operate job, its timeout); tests: tests/northflank-deploy.test.mjs, tests/release-workflow.test.mjs.
Way: Contract First. Way Signals: 1 yes (the endings are read by the Release Engineer and decide a rollback); 2 no; 3 yes (watch could not run versus errors found); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 It waits 15 minutes from its own start, then reads runtime logs and memory from since to the end of the wait, walking the log pages forward without counting a line twice. Proof: node --test tests/northflank-deploy-logs.test.mjs, the recorded query windows
- [ ] #2 It prints only the count of lines at level error or above, the time of each, and peak memory in percent; never a line's text. Proof: the same test, a marker in a log line
- [ ] #3 It ends passed (no error line), errors found (one or more), or watch could not run (a logs or metrics call failed or answered unexpectedly, never errors found). Proof: the same test
- [ ] #4 Its own job in release.yml runs it for mode: logs with a timeout that fits the wait; operate is removed. Proof: tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Criterion 4 reworded from 'The operate job' to 'Its own job in release.yml' (the Manager's decision 55).

The proofs name tests/northflank-deploy-logs.test.mjs, the Task's own test file (the Manager's decision 56).

Task start: commit 6f4a7cdc973b2dcde558b6b2bd616042bff09aa4, 2026-12-09T15:42:25Z. The Engineers' worktrees start here too.
<!-- SECTION:NOTES:END -->
