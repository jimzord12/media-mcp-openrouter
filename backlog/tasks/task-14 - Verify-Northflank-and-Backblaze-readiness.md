---
id: TASK-14
title: Verify Northflank and Backblaze readiness
status: To Do
assignee: []
created_date: '2026-12-02T13:26:40Z'
labels: []
dependencies:
  - TASK-1
documentation:
  - docs/V1-SPEC.md
type: spike
ordinal: 14000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Use the existing project, PostgreSQL addon and B2 bucket from the local operator notes. The CLI has no authenticated context at the handoff.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Read-only checks confirm service slots, deployment resources, private PostgreSQL TLS, spend and hard caps. Use no temporary production service slots for spikes.
- [ ] #2 Verify private B2 bucket policy, lifecycle, scoped credentials, storage and egress using injected credentials. Prove versions can be deleted on disposable data.
- [ ] #3 Record verified settings and gaps without exposing secrets. Confirm cost headroom and the approved release path.
<!-- AC:END -->
