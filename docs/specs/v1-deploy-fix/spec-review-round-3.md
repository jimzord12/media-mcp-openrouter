# Spec Review, Round 3: Release Batch v1-deploy-fix

A fresh Reviewer, started by the Manager on 11 December 2026, reviewed `spec.md` at `10fd895`. It ran the two deploy-script test files (1480 of 1480 pass) and, in a throwaway scratch copy, a prototype of section 4 with the fixtures given `instances: 1`: 1479 pass and the one failure is the case C10 lists, so section 4 and C10 agree with today's tests. Nothing was committed.

**Verdict: FINDINGS.** 0 blocking, 1 should fix, 1 minor. All six Round 2 findings are resolved.

## Success criteria

C1 to C6 and C8 to C10 are testable, and each new behaviour fails on today's code. C7 is testable but misses two cases (R3-1). C9 is checked by the Review.

## Findings

- **R3-1, should fix. Section 5, C7.** Its only paused case is S3 (`PENDING`, `instances` 0), which today's code already keeps away from `/readyz`, so C7 does not pin the new rule that `/readyz` is asked only on `COMPLETED` with `instances` of 1 or more. A build that checks `COMPLETED` before `instances` would pass C7 and ask `/readyz` while the service is pausing, when an old container may still answer ready. C7 also lacks a waiting or paused round with another image (`restart-poll (image)`), which C6 has for the rollout poll. Suggested: add (1) `COMPLETED` with `instances` 0, then `COMPLETED` with 1, then `/readyz` 200: passes, the first round prints `rollout: paused, <s> s`, asks no `/readyz`, and the output says `rollout seen in progress: no`; it fails on today's code; and (2) a waiting round with another image ending `restart-poll (image); service changed`.
- **R3-2, minor. C4 to C7, the cases where `instances` is missing, negative or not an integer.** Built on an S1 or S2 shape they already end `body` today and show nothing. Suggested: build each on a running answer today's code accepts (for example `COMPLETED`), so each fails on today's code.

**Reviewer's friction:** `CLAUDE.md`'s PowerShell rule does not fit a Linux cloud session; a fresh worktree needs `npm ci --ignore-scripts` before the root tests load.

## Draft Spec Examination (Manager)

Both fixed as suggested. A fresh Reviewer runs Round 4, scoped to these two fixes and a check that nothing else changed.
