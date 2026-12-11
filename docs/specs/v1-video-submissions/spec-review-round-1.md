# Spec Review, Round 1: Release Batch v1-video-submissions

A fresh Reviewer (the `reviewer` profile), started by the Manager at 19:05 UTC on 11 December 2026, reviewed `spec.md` at `dc21a7a`. It checked the draft's claims against the code. Its report is below, as given, except that its local checkout paths are removed. Line numbers refer to `dc21a7a`.

**Verdict:** CHANGES REQUIRED. **Required: 5, Optional: 11, Nit: 3.**

## Required

**R1-1. Section 4.3 "Live smoke checks" (lines 198 to 209), and the claims at lines 25 and 232 that `scripts/northflank-deploy.mjs` does not change.**
- **What is wrong:** the deploy script's summary only knows smoke checks 1 to 11: `SMOKE_CHECK_COUNTS = { basic: 3, full: 11 }` (`scripts/northflank-deploy.mjs:106`), `SMOKE_CHECK_LINE = /^smoke: check ([1-9]|1[01]) .../` (`:600`), and `tests/northflank-deploy.test.mjs:3047` asserts `full: 11`.
- **Why it matters:** lines for checks 12 to 17 never match, so they are silently ignored. When all 17 pass, the summary records 11. When check 15 fails, the summary says "failed" while every row it shows passed. The evidence for V20 and V19 would never appear in the run summary.
- **Fix:** add to the `video-tools` scope: `SMOKE_CHECK_COUNTS.full` becomes 17, `SMOKE_CHECK_LINE` accepts 1 to 17, and the C21 and summary tests are updated. Correct lines 25 and 232. Add a criterion: the deploy summary of a full run lists checks 12 to 17.

**R1-2. Section 4.1 "After the deploy" (line 71) and section 4.4 "The runbook" (lines 228 to 231).**
- **What is wrong:** the draft says "the deploy and the connection check give the image per run". Only the deploy does. The runbook's Connection check (`docs/DEPLOY.md:168`) has the owner start one manual run of the job, which uses the job's own image. The v1-deploy-fix spec (section 7) records that the job still points at `v1.0.0`'s pruned Release Candidate digest. The per-run override was a one-off plan for `v1.0.1` (v1-deploy-fix section 6), not the runbook.
- **Why it matters:** this batch's Release re-runs the connection check (assumption 20) to prove `migration rights: ok`. As written, the check fails on a missing image before it reaches the database. Nothing says which Pre-launch rows this Release redoes, and who does them.
- **Fix:** add a short "Release of this batch" subsection. Either the connection check runs on the Release Candidate's verified digest as a per-run override (say who runs it), or the owner points the job at the Release Candidate's image in the Pre-launch Checklist. The owner links `MIGRATION_DATABASE_URL` before that check. The DEPLOY.md "Connection check" text changes to match. Correct line 71.

**R1-3. Section 4.2 "What `generate_video` does", steps 5, 6 and 8 (lines 130 to 133).**
- **What is wrong:** uploads are released as consumed only in every outcome of step 7. A job rejected at step 5 (`input_unavailable`) or step 6 (`key_changed`) never reaches step 7.
- **Why it matters:** in `shared/src/uploads/service.ts`, a claimed upload that was never consumed has `cleanup_after` NULL, as the CHECK `uploads_cleanup_only_when_unclaimed_or_consumed` requires. Cleanup never removes it, and its bytes stay counted against `UPLOAD_TEMP_BYTE_LIMIT` (64 MiB, shared by all users) for good. A few transient B2 read failures could fill every user's temporary upload budget permanently, and the objects would stay in B2. V15 does not assert what happens to the uploads.
- **Fix:** steps 5 and 6 also release the job's uploads as consumed, since nothing was sent. Extend V15 to assert the uploads are consumed after `input_unavailable`. State that a `reserved` job left by a crash keeps its uploads claimed, and so holds temporary bytes, until DRAFT-8.

**R1-4. Section 4.2 step 3 (line 121) and section 4.3 "Price options missing" (line 187).**
- **What is wrong:** confirmed assumption 6 says a model whose catalog entry declares no resolutions cannot be confirmed and is refused with that reason. The draft drops this.
- **Why it matters:** `resolveVideoRequest` puts `resolution` in `providerChooses` whenever none was given. Step 3 asks the user to confirm from an empty list, and `checkModel` refuses every resolution for such a model. The user loops with no way out.
- **Fix:** add the refusal to step 3, before the options reply, with nothing reserved. Add a V9 case with a fixture model whose `resolutions` is `null`.

**R1-5. V20 (line 270), and the runbook's phone check (`docs/DEPLOY.md:226` to `228`).**
- **What is wrong:** V20 is tested by "the owner's phone check", but the runbook's phone check (L7) has no generate step. It also says "The smoke user needs no OpenRouter key", which check 13 makes untrue.
- **Why it matters:** under assumption 3, the owner's own user is refused until it stores a key. The phone half of V20 has no steps and no pass condition.
- **Fix:** in section 4.4's runbook changes, add to the phone check: store a fake-format key on the owner's user through the settings link; a `generate_video` request is accepted; a retry with the same `request_id` returns the same job. Replace the "needs no OpenRouter key" sentence.

## Optional

**R1-6. Section 4.2, states and "handler's own failure" (lines 113, 136, 144).** A `fake` job left `reserved` (a process stop or a database error between steps 4 and 8, or a decrypt failure at step 6) stays active forever: the completer handles only `submitted`, and nothing moves `reserved`. D6's reason (the provider may have charged) cannot apply to the fake provider. On the live service such a job blocks that user's slot and every key change, with no recovery short of production SQL; for the smoke user, checks 15 to 17 fail on every later Release. **Fix:** let the fixture completer also finish `fake` jobs that have been `reserved` for longer than a bound, as `rejected` with a reason such as `interrupted`, or name an owner recovery step.

**R1-7. Steps 1 and 2 (lines 119 to 120), V4 (line 254).** Two identical concurrent requests with images do not always converge. If B passes step 1 before A commits, B's step 2 `inspect` runs after A's claim and refuses B with "upload reference unavailable" instead of returning A's job. This breaks TASK-9 AC#1 and D6 for image requests, without a second charge. **Fix:** on an upload refusal in step 2, look up the request ID again before refusing. Add an image case to V4.

**R1-8. Section 4.4 "The grants" (lines 220 to 226).** The draft does not say what a failed grant transaction does after the migrations committed: the exit code and the output word. If the migrator exits 0, the deploy promotes a service that cannot read its tables. **Fix:** a grant failure exits 1 with a fixed line, and the next run repeats the grants. Add the case to M5 or M1.

**R1-9. M1 (line 276).** The test's migration user is the superuser, which bypasses every privilege check; production's admin user is likely not one, which is the very kind of difference DRAFT-16 is about. And "read and write every table" is tested on users and uploads only, not on `video_jobs`. **Fix:** use a non-superuser migration role with `CREATE` on the database, and include a `video_jobs` write and read.

**R1-10. V17 (line 267) against section 4.2's "Accepted" rule (line 154).** The rule requires a `status` among six values and an `id` of at most 256 characters. V17 tests only "a 202 with a valid id" and "a 2xx without a valid id", so an implementation that drops either check passes. **Fix:** add a 2xx with a valid `id` and a missing or unknown `status` (unknown); a 257-character `id` (unknown); a 200 with a valid body (accepted).

**R1-11. Section 4.3, line 209: "Each run's request IDs carry the workflow run ID, so a rerun never collides".** A GitHub re-run of a job keeps `github.run_id` (only `run_attempt` changes), and `release.yml` (lines 228 to 229) expects re-runs. On a re-run, check 16's second request ID already exists and returns the old job instead of "at capacity", so the check fails. **Fix:** include `run_attempt` (a new `SMOKE_RUN_ATTEMPT`) or a random nonce in the new checks' request IDs.

**R1-12. Section 6, "The one real submission" (line 287).** With no images, the paid call does not exercise the least confirmed part of the request, base64 data URLs in `frame_images`, though `tbc/mischief-1` accepts `first_frame` at the same price. And "or the cheapest model the catalog then lists" has no price ceiling, while decision 11 approved about 2 cents. **Fix:** send one tiny synthetic PNG as `first_frame`, and state a ceiling (for example, stop if the catalog price for the chosen settings is over 5 cents) beyond which the call goes back to the Manager.

**R1-13. Section 4.1 (lines 63 to 69).** Push builds run on every `batch/**` branch (`release.yml:35`) with that branch's own copy of the prune script. A Batch Branch cut from `main` before this fix lands still prunes by the old rule and can delete this Release Candidate's image. **Fix:** state it as a known limit until every open Batch Branch has merged the fix, or add a Release Readiness check that no other open Batch Branch lacks it.

**R1-14. Section 4.3 `images` (line 175).** The input caps images at 10, while `VIDEO_REFERENCE_MODELS` allows up to 16 references per model, plus frames, so `list_video_models` would advertise counts that `generate_video` rejects at the schema level. **Fix:** cap at 18 (16 references and 2 frames), or cap the policy at 10.

**R1-15. Section 4.3 Replies (lines 182 to 190).** No reply is defined for a retry that returns a `reserved` job (ambiguous, slot held, never resent) or a `completed` fake job; V5 asserts both are returned. **Fix:** add rows for both.

**R1-16. V2 (line 252) and V11 (line 261).** An unforced `Promise.all` race, and "either outcome" for the key change, can pass on an implementation without the locks when the bad interleaving does not happen in that run. V11 is TASK-6 criterion 3's evidence. **Fix:** force the interleaving with a test hook or barrier, for example hold the first transaction after its count, or after its user-row lock, until the second has started.

## Nit

**R1-17. Section 1 (line 16) and line 229.** `assumptions.md` still says "Manager's answer: not yet given" for 16 to 21, while decision 14 confirms them. "Its Northflank name as assumption 21 confirms": assumption 21 is a question, and decision 14 gives two forms. **Fix:** cite decision 14, and name the exact admin connection detail the owner links. (Partly done in `48872c4`, after the Reviewer's commit.)

**R1-18. R4 (line 245) and line 67.** R4's "review of release.yml's comments" is not a test, and no criterion asserts the new "kept, younger than 30 days" count in the prune output line. **Fix:** add an output-line assertion to R1 or R3.

**R1-19. V12 (line 262).** "No stored key" should cover both cases: no key row, and a cleared row (ciphertext NULL, revision present). **Fix:** name both cases.

## The criteria, as the Reviewer read them

- `build-image-retention`: R1, R2 and R3 testable (R1 fails on today's code, confirmed). R4 partly a review, not a test (R1-18).
- `video-admission` and `video-tools`: V1 to V18 testable, with the gaps above (V2 and V11 may pass by chance; V4, V9, V15 and V17 miss cases). V19 testable locally, but the deploy summary half is missing (R1-1). V20 not testable as written (R1-5, R1-1).
- `migration-rights`: M1 to M7 testable (M3 fails on today's check, confirmed; M1 with the fidelity gaps of R1-9). M8 is a live Release step that depends on R1-2.
- No criterion needs a paid call. U4 to U6 are handled safely as written.
