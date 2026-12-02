---
id: TASK-4
title: Scaffold the shared Node service
status: Done
assignee:
  - '@claude'
created_date: '2026-12-02T13:26:37Z'
updated_date: '2026-12-02T14:57:58Z'
labels: []
dependencies:
  - TASK-1
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Build the separate Northflank target alongside the existing Sites Worker. Verify the approved dependency stack before feature development.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Node 26 and pnpm build the Docker and Compose service with strict TypeScript 7, Hono, MCP SDK, Drizzle, Zod, Pino and Vitest.
- [x] #2 A disposable PostgreSQL 18 instance applies a versioned migration, passes readiness and preserves data across restart.
- [x] #3 Synthetic MCP initialization and capability discovery pass. The Worker baseline still passes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Keep the Sites Worker (root npm package, src/, drizzle/ SQLite journal) untouched; build the shared target as a standalone pnpm package in shared/ with its own lockfile and PostgreSQL migration journal.
2. Pin and verify the stack on Node 26: TypeScript 7 strict, Hono + @hono/node-server, MCP SDK v2 (@modelcontextprotocol/server), Drizzle ORM/Kit + drizzle-zod, Zod 4, Pino, Vitest; Biome for lint because TS 7 has no JS compiler API.
3. Add validated env config, redacting logger, typed errors, /healthz and /readyz, and a stateless /mcp endpoint that answers both initialize and server/discover.
4. Add a first versioned PostgreSQL migration (fixture_jobs port) plus a migrate entrypoint; Dockerfile and Compose with PostgreSQL 18.
5. Verify: unit + MCP handshake tests, Compose build, migration on a disposable PostgreSQL 18, readiness, data surviving a restart, and the 23 Worker tests still passing. Record evidence in notes.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Layout: shared/ is a standalone pnpm 12 package (own lockfile, PostgreSQL journal in shared/migrations). Root Worker package, src/ and drizzle/ are unchanged apart from .gitignore allowing .env.example.

Pinned stack verified on Node 26.10 locally and node:26-bookworm-slim (26.14) in Docker: typescript 7.0.2 strict, hono 4.13.23, @hono/node-server 2.1.11, @modelcontextprotocol/server 2.4.0, drizzle-orm 0.45.4, drizzle-kit 0.31.11, drizzle-zod 0.8.3, zod 4.6.7, pino 10.4.0, pg 8.23.1, vitest 5.1.2, biome 2.6.9. esbuild install script denied in pnpm-workspace.yaml; drizzle-kit generate still works under TS 7.

Evidence 2026-12-02: pnpm lint, typecheck and build clean. Unit: 13/13 (config, log redaction, health routes, MCP legacy initialize and server/discover negotiation through the SDK client, raw initialize, 415). Integration against PostgreSQL 18.7: 6/6 (not ready before migration, ready after, idempotent re-run, validated insert, unreachable DB). pnpm run smoke:compose: 9/9 checks, including data surviving container restart and down/up, migration applied once. Image 401MB, runs as node user, about 54MiB idle. Worker baseline: npm test 23/23.

Review round 1 (task-reviewer, Opus, 2026-12-02): REQUEST CHANGES. 0 Critical, 4 Required, 5 Optional, 1 Nit. Required: (1) no test for a partly migrated database in the readiness check; (2) error handler secrecy untested; (3) request log omitting the query string untested; (4) task was marked Done before any review. Status set back to In Progress until a round approves. Reviewer's own runs: lint and typecheck clean, unit 32/32, integration 13/13, Worker 23/23, Worker paths unchanged versus HEAD.

Round 1 fixes: added tests for a partly migrated database and a build expecting one more migration (readiness), for hidden and exposed error messages, for the request log omitting the query string, for every redaction path, and for the 1 MiB body limit (413 over, 200 just under). Integration tests now fail without TEST_DATABASE_URL instead of skipping (exit 1 verified). dev and db:migrate:dev load .env (verified by starting the service from a .env file). Compose services share one image tag. Not taken: owner confirmation of Biome is still pending. Evidence after fixes on the current tree: lint and typecheck clean, unit 66/66, integration 13/13, smoke 16/16, Worker 23/23.

Review round 2 (task-reviewer, fresh, 2026-12-02): APPROVE. 0 Critical, 0 Required, 1 Optional, 1 Nit, 2 FYI. All round 1 fixes verified by re-run mutations (16 of 17 mutations caught). Reviewer's runs: lint, typecheck and build clean, unit 66/66, integration 13/13, no-database run exits 1, snapshot matches schema, Worker 23/23 and unchanged. Open before closing: owner confirmation of Biome; Optional DATABASE_POOL_MAX bounds test.

After round 2: added the Optional DATABASE_POOL_MAX bounds test (0, 21 and 2.5 rejected) and corrected the HANDOFF wording. Current tree: unit 74/74, integration 13/13, smoke 16/16, Worker 23/23.

Linter decision 2026-12-02 (owner asked for a Biome versus oxlint comparison and delegated the choice). Test: nine planted async bugs in a scratch copy using project APIs. Biome 2.6.9 nursery rules (noFloatingPromises, noMisusedPromises, useAwaitThenable) caught 8 of 9; oxlint 1.96.0 with oxlint-tsgolint 7.0.2009 caught 8 of 9 by default and 9 of 9 with checkThenables. The one Biome cannot catch is an unawaited Drizzle query, which never executes; Biome's rule has no option for thenables. Neither tool flagged the correctly handled control cases. Other inputs: oxlint type-aware linting has been stable since July 2026 and runs on the TypeScript 7 checker; Biome's promise rules are still in its nursery group and use its own partial type inference; two of my Biome config attempts silently enabled nothing. Chosen: oxlint for linting (correctness category plus the three promise rules), Biome kept for formatting and import sorting only. oxfmt was not adopted (0.x).

Lint change applied: .oxlintrc.json, Biome linter disabled, pnpm run lint = oxlint --type-aware --deny-warnings, then scripts/lint-canary.mjs, then biome check. The canary fails unless four planted violations in tests/lint-canary/violations.ts are reported; verified to fail with checkThenables removed and with an emptied config. oxlint found one real issue: a test helper method was destructured unbound; now an arrow function. Evidence: lint exit 0, typecheck clean, unit 78/78, integration 13/13, smoke 16/16, Worker 23/23.

Review round 3 (task-reviewer, fresh, on the lint change): REQUEST CHANGES. 0 Critical, 2 Required, 2 Optional. Required: the canary hard-coded --type-aware, so dropping the flag from the lint script disabled every promise rule while the canary still passed; HANDOFF still said TASK-4 waited on owner confirmation of Biome. Optional: a config that ignored src or overrode rules off passed the canary; correctness could be switched off unnoticed.

Round 3 fixes: type-aware and deny-warnings moved into .oxlintrc.json options. The separate canary script was replaced by scripts/lint.mjs: one oxlint run over the whole package, then it asserts the config (typeAware, denyWarnings, correctness, exact ignore list, no overrides), that all five planted violations (now including a debugger statement for the correctness category) are reported, that nothing else is reported, and that the file count covers src, tests and scripts. Verified to fail for: typeAware off, options removed, checkThenables removed, correctness off, src ignored, an override turning a rule off for src, an emptied config, and a floating promise planted in src. Evidence: lint exit 0 (26 files, 112 rules), typecheck and build clean, unit 78/78, integration 13/13, smoke 16/16, Worker 23/23.

Review round 4 (task-reviewer, fresh): APPROVE. 0 Critical, 0 Required, 4 Optional, 1 Nit. 19 mutations: 14 caught; the 5 that stayed green all needed a deliberate visible edit. Taken afterwards: only a fixed set of top-level config keys is allowed (blocks extends, overrides, plugins, env), nested config files are disabled, the file count must match exactly and include root files, and the rule count must be a sane integer. Re-verified: a nested config plus a planted bug, a hidden file via .eslintignore, and an extends key each fail the lint. Not taken: banning inline disable comments; they stay allowed with a stated reason. Note: plan step 2 above says Biome for lint; superseded by the linter decision note (oxlint lints, Biome formats).

Health review refactor 2026-12-02: config types and mapping are derived from the Zod schemas (one declaration per variable); dead schema exports removed; duplicate logger redaction test removed from config.spec (observability.spec keeps the full table); root .gitattributes forces LF so a Windows clone passes the formatter check. Verified after the change: lint 28 files, typecheck and build clean, unit 78, integration 13, Compose smoke 16, Worker 23.

Health refactor review (first mate, independent task-reviewer): round 1 REQUEST CHANGES (2 Required, 5 Optional, 1 Nit): the first shutdown reorder cut off in-flight 2026-revision tool calls, and the fixture refusal texts were unpinned. Round 2 REQUEST CHANGES (1 Required, 3 Optional, 1 Nit): the shutdown test did not prove the database closes after the HTTP server. Fixes: new src/shutdown.ts (stop accepting, grace period, close MCP, wait for server, close database; idle keep-alive sweep) with tests against the real server for an in-flight call and an open listen stream, order and timer tests; refusal texts, no-log, text reply copy, frozen config, sibling header, credential-before-size all pinned. Verified: lint 30 files, typecheck and build clean, unit 85, integration 13, Compose smoke 16, Worker 23.

Health refactor review round 3: APPROVE (0 Critical, 0 Required, 1 Optional, 1 Nit). Both taken: a closeHttpServer test that the idle sweep stops once the server has closed, and awaited cleanup in the shutdown tests. Unit tests now 86.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added the shared Northflank target as the standalone pnpm package shared/, leaving the Sites Worker untouched. It has validated env config, a redacting Pino logger, typed errors, a Hono app with /healthz and /readyz (database reachable and migrations current), a stateless /mcp endpoint on MCP SDK v2 that serves both initialize and server/discover, Drizzle with a versioned PostgreSQL journal and a one-shot migrate entrypoint, a multi-stage non-root Dockerfile and a Compose stack on PostgreSQL 18. Linting is oxlint with type-aware promise rules, guarded by a lint script that fails if the linter is weakened; Biome formats. Verified on the final tree: lint, typecheck and build clean, unit 78/78, integration 13/13 on PostgreSQL 18.7, Compose smoke 16/16, Worker 23/23 and unchanged. Reviewed in four rounds (scaffold approved in round 2, lint switch approved in round 4). Follow-ups: CI wiring is TASK-13; the 401MB image can be slimmed before release.
<!-- SECTION:FINAL_SUMMARY:END -->
