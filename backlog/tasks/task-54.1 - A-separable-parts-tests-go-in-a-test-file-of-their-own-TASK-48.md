---
id: TASK-54.1
title: A separable part's tests go in a test file of their own (TASK-48)
status: Done
assignee: []
created_date: '2026-12-10T21:24:00Z'
updated_date: '2026-12-10T21:28:46Z'
labels: []
dependencies: []
parent_task_id: TASK-54
ordinal: 94000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-48. Files: jz-software-factory/phases/delivery.md (one rule in Build that every Step writing tests follows, with a pointer from Blind Test Writing, After-code Test Writing and Edge-case Search), .claude/agents/tester.md and its generated .codex/agents/ file, the Implementer's and the Edge-case Tester's profiles only where they say how tests are written, docs/CONVENTIONS.md (where this project's support modules live).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 delivery.md says, once, in a rule that Blind Test Writing, After-code Test Writing and Edge-case Search point to, that a Task which adds a separable part (such as a mode, a command or an endpoint) to code whose tests already exist puts that part's tests in a new file of their own, not appended to the existing file, also when the Milestone Map names one test file for the code. Proof: Behaviour Check of TASK-48, point 1
- [x] #2 The same rule says that what the test files of one code share (fixtures, fakes, builders, constants) comes from a support module they import, and is never copied or defined again in a test file. Proof: Behaviour Check of TASK-48, point 1
- [x] #3 The Tester's profile says it where it says how tests are written, and its .codex/agents/ file is regenerated (node scripts/sync-agents.mjs --check passes). Proof: the place in .claude/agents/tester.md; the sync check
- [x] #4 docs/CONVENTIONS.md names where this project's support modules live: tests/support/ at the root and shared/tests/support/ in shared/. Proof: the place in docs/CONVENTIONS.md
<!-- AC:END -->
