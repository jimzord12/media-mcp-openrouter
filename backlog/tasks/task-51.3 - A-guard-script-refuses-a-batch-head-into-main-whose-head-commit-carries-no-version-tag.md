---
id: TASK-51.3
title: >-
  A guard script refuses a batch/ head into main whose head commit carries no
  version tag
status: In Progress
assignee: []
created_date: '2026-12-09T21:37:07Z'
updated_date: '2026-12-10T18:30:20Z'
labels: []
dependencies: []
parent_task_id: TASK-51
ordinal: 82000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-27. Files: scripts/guard-main.mjs, tests/guard-main.test.mjs. Task Way: Contract First. Way Signals: 1 yes, CI calls it and a ruleset will require its result; 2 no; 3 yes, what the pull request shows when it is refused; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 For base main and head batch/<name> it exits 0 when the head commit carries a tag matching ^v[0-9]+.[0-9]+.[0-9]+$ (the form scripts/release-validate.mjs accepts). Proof: tests/guard-main.test.mjs on a temporary Git repository
- [ ] #2 For base main and head batch/<name> with no such tag on the head commit it exits 1, and its message names the branch and says the Release's version tag is missing. Proof: tests/guard-main.test.mjs
- [ ] #3 For any other head branch, or any base but main, it exits 0. Proof: tests/guard-main.test.mjs
- [ ] #4 It reads the base, the head branch and the head commit from the pull request's GitHub Actions environment, and refuses (exit 1) when one is missing. Proof: tests/guard-main.test.mjs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit b40dfd2, 2026-12-10T18:30Z.
<!-- SECTION:NOTES:END -->
