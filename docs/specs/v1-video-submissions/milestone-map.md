# Milestone Map: Release Batch v1-video-submissions

**Status:** Milestone Map, approved. It was the Draft Milestone Map, written by the Solutions Architect on 11 December 2026 in Decomposition, from [the Approved Spec](spec.md) (approved by the Manager on the owner's behalf (experiment) on 11 December 2026, [decision 18](manager-decisions.md), for the spec at commit `6d6e143`; recorded at `f332633`).

**Approval:** yes, given by the Manager on the owner's behalf (experiment) on 11 December 2026, for the map at commit `fee9536`, after it read the Round 1 diff (`db222f2..fee9536`) and found that it holds ([decision 19](manager-decisions.md)). The approver is the owner, since the batch holds a Feature Request (DRAFT-7) ([Milestone Map Approval](../../../jz-software-factory/phases/decomposition.md#milestone-map-approval)); under the owner's experiment the Manager gives the yes on the owner's behalf ([decision 4](manager-decisions.md)). Recorded by the Solutions Architect, to which the yes was given.

**Milestone Map Approval Rounds:** Round 1 on db222f2: APPROVE; Required 0, Optional 6, Nit 1 ([milestone-map-review-round-1.md](milestone-map-review-round-1.md)), applied at fee9536 and read by the Manager ([decision 19](manager-decisions.md)).

## 1. Dependency Map

From the Spec and Code Survey: for each section of [the spec](spec.md), the code it touches (at the spec's commit), what it needs first, and what is risky.

| Spec section | Code it touches | Needs first | Risk |
|---|---|---|---|
| 1 Where this comes from, 2 Objective, 3 Capability Map | None: context, carried out by sections 4 and 5 | — | — |
| 4.1 `build-image-retention` | `scripts/prune-build-images.mjs` (238 lines: `selectForDeletion`, `KEEP = 5`, the output line, the header comment), `release.yml`'s header comment and prune step comment, `docs/DEPLOY.md` ("The service's image", "Verify the Release Candidate's image"), `tests/prune-build-images.test.mjs`, `tests/deploy-runbook.test.mjs` | — | U6: `created_at` must be the push time (section 6's lookup comes before the Contract). The comment in `release.yml` is split across lines, so R4's test must join lines. The open-branch check is a runbook rule a later Release follows, not code |
| 4.2 Settings, the job, states, fingerprint | `shared/src/config.ts` (294 lines), `shared/src/db/schema.ts` and a new migration for `video_jobs`; a new `db/errors.ts` (`pgErrorCode`) replacing hand casts in `users/service.ts` and `logger.ts` (TASK-9's health items) | — | The migration must be additive and ignored by the app version before it (D13). Text states with a `CHECK` |
| 4.2 What `generate_video` does, steps 1 to 4 (the reservation) | New `shared/src/videos/` service; the `users` row lock and the advisory lock; `uploads/service.ts` `claim(…, tx)` (already takes a transaction) | Settings and the job | The core concurrency risk (D6): over-admission or a second job. V2, V4 and V11 need test hooks that force the interleaving, and each is run once with the locks removed (R2-4) |
| 4.2 Steps 5 to 8 (read back, read key, submit once, release) | `uploads/service.ts` `readClaimed` and `releaseConsumed` (301 lines; `releaseConsumed` takes no transaction today), `openrouter/key-store.ts` `readForJob` | The reservation; images only for steps 5 and 8 | Every write out of `reserved` must set the state and release the uploads in one transaction (R2-3), so `releaseConsumed` gains a transaction parameter. A handler failure must leave `reserved`, never resend |
| 4.2 The key-revision lock | `openrouter/key-store.ts` (`noActiveJobs`, line 21) and `service.ts` (line 46, `hasActiveJobs: noActiveJobs`) | The job and the "active" predicate | The predicate must be the same one the limits use, including the 5 s and 60 s fake exceptions; TASK-6's criterion 3 rests on V11 |
| 4.2 The fixture completer | New code in the new `video_jobs` service, beside the reservation, taking the injected clock. Not `videos/fixture-jobs.ts`, which is `mobile_fixture`'s service over `fixture_jobs` and stays as it is (the Chosen Option) | The job | Runs on read and before counts; must never touch an `openrouter` job; the 60 s `interrupted` path releases uploads in the same transaction |
| 4.2 The provider's `submitVideo`: the fake | `openrouter/fake.ts` (109 lines), `openrouter/provider.ts`, and the `OpenRouterClient` seam in `openrouter/client.ts` (line 61), which `createOpenRouterClient` (line 93) implements | — | Test-only answers (refused, timeout, unreadable) must not leak into production wiring. Adding `submitVideo` to the seam makes the real client need one too, so Milestone 2 gives it a placeholder, and `generate_video` refuses before any reservation while the provider is `openrouter`, so no real job is ever reserved by the placeholder; Milestone 3 replaces both |
| 4.2 The provider's `submitVideo`: the real client | `openrouter/client.ts` (162 lines: fixed base, `redirect: 'manual'`, timeouts, error hygiene) | The seam (decision record 0001) | U4 and U5 are open until section 6's one real call, which comes before the Task's Contract; the documented shapes are from 11 December 2026 |
| 4.2 Code health carried by TASK-9 | `users/service.ts`, `logger.ts`, new `db/errors.ts` | — | Touches existing code paths; existing tests must keep passing |
| 4.3 `generate_video` | `videos/tools.ts` (67 lines), `mcp/tools.ts` (`guarded`, `jsonResult`), `videos/capabilities.ts` (303 lines: `resolveVideoRequest`, `providerChooses`, the reference policy) | The reservation and the fake `submitVideo`; images need steps 5 to 8 | One flat strict input (no `anyOf`); the price-confirmation and no-resolutions refusal must store nothing; the image cap of 18 must agree with the policy |
| 4.3 `list_video_models` | `videos/tools.ts`, `videos/capabilities.ts`, the catalog cache | The catalog | Must list exactly the models `generate_video` accepts |
| 4.3 Live smoke checks 12 to 17, and check 5's tool list | `shared/scripts/smoke-live.mjs` (502 lines; `TOOL_NAMES` with 9 names, check 5's exact count, the line pattern), `shared/tests/unit/app.spec.ts` (the exact ordered tool list), `release.yml` (`SMOKE_RUN_ID` at three places, a new `SMOKE_RUN_ATTEMPT`), `shared/tests/integration/smoke-live.spec.ts` | Both tools, images, and the fake key flow | Timing: check 16 within 4 s of check 15; checks 16 and 17 send no images; dependent checks fail without sending. Check 5 asserts an exact tool count, so each Milestone that registers a tool updates `TOOL_NAMES` and `app.spec.ts` in the same change, or the full smoke test goes red |
| 4.3 The deploy's run summary | `scripts/northflank-deploy.mjs` (1,768 lines; `SMOKE_CHECK_COUNTS` line 106, `SMOKE_CHECK_LINE` line 600), `tests/northflank-deploy.test.mjs` (C21, line 3047) | The smoke checks' names | A large test file; only the count and the pattern change |
| 4.4 `migration-rights` | `shared/src/db/migrate.ts` (30 lines), `db/check.ts` (`runConnectionCheck`), `db/client.ts` (114 lines: `connectDatabase`, `runMigrations`, `appliedMigrationCount`), `config.ts` (`MIGRATION_DATABASE_URL`), `docs/DEPLOY.md` ("Database and secrets…", "Connection check", the phone check), `shared/tests/integration/migrate-check.spec.ts`, `database-tls-handshake.spec.ts` | — | That the addon's `_ADMIN` user can create in the database is shown only live (section 4.5, M8). The two-line connection-check tests move to three (M2). Grants quote the role as an identifier |
| 4.5 Release of this batch | Release's work: the owner's link, the Release Engineer's per-run override. The `docs/DEPLOY.md` "Connection check" text that matches it is Milestone 1's | 4.4 | The per-run override is proven by v1-deploy-fix's row 3.3; the operator role cannot update the job |
| 5 Success criteria | Each in exactly one Milestone (section 2) | — | — |
| 6 Delivery steps | The real call: the Task that builds the real `submitVideo` (Milestone 3). The `created_at` lookup: the prune Task (Milestone 1) | — | The real call is local only, on the test key, at most 5 US cents, once |
| 7 Facts not yet confirmed | U4 and U5: Milestone 3's real call. U6: Milestone 1's lookup | — | — |
| 8 Out of scope, 9 Size | None | — | — |

## 2. Milestones

Three Milestones, recorded in the backlog in this order as TASK-65 (Milestone 1), TASK-66 (Milestone 2) and TASK-67 (Milestone 3). DRAFT-15 and DRAFT-16 (Size Scores 1 and 2) are one Milestone; DRAFT-7 (Size Score 4) is two, as section 9 of the spec expects.

| # | Milestone | Work Request | Spec sections | Criteria | Proof idea | Risks it carries | Depends on |
|---|---|---|---|---|---|---|---|
| 1 | **The Release path holds: build images kept, migrations run with rights** | DRAFT-15, DRAFT-16 | 4.1, 4.4, the `docs/DEPLOY.md` text of 4.5, 6 (the `created_at` lookup) | R1 to R4, M1 to M8 | **The Proof Walk:** the prune script, run as the workflow runs it against a local stand-in for the GHCR listing, keeps a 29-day and a 30-day version beyond the newest five and deletes a 31-day one, printing the `young` count. On a local PostgreSQL 18 with a database-owning migration role and a `CONNECT`-only service role: `--check` with only the service role prints `connection check failed: migration_rights`; with `MIGRATION_DATABASE_URL` it prints the three lines; the migration run applies everything and grants, and the service then starts ready on the restricted role, which cannot create a table. **The tests:** the root and shared suites pass; R1, M3 and the R4 comment test fail on the Batch Branch's commit before the Milestone and pass on it | U6; the live proof of the admin user's rights waits for Release (M8); the split comment; the connection-check tests that move to three lines | none |
| 2 | **Fake text video jobs, admitted safely** | DRAFT-7 | 4.2 (settings, the job, states, fingerprint, steps 1 to 4, 6, 7 and 9 for text requests, the key-revision lock, the fixture completer, the fake `submitVideo` and the real client's placeholder, code health), 4.3 (`generate_video` for text requests, its replies, the price confirmation, and `generate_video` in check 5's tool list: `TOOL_NAMES` 10 and `app.spec.ts`) | V2, V3, V5 to V14, V16, V22 | **The Proof Walk:** a local service in fake mode, driven through MCP with two users: a text `generate_video` is accepted; the same request ID returns the same job; a second request is refused as at capacity, naming the limit; a key change is refused while the job is active; 5 seconds later the job is `completed`, the slot is free, and the key change goes through; a request without a duration returns the options and stores nothing. The service is restarted with a job pending and completes it after. **The tests:** the shared suite passes, with V2 and V11 run once with the locks removed and failing (recorded in the evidence). They also cover the text cases of V1 (a model or setting refused before any reservation) and V4 (concurrent identical text requests converge on one job; another prompt under the ID is a conflict), whose criteria Milestone 3 holds and extends with images; and a request while the provider is `openrouter` is refused before any reservation | The concurrency of the reservation and the key change; the "active" predicate shared by limits, key lock and completer; the additive migration | Milestone 1, for V22 only (the grants) |
| 3 | **Image requests, the real provider, and the live checks** | DRAFT-7 | 4.2 (steps 2's re-lookup, 5 and 8 with images, the one-transaction release, the real `submitVideo`), 4.3 (`generate_video` images, `list_video_models` with `TOOL_NAMES` 11, smoke checks 12 to 17, the deploy's run summary), 4.4's runbook text for the smoke user's key sentence and the phone check, 6 (the one real call), 7 (U4, U5) | V1, V4, V15, V17 to V21 | **The Proof Walk:** the same local service with the S3 double: an uploaded PNG as `first_frame` is read back and reaches the fake with its bytes, and its upload is consumed; a failing read gives `rejected` (`input_unavailable`) and consumes it too; `list_video_models` lists the offered models; the live smoke script runs checks 1 to 17 against the local service and all pass; the deploy script's summary, fed those lines, shows 17 rows. The one real call's model, settings and cost are in the Task's notes. **The tests:** the shared and root suites pass; V17's mocked `fetch` cases and V21 fail before and pass after | U4 and U5 (the real call may change the real client's Contract). The real call needs the owner's test key, which is the proxy-injected key on the `media-mcp-openrouter` cloud environment for `openrouter.ai` (hard limit 5 USD, expires 18 December 2026; [decision 19](manager-decisions.md)): the call runs in a cloud session on that environment, before 18 December 2026, or goes back to the Manager; the upload service's release moving inside the job's transaction; smoke timing; a large deploy test file | Milestone 2 |

### What each Milestone proves in Delivery, and what waits for Release

- **Milestone 1:** M8 is live Release evidence: the section 4.5 connection check (three lines), the deploy's `migration run: SUCCESS` and smoke checks 1 to 3, then the first full smoke run's checks 6 to 11. The Milestone's evidence lists M8 as open, to be shown in Release.
- **Milestone 3:** V20 is live Release evidence: smoke checks 15 and 16 against the live service and the phone check's three new steps. The Milestone writes the phone-check text and proves checks 12 to 17 locally (V19); its evidence lists V20 as open, to be shown in Release.
- **Release:** section 4.5's two rows (the owner's link, then the Release Engineer's per-run override).

### Expected Tasks

Decomposition cuts no Tasks: each Team lead cuts them in Research. The estimate, against the Milestone Task Limit of 8:

| Milestone | Expected Task | Criteria |
|---|---|---|
| 1 | The age rule, its output count, the comments and the runbook's 30-day and open-branch text, after the `created_at` lookup | R1 to R4 |
| 1 | The migration user and the grants | M1, M2, M5, M6 |
| 1 | The connection check's third line and the runbook's owner step, classes and per-run override | M3, M4, M7 (M8 in Release) |
| 2 | The settings, the `video_jobs` migration and the code-health helpers | V3 |
| 2 | The reservation: steps 1 and 4, the limits and the idempotency | V2, V5, V12, V16 |
| 2 | The fake `submitVideo` and the outcome states | V6, V7, V8 |
| 2 | The key-revision lock and the fixture completer | V11, V13, V14 |
| 2 | `generate_video` for text: input, price confirmation, replies, audio warning | V9, V10 |
| 2 | The restricted role writes `video_jobs` | V22 |
| 3 | Images: claim, re-lookup, read-back and the one-transaction release | V1, V4, V15 |
| 3 | The real `submitVideo`, after the one real call | V17 |
| 3 | `list_video_models` | V18 |
| 3 | Smoke checks 12 to 17 and `SMOKE_RUN_ATTEMPT` | V19 |
| 3 | The deploy summary's 17 checks, and the phone-check runbook text | V21 (V20 in Release) |

Three Tasks for Milestone 1, about six for Milestone 2 and five for Milestone 3, each within the limit. The final split is each Team lead's.

**Every criterion in exactly one Milestone:** R1 to R4 and M1 to M8 in Milestone 1; V2, V3, V5 to V14, V16 and V22 in Milestone 2; V1, V4, V15 and V17 to V21 in Milestone 3. Thirty-four criteria (4 + 8 + 22), none twice, none left out.

## 3. Order and why

**Order:** 1, 2, 3. No cycle: Milestone 2 depends on 1 (V22 only), Milestone 3 on 2.

- **Milestone 2 before 3** by dependency: images, `list_video_models` and the smoke checks build on the reservation and the tool.
- **Milestone 1 first.** The factory puts the riskiest Milestone first, so a risk that proves real is met before other work is built on it. Milestone 2 carries the batch's deepest risk (the reservation's concurrency), but Milestones 2 and 3 build nothing on Milestone 1 except V22's grants, so putting Milestone 1 first delays no risk discovery that later work depends on. Milestone 1's own risk, the admin user's rights, can only be proven live in Release, whatever the order. And Milestone 1 is small and blocks every Release, including stale Batch Branches' pruning, so it lands first and lets the Pit Stop after Milestone 1 start early, as the Manager suggested.
- **V22** goes in Milestone 2, the second of `migration-rights` and `video-admission` to land, as the spec says.
- **Within DRAFT-7**, the text path comes before images so the riskiest part, the reservation, is proven on its own before the upload and real-provider work joins it.

## 4. Shared files

| File | Milestones | Note |
|---|---|---|
| `docs/DEPLOY.md` | 1, 3 | Milestone 1 changes the prune, connection-check and owner-step text; Milestone 3 the smoke user's key sentence and the phone check |
| `tests/deploy-runbook.test.mjs` | 1, 3 | Each Milestone asserts its own runbook text |
| `shared/scripts/smoke-live.mjs` and `shared/tests/unit/app.spec.ts` | 2, 3 | Milestone 2 adds `generate_video` (10 tools); Milestone 3 adds `list_video_models` (11) and checks 12 to 17 |
| `shared/src/openrouter/client.ts` | 2, 3 | Milestone 2 the seam's `submitVideo` and the real client's placeholder; Milestone 3 the real `submitVideo` |
| `release.yml` | 1, 3 | Milestone 1 the comments; Milestone 3 `SMOKE_RUN_ATTEMPT` |
| `shared/src/config.ts` | 1, 2 | `MIGRATION_DATABASE_URL`, then the two limits |
| `shared/src/db/schema.ts` and migrations | 2 | Milestone 1 adds no table; its grant run must work on whatever tables exist |
| `shared/src/uploads/service.ts` | 2, 3 | `releaseConsumed` gains a transaction in Milestone 2, where the fixture completer's `interrupted` path (V13) releases a seeded job's claimed uploads; Milestone 3 uses it for steps 5 to 8 and proves the one-transaction rule (V15) |
