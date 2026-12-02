---
id: TASK-6
title: Store OpenRouter keys through private settings
status: Done
assignee: []
created_date: '2026-12-02T13:26:38Z'
updated_date: '2026-12-02T17:20:01Z'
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
- [x] #1 Scoped setup grants and CSRF-protected forms support verified replacement and clearing. Keys are encrypted with an independent runtime secret.
- [x] #2 Tool output exposes masked status and provider allowance. Raw credentials stay out of MCP arguments, URLs and logs.
- [ ] #3 Active jobs protect their key revision. Revoked MCP tokens stop user access immediately while accepted jobs can finish.
- [x] #4 Tests verify settings ownership is scoped: one user cannot read, replace or clear another user's OpenRouter key or settings, through the settings page or the MCP tools. (Moved from TASK-5 criterion 3.)
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Branch task-6-openrouter-key-settings, worktree agent-ad35a4159c0a516ae. Slices, each test-first and committed after the tech lead checks the diff:
1. Shared test helpers in shared/tests/support (captureLog, buildTestApp, connectClient, initializeRequest) used by the existing specs. No behavior change; unit 86 and integration 13 must not drop.
2. Foundations: one exported Hono AppEnv (requestId, logger, principal) for all routers; move users/tokens.ts to auth/ as the shared secret helpers; widen scripts/lint.mjs coverage to .js; global nosniff through hono/secure-headers.
3. Provider seam in src/openrouter/: client with injected fetch (guarded rules from src/openrouter.js: fixed HTTPS base, redirect manual, timeout, redacted error detail, Zod-validated /key response), key verification outcome (connected, invalid, expired, management_key, unavailable), and a fake client chosen in main.ts when MEDIA_PROVIDER=fake.
4. Key store: config OPENROUTER_KEY_ENCRYPTION_SECRET (32 bytes base64, must differ from the admin token); AES-256-GCM with AAD (user id, revision); openrouter_keys migration; service with masked status, revision-checked set/replace/clear under a lock on the user row, an injected active-job check (refuses while jobs are active), and a job-side read by revision that does not depend on the MCP token.
5. Settings access and tools: settings_grants and settings_sessions migration; single-use short-lived grants and short sessions bound to an active user whose token has not been rotated since; MCP tools get_openrouter_key_status, set_, replace_, clear_openrouter_key with no arguments, returning masked status, allowance and a settings link. PUBLIC_ORIGIN config builds the link.
6. Settings page: grant exchange (GET shows a confirm page, POST consumes the grant and sets a __Host- session cookie), GET and POST /settings with Origin check (hono/csrf) and a per-session CSRF token, CSP, frame-ancestors none, no-store, same-origin referrer; distinct errors for bad format, stale form, active jobs, rejected key, verification unavailable; wiring in app.ts and main.ts; compose, .env.example, smoke checks and docs.
Then tester over the whole task, fixes, polisher, review rounds, full verification (lint, typecheck, unit, integration, build, Worker tests, smoke:compose), pull request.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Health review 2026-12-02, deferred to this task: (1) add the provider seam in openrouter/ with an injected fetch, chosen in main.ts, and port the guarded-fetch rules from the Worker; (2) move users/tokens.ts into auth/ so sessions, setup grants and CSRF tokens reuse it; (3) export one Hono AppEnv (requestId, logger, principal) for all routers; (4) scripts/lint.mjs counts only .ts and .mjs, so widen its coverage count before the first vanilla .js file; (5) add security headers (nosniff now, CSP and frame-ancestors with the HTML page) and Origin plus CSRF checks for the cookie session; (6) extract tests/support (log capture, test app builder, MCP client connect, initialize body) before adding the settings tests.

Tech lead assumptions and decisions, 2026-12-02:
- A1. No video_jobs table exists until TASK-9. "Active jobs protect their key revision" is built as an injected active-job check that the key change runs inside its transaction, after locking the user row. Production wiring reports no active jobs until TASK-9 supplies the real query. TASK-9's reservation must lock the same user row so the check and the reservation serialize. Tests prove the refusal with a stub.
- A2. "Accepted jobs can finish" after token revocation: the key row is not deleted or blocked by revocation, and a job-side read by (user, revision) does not consult the MCP token. The background use itself arrives in TASK-10.
- D1. Grant links are single-use, short-lived and hashed at rest. Opening one shows a confirm page; the grant is consumed by a same-origin POST. Reason: chat clients may prefetch links, which would burn a single-use grant on GET.
- D2. Sessions are server-side rows referenced by a __Host- cookie (HttpOnly, Secure, SameSite=Strict, short lifetime). A session or grant stops working when its user is revoked or the user's token is rotated after it was issued.
- D3. CSRF uses Hono's own csrf middleware (Origin and Sec-Fetch-Site) plus a per-session token in each form. No new package.
- D4. MEDIA_PROVIDER=fake selects a fake OpenRouter client in main.ts, so development, the Compose smoke run and fixture-mode deploys never reach OpenRouter.
- D5. New required config: OPENROUTER_KEY_ENCRYPTION_SECRET (32 random bytes, base64) and PUBLIC_ORIGIN (the HTTPS origin used in settings links and the Origin check). The encryption secret must differ from the admin token.

Manager approval, 2026-12-02: plan, assumptions A1-A2 and decisions D1-D5 accepted as written, including the confirm-page POST for grants and Hono's own csrf, cookie, secure-headers and body-limit (no new package). D5 accepted with validation at startup: the encryption secret decodes to exactly 32 bytes and differs from the admin token; PUBLIC_ORIGIN is an https origin with no path, http only for localhost; both in Compose, .env.example and docs with placeholders; the migration job never receives the encryption secret. Criterion 3 is reported in parts: revoked tokens stopping access (including open settings sessions and unused grants) is proven in full here; active-job protection and accepted jobs finishing are proven at the seam only and the criterion stays unchecked.

D6 (tech lead): a tool call that authenticated with the old MCP token in the same instant as a rotation may issue a grant stamped after the rotation, which then survives it for up to 10 minutes. Left as is: it needs the old token to be in use during the rotation itself, a rare timing race outside the paid-submission path (out of scope per the rigor level), and revocation is unaffected because redeem and session checks require status active. D7: issuing a grant deletes that user's used and expired grants; no audit trail of grants is kept.

Verification at 8d0ed33 (2026-12-02): root npm test 23/23 pass (Worker unchanged). shared: lint passed (52 files, 112 rules, 5 planted violations reported; Biome clean); typecheck clean; build clean; unit 221/221 in 8 files (86 at start); integration 87/87 in 6 files on PostgreSQL 18 (13 at start); pnpm run smoke:compose passed all 25 checks, including the settings flow through MCP and the check that app logs hold no key, grant or session. Review round 1: APPROVE, 0 Critical, 0 Required, 2 Optional (account label on settings pages: taken in 8d0ed33 with a test that fails without it; verification notes: this entry), 1 FYI (D6, already recorded). Tester: 50 mutations, 3 survivors, 2 killed with new tests; M24 (key cleared between the status read and the key read in the status tool) left as a rare timing race out of scope.

Review round 2 at 7831373: APPROVE, 0 Critical, 0 Required, 0 Optional, 3 FYI (both round 1 Optionals confirmed fixed; D6 unchanged). 20 mutations, all caught. Review loop closed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Each user can now store, replace and clear their own OpenRouter key on private settings pages opened from a single-use, 10-minute link. Keys are verified with OpenRouter before they are stored, encrypted with AES-256-GCM bound to the user and revision, and never appear in MCP arguments, links, logs or tool replies. Sessions and links end at once when a user is revoked or the MCP token is rotated. One user cannot read or change another user's key through the pages or the tools. Criterion 3's job parts are built and tested at the seam; TASK-9 and TASK-10 prove them end to end. Two review rounds approved. Manager's check: full verification rerun, five planted bugs caught.
<!-- SECTION:FINAL_SUMMARY:END -->
