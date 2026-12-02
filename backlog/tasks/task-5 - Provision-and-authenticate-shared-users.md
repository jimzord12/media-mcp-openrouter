---
id: TASK-5
title: Provision and authenticate shared users
status: Done
assignee:
  - '@claude'
created_date: '2026-12-02T13:26:37Z'
updated_date: '2026-12-02T14:57:58Z'
labels: []
dependencies:
  - TASK-4
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The owner manually issues revocable access. The provisioned account table is the allowlist.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Independent admin bearer credentials guard creation, rotation and revocation. A new user token is displayed once and only its hash is stored.
- [x] #2 Valid x-api-key requests reach the MCP endpoint. Invalid and revoked tokens, untrusted identity headers and cross-user requests are rejected.
- [x] #3 Tests verify token rotation is atomic and job ownership is scoped.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Migration 0001: users table (id, unique label, status, token_hash, token_hint, timestamps). Scope fixture_jobs by user with a (user_id, request_id) key.
2. users module: 256-bit random tokens with an mmcp_ prefix, SHA-256 hash stored, create, list, single-statement rotate, revoke.
3. admin module: /admin/users routes behind ADMIN_BEARER_TOKEN (constant-time compare, minimum 256-bit length), token returned once, no-store responses.
4. auth module: x-api-key on /mcp resolves an active user and passes it to the MCP factory as the principal; requests carrying caller-asserted identity headers are rejected; admin and user credentials never cross.
5. User-scoped tools: get_account and a prompt-only mobile_fixture port, as the first owned resource. Image inputs wait for TASK-2 and TASK-8.
6. Tests: unit plus PostgreSQL integration for admin flows, auth failures, concurrent rotation and cross-user isolation. Settings and media ownership tests can only be written with TASK-6 and TASK-12.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented in shared/: migration 0001 (users; fixture_jobs keyed by user_id + request_id), users module (mmcp_ tokens with 256 random bits, SHA-256 hash and 4-character hint stored), /admin/users create, list, rotate-token and revoke behind ADMIN_BEARER_TOKEN (43-128 chars, constant-time compare, no-store), x-api-key authentication on /mcp, refusal of caller identity headers, and user-scoped get_account and mobile_fixture tools. Operator guide: docs/ADMIN.md.

Evidence 2026-12-02: lint and typecheck clean. Unit 32/32, including /mcp refused for missing, unknown, malformed, admin and bearer-presented credentials with no WWW-Authenticate header; /admin refused for user tokens, wrong, truncated and Basic credentials; identity headers refused with 400 even with a valid token. Integration on PostgreSQL 18.7 13/13: token shown once and only its hash stored; rotation invalidates the old token; 12 concurrent rotations leave exactly one working token matching the stored hash; revocation cuts off an open connection; two users reuse one request ID independently and cannot read each other's job; populated-database upgrade from migration 0000. Compose smoke 16/16. App logs contained no tokens, bearer values or database password. Worker baseline 23/23.

AC3 is only partly provable now. Rotation atomicity and job ownership are tested. Settings and media do not exist in the shared target until TASK-6 and TASK-12, so their ownership tests cannot be written yet. Left unchecked pending the owner's decision. TASK-2 note: /mcp answers 401 without an OAuth challenge; confirm Claude's custom-header flow accepts that on the real account.

Review round 1 (task-reviewer, Opus, 2026-12-02): REQUEST CHANGES. 0 Critical, 1 Required, 3 Optional, 4 Nit. Required: AC3 is unproven and settings ownership has no owning task; owner decision pending. 18 mutations: 13 caught, 2 equivalent, 3 gaps. Reviewer confirmed the 0001 snapshot matches the schema.

Round 1 fixes: failed-query logs no longer carry bind parameters (a failed auth lookup used to log the presented token's hash through DrizzleQueryError; the logger now serializes such errors as SQL text plus cause, tested directly and through a failing request). Identity-header test now runs over the exported list of all five headers. Repeat revocation is tested to leave revoked_at unchanged. Bearer scheme is matched case-insensitively. Refused admin requests are also no-store. Not taken, by choice: an entropy heuristic for ADMIN_BEARER_TOKEN and case-insensitive label uniqueness (both Nit, admin-only).

Migration 0001 deletes fixture_jobs rows and replaces the primary key. No shared database has been deployed (TASK-15 is not started), so only local development databases are affected. Decision 13's backup and approval rule applies from the first deployment onward.

Review round 2 (task-reviewer, fresh, 2026-12-02): REQUEST CHANGES. 0 Critical, 1 Required, 2 Optional, 2 Nit, 2 FYI. Required: an exception inside an MCP tool was returned to the caller verbatim by the SDK (for a database failure: SQL text and bind parameters) and was never logged. 19 mutations: 14 caught, 2 equivalent, 3 gaps.

Round 2 fixes, test first: every tool handler now runs through a guard that logs unexpected failures with request ID, user ID and tool name and answers 'Media service unavailable'; application errors marked safe to expose still return their message. Database error causes are logged as type, message, code and constraint only, so PostgreSQL row values in detail/where cannot reach logs. The identity-header list is pinned in full. A bearer credential with trailing text is refused by test. Evidence on the current tree: lint and typecheck clean, unit 74/74, integration 13/13, smoke 16/16, Worker 23/23. This supersedes the earlier 'Unit 32/32' line.

For TASK-10 and TASK-12 (reviewer FYI): the MCP handler uses one in-memory event bus for all users and authenticates a subscriptions/listen stream only when it opens. Nothing publishes user data today. Scope the bus by user before emitting per-user notifications.

Owner decision 2026-12-02: criterion 3 narrowed to what TASK-5 builds (rotation atomicity and job ownership). The settings-ownership part moved to TASK-6 as criterion 4 and the media-ownership part to TASK-12 as criterion 4; neither was dropped. Criterion 3 as reworded is proven by users.spec.ts (12 concurrent rotations leave one working token; two users cannot read each other's jobs) and was confirmed by the round 1 and round 2 reviewers.

Review round 3 (task-reviewer, fresh, 2026-12-02): APPROVE. 0 Critical, 0 Required, 4 Optional, 1 Nit. 28 mutations: 23 caught, 2 equivalent or harmless, 3 gaps. Reviewer also probed schema-validation failures, a factory failure and malformed JSON: none return values or SQL to the caller.

Taken after round 3, test first: bind parameters are now scrubbed when a failed query is wrapped in another error anywhere in the cause chain; the tool-failure test asserts the logged request ID equals the HTTP request's ID; the three mobile_fixture input refusals are tested; docs/ADMIN.md wording on revocation corrected. Not taken: logging SDK serving failures at error level with request context (Optional; the SDK callback has no request context, revisit with TASK-10). Final evidence: lint and typecheck clean, unit 78/78, integration 13/13, smoke 16/16, Worker 23/23.

Owner decision on criterion 3 is recorded above (2026-12-02): the open question in comment 1 is resolved. Health review refactor 2026-12-02, behaviour unchanged: fixture job refusals are thrown as exposed AppError instead of a result union; mobile_fixture moved to src/videos/tools.ts; tool helpers in src/mcp/tools.ts; admin bodies over 16 KiB get 413 (new unit test).

Health refactor review: round 1 and 2 REQUEST CHANGES, round 3 APPROVE (0 Critical, 0 Required). Details in TASK-4 notes.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: @claude
created: 2026-12-02T13:48:12Z

---

Owner decision needed on AC3: accept it as met by rotation and job-ownership tests, with settings and media ownership tests carried by TASK-6 and TASK-12, or keep TASK-5 open until those land.

---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added manually provisioned users to the shared service. The owner creates, lists, rotates and revokes accounts through /admin/users behind a separate 256-bit ADMIN_BEARER_TOKEN; a user token is shown once and stored only as a SHA-256 hash. /mcp requires the token in x-api-key, refuses caller-asserted identity headers, and gives each request a per-user MCP server with get_account and a prompt-only, user-scoped mobile_fixture. Rotation is a single UPDATE and revocation takes effect on the next request. Tool and request failures are logged for the operator and answered generically, and failed-query logs carry no bind parameters. Verified by 78 unit tests, 13 PostgreSQL 18 integration tests and a 16-check Compose smoke run, and approved in review round 3 after two rounds of fixes. Carried forward: settings ownership (TASK-6 criterion 4), media ownership (TASK-12 criterion 4), scoping the MCP event bus by user before per-user notifications (TASK-10/12), and confirming on a real Claude account that a plain 401 without an OAuth challenge is accepted (TASK-2).
<!-- SECTION:FINAL_SUMMARY:END -->
