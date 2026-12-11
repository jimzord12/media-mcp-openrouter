---
id: TASK-63.2
title: Each agent profile's editing line allows the checked mechanical move
status: To Do
assignee: []
created_date: '2026-12-11T10:35:34Z'
labels: []
dependencies: []
parent_task_id: TASK-63
ordinal: 122000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-49. The line 'Change files with the Edit and Write tools. Never rewrite source with shell find-and-replace.' is repeated in seven Claude Code profiles (edge-case-tester, implementer, polisher, product-analyst, release-engineer, solutions-architect, tester); scripts/sync-agents.mjs writes their Codex copies.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Each of the seven profiles' editing line allows the checked mechanical move as CLAUDE.md says, without restating its steps
- [ ] #2 node scripts/sync-agents.mjs updates the Codex profiles, and node scripts/sync-agents.mjs --check then says they are up to date
<!-- AC:END -->
