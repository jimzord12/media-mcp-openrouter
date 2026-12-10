---
id: TASK-53.1
title: The Behaviour Check says how a side is made (TASK-47)
status: To Do
assignee: []
created_date: '2026-12-10T20:39:01Z'
updated_date: '2026-12-10T20:45:34Z'
labels: []
dependencies: []
parent_task_id: TASK-53
ordinal: 89000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-47. Files: jz-software-factory/phases/delivery.md (Behaviour Check); docs/project/claude-code.md (the Claude Code part). Starts from the first Repair's runs/README.md and notes, which the order turns into a rule.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 delivery.md's Behaviour Check says each side is a plain copy of its commit with no version-control metadata, not a worktree or a clone of the repository. Proof: Behaviour Check of TASK-47
- [x] #2 It says the records that describe the orders, their fixes or the failure are removed from each copy (the Friction Reports, the order entries, the batch's briefs, notes and decisions, earlier Milestones' records, the Evaluation Cases and the Repair's own folder with its scenarios), and what stays (the side's instructions, the spec and the Milestone Map). Proof: Behaviour Check of TASK-47
- [x] #3 docs/project/claude-code.md says an Agent-tool run gets the session checkout's CLAUDE.md and AGENTS.md loaded whatever side it reads, so every old-side run of an order that changes them runs before the change reaches the checkout, or the order goes to the Manager. Proof: Behaviour Check of TASK-47
<!-- AC:END -->
