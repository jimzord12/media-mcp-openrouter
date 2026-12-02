---
id: TASK-6
title: Store OpenRouter keys through private settings
status: To Do
assignee: []
created_date: '2026-12-02T13:26:38Z'
updated_date: '2026-12-02T14:41:10Z'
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
- [ ] #4 Tests verify settings ownership is scoped: one user cannot read, replace or clear another user's OpenRouter key or settings, through the settings page or the MCP tools. (Moved from TASK-5 criterion 3.)
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Health review 2026-12-02, deferred to this task: (1) add the provider seam in openrouter/ with an injected fetch, chosen in main.ts, and port the guarded-fetch rules from the Worker; (2) move users/tokens.ts into auth/ so sessions, setup grants and CSRF tokens reuse it; (3) export one Hono AppEnv (requestId, logger, principal) for all routers; (4) scripts/lint.mjs counts only .ts and .mjs, so widen its coverage count before the first vanilla .js file; (5) add security headers (nosniff now, CSP and frame-ancestors with the HTML page) and Origin plus CSRF checks for the cookie session; (6) extract tests/support (log capture, test app builder, MCP client connect, initialize body) before adding the settings tests.
<!-- SECTION:NOTES:END -->
