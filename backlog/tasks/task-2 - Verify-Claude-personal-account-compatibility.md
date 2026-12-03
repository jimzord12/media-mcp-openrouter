---
id: TASK-2
title: Verify Claude personal-account compatibility
status: In Progress
assignee: []
created_date: '2026-12-02T13:26:37Z'
updated_date: '2026-12-03T17:43:34Z'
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-02 recheck: adb devices lists no device. The shared service now has x-api-key authentication and a user-scoped mobile_fixture tool to test against once a personal Claude account and Android device are available. It needs a public HTTPS endpoint or tunnel for Claude to reach it, which is the owner's call.

2026-12-03, manager: adb lists one device. Realme RMX3370, Android 13, Claude app com.anthropic.claude version 1.261130.19. Account tier and the header check are still open; they need a public HTTPS endpoint or tunnel for Claude to reach the service, which is the owner's call.
<!-- SECTION:NOTES:END -->
