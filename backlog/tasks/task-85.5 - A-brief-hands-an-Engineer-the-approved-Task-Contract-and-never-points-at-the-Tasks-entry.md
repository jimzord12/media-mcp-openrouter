---
id: TASK-85.5
title: >-
  A brief hands an Engineer the approved Task Contract, and never points at the
  Task's entry
status: To Do
assignee: []
created_date: '2026-12-11T22:56:49Z'
updated_date: '2026-12-11T23:06:08Z'
labels: []
dependencies: []
parent_task_id: TASK-85
ordinal: 157000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-81. File: docs/CONVENTIONS.md ("Worktrees for the Implementer, the Tester and the Referee"). One principle: a brief points an agent only at what the agent's worktree holds.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The conventions say that an Engineer's or the Referee's worktree starts from the Task's starting commit, so the Task's entry there holds no approved Task Contract, and that the brief hands the contract over itself: its text, or a file outside the worktrees whose path the brief gives. Proof: the place in the file, and the Behaviour Check of TASK-81
- [ ] #2 They say that a brief never points such an agent at the Task's entry, the main checkout or another branch for the contract; an agent with an incomplete contract goes to that file or stops and asks. Proof: the place in the file, and the Behaviour Check of TASK-81
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task Check: criteria 1 and 2 met by the new bullet 'A brief points only at what the worktree holds' in docs/CONVENTIONS.md, section 'Worktrees for the Implementer, the Tester and the Referee'. check-links: 766 files, 1754 links, all resolve. Behaviour Check of TASK-81 still open.
<!-- SECTION:NOTES:END -->
