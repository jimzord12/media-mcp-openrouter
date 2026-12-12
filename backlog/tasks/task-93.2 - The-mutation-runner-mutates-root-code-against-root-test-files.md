---
id: TASK-93.2
title: The mutation runner mutates root code against root test files
status: In Progress
assignee: []
created_date: '2026-12-12T07:27:11Z'
updated_date: '2026-12-12T07:43:38Z'
labels: []
dependencies: []
parent_task_id: TASK-93
ordinal: 178000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-71, the root gap. File: shared/scripts/mutate.mjs; tests in a new file under shared/tests/unit/. Way Signals: 1 yes, the command line is an interface that the Reviewer's and the Edge-case Tester's profiles and every agent's mutation run use; 2 no; 3 yes, what a caller sees on a wrong argument or a run that could not test is an error across that boundary; 4 yes; 5 no. Task Way: Contract First.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 With --root, a mutation's file is relative to the repository root and lies outside shared/; it is mutated in a scratch copy, never in the checkout, and a file that is missing, in shared/ or outside the copy is reported as invalid. Proof: the Task's tests
- [ ] #2 With --root, the baseline and every mutation run the root test files that --tests names with node --test; --root without --tests, or with --unit-only or --integration-only, is refused with exit code 2 and the usage line. Proof: the Task's tests
- [ ] #3 A root mutation is reported as killed with the names of the failed tests, SURVIVED, invalid or error, and the run exits 0, 1 or 2, by the same rules as a shared/ mutation. Proof: the Task's tests
- [ ] #4 The runner removes its root copy at the end and leaves the checkout's node_modules untouched. Proof: the Task's tests
- [ ] #5 The header says how root mode is called and what it does not do: it does not build the Worker, so a test that reads dist/ is not for it. Proof: the header's lines
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 9d39a6e on task-93-mutation-runner, 2026-12-12T07:45Z. Task Way: Contract First.
<!-- SECTION:NOTES:END -->
