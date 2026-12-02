---
id: TASK-1
title: Verify the owner-private baseline
status: Done
assignee: []
created_date: '2026-12-02T13:26:36Z'
updated_date: '2026-12-02T13:26:40Z'
labels: []
dependencies: []
documentation:
  - docs/HANDOFF.md
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Public main is the Sites starting point. The owner-private release delegates spending decisions to OpenRouter, and the same fix is carried on this branch.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The local Worker passes all fixture and mocked-provider tests.
- [x] #2 Live owner-private tools report provider allowance without an app cap and the PNG and MP4 fixture digests match.
- [x] #3 The carried code and regression tests match the deployed source change.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
All 23 local tests pass. Owner-private Sites v12 reports only provider allowance, and the exact hosted PNG and MP4 fixture digests match. The same source and tests are carried on this branch with no paid provider calls.
<!-- SECTION:FINAL_SUMMARY:END -->
