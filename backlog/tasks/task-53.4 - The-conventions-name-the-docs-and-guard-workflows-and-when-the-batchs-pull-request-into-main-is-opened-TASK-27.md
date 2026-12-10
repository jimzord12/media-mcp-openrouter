---
id: TASK-53.4
title: >-
  The conventions name the docs and guard workflows, and when the batch's pull
  request into main is opened (TASK-27)
status: To Do
assignee: []
created_date: '2026-12-10T20:39:02Z'
updated_date: '2026-12-10T20:47:26Z'
labels: []
dependencies: []
parent_task_id: TASK-53
ordinal: 92000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-27, its Machinery lines (the guard and its workflow came in TASK-51). File: docs/CONVENTIONS.md (Publishing in this repository).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/CONVENTIONS.md names the two workflows TASK-51 added: docs.yml (the link check, on Markdown changes) and guard-main.yml (the check 'Batch Branch carries a version tag' on every pull request into main, run from main's copy). Proof: the place in CONVENTIONS.md
- [x] #2 It says the batch's pull request into main is opened after Version Tagging, and that one opened before fails that check until the check is re-run after the tag is pushed. Proof: the place in CONVENTIONS.md
<!-- AC:END -->
