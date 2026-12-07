---
id: TASK-23.3
title: CI fails when a workflow other than release.yml holds an environment key
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:16Z'
updated_date: '2026-12-07T21:19:50Z'
labels: []
dependencies: []
parent_task_id: TASK-23
ordinal: 28000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 1 (TASK-23). Spec 4.1 (Only release.yml may hold an environment: key), trust-table rows T15 and T18; part of P1. Files: scripts/check-workflows.mjs; tests: tests/check-workflows.test.mjs and its fixtures.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The check passes on the repository's own .github/workflows, and runs in the root npm test, which CI's Sites Worker job runs. Proof: node --test tests/check-workflows.test.mjs
- [ ] #2 It fails on a fixture workflow, not named release.yml, that holds environment: production. Proof: the same test
- [ ] #3 It fails whatever the key's value or form: environment: ${{ inputs.x }}, and the mapping form with name:. Proof: the same test
- [ ] #4 It passes a fixture release.yml that holds the key, and names the offending file when it fails. Proof: the same test
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 no. 2 yes (it guards which workflow may reach the production Environment; an unsure answer is a yes). 3 no. 4 yes. 5 no. Task Way: Contract First (signal 2).

Task start: commit 68e7ddfc26f65fe8882898a20d5b521d7d5bf91e of task-23-release-workflow, 2026-12-07T21:19Z (the first Assignment, Task Contract Writing).
<!-- SECTION:NOTES:END -->
