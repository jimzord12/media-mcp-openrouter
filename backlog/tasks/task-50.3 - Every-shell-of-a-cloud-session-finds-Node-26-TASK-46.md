---
id: TASK-50.3
title: Every shell of a cloud session finds Node 26 (TASK-46)
status: Done
assignee: []
created_date: '2026-12-09T21:02:03Z'
updated_date: '2026-12-09T21:35:48Z'
labels: []
dependencies: []
parent_task_id: TASK-50
ordinal: 78000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-46. File: docs/project/claude-code.md, The cloud environment. The setup script goes to the Manager to propose.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The setup script puts Node 26 first in the first line of ~/.bashrc, every line run here first, and the Manager proposes it with the environment tools. Proof: the owner's approval, recorded in the evidence; Proven by Observation
- [ ] #2 claude-code.md says how a session checks it (node --version in a plain Bash call prints v26) and what to do when it does not. Proof: the file
<!-- AC:END -->
