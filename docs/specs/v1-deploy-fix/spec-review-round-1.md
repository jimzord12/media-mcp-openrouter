# Spec Review, Round 1: Release Batch v1-deploy-fix

A fresh Reviewer, started by the Manager on 11 December 2026, reviewed `spec.md` at `2e54a1c`. Read-only; no checks run. The Manager's examination follows the findings.

**Verdict: FINDINGS.** 1 blocking, 3 should fix, 4 minor.

## Success criteria

- **C1** testable, and fails on today's code (S1 gives `{}`, `serviceState()` returns null, the run stops with `read-service (body)`). Its passing result is not named (R1-6).
- **C2** testable: today S3 prints `deployment PENDING`.
- **C3** weak: "goes on to the rollout" names nothing to observe, and the S3 rollback test passes on today's code (R1-6).
- **C4** testable; it does not say whether each unknown case runs in both `deploy` and `rollback` (R1-6).
- **C5** testable but incomplete: no S2 or unknown case for `restart`, no COMPLETED with `instances` 0 (R1-4).
- **C6** partly testable: "not taken as success" has no stated ending; unknown `instances` in a poll and the new printed lines are untested (R1-4, R1-6).
- **C7** incomplete: paused and unknown answers in the restart poll are untested (R1-4).
- **C8** testable. **C9** testable by the Review.
- **C10** cannot be met as written: existing fixtures and at least one existing expectation must change (R1-3).

## Findings

- **R1-1, blocking. Sections 3 and 7: the owner's correction of A2 is not met, and the spec does not say so.** The owner asked that the running and paused-after-running shapes be seen, not assumed. Neither was: S3 is a service paused after a refused resume, which never ran. Section 7 cites "(A2)" as if it supported leaving them out. Suggested: record that the condition was not met and why, get the owner's agreement, and correct the reference.
- **R1-2, should fix. Section 6: the connection-check rerun of D-4 is dropped without the owner's word.** A4's confirmed consequence and DRAFT-14 both have it run once more; section 6 says "D-1 to D-4 again" and then redoes none of D-4. `runMigration` already overrides the image per run, so a check run can use the v1.0.1 Release Candidate's verified image. Suggested: keep the rerun on that image, or record the owner's yes to drop it and say what Pre-launch item 2 then rests on.
- **R1-3, should fix. C10 and section 4: existing tests must change, and the spec does not say which.** The shared fixtures (`SERVICE()` and `ROLL` in `tests/northflank-deploy.test.mjs`, `svc` in `tests/northflank-deploy-restart.test.mjs`) have no `deployment.instances`, so every existing test would fail with `body`; the rollout-poll case "no status.deployment" (in `ROLL_BODY_FAILURES`) changes from `body` to "not yet". Suggested: C10 says the fixtures gain `instances: 1`, lists each existing case whose expectation changes, and says no other assertion changes.
- **R1-4, should fix. Section 5: section 4 behaviour that no criterion tests.** `restart`'s first read on S2, on an unknown answer, and on COMPLETED with `instances` 0 (the likely shape of a service paused after it ran); unknown `instances` in both polls; "paused is not yet" in the restart poll; the new progress lines.
- **R1-5, minor. Section 4: the "paused" and "waiting" rows use different rules for `status`** (exactly `{}` against "an object with no `deployment`"). Suggested: one rule for both, named in C4's unknown list.
- **R1-6, minor. C1, C3, C4 and C6 do not state what the tests observe:** C1's passing lines; C3's ending, so the S3 test fails on today's code; whether C4's cases run in both modes; C6's next answer and ending for COMPLETED with `instances` 0.
- **R1-7, minor. Section 4, restart poll:** whether a waiting or paused round counts as "rollout seen in progress", and the line it prints.
- **R1-8, minor. Section 5, "Checked in Release":** the v1.0.1 Smoke Proof Walk's `mode: restart` is the first live first read of a running service; name it as a Release check, and say a mismatch there is a new Bug Report.

**Found sound:** every place that reads the service is listed; "unknown still stops the run" is kept; S3 is read as paused, not as a rollout; S2 at the deploy's own resume is "not yet"; success needs `instances` of 1 or more; section 7's claim that the pruned image does not block v1.0.1 holds; apart from R1-2 the spec changes no decision of the approved v1-shared-service spec.

**Reviewer's friction:** `CLAUDE.md` says to use PowerShell and that Bash fails; in a Linux cloud session only Bash exists, and it works.

## Draft Spec Examination (Manager)

- **R1-1:** not taken to the owner. The owner's standing rule of 11 December 2026 ("Operations agents do on their own" in `docs/OWNER-PREFERENCES.md`) lets agents change the service's image and resume and pause it. The Release Engineer points the service at `v1.0.0`'s image, which exists, resumes it without running a migration, reads the running shape, and pauses it again. The spec is then written against what was seen.
- **R1-2:** the rerun is kept, run by an agent under the same rule: a job run of the connection check on the v1.0.1 Release Candidate's verified image, as a per-run override. It must show the same applied count as before.
- **R1-3 to R1-8:** fixed as suggested; for R1-5, "an object with no `deployment`" in both rows, A1's wording.
- A fresh Reviewer runs Round 2 on the corrected draft.
