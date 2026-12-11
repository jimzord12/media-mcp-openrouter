---
id: TASK-63.1
title: A checked mechanical move of whole files or line ranges is allowed
status: Done
assignee: []
created_date: '2026-12-11T10:35:34Z'
updated_date: '2026-12-11T10:52:40Z'
labels: []
dependencies: []
parent_task_id: TASK-63
ordinal: 121000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-49. CLAUDE.md, Editing, owns how files are changed. Informed by the Friction Reports 2026-12-09-edit-only-rule-blocks-mechanical-file-moves.md and 2026-12-11-team-lead-edited-a-record-with-a-python-replace.md.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 CLAUDE.md's Editing rule allows moving whole files or line ranges unchanged with a shell copy (for example sed -n '<from>,<to>p' or head/tail into the new file), beside the rule that still forbids rewriting source with shell find-and-replace or a script that changes text
- [ ] #2 The move is checked before it is committed: each moved range is compared with its source byte for byte (for example diff or cmp), as well as by the tests; only the lines the move itself must add or change (such as imports) are written with the Edit and Write tools
- [ ] #3 It says why in a few words: re-typing a large move through Edit and Write costs its whole length and risks a half-done split, and a byte comparison proves a copy that re-typing cannot
<!-- AC:END -->
