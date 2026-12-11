# Spec Review, Round 1: Release Batch v1-shared-service

The report of Round 1's fresh Reviewer on [the Draft Spec](spec.md), as read at commit 421d481 on 7 December 2026, with the Manager's notes. The findings end the Round: the Solutions Architect corrects the Draft Spec, and the corrected Draft Spec starts Round 2.

## The Manager's notes

The Manager read the report against the spec and its inputs and sends back every Required finding. Line numbers are the spec's at 421d481. The findings are numbered R1 to R16 in the order below, as the report's cross-references use them.

Who decides what the findings leave open:

- **R1 (B2 in fixture mode): option (a).** The owner confirmed assumption 5, that the live service proves private B2 write and read, and TASK-15 and the V1 specification say the same. So fixture mode uses B2 when the storage variables are present, and the spec names the code change. No new question for the owner.
- **R3 (what deploys):** the Solutions Architect decides the trigger, as a Library Choice inside Stack Choice A. It must be tied to the Release's tagged commit, and a push of records, Machinery or a revert to `main` must never deploy. This holds whoever gives the deploy's yes.
- **R5 (where the live criteria are proven):** follow the factory. What needs the batch on `main` is proven in Release, in the smoke Proof Walk, and the spec says so for each criterion.
- **R14 (assumption 7 narrowed):** first try to design a live check that keeps the owner's answer. Only if none is workable does it go to the owner, as one question with a recommendation.
- **The deploy's yes:** as the Manager's message of 7 December said, the spec says that "the deploy follows the Manager's yes" depends on the Machinery change in `docs/machinery-friction-inbox/2026-12-07-factory-release-keeps-every-deploy-for-the-owner.md`, and that the owner's Deploy Approval holds until it lands.
- **The Optional findings and the Nit:** the Solutions Architect's call. The Manager would take all of them; the re-score of DRAFT-12 is needed in any case once R1 and R5 are settled, and if it leaves the batch over the Batch Size Cap, tell the Manager at once.

The Reviewer's friction is noted: no `shared/node_modules` in the checkout it read, and CLAUDE.md's PowerShell rule, already in the inbox.

## The Reviewer's report

VERDICT: CHANGES NEEDED
REVIEWED: docs/specs/v1-shared-service/spec.md (batch/v1-shared-service @ 421d481)   ROUND: 1
CHECKS RUN: none (Spec Review: no test suites, no mutations). Read: the spec in full, its four inputs, V1-SPEC.md, planning.md (Spec Writing, Spec Approval, Spec Review), release.md (Deploy and Verify, Rollback), DRAFT-7/11/12, TASK-9/13/14/15, .github/workflows/ci.yml, and spot-checks of shared/src (config.ts, service.ts, main.ts, uploads/objects.ts, uploads/service.ts, uploads/tools.ts, db/client.ts, db/migrate.ts, openrouter/fake.ts, openrouter/provider.ts, openrouter/key-store.ts, videos/capabilities.ts, app.ts), shared/Dockerfile and shared/compose.yaml.

**Summary:** 16 Required findings (a gap or a criterion that cannot be tested), 5 Optional, 1 Nit, 0 Critical. Both changed Statement of Intent lines are handled the same way everywhere in the spec. Nothing from DRAFT-8, 9 or 10 slipped in apart from the fixture completer.

### Success criteria: can each be tested as written?

| Criterion | Verdict |
|---|---|
| A1 | Testable: integration, parallel connections |
| A2 | Testable, but what the fingerprint covers is undefined (R12) |
| A3 | Testable for `submission_unknown`. A job left `reserved` after a restart has no defined behaviour (R9) |
| A4 to A8, A10, A12 | Testable |
| A9 | Testable: shortened delay plus a unit test of the startup wiring |
| A11 | Testable by review |
| P1 to P6 | Testable |
| P7 | Testable in part: "the deployed service runs with MEDIA_PROVIDER=fake" names no check. Smoke check 8 would prove it, but P7 does not cite it |
| P8 | Not testable as written: the live redeploy has no place in the factory's flow (R5), and the steps of the dispatch run are undefined (R8) |
| L1 | Testable, but what counts as "requires TLS" is undefined (R13) |
| L2, L3 | Testable |
| L4 | Testable only at Release, not in a Milestone (R5). It includes smoke checks 12 and 13, which cannot fail or cannot be observed (R6, R7) |
| L5 | Not testable as written: "recorded in the Milestone's evidence", but it can only happen after the batch reaches `main` (R5) |
| L6 | Testable after the first deploy. Who writes it, and where, is undefined (R5) |
| L7 | Not testable: check 13 cannot find the earlier job, and it passes by skipping when data is lost (R6) |

### Required findings

**R1. Gap. spec.md:196, 200, 202, 180, 177, 207. In fixture mode the live service never touches B2, but the spec claims its smoke checks prove storage.**
- `loadConfig` builds `uploadStorage` only when `mediaProvider === 'openrouter'` (shared/src/config.ts, end of file). `createUploadObjectStore` returns an in-memory Map whenever `mediaProvider === 'fake'` (shared/src/uploads/objects.ts:276-277).
- With `MEDIA_PROVIDER=fake` (spec line 179), the storage secret group the runbook attaches (line 177) is ignored. Checks 6, 10 and 12, labelled "storage write/read/delete", exercise a Map, not B2.
- This contradicts assumptions.md #5 ("proves private B2 write and read through the service", confirmed by the owner), TASK-15 AC#1 and V1-SPEC section 5.
- Also: up to UPLOAD_TEMP_BYTE_LIMIT (64 MiB) of uploads is held in the RAM of a 256 MB service, and every deploy or restart loses all upload bytes while their database rows survive (see R9).
- Fix: decide and record one of two. (a) Fixture mode uses B2 when the S3 variables are present: name the code change in config.ts and objects.ts, its tests, and the Task that does it. (b) The live service keeps the in-memory store: then say B2 is not proven live, take B2 out of the smoke checks and the runbook, record the departure from assumption 5, TASK-15 AC#1 and V1 section 5, and name the owner's answer that allows it.

**R2. Gap. spec.md:178. The runbook names `OPENROUTER_KEY_ENCRYPTION_KEY`, but the service reads `OPENROUTER_KEY_ENCRYPTION_SECRET`.**
- config.ts:34, compose.yaml:47, .env.example:22 and the README use `OPENROUTER_KEY_ENCRYPTION_SECRET`. An owner following docs/DEPLOY.md would set a variable nothing reads, and startup would fail with config_invalid. The wrong name came from V1 section 3's "suggested names" and assumption 13.
- Fix: use `OPENROUTER_KEY_ENCRYPTION_SECRET` in section 4.3, and state its format: 32 bytes in standard base64.

**R3. Gap, unsafe whoever gives the yes. spec.md:147, 138. "A push to `main`, which is the Manager's merge of a Batch Branch" is not true of this repository.**
- `main` also receives records-only pull requests (#57, #58, #65), Machinery and settings pull requests (#61, #62), reverts (#66), and once a Batch Branch merged by mistake during Planning (#63).
- As written, each of these would build, migrate the production database and deploy, without any Release. release.md says "A pull request that holds records only is not a Release", and that the Release Engineer deploys "the tagged commit" after the Batch Branch Merge.
- The spec also does not say whether release.yml copies ci.yml's `paths-ignore: ['**/*.md']`, or what happens on a mixed push.
- Fix: define exactly which events deploy (a version tag the Release creates; `workflow_dispatch` only; or a push to `main` whose commit is the tagged Release commit). State that records-only, Machinery and revert pushes never deploy, add a criterion that tests it, and tie the trigger to release.md's Deploy step.

**R4. Gap. spec.md:148, 281. Reusing ci.yml through `workflow_call` clashes with ci.yml's existing settings.**
- ci.yml already runs on `push: branches: [main]`, with a workflow-level `concurrency: group: ci-${{ github.ref }}` and `cancel-in-progress: true`. Called from release.yml, the `github` context is the caller's, so both runs share the group `ci-refs/heads/main` and can cancel each other, failing the release at random. Two quick pushes to `main` also cancel the first release's checks.
- Fix: say how the two workflows coexist (a distinct group prefix when called; release.yml depending on the completed CI run; or dropping ci.yml's push trigger). Add the cancellation case to P2 or P5.

**R5. Gap. spec.md:211-213, 257-259, 247, 321; Capability Map line 41. The live criteria have no point in the factory's flow where they can be done.**
- The pipeline deploys only from `main`, and the batch reaches `main` only at Release. So the `live-service` Milestone cannot, during Delivery: do "the first deploy" (L4); do the owner's phone check "recorded in the Milestone's evidence" (L5); write the dated record in docs/NORTHFLANK-AND-B2.md (L6), a product document the Release Engineer may not change; or check each Northflank call against the live API (line 321) with a token that lives only in the GitHub Environment.
- L7 and P8 need a second deploy, and the spec defines no trigger or time for it.
- Line 321 gives the live API check to the `live-service` work (built last), while chosen-option.md:29 gives it to "the first Milestone". The deploy script in `release-pipeline` would be built against unverified calls.
- Fix: say which criteria are proven in Release (the smoke Proof Walk) and which in Delivery, and by whom; how and when the second deploy and the real redeploy happen; where and when the NORTHFLANK-AND-B2.md record is written; how the Northflank calls are checked before the script depends on them, and in which Milestone. Reword L5 so it does not say "the Milestone's evidence".

**R6. Untestable. spec.md:203, 259 (smoke check 13, L7). Check 13 cannot find the earlier job, and its skip rule means it cannot fail.**
- This batch has no status or history tool. The only way to read a stored job is a `generate_video` retry with the same request ID and inputs. Those include the earlier run's random `mmup_` upload references, which no state carries between Actions runs and which must not go into CI artifacts.
- "Skipped, and said so, on the first deploy": the script cannot tell a first deploy from a database that lost its data, so lost data passes.
- Fix: define the job check 13 reads (for example a text-only job made at the end of each run, under a request ID derived deterministically, with fixed inputs), and how the script knows a previous run exists (an explicit workflow input, or a marker row written by the smoke user), so that a missing job fails the check.

**R7. Untestable. spec.md:202 (smoke check 12, part of L4). "The upload is gone (storage delete)" cannot be observed.**
- `inspect_upload` already refuses an upload once it is claimed: `inspect` filters on `unclaimed(now())` (shared/src/uploads/service.ts:245-250), so it answers the same before and after deletion.
- `releaseConsumed` only sets `consumedAt` and `cleanupAfter` (service.ts:280-286). The actual `deleteAllVersions` runs on the next cleanup tick (default 30 s). In fixture mode the store is the in-memory Map (R1).
- Fix: name an observable signal for the deletion, or drop "storage delete" from check 12, and adjust "Not checked live".

**R8. Gap. spec.md:144, 147, 153-154, 157. After a failed smoke run, or on a redeploy, the operational steps are undefined.**
- On a smoke failure the new image is already live. The pipeline only "prints the previous digest". The spec does not say who rolls back, or how this maps to release.md's Rollback Step (the rollback plan, the Bug Report, telling the owner). It does not report schema state, which V1 section 5 asks for.
- For `workflow_dispatch` with `image_digest`, the spec does not say whether checks and build are skipped, whether the migration job runs on the old digest, whether the smoke tests run, or how `image_digest` is validated. An unvalidated input interpolated into a `run:` step allows script injection, and arbitrary text could reach `imagePath`.
- Step 3 must read the previous digest before step 2 changes it; the numbering implies the reverse.
- Fix: write the redeploy run's steps; require `image_digest` to match `^sha256:[0-9a-f]{64}$` and to be passed through `env:`; read and print the current digest before the PATCH; link a smoke failure to the Release Rollback Step, and say what is reported about the schema.

**R9. Gap. spec.md:56-60, 75-79, 95-98. A job left `reserved` has no defined fate, nor does a failure after the commit but before the provider call.**
- Undefined cases: the process restarts between the commit (step 5) and the end of step 7, likely during every Northflank rollout; `readClaimed` throws, which in fixture mode happens to every upload made before a deploy; the key read fails.
- Such a job stays `reserved` for ever: it holds the user's one slot and blocks key changes (spec line 86). Nothing frees it: the completer touches only `submitted` jobs, and the owner rejected an admin release (assumption 2, option B). A wedged smoke user makes every later deploy fail at checks 10 and 12. V1 Decision 6 requires restarts to be tested.
- Fix: a failure known to happen before any provider request goes to `failed`, its uploads released, with the reason; a `reserved` job found after a restart becomes `submission_unknown`, because it may have been sent; say what fixture mode does with these jobs; add a criterion with an integration test that kills the process between commit and submit.

**R10. Gap. spec.md:58-59, 78, 98. The claimed uploads of a `failed` job, and of a `submission_unknown` one, are never released.**
- `claim` sets `cleanupAfter: null` (uploads/service.ts:260), so cleanup never reclaims a claimed upload. Only the completer calls `releaseConsumed`, and only for `completed` jobs. A refused job's images stay in storage and under the byte reservation for ever. V1 Decision 5: "Clean up transient uploads when their owning job no longer needs them."
- Fix: say what happens to the uploads in each final state (for example, `failed` releases them in the transaction that sets the state, and `submission_unknown` keeps them until DRAFT-8 reconciles the job). Add this to A4.

**R11. Gap. spec.md:111-112. The tool does not say how it checks an upload's role against the slot it is passed in.**
- Every upload has a role chosen on the upload page: `first_frame`, `last_frame` or `reference` (db/schema.ts:137). The spec does not say whether a `reference` upload passed as `first_frame` is refused or re-labelled, or what happens when one reference appears in two slots or twice in `references`: `claim` with the same claimId is idempotent, so a duplicate would pass silently. V1 Decision 9 requires "Validate formats, counts, roles".
- Fix: state the rule (refuse a role mismatch and duplicates, with a clear message), and add a case to A7 or A8.

**R12. Gap. spec.md:63, 70, 114-122. The order of the checks and the canonical form of the fingerprint are undefined.**
- If catalog validation and `needs_choice` run before the idempotency lookup, a retry of a stored job is refused once the catalog cache drops its model, and a same-ID call without duration gets `needs_choice` instead of the conflict it should get.
- If the fingerprint covers the resolved model, a change of the default model turns an identical retry with no `model` into a conflict.
- Normalization is undefined: resolution case, the order of references, an omitted versus an explicit `generate_audio: false`. A2 depends on all of this.
- Fix: state the order (request-ID lookup first, then validation), whether the fingerprint covers the raw or the resolved request, and its normal form.

**R13. Gap. spec.md:165, 253 (L1). The TLS requirement is not defined well enough to build or verify.**
- Which `DATABASE_URL` forms count as "requires TLS" (`sslmode=require`, `verify-full`, `ssl=true`)? How are the addon's certificate authority and hostname trusted (V1 section 3: "Verify any CA and hostname requirements in the live addon")? Is the migration entry point covered (`migrate.ts` uses `loadMigrationConfig` and the base schema)? What is the Compose opt-out variable called, and what keeps it off Northflank?
- Fix: specify the accepted URL forms; how the CA is handled; that the check applies in the shared base config, so both entry points refuse; the opt-out's name; a runbook line that forbids setting it on Northflank.

**R14. Gap. spec.md:202-203 against assumptions.md:18 (#7) and TASK-15 AC#1. The live restart check is narrowed without saying so.**
- Assumption 7, confirmed by the owner: the smoke test "finds the smoke user's earlier job and upload still there, and a fake job accepted before the restart is completed after it". In the spec, the job of check 12 completes within about 7 s, long before the next deploy's restart, so "completed after a restart" is never exercised live, and the upload is deleted by design. V1 section 5 asks for "restart/background progress during a period with no client calls".
- Fix: either design a live check for it, or state in section 1's change table that assumption 7 is narrowed, point to A9 as the proof, and get the owner's answer.

**R15. Gap. spec.md:155, 187-203. The spec does not keep tool replies out of public Actions logs.**
- The repository is public, so the deploy job's logs are public. Only the Environment secrets are masked. The replies of `create_upload_link` (a grant link), the key settings link (a grant) and `mobile_fixture` (a signed playback URL) would be printed if the script logs replies or assertion diffs. AGENTS.md: keep "tokens, signed links … out of … CI artifacts".
- Fix: require the smoke script to print only check names and pass or fail, never reply bodies or URLs, and to `::add-mask::` every link it receives. Add this to L6 or L4.

**R16. Gap. spec.md, section 4.1, against statement-of-intent.md:51 and TASK-9's notes. Three of the four deferred health-review items are missing.**
- The Statement of Intent says "the deferred health-review items" still apply. The spec carries only item 3 (text plus CHECK). It drops, without a decision: item 1, the `db/errors.ts` pgErrorCode helper; item 2, services accept a transaction executor (only implied by `claim(tx)`); item 4, refusals thrown as exposed AppError.
- Fix: list the items in section 4.1, or record that they are dropped and why.

### Optional findings

- **O1. spec.md:52, 98.** The completer selects "fake jobs", but the job table has no provider column, and completion and `releaseConsumed` are two separate writes. If `MEDIA_PROVIDER` later becomes `openrouter`, fake `submitted` rows cannot be told from real ones, and a crash between the two writes leaves the upload claimed for ever. Fix: record the provider on each job; complete the job and release its uploads in one transaction, or make the completer retry the release.
- **O2. spec.md:201 (smoke check 11).** The 5-second capacity check may be flaky at network speed from Actions to London. Fix: measure from the job's accepted timestamp and treat a late check as inconclusive and retried, or run check 11 immediately after check 10, before the retry.
- **O3. spec.md:149, 173-182, 322.** The runbook has no step that makes the GHCR package public. GitHub documents a first-published package as private by default, so the first deploy's pull would fail. Fix: a runbook step after the first build to confirm or set the package public, before the deploy job.
- **O4. spec.md:152-153.** The pipeline's time limits, and its handling of a migration run still going, are undefined. A free job allows one active run (chosen-option.md:36), so the next release's run may be refused while the earlier one could still change the schema. The Northflank token is not kept out of the smoke step's environment. Fix: give the limits; the script refuses to start while a run is active; expose the token only to the deploy-script step.
- **O5. spec.md:311-314 (Spec Size Re-check).** The scores match the work as written, but the DRAFT-12 Task list omits the live check of the Northflank API (line 321), and the fixes for R1 and R5 may add a Task. Fix: re-score DRAFT-12 after those decisions. With four Tasks or more it is no longer a 2.

### Nit

- **N1. spec.md:123.** "DRAFT-9 adds history" names the wrong Work Request: status and history belong to DRAFT-8 (TASK-10 AC#3; V1 Decision 12), and DRAFT-9 is storage reclamation. "Not yet viewable" is also not accurate, since the retry row (line 120) returns the job's current state. Fix: change it to DRAFT-8, and word the reply to agree with the retry row.

### The Reviewer's friction

- The checkout had no `shared/node_modules`, so how the installed pg treats `sslmode=require` could not be confirmed. R13 asks for a decision instead of asserting the library's behaviour.
- How GitHub applies a called workflow's `concurrency` (R4) cannot be checked without running Actions. The finding rests on GitHub's documented rule that a called workflow uses the caller's `github` context.
