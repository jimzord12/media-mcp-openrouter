---
id: TASK-85.3
title: >-
  The conventions give the node --test form that shows only the failing tests of
  a large root test file
status: To Do
assignee: []
created_date: '2026-12-11T22:56:48Z'
updated_date: '2026-12-11T23:04:41Z'
labels: []
dependencies: []
parent_task_id: TASK-85
ordinal: 155000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-78. File: docs/CONVENTIONS.md (the root's row in "Checks by part of the repository" and "One test file" in "Commands that are easy to get wrong"). One principle: a command whose plain form hides what the agent must read has its readable form written down, for briefs to pass on.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 "One test file" gives, for a root test file, the node --test form that shows the failing tests with their reasons and not the passing lines (a reporter, and a name pattern for the Task's tests), so that a brief can pass it on. Proof: the place in the file, and the Behaviour Check of TASK-78
- [ ] #2 The root's row in "Checks by part of the repository" points to it. Proof: the place in the file
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task Check: criteria 1 and 2 met in docs/CONVENTIONS.md (the root's row points to 'One test file'; the bullet gives node --test --test-reporter=dot and --test-name-pattern; the dist/ build fact moved into the bullet, stated once). check-links: 766 files, 1752 links, all resolve. Behaviour Check of TASK-78 still open.
<!-- SECTION:NOTES:END -->
