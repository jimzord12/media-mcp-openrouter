---
id: TASK-61.4
title: >-
  The README gives a database command for the integration tests that needs no
  app secret
status: Done
assignee: []
created_date: '2026-12-11T09:39:38Z'
updated_date: '2026-12-11T10:05:13Z'
labels: []
dependencies: []
parent_task_id: TASK-61
ordinal: 116000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-57. File: README.md (the integration tests' line). shared/compose.yaml is not touched.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The README's integration-test line starts PostgreSQL 18 with a command that needs no app secret and no shared/.env: docker run of postgres:18 with the user, password, database and port that its TEST_DATABASE_URL example uses
- [ ] #2 Its TEST_DATABASE_URL example matches that command
<!-- AC:END -->
