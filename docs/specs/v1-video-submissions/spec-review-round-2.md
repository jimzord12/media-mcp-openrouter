# Spec Review, Round 2: Release Batch v1-video-submissions

A fresh Reviewer (the `reviewer` profile), started by the Manager at about 19:19 UTC on 11 December 2026, reviewed `spec.md` at `cbb870c`: the whole spec, its inputs, the Work Requests, the V1 specification, and the code and runbook it names. It also checked that each Round 1 finding is fixed. Line numbers refer to `cbb870c`.

**Verdict:** CHANGES REQUIRED. **Required: 1, Optional: 5, Nit: 4.**

**Round 1:** all 19 findings are addressed. The fixes of R1-2, R1-13, R1-16 and R1-9 each opened a new gap (R2-1, R2-2, R2-4, R2-6), and R1-18's fix leaves a test that cannot fail for one of the two comments (R2-7). Claims checked and holding: the summary's 11-check limit, 9 tools today, check 5 going to 11, `requestIdSchema` fitting run ID plus attempt, the reference cap of 16, `tbc/mischief-1` offering 3 s at 480p with `first_frame`, the upload claim and cleanup rules, and the key store's lock.

## Required

**R2-1. Section 4.5 row 2 (line 261), with lines 72 and 264.** Row 2 has the Release Engineer change the job's own image with the operator token. No input supports that right. `docs/DEPLOY.md:127` limits the role to "view and update the service … view and run the job". `docs/OWNER-PREFERENCES.md:58` says the role holds exactly resume, pause, restart, run the job and read. Confirmed assumption 14 says updating the job's image would need a wider role. What is proven instead: v1-deploy-fix's Pre-launch row 3.3 ran the connection check as a per-run override (image by digest, plus the command) with this token, leaving the job's settings alone. If the update is refused, the check runs on the pruned `v1.0.0` image and nobody holds the step that unblocks it. **Fix:** rows 2 and 3 become one per-run override of the job, the image by the verified digest and the command `node dist/db/migrate.js --check`, as in v1-deploy-fix 3.3. Leave the job's own image alone, and change lines 72 and 264 and `DEPLOY.md`'s "Connection check" to match.

## Optional

**R2-2. Section 4.1 "Known limit" (line 68).** "The Manager merges `main` into that branch first" is wrong during this batch's own Release: `main` gets the fix only after the owner merges this batch, so merging `main` brings nothing. Pushing that merge also starts the branch's push build, which prunes with the old rule. And "Release Readiness of every Release from now on" is written nowhere a later Release reads. **Fix:** until `main` has the fix, bring the prune fix in from this Batch Branch, never from `main` alone. Write the check into `DEPLOY.md` under "Verify the Release Candidate's image", and assert it in R4's runbook test.

**R2-3. Section 4.2 steps 5 to 8 (lines 131 to 134), and the completer (line 148).** The job's final state and the release of its uploads are separate writes. A failure between them leaves a finished job with its uploads still claimed and `cleanup_after` NULL, which nothing releases. That is R1-3's leak through another door. **Fix:** set the final state and release the uploads in one transaction. V15 asserts that no job reaches a final state with claimed, unconsumed uploads.

**R2-4. V2 (line 284) and V11 (line 293), the forced interleaving.** "Holds the first reservation after its count until every other request has started" does not make a lock-free implementation over-admit every time: requests that have only started can still count after the first commits. Waiting until the others have passed their count deadlocks a correct implementation. **Fix:** release the hold once each other request has passed its own count (a hook) or is seen waiting on a lock (`pg_stat_activity.wait_event_type = 'Lock'`). Do the same for V11's key change. State that the test is run once with the locks removed and must fail.

**R2-5. Smoke checks 15 to 17 (lines 213 to 216).** Check 16's capacity request must arrive within 5 s of check 15's acceptance, and nothing makes sure it does. If it is late, a job is created, checks 16 and 17 fail, and a good Release is rolled back. Checks 16 and 17 also depend on check 15, against the script's rule that no check depends on another. **Fix:** send check 16's capacity request first, right after check 15. Fail with `value` if more than 4 s have passed since check 15's acceptance. When check 15 failed, checks 16 and 17 fail without sending anything.

**R2-6. M1 (line 309).** Since PostgreSQL 15, a role with only `CREATE` on the database cannot create tables in `public` (`CREATE` was revoked from PUBLIC, and the schema is owned by `pg_database_owner`). The test fails at its first `CREATE TABLE` for a setup reason. **Fix:** make the migration role the database's owner, as the addon's admin likely is, or also grant it `CREATE` on `public`. Say which, and why.

## Nit

**R2-7. R4 (line 277).** `release.yml:179` to `180` splits "beyond the newest / five" across two lines, so a line-by-line test passes when only one line is fixed. The header comment of `scripts/prune-build-images.mjs:1` also says "beyond the newest five", and section 4.1 leaves it out. **Fix:** match the comment text joined across lines, and include the script's header.

**R2-8. Line 70.** "The owner points the service and the job at it" contradicts section 4.5, and once a version is live the service no longer needs the Release Candidate's image. **Fix:** align it with section 4.5 and R2-1.

**R2-9. V9 (line 291).** The test column names only the case of a model with null resolutions. The main case, a missing duration that returns the options and stores no row, has no test named. **Fix:** name both.

**R2-10. Line 250.** The runbook's class table only gains `migration_rights`. Its `config_invalid` and `authentication_failed` rows still name only `DATABASE_URL`, but the check now connects with `MIGRATION_DATABASE_URL`. **Fix:** name both variables.

## The criteria, as the Reviewer read them

- `build-image-retention`: R1 to R3 testable (R1 fails on today's code). R4 testable, but misses the split comment (R2-7).
- `video-admission` and `video-tools`: V1 and V3 to V19 testable. V2 and V11 can still pass by luck (R2-4). V21 testable, and fails on today's `parseSmokeOutput`. V20 is live Release evidence, now with phone steps.
- `migration-rights`: M1 to M7 testable, M1's setup needing R2-6. M8 is a live Release step that depends on R2-1.
- No criterion needs a paid call. U4 to U6 are handled safely.
