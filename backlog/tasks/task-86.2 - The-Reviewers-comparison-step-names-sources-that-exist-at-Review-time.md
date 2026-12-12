---
id: TASK-86.2
title: The Reviewer's comparison step names sources that exist at Review time
status: To Do
assignee: []
created_date: '2026-12-12T00:29:54Z'
updated_date: '2026-12-12T00:33:10Z'
labels: []
dependencies: []
parent_task_id: TASK-86
ordinal: 160000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-80. File: .claude/agents/reviewer.md (Method for a Milestone, step 5), with its generated .codex/agents copy. One principle: a step names only what exists when the step runs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Step 5 names what the Reviewer compares its own check results with at Review time: the records in the Tasks' entries (each Task's Referee Rounds and test counts), the Milestone Notes' "How to prove the work", and the committed Proof Walk output; and the evidence in the Milestone's entry only where a Team lead already wrote it there. Proof: the place in the file, and the old-side runs of TASK-80's scenario
- [ ] #2 The step no longer names, as the one source, evidence that Evidence Writing writes after Review. Proof: the place in the file
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task Check: step 5 of 'Method for a Milestone' in .claude/agents/reviewer.md names the records that exist at Review time (the Tasks' entries, the Milestone Notes, the Proof Walk's committed output) and the Milestone's entry only where a Team lead already wrote evidence there. .codex copy synced. check-links: all resolve. Behaviour Check of TASK-80 still open.
<!-- SECTION:NOTES:END -->
