---
id: TASK-54.3
title: A Task Contract cites only the earlier clauses it touches (TASK-48)
status: Done
assignee: []
created_date: '2026-12-10T21:24:00Z'
updated_date: '2026-12-10T21:31:07Z'
labels: []
dependencies: []
parent_task_id: TASK-54
ordinal: 96000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-48. Files: jz-software-factory/phases/delivery.md (Task Contract Writing, Task Contract Examination), the Implementer's role file or profile only if it restates how a contract is written.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Task Contract Writing says that the contract of a Task which extends a part an earlier Task built names, by reference, the earlier clauses it changes or depends on, and restates none that it leaves as they are. Proof: the place in delivery.md
- [x] #2 Task Contract Examination checks it: a contract that restates earlier clauses it does not change goes back. Proof: the place in delivery.md
- [x] #3 An Engineer briefed with such a contract is given the earlier clauses it cites with it, not every earlier contract in full. Proof: the place in delivery.md
<!-- AC:END -->
