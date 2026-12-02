---
id: TASK-5
title: Provision and authenticate shared users
status: To Do
assignee: []
created_date: '2026-12-02T13:26:37Z'
labels: []
dependencies:
  - TASK-4
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner manually issues revocable access. The provisioned account table is the allowlist.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Independent admin bearer credentials guard creation, rotation and revocation. A new user token is displayed once and only its hash is stored.
- [ ] #2 Valid x-api-key requests reach the MCP endpoint. Invalid and revoked tokens, untrusted identity headers and cross-user requests are rejected.
- [ ] #3 Tests verify token rotation is atomic and settings, job and media ownership is scoped.
<!-- AC:END -->
