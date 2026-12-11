# Spec Review, Round 2: Release Batch v1-deploy-fix

A fresh Reviewer, started by the Manager on 11 December 2026, reviewed `spec.md` at `a127c42`. Read-only; no checks run. The Manager's examination follows the findings.

**Verdict: FINDINGS.** 0 blocking, 2 should fix, 4 minor. All eight Round 1 findings are resolved.

## Success criteria

C1, C3, C4, C8 and C9 are testable as written, and each of C1 to C7 fails on today's code where the spec says it should. C2, C5 and C7 do not yet name everything they observe (R2-5). C6 and C7 lack a case for an unknown status string, and C10 cannot be met if section 4 is applied literally (R2-1).

## Findings

- **R2-1, should fix. Section 4's poll rows against C10.** They say a status string outside the four fails `rollout-poll (body)` or `restart-poll (body)` "as today"; today it fails `rollout (status)` or `restart (status)`, after the image check, and at least nine existing assertions pin that. Delivery could not meet both section 4 and C10. The rows also do not say whether the image check still runs on a waiting or paused round. Suggested: keep today's details (a missing or non-string status fails `body`; a string outside the four fails `status`); the image check stays where it is and runs on every round; add one unknown-status-string case to C6 and to C7.
- **R2-2, should fix. Sections 3, 6 and 7: the form of the image path the service holds now is not recorded.** The deploy's first read accepts only `<image>@sha256:<64 hex>`, and restart accepts only the configured image path. If the experiment had set it by tag, the v1.0.1 deploy would stop at `read-service (image)`. A4's "the service stays as it is" no longer holds word for word. Suggested: state the path is the v1.0.0 release digest in that form, note the departure from A4 and why it is harmless, and have the Release Engineer confirm it with one read before the tag push.
- **R2-3, minor.** The spec cites the owner's rule "Operations agents do on their own", which was only on `main`, and that rule does not list changing the image. Suggested: bring `main` into the batch branch, and say under what the image change was taken.
- **R2-4, minor.** Nothing records who accepted the exception for `COMPLETED` in the owner's A2 condition.
- **R2-5, minor.** C2 has no ending (`deploy passed`); C5 does not say whether `read service: HTTP 200, deployment paused` prints before `service-state (paused)`; C7's waiting round does not state "no /readyz request".
- **R2-6, minor.** The D-2 row should say `persist_from: v1.0.1`; the v1.0.1 Release Candidate's build image can be pruned after five more pushes to `main`, so run the connection check and image verification soon after the cut, or name the risk; section 7's sentence that a refused resume "already fails the run" by its HTTP status does not match S2, which suggests the resume answered 2xx and the run would end `rollout (timeout)`.

**Found sound:** the classification covers every input without overlap; `instances` 0 with any listed status reads as paused; every reader of the service is covered; "unknown still stops the run" is kept; success needs `COMPLETED` with `instances` of 1 or more; no decision of the approved v1-shared-service spec is changed.

**Reviewer's friction:** as in Round 1, `CLAUDE.md`'s PowerShell rule does not fit a Linux cloud session.

## Draft Spec Examination (Manager)

- **R2-1, R2-2, R2-5, R2-6:** fixed as suggested. For R2-2, the Release Engineer's record of its 16:27 UTC change names the path it set: the `ghcr.io/…/media-mcp` image by its `sha256` digest, `v1.0.0`'s release digest, which is the form the first read requires.
- **R2-3:** the Manager merged `main` into the batch branch at `a396035`, so the rule is on the branch. The image change, like the resume and pause, was taken under that rule: the owner approved it when the Manager described the role's rights ("Update covers pause, resume and image changes"), and it is reversible. The rule's wording gains "change its image" in the next records update on `main`.
- **R2-4:** the Manager accepted the `COMPLETED` exception under the owner's working rule ("What reaches the owner"): `COMPLETED` needs a migrated database, which only the Release's own migration provides, and the Release reads it as a check.
- A fresh Reviewer runs Round 3 on the corrected draft.
