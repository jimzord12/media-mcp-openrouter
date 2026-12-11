---
id: TASK-64.3
title: >-
  The provider notes record the service answers Northflank gave on 11 December
  2026
status: In Progress
assignee: []
created_date: '2026-12-11T16:56:27Z'
updated_date: '2026-12-11T17:18:20Z'
labels:
  - batch:v1-deploy-fix
dependencies: []
parent_task_id: TASK-64
ordinal: 126000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Spec section 5, C9, from section 3's table and section 7's GHCR finding. File: docs/NORTHFLANK-AND-B2.md (docs/DEPLOY.md does not describe the printed lines, so it is not changed). Task Way: Build then Test. Way Signals: 1 no, a provider notes section is no interface; 2 no; 3 no; 4 no, a doc section has no test; 5 yes, a document is checked by reading, so it is checked by the Review.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 docs/NORTHFLANK-AND-B2.md has a dated section with spec section 3's states S1 to S5 and the paused image change, and the GHCR pruning finding, with no project, service or job ID, no owner name and no digest (C9; proof: the Review reads it; npm test passes for the link check)
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 2691b9a on task-64-read-service-as-reported, 2026-12-11T17:17:42Z.

Task Way: Build then Test (a document; no Tester, no Referee). Proof: the Review reads the section; check-links all resolve.
<!-- SECTION:NOTES:END -->
