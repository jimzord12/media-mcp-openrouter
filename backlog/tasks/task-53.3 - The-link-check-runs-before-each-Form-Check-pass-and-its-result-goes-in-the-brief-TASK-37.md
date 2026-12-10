---
id: TASK-53.3
title: >-
  The link check runs before each Form Check pass and its result goes in the
  brief (TASK-37)
status: To Do
assignee: []
created_date: '2026-12-10T20:39:02Z'
updated_date: '2026-12-10T20:46:58Z'
labels: []
dependencies: []
parent_task_id: TASK-53
ordinal: 91000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-37, its Machinery part (the script and docs.yml came in TASK-51). File: docs/CONVENTIONS.md (Reviewing a change to agent docs).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 docs/CONVENTIONS.md's Reviewing a change to agent docs says the Team lead runs node scripts/check-links.mjs before each Form Check pass, fixes a broken link before the pass starts, and puts the result in the pass's brief. Proof: the place in CONVENTIONS.md
<!-- AC:END -->
