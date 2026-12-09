---
id: TASK-51.4
title: >-
  A workflow runs the guard on every pull request into main as a fixed, named
  check
status: To Do
assignee: []
created_date: '2026-12-09T21:37:07Z'
updated_date: '2026-12-09T21:38:16Z'
labels: []
dependencies: []
parent_task_id: TASK-51
ordinal: 83000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-27. Files: .github/workflows/guard-main.yml, tests/guard-main-workflow.test.mjs. Task Way: Contract First. Way Signals: 1 yes, the owner's ruleset requires the check by its job name; 2 no; 3 no; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 guard-main.yml runs on pull_request into main for opened, synchronize, reopened and edited, with no paths filter, so every pull request into main gets the check. Proof: tests/guard-main-workflow.test.mjs
- [ ] #2 Its one job has the fixed name 'Batch Branch carries a version tag', fetches the tags, and runs node scripts/guard-main.mjs. Proof: tests/guard-main-workflow.test.mjs
- [ ] #3 It follows the repository's workflow rules: actions pinned by commit SHA, permissions contents: read, checkout with persist-credentials: false, a timeout. Proof: tests/guard-main-workflow.test.mjs and the existing workflow tests in npm test
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Manager decision 64: try pull_request_target (runs the base branch's copy; tags read by git ls-remote --tags or the API against the head SHA, peeled tags included; contents: read). Keep it only if its check reports on the PR's head commit and can satisfy a required status check, shown from GitHub's documentation or a scratch run; otherwise keep pull_request and say why in the Milestone Notes.
<!-- SECTION:NOTES:END -->
