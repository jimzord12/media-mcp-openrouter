# Spec Review, Round 4: Release Batch v1-deploy-fix

A fresh Reviewer, started by the Manager on 11 December 2026, reviewed `spec.md` at `0bcbc2a`, scoped to Round 3's two findings and to what changed since `10fd895`. Read-only.

**Verdict: APPROVED.** No findings.

- **R3-1 resolved.** C7's new case (`COMPLETED` with `instances` 0, then 1, then `/readyz` 200) fails on today's code: `waitForRestart` ignores `instances`, prints `rollout: COMPLETED` and asks `/readyz` in the first round. Its case of a waiting round with another image fails today with `restart-poll (body)` and ends `restart-poll (image)` under section 4.
- **R3-2 resolved.** Every missing, negative or non-integer `instances` case in C4 to C7 is built on a `COMPLETED` answer, which today's code accepts, so each fails on today's code.
- **Nothing else changed.** The diff since `10fd895` is four lines, the C4 to C7 rows, and they agree with section 4.

## Draft Spec Examination and Sign-off (Manager)

Examined: nothing to send back. Every Bug Report path's approver is the Manager ([Spec Approval](../../../jz-software-factory/phases/planning.md#spec-approval)), and **the Manager approves the spec at `0bcbc2a`**, 11 December 2026. The Solutions Architect writes the yes into `spec.md` and goes on to Decomposition.
