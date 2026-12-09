---
id: TASK-50.2
title: The conventions say how a skill is added (TASK-38)
status: Done
assignee: []
created_date: '2026-12-09T21:02:02Z'
updated_date: '2026-12-09T21:35:47Z'
labels: []
dependencies: []
parent_task_id: TASK-50
ordinal: 77000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-38. File: docs/CONVENTIONS.md, Skills.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Skills says a skill is added with the pinned skills@1.5.0 add, never skills@latest. Proof: Behaviour Check of TASK-38
- [ ] #2 It says what is checked in skills-lock.json before the commit: only the new entry is added, with the ref the other entries of its source carry, and any other changed line is undone; then the restore installs it. Proof: Behaviour Check of TASK-38
- [ ] #3 The restore bullet says the restore may rewrite another entry, which is undone before a commit. Proof: the file
<!-- AC:END -->
