---
id: TASK-15
title: Deploy the shared service in fixture mode
status: To Do
assignee: []
created_date: '2026-12-02T13:26:40Z'
labels: []
dependencies:
  - TASK-9
  - TASK-12
  - TASK-13
  - TASK-14
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 15000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Release the tested commit to the existing Northflank project after the compatibility and infrastructure checks.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Run validated migrations through a private in-project job before promotion. Smoke tests check TLS, auth, MCP, B2 read and write, playback and restart recovery.
- [ ] #2 Record actual resource use and endpoint and confirm observed shared spend. Keep a recoverable image and schema state.
- [ ] #3 Keep generation fixtures as the release path. Any real generation needs owner approval for the specific model and spend limit.
<!-- AC:END -->
