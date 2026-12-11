# Spec Review, Round 2: Release Batch v1-shared-service

The report of Round 2's fresh Reviewer on [the corrected Draft Spec](spec.md), as read at commit d448c55 on 7 December 2026, with the Manager's notes. The findings end the Round. Round 3 is the last Round inside the Approval Round Limit.

## The Manager's notes

The Manager read the report against the spec and agrees with every Required finding, F14 included.

- **F14 comes first, and it is the owner's.** By the Task Tests, DRAFT-11 and DRAFT-12 each hold four to six Tasks, which is a Size Score of 3, so the batch sums to 10 against a Batch Size Cap of 8. The owner chooses which Work Request goes back to the Work Request Pool. The Manager brings the choice to the owner and tells the Solutions Architect the answer. **No correction starts before that answer,** because the split decides which findings still apply: F7, F11 and F12 and most of the job-admission sections belong to DRAFT-7, and the rest belong to DRAFT-11 and DRAFT-12.
- **F1, F5, F6 (the fit with Release):** the spec follows the factory wherever it can, with the smallest set of new release.yml modes. Where it cannot, it records the departure and the Manager writes the Friction Report. The owner's steps in Release are named, each in a Step.
- **F2, F3, F4, F8 to F10, F13:** the Solutions Architect's, as the Reviewer's fixes say. F3 is a security finding and is not optional in any form.
- **The Optional findings and the two FYI notes:** the Manager would take O1 to O5. FYI 1 is for Decomposition.

## The Reviewer's report

VERDICT: CHANGES NEEDED
REVIEWED: docs/specs/v1-shared-service/spec.md (batch/v1-shared-service @ d448c55)   ROUND: 2
CHECKS RUN: none (Spec Review). Read: the whole spec; the diff 421d481..d448c55; spec-review-round-1.md; the spec's four inputs; planning.md; release.md in full; roles/release-engineer.md; decision-rights.md; the glossary (Task, Size Score); delivery.md (the Task Tests, the Milestone Task Limit); V1-SPEC.md (Decisions 6 and 13, section 5); DRAFT-7/11/12; TASK-9/13/15. Code spot-checked: .github/workflows/ci.yml, both package.json files, shared/vitest.config.ts, shared/src/config.ts, uploads/objects.ts, uploads/service.ts, db/client.ts, db/migrate.ts, main.ts, app.ts, openrouter/client.ts, openrouter/fake.ts, shared/Dockerfile, shared/compose.yaml. The spec's claims about that code match it.

### Round 1's Required findings

| Finding | Fixed? |
|---|---|
| R1 | Fixed: B2 is used in fixture mode |
| R2 | Fixed. assumptions.md #13 still has the old name (F13) |
| R3 | Fixed in principle: only `workflow_dispatch` on a version tag deploys. New gaps: F2, F3 |
| R4 | Fixed. P5 still overstates "never cancel" (O1) |
| R5 | Partly: section 5 exists, but P9 cannot run in Delivery (F1), and several Release steps do not fit release.md (F5, F6) |
| R6 | Partly: check 13 is deterministic and fails when the job is missing, but it now fails falsely in other cases (F7) |
| R7 | Fixed |
| R8 | Mostly. Open: the source of the schema state (F8), a first-release rollback (F4), a mutable tag (F3) |
| R9 | Fixed. The tool's reply for these states is undefined (F12) |
| R10, R11 | Fixed |
| R12 | Fixed. The new order has a race with uploads (F11) |
| R13 | Fixed. How L1 tests the CA is weak (F10) |
| R14 | Fixed: section 1 records the narrowing with the owner's answer |
| R15 | Fixed. Where L5's test lives is broken (F9) |
| R16 | Fixed |

The Optional findings and the Nit were taken. O2's rule and O5's re-score have problems of their own (F7, F14), and O3's runbook step cannot run (F1).

### Success criteria

Testable as written: A1, A3 to A14, P1, P3, P4, P7, P10, L2, L3, L4. With a problem:

| Criterion | Problem |
|---|---|
| A2 | "Concurrent identical first calls converge" is false for requests with uploads (F11) |
| P2 | Until the dispatch ref is fixed, the checks may run on another commit than the one built (F2) |
| P5 | The claim is stronger than GitHub's concurrency gives (O1) |
| P6 | The Environment rule exists only once the owner creates it in Release, yet P6 is marked Delivery only (F1) |
| P8 | The dispatch ref and the image digest it resolves are undefined (F2, F3) |
| P9 | Cannot run where it is placed: its service and job are created in Release (F1) |
| L1 | Its CA half can pass while the driver ignores the CA (F10) |
| L5 | The named test file is collected by the wrong runner in the wrong CI job (F9) |
| L6 | No way to rerun the smoke script alone or to restart the service; section 5 and check 13 disagree (F5, F7) |
| L7 | The owner's phone check sits inside a Step release.md gives to the Release Engineer as a script (F6) |
| L8 | Its home does not fit release.md's records-only pull request (F6) |

### Required findings

**F1. Gap and contradiction. spec.md:172, 250-253, 216, 287, 325, 328. The runbook's Pre-launch steps and the Delivery preflight cannot run in the order given.**
- GitHub runs `workflow_dispatch` only for a workflow file that exists on the default branch. release.md puts the Pre-launch Checklist before Deploy Approval and the Batch Branch Merge, so release.yml is not on `main` yet. "Run release.yml with mode: build once; make the GHCR package public" (line 251) and "Create the media-mcp service from the public image … and the migration job" (line 252) cannot be done in the Pre-launch Checklist, which must pass before the yes.
- The preflight (line 216, P9 marked D) reads "the service (and its current image), the job, the job's runs", which are created only in Release (line 252). P6's Environment rule also exists only after the owner creates it in Release, yet P6 is marked D.
- Fix: write one feasible order. Options: the owner creates the Northflank service and job during Delivery, from a placeholder public image, before the preflight; or move the preflight (P9) into Release before Deploy Approval and mark it R. Make the first GHCR push possible before Pre-launch passes, or give Northflank read-only registry credentials so the package can stay private. Mark P6 as D, R.

**F2. Gap. spec.md:163-172, 189, 191. The spec does not say which ref a run is dispatched on, or how the `version` input relates to it.**
- The `production` Environment admits only version tags, checked against the run's `github.ref`. A run dispatched from `main` with `version: v1.2.0` is blocked at the deploy job. ci.yml reached through `workflow_call` checks out `github.sha`, the dispatch ref and not the `version` input, so a run from `main` would check `main`'s head and not the tagged commit that is built. For rollback, a run dispatched on the old tag uses the old tag's release.yml and scripts.
- Fix: `deploy` and `rollback` are dispatched with the ref set to the version tag. Require `version` to equal `github.ref_name`, or drop the input and use the ref. Say that rollback runs the target version's workflow file. Add a `node --test` case for a mismatch.

**F3. Gap with a security consequence. spec.md:172, 190, 204. Rollback deploys whatever image a mutable GHCR tag points at.**
- Rollback "resolves the GHCR image of that version tag to its digest". GHCR tags can be moved. `mode: build` "may run from any branch" with `packages: write`, and the build step tags "with the version and the commit SHA". Line 168 stops an invalid version only "before any job needs a secret", and build needs none, so it is unclear whether build mode validates `version` at all. A build-mode run from a branch, or a branch's own edited release.yml, can push or overwrite `vX.Y.Z`. The next rollback would then deploy code that was never the tagged, checked commit.
- Fix: build mode never pushes a version tag (its own tag, such as `build-<sha>`, or nothing beyond what making the package public needs). Rollback resolves the digest bound to the tag's commit, for example by checking that the image's `org.opencontainers.image.revision` label equals the version tag's commit, and refuses on a mismatch. Add this to P8's tests.

**F4. Gap. spec.md:200-205, 406. The spec does not say what a rollback does on the first Release.**
- Rollback mode needs "the version to go back to (the last live one)". On this batch's own Release none exists. Line 406 says "the rollback plan covers a failed first deploy" without saying what it does. If the first deploy or its smoke check fails after the PATCH, the Release Engineer has no defined path, and release.md's Rollback "Done when" cannot be met.
- Fix: define the first-release rollback (for example: pause or scale `media-mcp` to zero, leave the schema in place, file the Bug Report), who does it and with what credential (see F5), and how the rollback plan tells that it worked.

**F5. Gap. spec.md:256, 291, 340 (L6); release.md "Log Watch". The extra steps of the smoke Proof Walk have no mechanism.**
- (a) "The first deploy's smoke run therefore runs checks 1 to 3 only, and the rest are run again once the user exists". release.yml has no smoke-only mode, so the only way to run again is a second `mode: deploy`: a rebuild, a migration and a redeploy. Nothing says how the script decides between three checks and thirteen. If it keys on the smoke token being absent, a later deploy whose secret was deleted passes on three checks.
- (b) Section 5 has "a restart of the service through Northflank" done by the Release Engineer, which has no Northflank access: the token is only in the GitHub Environment, line 378 lists "any use of the owner's Northflank token" under Ask first, and the decision rights send production to the owner.
- (c) release.md's Log Watch (15 minutes of the live service's logs) needs log access the spec never gives the Release Engineer.
- Fix: a release.yml mode that runs only the smoke script, and one that restarts the service through the deploy script, both in the `production` Environment. An explicit `checks: basic|full` input; `full` with no smoke token fails. Say how the Release Engineer reads logs (a `logs` command whose output stays out of public logs, or a log watch done by the owner). Say whether the Deploy Approval covers the restart.

**F6. Gap. spec.md:256, 288, 291, 289, 341-342; release.md (Smoke Proof Walk Run; "records only"). Several owner steps and the L8 record do not fit the Release Phase, and the spec records no departure.**
- release.md needs the owner in Deploy and Verify only when a rollback fails, and its smoke Proof Walk is "a short script … with synthetic data", run by the Release Engineer. The spec puts the owner inside Deploy and Verify twice: the owner creates the smoke user and enters its token after the first deploy (line 256), and the owner's phone check (L7) is part of the smoke Proof Walk (line 291). Nothing says what a failed phone check triggers.
- L8's record goes into a "records-only" pull request that updates docs/NORTHFLANK-AND-B2.md. release.md's records are those "kept outside any Release Batch"; a product document is not among them, and Release Reporting's "Done when" does not include it. L8 has no Step that owns it.
- Fix: for each of the three, place it in an existing Step, or record it as a departure from release.md with a Friction Report, as section 1 does for the deploy's yes. For example: the phone check becomes the owner's acceptance after Release Reporting, or a failing L7 is a Release failure that leads to Rollback; the smoke user is created in a defined Step; L8 goes onto the next Batch Branch or into a named Step.

**F7. Untestable. spec.md:276-278, 291 (checks 11 to 13, L6). Check 13 can fail falsely or prove nothing, and checks 11 and 12 interfere with it.**
- (a) The "previous version" is "the last version tag before this one on main". After a release whose migration failed, or one that was rolled back, `main` keeps that tag. The next, healthy release retries a job that never existed, gets `replayed: false`, fails check 13 and is rolled back. That retry also creates a job that takes the slot.
- (b) Section 5 says the post-restart run checks "this version's persistence job", but check 13 as defined retries the previous version's job, which existed before the deploy's own restart. The restart step adds no proof.
- (c) Check 12 ends with "then a new request is accepted", which holds the smoke user's only slot for 5 to 7 seconds. Check 13's closing submission comes right after, is refused as at capacity, and creates no job. The next Release's check 13 then fails falsely.
- (d) Check 11 is "inconclusive… runs again… at most twice". It says neither what happens after two inconclusive runs, nor what job the rerun uses (check 10's upload is already claimed), nor whether the 4 seconds are measured before sending.
- Fix: (a) the previous version is the last version whose deploy run passed smoke, passed as an explicit input from the rollback plan, and a missing job fails the check. (b) The post-restart run retries this version's `smoke-persist-<version>` and requires `replayed: true` and `completed`. (c) Before the closing submission, wait until check 12's job is `completed`, and assert that the persist submission is accepted. (d) Two inconclusive runs fail the check; reruns use a text-only job; the elapsed time is measured before sending, and the request is not sent once 4 seconds have passed.

**F8. Gap. spec.md:198, 205. The source of "the migration job's applied-migration count (the schema state)" is undefined.**
- migrate.ts writes the count only to the job's log. The Northflank calls in chosen-option.md and the preflight do not return it. Reading job logs is a call nobody has listed or preflighted, and its output could carry identifiers into a public log.
- Fix: name the source (a Northflank run-logs call added to the preflight list and parsed for the one `applied` field, or the expected count from the image's migrations journal). Say that nothing else from the log is printed.

**F9. Gap. spec.md:339 (L5), 355, 368; shared/vitest.config.ts:3; root package.json "test"; ci.yml. The smoke script's test file is collected by the wrong runner in the wrong CI job.**
- The root's `npm test` is `node --test` with no arguments, which collects `**/*.test.mjs` recursively. `shared/tests/smoke-live.test.mjs` would run in CI's "Sites Worker" job, which has only the root's `npm ci`: no shared dependencies and no PostgreSQL. The "Shared service" job never runs `node --test`. The spec also does not say which CI job runs `tests/northflank-deploy.test.mjs`.
- Fix: a path and suffix the root runner does not collect, or a Vitest integration spec. Say which CI job runs each new test, and how the local service and its database are started for L5.

**F10. Untestable in part. spec.md:238, 335 (L1). L1's test can pass while the driver ignores `DATABASE_CA_CERT`.**
- node-postgres merges a parsed `connectionString` over the explicit config. With `sslmode=verify-full` in the URL, the URL's parsed `ssl: {}` replaces an explicit `ssl: { ca }`: the CA is silently dropped and the connection fails verification against the system CAs. L1 tests only "both config loaders", so it stays green, and the defect surfaces at the first connection in Release. Checked from the pg 8.x source, not the installed 8.23.1.
- Fix: L1 asserts the effective TLS options the `pg.Pool` will use for a verify-full URL plus `DATABASE_CA_CERT`. Or the spec says that `sslmode` is removed from the URL and `ssl` is built explicitly.

**F11. Gap. spec.md:77, 84-86, 302 (A2). Concurrent identical first calls with uploads do not converge under the specified order.**
- Step 3 checks that each reference is "unclaimed" before the transaction. Two identical first calls A and B both pass step 2. A commits its job and claims the upload. If B's step 3 runs after A's commit, B is refused "reference unavailable" instead of converging on A's job at step 7. A2's claim, and Decision 6's "Return the existing job for an identical retry", then hold only for text-only requests.
- Fix: in step 3, accept an upload claimed under this user's job with the same request ID, using a claim ID derived from (user, request ID), which `claim` already treats as idempotent. Or rerun the request-ID lookup before refusing on a claimed upload. Add an upload case to A2.

**F12. Gap. spec.md:90-91, 129-139, 275 (check 10). The reply is undefined for a job that ends `failed` or `submission_unknown` on its first call, and check 10 does not prove the B2 read.**
- Steps 10 and 11 can leave a first call `failed` or `submission_unknown`. The outcome table has only "Accepted". Smoke check 10 says "is accepted (B2 read)", but a failed B2 read gives a recorded `failed` job that may still count as "accepted".
- Fix: add rows for `failed` (its reason; uploads released) and `submission_unknown` (no retry will resubmit; a retry shows the state). Check 10 requires state `submitted`.

**F13. Contradiction with inputs. spec.md:19-25 against assumptions.md:23 (#9) and :33 (#13). Two owner-confirmed assumptions changed and section 1 does not say so.**
- Assumption 9 (the owner's correction) says the deploy starts on a push to `main`, the production Environment only lets `main` deploy, and a manual run from `main` is allowed for a redeploy. Assumption 13 says `OPENROUTER_KEY_ENCRYPTION_KEY` and "the production Environment limited to main". The spec now has `workflow_dispatch` on a version tag only, the Environment limited to version tags, and `…_SECRET`. Section 1's table lists only assumption 7, and assumptions.md #9 and #13 are not annotated. The owner signing the spec does not see that lines they confirmed changed.
- Fix: add rows for #9 (trigger and Environment rule, with the R3 reason) and #13 (variable name, Environment rule). Annotate assumptions.md as was done for #7.

**F14. Size. spec.md:392-399. The batch is over the Batch Size Cap.**
- The Size Score counts Tasks, and a Task passes the Task Tests (delivery.md: "One outcome… An 'and' in the title means two Tasks"; "inside one area of the code").
- DRAFT-12: "the hardening (TLS, pinned images, /readyz)" is three outcomes in three areas; "the smoke script with its tests and the runbook" is two, and the script alone carries 13 checks, a scripted upload, MCP calls, timing rules, masking and a local-service harness. With "B2 in fixture mode", that is at least five or six Tasks: the "One Milestone" anchor, a score of 3, not 2.
- DRAFT-11: "the release workflow with the CI changes" and "the deploy script with its tests and rollback" are two plus two outcomes, plus the preflight: four or five Tasks, also a 3.
- DRAFT-7 at 4 is defensible.
- The sum is 4 + 3 + 3 = 10, and 9 even if DRAFT-11 stays at 2. Both exceed the cap of 8. The batch must be split before Planning ends, and the owner chooses what goes back.

### Optional findings

- **O1. spec.md:211, 324 (P5).** GitHub keeps one running and one pending run per concurrency group; a third dispatch cancels the pending one. P5 should say "never run in parallel; a pending run may be replaced".
- **O2. spec.md:52-62, 94, 113.** Allowed state transitions are not stated. A late answer, the startup sweep and the completer all write state. Without compare-and-set updates, a late write can reopen a finished job or release uploads twice. Also say that the startup sweep runs before the server listens.
- **O3. spec.md:75, 122.** The input shape does not define `request_id`'s allowed characters and length. Check 13 uses `smoke-persist-v1.2.3`, which has dots.
- **O4. spec.md:192-196, 376.** Say that the deploy script never prints a Northflank response or error body, since its logs are public. Add a `node --test` case.
- **O5. spec.md:264-279 against V1-SPEC.md:174.** V1 section 5 lists "owner/admin and user auth boundaries" among the smoke tests. The smoke checks cover only `x-api-key`. Add a check that `/admin` refuses without a token and refuses a user token, or record the narrowing under assumption 5.

### For information

1. **spec.md:396.** DRAFT-7's first Milestone, as listed, holds about 10 Tasks by the Task Tests, over the Milestone Task Limit of 8. The two-Milestone total still fits the score of 4, but Decomposition will have to rebalance.
2. **spec.md:62, 113, 155.** `UploadService.releaseConsumed` takes no transaction today (uploads/service.ts:44, 280). "Released in the same transaction" needs it to accept the executor too; health item 2 names only `claim`.

### The Reviewer's friction

- No `node_modules` in the checkout, so F10 rests on the pg 8.x source, not the installed version.
- GitHub's rules for `workflow_dispatch`, Environment tag rules and concurrency queueing (F1, F2, O1) cannot be checked without running Actions; they rest on GitHub's documented behaviour.
