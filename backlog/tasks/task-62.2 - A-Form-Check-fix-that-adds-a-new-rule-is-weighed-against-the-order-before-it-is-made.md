---
id: TASK-62.2
title: >-
  A Form Check fix that adds a new rule is weighed against the order before it
  is made
status: Done
assignee: []
created_date: '2026-12-11T10:05:56Z'
updated_date: '2026-12-11T10:32:52Z'
labels: []
dependencies: []
parent_task_id: TASK-62
ordinal: 119000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-59. File: jz-software-factory/phases/delivery.md (Form Check).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The Form Check says that before a finding is fixed, the Team lead weighs a fix that would add a new rule or mechanism, rather than correct the text found wrong, against the order; when it goes beyond what the order asks, the finding may be left open with its reason instead of fixed by default
- [ ] #2 It gives the reason in a few words: such fixes open new findings pass after pass, in text the order never asked for
- [ ] #3 It fits the Form Check's existing rules on the pass limit and on open findings going to the Manager, without repeating them
<!-- AC:END -->
