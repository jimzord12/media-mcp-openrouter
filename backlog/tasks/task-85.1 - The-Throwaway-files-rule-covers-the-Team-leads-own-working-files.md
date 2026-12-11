---
id: TASK-85.1
title: The Throwaway files rule covers the Team lead's own working files
status: To Do
assignee: []
created_date: '2026-12-11T22:56:47Z'
updated_date: '2026-12-11T22:59:20Z'
labels: []
dependencies: []
parent_task_id: TASK-85
ordinal: 153000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-75. Files: docs/CONVENTIONS.md ("Throwaway files"), .claude/agents/team-lead.md with its generated .codex/agents copy. One principle: every agent that shares a scratch folder keeps its files in a folder of its own, the Team lead included.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 "Throwaway files" in the conventions says the rule holds for the Team lead's own working files: a folder of its own in the scratch folder, named for the role and the Milestone, never the scratch folder's root, a worktree or the checkout. Proof: the place in the file, and the Behaviour Check of TASK-75
- [ ] #2 The team-lead profile says where the Team lead keeps its own scratch files, by pointing to that rule. Proof: the place in the file
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task Check: the Team lead read the diff against order TASK-75. Criterion 1: the bullet "The Team lead too" and the widened opening of "Throwaway files" in docs/CONVENTIONS.md. Criterion 2: the line added to "Your worktree" in .claude/agents/team-lead.md; .codex/agents/team-lead.toml regenerated. sync-agents --check and check-links pass. Implementer: 27,356 tokens, 12 tool calls, 39 s.
<!-- SECTION:NOTES:END -->
