---
id: TASK-8
title: Accept user-bound mobile image uploads
status: To Do
assignee: []
created_date: '2026-12-02T13:26:38Z'
labels: []
dependencies:
  - TASK-5
  - TASK-7
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Claude custom connector file transfer is limited. The owner approved a small mobile fallback even if some native cases work.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Short-lived user-bound links accept bounded PNG, JPEG and WebP files and assign first frame, last frame and reference roles.
- [ ] #2 The user gets input references that cannot be used by another account. Invalid content, oversize files and unsafe URLs are rejected.
- [ ] #3 Unclaimed and consumed inputs are cleaned up. Preserve verified native transfer paths when available and record any limitations.
<!-- AC:END -->
