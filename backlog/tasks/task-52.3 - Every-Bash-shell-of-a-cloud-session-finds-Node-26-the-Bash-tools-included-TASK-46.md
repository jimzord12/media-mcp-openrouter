---
id: TASK-52.3
title: >-
  Every Bash shell of a cloud session finds Node 26, the Bash tool's included
  (TASK-46)
status: To Do
assignee: []
created_date: '2026-12-10T19:35:04Z'
updated_date: '2026-12-10T20:14:34Z'
labels: []
dependencies: []
parent_task_id: TASK-52
ordinal: 87000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-46, reopened by Manager decision 68. Cause: the Bash tool's shell takes its PATH from the Claude process, which a fresh session starts before the setup script runs, and the shell snapshot writes that PATH last, over what ~/.bashrc set; /opt/node22/bin is on it, ~/.local/bin comes before it. Files: docs/project/claude-code.md (The cloud environment); the environment's setup script, proposed with update_environment, which the owner approves.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The environment's setup script links node, npm, npx and backlog from Node 26's bin directory into /root/.local/bin, as well as writing ~/.bashrc's first line. Proof: get_environment shows the script; node --version in a plain Bash call of the next fresh session prints v26 (Proven by Observation)
- [x] #2 claude-code.md's line on Node 26 says the Bash tool's shell takes its PATH from the Claude process, not from ~/.bashrc, and that the links in ~/.local/bin put Node 26 first on it. Proof: the place in claude-code.md
<!-- AC:END -->
