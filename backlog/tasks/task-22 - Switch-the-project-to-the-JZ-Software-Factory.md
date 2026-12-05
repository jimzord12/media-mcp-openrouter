---
id: TASK-22
title: Switch the project to the JZ Software Factory
status: To Do
assignee: []
created_date: '2026-12-05T07:35:46Z'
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
