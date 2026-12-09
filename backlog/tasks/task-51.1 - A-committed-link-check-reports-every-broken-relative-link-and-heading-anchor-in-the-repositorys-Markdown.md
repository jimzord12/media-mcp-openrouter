---
id: TASK-51.1
title: >-
  A committed link check reports every broken relative link and heading anchor
  in the repository's Markdown
status: In Progress
assignee: []
created_date: '2026-12-09T21:37:06Z'
updated_date: '2026-12-09T21:38:16Z'
labels: []
dependencies: []
parent_task_id: TASK-51
ordinal: 80000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-37. Files: scripts/check-links.mjs, tests/check-links.test.mjs (and fixtures). Task Way: Contract First. Way Signals: 1 yes, a command-line interface CI and the Team lead call; 2 no; 3 yes, what a caller sees when a link is broken; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 node scripts/check-links.mjs exits 0 when every relative link in the Markdown files it checks resolves to an existing file and, for a .md target, to a heading anchor by GitHub's slug rules (duplicate headings take -1, -2). Proof: tests/check-links.test.mjs on fixtures
- [ ] #2 It exits 1 and prints each broken link as <file>:<line>: <target> with whether the file or the anchor is missing. Proof: tests/check-links.test.mjs
- [ ] #3 It ignores links with a scheme (https:, mailto:), links inside fenced code blocks and inline code spans, and decodes percent-encoded paths. Proof: tests/check-links.test.mjs
- [ ] #4 It checks the Markdown files Git tracks in the repository, by default from the repository root. Proof: tests/check-links.test.mjs on a temporary Git repository
- [ ] #5 Run on this repository at the Milestone's last commit it exits 0. Proof: node scripts/check-links.mjs at the root
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 21f9f75, 2026-12-09T21:38Z.
<!-- SECTION:NOTES:END -->
