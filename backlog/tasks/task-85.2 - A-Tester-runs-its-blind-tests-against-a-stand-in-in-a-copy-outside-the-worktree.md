---
id: TASK-85.2
title: >-
  A Tester runs its blind tests against a stand-in in a copy outside the
  worktree
status: To Do
assignee: []
created_date: '2026-12-11T22:56:47Z'
updated_date: '2026-12-11T23:02:17Z'
labels: []
dependencies: []
parent_task_id: TASK-85
ordinal: 154000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-69. Files: docs/CONVENTIONS.md ("Throwaway files" or "Commands that are easy to get wrong"), .claude/agents/tester.md and implementer.md where they need a pointer, with their generated .codex/agents copies. One principle: a check that needs the project's packages but not the worktree runs in a copy, and nothing in the copy can write to the worktree's dependencies.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The conventions say how blind tests run against a stand-in: in a copy of the repository in the agent's own scratch folder, with the stand-in there, and nothing written into the worktree. Proof: the place in the file, and the Behaviour Check of TASK-69
- [ ] #2 They say that in a copy whose node_modules is linked to the worktree's no pnpm command runs, and the tool is called by its binary in node_modules/.bin instead. Proof: the place in the file, and the Behaviour Check of TASK-69
- [ ] #3 They say that a probe that needs the project's packages runs from such a copy, never from a file in the worktree. Proof: the place in the file
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task Check: the Team lead read the diff against order TASK-69. Criteria 1 to 3: the bullet "Tests against a stand-in, and probes that need the project's packages" in "Commands that are easy to get wrong" in docs/CONVENTIONS.md, with a pointer in "Throwaway files" and one sentence in the tester and implementer profiles; .codex copies regenerated. sync-agents --check and check-links pass. Implementer: 33,159 tokens, 12 tool calls, 48 s.
<!-- SECTION:NOTES:END -->
