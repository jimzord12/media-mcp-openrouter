---
id: TASK-53.2
title: >-
  A Form Check of a large change runs in parts, each fix checked before the next
  pass (TASK-32)
status: To Do
assignee: []
created_date: '2026-12-10T20:39:01Z'
updated_date: '2026-12-10T20:44:37Z'
labels: []
dependencies: []
parent_task_id: TASK-53
ordinal: 90000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-32. File: jz-software-factory/phases/delivery.md (Form Check), and its Tunable Values row if the limit's wording needs it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 delivery.md's Form Check says a large change (as the Form Check defines it) is reviewed in parts, each part by its own passes and its own count toward the pass limit, for example the Factory Core's files apart from the project's files, so that a late fix in one part does not reopen the others. Proof: Behaviour Check of TASK-32
- [ ] #2 It says that before the next pass starts, each fix is checked against the other files the fixed rule touches, by the Implementer at its brief and read by the Team lead, not left for the next Reviewer. Proof: Behaviour Check of TASK-32
- [ ] #3 The parts are named before the first pass, in the Repair plan or the Form Check's first brief, and are not changed afterwards, so that a split is no way around the pass limit. Proof: the place in delivery.md (Manager decision 72)
<!-- AC:END -->
