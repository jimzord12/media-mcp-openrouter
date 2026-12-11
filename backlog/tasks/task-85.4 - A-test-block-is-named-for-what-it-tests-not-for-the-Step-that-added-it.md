---
id: TASK-85.4
title: A test block is named for what it tests, not for the Step that added it
status: To Do
assignee: []
created_date: '2026-12-11T22:56:49Z'
updated_date: '2026-12-11T23:05:34Z'
labels: []
dependencies: []
parent_task_id: TASK-85
ordinal: 156000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-79. Files: docs/CONVENTIONS.md ("Checks by part of the repository", beside "Test support modules"), .claude/agents/edge-case-tester.md and polisher.md where they need a pointer, with their generated .codex/agents copies. One principle: a test's name says what is tested; who added it and when is history.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The conventions say that in both parts a describe name and a test name say what is tested, and that the Step, the role or the Task that added a block stands in a comment at most. Proof: the place in the file, and the Behaviour Check of TASK-79
- [ ] #2 The Edge-case Tester and the Polisher reach the rule from their profiles. Proof: the places in the files
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task Check: criterion 1 met by the new bullet 'Test names' in docs/CONVENTIONS.md (after 'Test support modules'); criterion 2 met by one pointer sentence each in .claude/agents/edge-case-tester.md (Method step 4) and polisher.md (names bullet), .codex copies regenerated. sync-agents --check: up to date. check-links: 766 files, 1753 links, all resolve. Behaviour Check of TASK-79 still open.
<!-- SECTION:NOTES:END -->
