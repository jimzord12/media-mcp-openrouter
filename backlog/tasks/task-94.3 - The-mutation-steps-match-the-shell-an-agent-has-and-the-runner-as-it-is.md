---
id: TASK-94.3
title: The mutation steps match the shell an agent has and the runner as it is
status: To Do
assignee: []
created_date: '2026-12-12T10:38:00Z'
updated_date: '2026-12-12T10:38:08Z'
labels: []
dependencies: []
parent_task_id: TASK-94
ordinal: 183000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-74, with the lines Repair Milestone 2 made stale (the list is in repair-5/notes.md). One principle: an agent finds the command for its own shell written out, and the runner's command line as it is. Files: .claude/agents/reviewer.md (Mutation checks, Shell setup) and .claude/agents/edge-case-tester.md (Method step 2), with their generated Codex copies; docs/CONVENTIONS.md and docs/project/decision-rights.md only where they repeat a step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Mutation checks in the Reviewer's profile gives each step for Bash beside PowerShell: writing the list to a file, finding a leftover copy, removing its node_modules link first and then the copy. Proof: each Bash command run once by the Team lead on a leftover copy made for it in a scratch copy of the repository, and the lines
- [ ] #2 The same section names the runner's options as they are: --unit-only, --integration-only, --tests, --root and what root mode needs; where the link of a root-mode copy is; and that a run stopped by a signal removes its own copy, so a leftover is what a kill it could not handle or a Left in place end leaves. Proof: the lines, read against the header of shared/scripts/mutate.mjs
- [ ] #3 The Edge-case Tester's profile no longer says the runner reaches only shared/. Proof: the line
- [ ] #4 The generated Codex copies are in step and no other file gives a removal step that is wrong for a root-mode copy. Proof: node scripts/sync-agents.mjs --check, node scripts/check-links.mjs, and a search named in the Implementer's report
<!-- AC:END -->
