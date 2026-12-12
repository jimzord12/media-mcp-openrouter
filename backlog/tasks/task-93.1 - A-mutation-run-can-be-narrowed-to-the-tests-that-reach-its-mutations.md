---
id: TASK-93.1
title: A mutation run can be narrowed to the tests that reach its mutations
status: In Progress
assignee: []
created_date: '2026-12-12T07:27:10Z'
updated_date: '2026-12-12T07:29:31Z'
labels: []
dependencies: []
parent_task_id: TASK-93
ordinal: 177000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-89, with the time gap of TASK-71. File: shared/scripts/mutate.mjs; tests in new files under shared/tests/unit/. Way Signals: 1 yes, the command line is an interface that the Reviewer's and the Edge-case Tester's profiles and every agent's mutation run use; 2 no; 3 yes, what a caller sees on a wrong argument or a run that could not test is an error across that boundary; 4 yes; 5 no. Task Way: Contract First.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 With --integration-only, the baseline and every mutation run the integration project only; --unit-only still runs the unit project only; the two together are refused with exit code 2 and the usage line. Proof: the Task's tests, run with pnpm exec vitest run --project unit <the new test file>
- [ ] #2 With --tests <path>, which may be given more than once, the baseline and every mutation run only the named test files, in each project that runs. Proof: the Task's tests
- [ ] #3 Named test files that match no test are refused before any mutation, with exit code 2: such a run never reports a mutation as survived or killed. Proof: the Task's tests
- [ ] #4 Without the new options, the runner reports and exits as before: killed, SURVIVED, invalid and error lines, and exit codes 0, 1 and 2. Proof: the Task's tests
- [ ] #5 The header of mutate.mjs gives the new options, and says that the integration project runs only for a mutation the unit project did not kill, so that a kill by the unit project says nothing about the integration tests. Proof: the header's lines, and a test that reads the usage line the runner prints
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 918bf02 on task-93-mutation-runner, 2026-12-12T07:30Z. Task Way: Contract First.
<!-- SECTION:NOTES:END -->
