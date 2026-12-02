---
id: TASK-2
title: Verify Claude personal-account compatibility
status: To Do
assignee: []
created_date: '2026-12-02T13:26:37Z'
labels: []
dependencies:
  - TASK-1
documentation:
  - docs/V1-SPEC.md
type: spike
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Claude is the primary shared client. Prove the request-header path with synthetic fixtures before freezing the shared MCP tool contract.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A personal account sends x-api-key on web and real Android calls. Record account tier and app version. Escalate missing headers before changing auth.
- [ ] #2 Record observed attachment transfer for one and multiple images and first, last and reference roles.
- [ ] #3 Play a fixture through the mobile fallback. Note iOS coverage if a device is available.
<!-- AC:END -->
