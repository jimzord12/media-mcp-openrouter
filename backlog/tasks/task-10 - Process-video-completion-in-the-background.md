---
id: TASK-10
title: Process video completion in the background
status: To Do
assignee: []
created_date: '2026-12-02T13:26:39Z'
labels: []
dependencies:
  - TASK-9
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 10000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A user should be able to disconnect while the shared service polls and copies video.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 In-process polling defaults to 30 seconds. Durable leases and bounded retries resume safely after restart and worker overlap.
- [ ] #2 An unattended fake job completes and becomes retrievable with no client requests. Unknown or expired provider responses are handled explicitly.
- [ ] #3 Persist only validated output through bounded streaming to a private object. Status tools read durable state.
<!-- AC:END -->
