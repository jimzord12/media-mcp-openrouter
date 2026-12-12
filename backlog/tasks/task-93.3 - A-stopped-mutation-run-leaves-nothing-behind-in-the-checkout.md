---
id: TASK-93.3
title: A stopped mutation run leaves nothing behind in the checkout
status: In Progress
assignee: []
created_date: '2026-12-12T07:27:12Z'
updated_date: '2026-12-12T07:59:57Z'
labels: []
dependencies: []
parent_task_id: TASK-93
ordinal: 179000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-71, the signal gap. File: shared/scripts/mutate.mjs; tests in a new file under shared/tests/unit/. Way Signals: 1 yes, the command line is an interface that the Reviewer's and the Edge-case Tester's profiles and every agent's mutation run use; 2 no; 3 yes, what a caller sees on a wrong argument or a run that could not test is an error across that boundary; 4 yes; 5 no. Task Way: Contract First.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 On SIGINT or SIGTERM, during the baseline or a mutation, in either mode, the runner stops the test run it started, removes its scratch copy by the same safe steps as at a normal end, and exits with code 130 after SIGINT and 143 after SIGTERM. Proof: the Task's tests
- [ ] #2 A stopped run prints one line that says it was stopped and how many mutations it had finished, and prints no summary that could be read as a full result. Proof: the Task's tests
- [ ] #3 The checkout is unchanged by a stopped run: no file of it differs, and its node_modules is still there. Proof: the Task's tests
- [ ] #4 The header says that a stopped integration run can leave a scratch database and roles on the test server, which the runner does not remove. Proof: the header's lines
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit c5fb6b7 on task-93-mutation-runner, 2026-12-12T08:20Z. Task Way: Contract First.
<!-- SECTION:NOTES:END -->
