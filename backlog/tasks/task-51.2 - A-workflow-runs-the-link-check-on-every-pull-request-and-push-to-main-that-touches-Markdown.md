---
id: TASK-51.2
title: >-
  A workflow runs the link check on every pull request and push to main that
  touches Markdown
status: In Progress
assignee: []
created_date: '2026-12-09T21:37:06Z'
updated_date: '2026-12-10T18:29:31Z'
labels: []
dependencies: []
parent_task_id: TASK-51
ordinal: 81000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-37. Files: .github/workflows/docs.yml, tests/docs-workflow.test.mjs. Task Way: Test First. Way Signals: 1 no, no other part uses the workflow; 2 no; 3 no; 4 yes, the workflow's shape is checked by parsing it; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 docs.yml runs on pull_request and on push to main, with paths covering **/*.md, scripts/check-links.mjs, its test file and the workflow itself, and its job runs node scripts/check-links.mjs and node --test tests/check-links.test.mjs on Node 26. Proof: tests/docs-workflow.test.mjs
- [ ] #2 It follows the repository's workflow rules: actions pinned by commit SHA, permissions contents: read, checkout with persist-credentials: false, a timeout. Proof: tests/docs-workflow.test.mjs and the existing workflow tests in npm test
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 697d89b, 2026-12-10T18:25Z.

Referee Rounds: 1 (green). Joined work: TASK-51.2-referee ca7c6b6 (code 26dcde1, tests 60a09a8). Task check: node --test tests/docs-workflow.test.mjs 10/10; npm test 2057/2057.
<!-- SECTION:NOTES:END -->
