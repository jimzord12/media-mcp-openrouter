# Spec Review, Round 8: Release Batch v1-shared-service

The report of Round 8's fresh Reviewer on the diff of [the Draft Spec](spec.md) between 2af5bf3 and aee4e4f, read on 7 December 2026, with the Manager's Draft Spec Examination.

## The Manager's Draft Spec Examination

Written by the Manager on 7 December 2026. **The Manager examined the Draft Spec and has nothing to send back.**

- Round 8's verdict is APPROVE, with no Critical and no Required finding. The Manager read the same diff itself: both fixes of Round 7 are in as worded (R7-1 at the P14 fallback sentence, R7-2 at the Release Candidate Cut bullet and row and the new bullet on merges).
- Across eight Rounds the Manager read every report against the spec and decided what each left open, in [the decision log](manager-decisions.md), decisions 1 to 22. Required findings by Round: 16, 14, 4, 3, 5, 1, 2, 0.
- The three Optional findings and three Nits of this Round are wording that the builder would otherwise have to work out. The Solutions Architect applies them as the Reviewer worded them, and the Manager reads that last diff. They start no new Round (decision 23): none changes what is built or how it is proven.

## The Reviewer's report

VERDICT: APPROVE
REVIEWED: docs/specs/v1-shared-service/spec.md (batch/v1-shared-service @ aee4e4f), diff 2af5bf3..aee4e4f   ROUND: 8
CHECKS RUN: none (Spec Review on the diff). Read: the diff, every changed line in its context, spec-review-round-7.md, decisions 20 to 22, the DRAFT-11 Task list, `.github/workflows/` (only `ci.yml` and `agents.yml`; neither has an `environment:` key), and the Pull Request Merge, Pit Stop records and Batch Branch Merge rules in delivery.md and release.md.

### Round 7's findings

- **R7-1: fixed.** The P14 fallback has option (a) in Round 7's words, citing decision 21, and its reason is correct: `release.yml` reaches `main` only at the Batch Branch Merge, after the secrets.
- **R7-2: fixed.** The Release Candidate Cut bullet and row read "`main`, the Batch Branch, and every branch merged into either since the last Release Candidate Cut". The new bullet says every merge passes the head SHA its examiner read. Section 5's Batch Branch Merge and Release Reporting rows point to it, and T9 agrees. Passing the tagged commit's SHA at the Batch Branch Merge fits release.md.
- **Optional 1 to 7: fixed. Nits 1, 2, 4: fixed. Nit 3: mostly** (its last part is the first Nit below). Both trust-table paths became rows, T18 and T19, and section 5's "Dispatch" passes `refs/tags/<version>`.

### Findings

None Critical or Required.

**Optional**

1. **spec.md:99.** "The head SHA its examiner read": for a Milestone, the Review and the Manager's approval read a head that comes before Result Recording's commit, so passing that SHA would make every Milestone merge fail; and the Pit Stop records pull request has no examiner. Fix: "the head SHA the merging Manager last read (for a Milestone, at Pull Request Merge, after Result Recording's commit; for a pull request nobody examines, the head the Manager pushed)".
2. **spec.md:96, :310.** "Since the last Release Candidate Cut" has no starting point for this first Release. Fix: add "(for this first Release, every branch merged in this batch, and into `main` as far back as the API returns)".
3. **spec.md:348 (T19).** "Shown by the dispatch command's full ref": P14 is a Delivery criterion, but the only dispatch command is the Release Engineer's. Fix: "by the full ref in T6's owner-identity dispatch and in the Release Engineer's dispatch command (section 5)".

**Nits**

- **spec.md:35.** The intro still says every departure exists "because this batch creates its own deploy target", which D-5 does not; "D-5 holds for every Release" also repeats :45. Fix: "D-1 to D-4 come from that report; D-5 is this pipeline's record of `expected_commit`", and drop one of the two repetitions.
- **spec.md:143 (T15).** Still says "Only `release.yml` may name `production`", while :100 says "may hold an `environment:` key". Fix: "Only `release.yml` may hold an `environment:` key, checked in CI".
- **spec.md:100.** "Task 5" is ambiguous, because DRAFT-12 also has a Task 5. Fix: "Task 5 of DRAFT-11".

For the trust table: nothing new.
