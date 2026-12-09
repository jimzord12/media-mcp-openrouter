---
id: TASK-24.3
title: >-
  The run summary shows the version, both digests, the start time, the schema
  state and each smoke check
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:15Z'
updated_date: '2026-12-09T13:35:21Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 64000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 2 (TASK-24). Spec 4.1 deploy step 5 and rollback's summary. Criterion P13, P12 for this path. Files: scripts/northflank-deploy.mjs; tests: tests/northflank-deploy.test.mjs, fixture journals under tests/.
Way: Contract First. Way Signals: 1 yes (reads the smoke script's output lines, the contract Milestone 3 builds to; writes the step summary); 2 no; 3 no; 4 yes; 5 no. Contract First by Signal 1.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 For deploy, the schema state is the tag of the last entry of shared/migrations/meta/_journal.json at the deployed commit. Proof: node --test tests/northflank-deploy.test.mjs with fixture journals
- [ ] #2 For rollback, the schema state is the last tag of rolled_back_from's journal (git show <rolled_back_from>:shared/migrations/meta/_journal.json, injected). Proof: the same test
- [ ] #3 The summary holds the version, the new and previous digest, the run's start time, and each smoke check's pass or fail read from the smoke output lines; an unreadable journal or smoke output is named as such, never guessed. Proof: the same test
- [ ] #4 Nothing read from Northflank or the smoke output other than the fixed-format result lines reaches the summary. Proof: the same test, marker strings
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit d984f5e5f4c11fa3ef482398d268faf3682b2667, 2026-12-09T13:35:21Z.
<!-- SECTION:NOTES:END -->
