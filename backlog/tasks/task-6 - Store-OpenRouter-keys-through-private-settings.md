---
id: TASK-6
title: Store OpenRouter keys through private settings
status: To Do
assignee: []
created_date: '2026-12-02T13:26:38Z'
labels: []
dependencies:
  - TASK-5
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A mobile browser opened from chat needs short-lived, user-bound authorization to manage its own provider key.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Scoped setup grants and CSRF-protected forms support verified replacement and clearing. Keys are encrypted with an independent runtime secret.
- [ ] #2 Tool output exposes masked status and provider allowance. Raw credentials stay out of MCP arguments, URLs and logs.
- [ ] #3 Active jobs protect their key revision. Revoked MCP tokens stop user access immediately while accepted jobs can finish.
<!-- AC:END -->
