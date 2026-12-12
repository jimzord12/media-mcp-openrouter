---
id: TASK-86.1
title: A Reviewer's brief leaves the verdict words to the Reviewer's report template
status: To Do
assignee: []
created_date: '2026-12-12T00:29:53Z'
updated_date: '2026-12-12T00:33:09Z'
labels: []
dependencies: []
parent_task_id: TASK-86
ordinal: 159000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-76. File: jz-software-factory/roles/reviewer.md ("How a Reviewer is briefed"). One principle: words another role matches by text have one source.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The role file says that a Reviewer's brief does not write out the words of the verdict or a report format of its own: the Reviewer's profile gives them, and whoever reads the report reads the verdict by those words. Proof: the place in the file, and the old-side runs of TASK-76's scenario
- [ ] #2 No other Machinery file restates the verdict words in a brief's text or template. Proof: a search of jz-software-factory/, .claude/agents/ and docs/project/, named in the Implementer's report
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task Check: one new bullet in 'How a Reviewer is briefed' of jz-software-factory/roles/reviewer.md: the brief never writes out the verdict's words or a report format of its own; the Reviewer's agent profile gives them. Criterion 2: the search found no file that tells a role to write verdict words into a brief; .claude/agents/reviewer.md:78 is the source. check-links: all resolve. Behaviour Check of TASK-76 still open.
<!-- SECTION:NOTES:END -->
