---
id: TASK-22
title: Switch the project to the JZ Software Factory
status: To Do
assignee: []
created_date: '2026-12-05T07:35:46Z'
updated_date: '2026-12-05T22:08:37Z'
labels: []
dependencies:
  - TASK-19
  - TASK-20
  - TASK-21
documentation:
  - docs/drafts/jz-software-factory-architecture-2026-12-04.md
  - docs/company-protocol/README.md
type: docs
ordinal: 22000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Batch 3, the Switch (decision S9): the one pull request that puts the factory in force. Runs between batches, with no Milestone running. Changes only agent-facing files: AGENTS.md and CLAUDE.md point at jz-software-factory/; the agent profiles are updated and the new roles added (with the sync script); Media MCP's Project Choices file is written (Default Task Way, Skill Pack, Rigor Level, from the owner's recorded choices); the Stack Choices move to the owner's list in decision rights; the status line is removed from every factory file; the old protocol files are retired. Before it: the owner runs the M3 spike in the Codex app. The owner reads the pull request before it merges. Reverting it restores today's protocol.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The project's instruction files and profiles point at the factory, and the old protocol files are retired
- [ ] #2 Media MCP's Project Choices file holds the owner's recorded choices, and no factory file carries the status line
- [ ] #3 The agent docs review approves the change, and the owner approves the merge
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-05, manager, owner's decisions to carry into the Switch: (1) Succession, replacing open PR #16 (closed): when a Manager or Team lead nears its context limit, checked before it starts the next Task or Milestone, it writes its state into the files the factory already keeps, and a fresh session of the same role continues from them; approval one level up (the owner for a Manager, the Manager for a Team lead). (2) Handoff note: the outgoing session also commits a short HANDOFF-NOTE.md on its branch with only what the files do not say (the exact next action, open questions, work in flight); the successor deletes it in its first commit after taking over; Git history keeps it. Write both into roles/manager.md and roles/team-lead.md. (3) Where the project's backlog, Machinery Friction Inbox and Evaluation Cases live become Project Choices. (4) The brief rules added to the Company protocol on 2026-12-05 (round limit 5 or 10, design-record rule, records map, shared list for parallel tasks) and the pre-approvals in decision rights must survive the Switch.

2026-12-06, manager, owner's decision on PR #29: the explanation pages in docs/explain/ (the Delivery Cycle Three-Minute Overview HTML and the Delivery Cycle Explainer HTML) show today's protocol. At the Switch, update them to the factory or mark them out of date, as docs/CONVENTIONS.md's 'Explanation pages' says.
<!-- SECTION:NOTES:END -->
