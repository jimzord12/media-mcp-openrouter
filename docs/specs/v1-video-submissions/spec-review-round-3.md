# Spec Review, Round 3: Release Batch v1-video-submissions

A fresh Reviewer (the `reviewer` profile), started by the Manager at about 19:29 UTC on 11 December 2026, reviewed `spec.md` at `cefef9c`: the whole spec, its inputs and the code it names. It also checked that each Round 2 finding is fixed. Line numbers refer to `cefef9c`.

**Verdict:** APPROVE. **Required: 0, Optional: 3, Nit: 5.**

**Round 2:** all 10 findings are fixed. Leftovers are R3-4 (from R2-1), R3-5 (from R2-6) and R3-6 (from R2-7).

**Claims checked and holding:** `SMOKE_CHECK_COUNTS` and `SMOKE_CHECK_LINE`; the 9 tools in `TOOL_NAMES`; `requestIdSchema` (1 to 80 characters); `claim`, `releaseConsumed` and the upload CHECK constraints; the users-row lock in `keyStore.change`; `readForJob`; `resolveVideoRequest` and `providerChooses`; the fake catalog's audio flags; the fake `verifyKey` accepting `sk-or-v1-` plus 16 alphanumerics; the settings page's CSRF form, which a script can fill; `appliedMigrationCount` and `to_regclass`, with no runtime DDL need; `release.yml` passing `SMOKE_RUN_ID` in all three smoke steps; row 3.3's override passing while the job's own image was pruned.

**The two questions:** no gap on money, cross-user data, secrets or lost work, and no criterion that needs a paid call. U4 to U6 are handled safely.

## Optional

**R3-1. Section 5, M8 (line 319).** M8 names "the deploy run … and its smoke checks 1 and 6 to 11". No Release has passed yet (D-1), so this Release's deploy run uses `checks: basic` (`docs/DEPLOY.md:216`), which runs checks 1 to 3 only. Checks 6 to 11 first run in the Smoke Proof Walk's `mode: smoke, checks: full` dispatch. **Fix:** "the deploy run (`migration run: SUCCESS`, smoke checks 1 to 3), then the Smoke Proof Walk's first full smoke run, checks 6 to 11".

**R3-2. Section 4.3, smoke checks 16 and 17 (lines 216 and 217).** Their requests' inputs are not given. The obvious build reuses check 15's request under a new ID, and with it check 15's upload, which is consumed by then. Step 2 accepts only unclaimed uploads (`uploads/service.ts:247`) and runs before the capacity count, so both are refused as "upload unavailable", both checks fail, and a good Release is rolled back. **Fix:** check 16's capacity request and check 17's request carry no images: a prompt, plus a duration and a resolution valid for the default text model.

**R3-3. Section 3 (line 53) against M1 (line 312).** Section 3 builds `migration-rights` independently of `video-admission`, but M1 writes and reads a `video_jobs` row, a table that exists only after `video-admission`'s migration. If the Milestone Map puts `migration-rights` first, M1 cannot be proven there. **Fix, either of:** M1 checks every table in `public` generically (`has_table_privilege` for SELECT, INSERT, UPDATE and DELETE, plus a real write on `users` and `uploads`), and a `video-admission` criterion adds the `video_jobs` write as the restricted role; or section 3 says `migration-rights` lands after `video-admission`'s migration.

## Nit

**R3-4. Section 4.1, line 70.** "Uses that digest for the connection check and the deploy": the deploy never takes the Release Candidate's digest; it deploys its own tag build (`release.yml:395`). Line 72 says so correctly. **Fix:** drop "and the deploy".

**R3-5. M1 (line 312).** "Which M4's live check confirms": M4 is an integration test, and the live check proves `CREATE` on the database and on `public`, not ownership. **Fix:** "which section 4.5's connection check and M8 confirm (`CREATE` on the database and on `public`)".

**R3-6. Section 4.1, line 69.** The workflow's own header comment, `release.yml:6` to `7`, also states the old rule and is not named. R4's test will catch it. **Fix:** name it.

**R3-7. Line 245 against M3 and M4.** `migration_rights` is also printed when the role named in `DATABASE_URL` does not exist, and no test covers that branch. **Fix:** a case in M3: a migration role that may create, a `DATABASE_URL` naming a missing role, and `connection check failed: migration_rights` with exit 1.

**R3-8. M2 (line 313).** "The existing migration integration tests pass unchanged" is ambiguous: `migrate-check.spec.ts:169` and `:334` and `database-tls-handshake.spec.ts:62` assert exactly two lines, which M3 and M4 change. **Fix:** M2 covers the migration-run tests, and the connection-check tests move to three lines.

## The criteria, as the Reviewer read them

R1 to R4, V1 to V19, V21 and M1 to M7 are testable (V2 and V11 now forced and able to fail; V19 needs a test-only clock seam, Delivery's choice; M1 depends on R3-3). V20 and M8 are live Release evidence (M8 corrected by R3-1).
