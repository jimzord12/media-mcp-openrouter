---
id: TASK-92.1
title: >-
  A Task Contract's unrun facts about an outside system are run before the
  contract is approved
status: Done
assignee: []
created_date: '2026-12-12T06:58:58Z'
updated_date: '2026-12-12T07:23:52Z'
labels: []
dependencies: []
parent_task_id: TASK-92
ordinal: 174000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-87. One principle: a fact about an outside system that nobody ran is not approved into a Task Contract. Files: jz-software-factory/phases/delivery.md (Task Contract Writing, Task Contract Examination), and each line of jz-software-factory/roles/ or docs/explain/ that repeats what those Steps check.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Task Contract Writing says the Implementer's report marks each fact the contract states about an outside system, such as a database, a library or a service, that it did not run. Proof: the place in delivery.md that says it
- [x] #2 Task Contract Examination says the Team lead runs each fact so marked before it approves, and corrects the clause when the run shows it wrong. Proof: TASK-87's Behaviour Check, a probe as repair-5/plan.md says, and the place in delivery.md that says it
- [x] #3 No other file of the Machinery states the checks of Task Contract Examination differently. Proof: a search of jz-software-factory/, docs/ and .claude/agents/ named in the Implementer's report, and node scripts/check-links.mjs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Done in Repair Milestone 1 of Pit Stop 5 (TASK-92, pull request #118). Order TASK-87, Proven by Observation. The Manager's fix from Examine is in: a fact the Team lead cannot run is checked against the system's documentation.
<!-- SECTION:NOTES:END -->
