---
id: TASK-62.1
title: A Behaviour Check side holds the installed skills its instructions name
status: Done
assignee: []
created_date: '2026-12-11T10:05:56Z'
updated_date: '2026-12-11T10:32:52Z'
labels: []
dependencies: []
parent_task_id: TASK-62
ordinal: 118000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-58. File: docs/project/claude-code.md ("Make a side of a Behaviour Check" row).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 "Make a side" says that after the archive, the side's installed skills are restored into the side at the side's own skills-lock.json, with the pinned restore the conventions give, so each side holds the skills its own instructions name; the restore's change to skills-lock.json is undone in the side by a step that works without Git, since a side has no .git (for example extracting skills-lock.json again from the side's own archive with tar -xf <file>.tar -C <dir> skills-lock.json), as Manager decision 91 asks
- [ ] #2 It says why in a few words: the installed skills are not tracked, so an archive leaves them out
<!-- AC:END -->
