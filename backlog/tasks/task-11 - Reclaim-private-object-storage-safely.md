---
id: TASK-11
title: Reclaim private object storage safely
status: To Do
assignee: []
created_date: '2026-12-02T13:26:39Z'
labels: []
dependencies:
  - TASK-10
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 11000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The free-tier target requires accurate byte reservations across uploads, copies, versions and multipart remnants.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Projected storage includes transient inputs, uploads, unfinished multipart data and retained object versions.
- [ ] #2 At the 90 percent watermark reclaim oldest videos down to 70 percent, with configurable thresholds and no default time expiration.
- [ ] #3 Deletion preserves request tombstones and history. Tests prove that actual versions have been deleted before capacity is released.
<!-- AC:END -->
