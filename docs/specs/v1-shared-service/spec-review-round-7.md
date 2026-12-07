# Spec Review, Round 7: Release Batch v1-shared-service

The report of Round 7's fresh Reviewer, a verification Round on what changed in [the Draft Spec](spec.md) between 4e746b1 and 2af5bf3, read on 7 December 2026, with the Manager's notes. The findings end the Round.

## The Manager's notes

Required findings by Round: 16, 14, 4, 3, 5, 1, 2. Both are small, in lines the last correction wrote, and the Reviewer gives the wording. Take both, and every Optional finding and Nit.

- **R7-1:** option (a) (decision 21 in [the decision log](manager-decisions.md)). If GitHub still refuses the dispatch because `release.yml` is not on `main`, T5 and T6 are shown in Delivery by the workflow file and by P1's and P10's `node --test`, and the Manager records that the bar rests on them for those two rows. Option (b) would move the owner's secrets to after the Batch Branch Merge and change four parts of the spec for a case that the probe push run is meant to prevent.
- **R7-2:** take the fix as worded: the wider activity read at Release Candidate Cut, and the rule that every merge into a Batch Branch or `main` in this batch passes the head SHA its examiner read. The Manager merges that way from now on.
- **"For the trust table":** two more rows.

**Round 8 is the Manager's Draft Spec Examination of the correction with one fresh Reviewer on the diff alone** (decision 22): it checks that R7-1 and R7-2 are fixed as worded and that the diff changed nothing else that matters.

## The Reviewer's report

VERDICT: CHANGES NEEDED
REVIEWED: docs/specs/v1-shared-service/spec.md (batch/v1-shared-service @ 2af5bf3), verification Round against 4e746b1   ROUND: 7
CHECKS RUN: none (Spec Review, files only). Read the diff and the whole spec at 2af5bf3, spec-review-round-6.md, manager-decisions.md (decisions 17 to 20), milestone-map.md (only for the P14 fallback), decision-rights.md, `.github/workflows/ci.yml`, and the merge rules in delivery.md and release.md.

### Round 6's findings

| Finding | Status |
|---|---|
| R6-1 | Mostly fixed: (a), (b), (c) are right. The fallback taken from fix (5) does not work: R7-1 |
| O1 | Fixed: "two rulesets" everywhere |
| O2 | Fixed. Two rows still have no named expected refusal (Optional 5) |
| O3 | Fixed in principle; the list leaves out writes that P14's own rows make (Optional 2) |
| O4, O5, O6, O8, O9 | Fixed |
| O7 | Fixed by pruning; the pruning has no test (Optional 4) |
| Nits | Fixed |
| The nine trust-table paths | Each became a row, T9 to T17, and P14 tries or closes each. T9's protection is not carried into the Steps that do the work: R7-2 |

**Self-consistency:** the rulesets are two everywhere; D-1 to D-5 are consistent apart from the Nits; the nine tools match smoke check 5; the six modes agree; the criteria are marked Delivery or Release consistently between sections 5 and 6; the Size Re-check holds (DRAFT-11: 12 Tasks, score 4; DRAFT-12: 8 Tasks, score 3; sum 7); the order of the owner's steps holds.

**Success criteria:** P1 to P13 and L1 to L10 are testable. P14 is testable for every row except: T5 and T6 have no working plan if GitHub refuses the dispatch (R7-1); T9's test shows GitHub's behaviour, but no Step applies the protection (R7-2); T6's single-job re-run is no longer covered by any text (Optional 1).

### Required findings

**R7-1. A Round 6 fix that is wrong. spec.md:345 (P14, the fallback sentence for T5 and T6).**
- The line says: "If GitHub refuses to dispatch at all because `release.yml` is not yet on `main`, T5 and T6 run in the next Milestone, after Milestone 1's merge, still before any secret." Milestone 1's pull request merges into the Batch Branch, never into `main`. `main` receives `release.yml` only at the Batch Branch Merge, which comes after Pre-launch, where the owner has already entered the secrets. So for the whole of Delivery the condition stays true, and "the next Milestone" changes nothing. If the dispatch is refused, the two live proofs have no plan, and Milestone 2's Team lead would stall. milestone-map.md repeats the fallback.
- Fix: decide the case now. (a) "If it is still refused, T5 and T6 are shown in Delivery only by the workflow file and P1's and P10's `node --test`, and the Manager records that the bar rests on them for those rows." Or (b) move the owner's secret entry to between the Batch Branch Merge and the Deploy dispatch and run T5 and T6 live in that gap, which changes D-4, line 294, section 5 and Pre-launch item 3. Correct milestone-map.md to match.

**R7-2. A contradiction, and a protection no Step carries out. spec.md:136 (T9) against :96 and :307.**
- T9 says the activity read at Release Candidate Cut "covers pushes by other actors to every branch merged into the Batch Branch or `main`", and that "every merge passes the examined head SHA". But section 4.1's Release Candidate Cut bullet (line 96) and section 5's row (line 307) still limit the read to "`main` and the Batch Branch", and the Release Engineer builds its checklist from section 5. The rule to merge with the examined SHA appears only in the trust table: no row of section 5 and no Delivery note tells the Manager to pass `sha`, and the factory's Pull Request Merge does not require it. P14's T9 test only proves that GitHub refuses a merge with a stale SHA; it can pass while no merge in the batch passes `sha`.
- Fix: at lines 96 and 307, read "`main`, the Batch Branch, and every branch merged into either since the last Release Candidate Cut". Add one bullet to section 4.1: "Every merge into a Batch Branch or `main` in this batch, a Milestone's, a records pull request or the Batch Branch Merge, passes the head SHA its examiner read (`gh pr merge --match-head-commit`, or the merge API's `sha`)". Point section 5's Batch Branch Merge and Release Reporting rows to it.

### Optional findings

1. **spec.md:345 (T6) against :133.** On `v0.0.0-probe`, `validate` always refuses, so a single-job re-run of a job past it is skipped and never reaches its first steps. Fix: add "A single-job re-run of a job past `validate` cannot be reached before Release; it is shown by P10's workflow file and `node --test`."
2. **spec.md:345 ("Writes outside the checkout ... exactly these").** Rows of the same criterion make writes the list does not name: T9 needs a probe branch, a probe pull request and a merge attempt, with no base named; T10 needs a non-version tag and a branch named `v9.9.9`; T11 re-tags the probe Batch Branch's build as a version in the real `media-mcp` package; T12, if the ruleset wrongly lets it through, creates a published GitHub Release. Pull requests can only be closed, not removed. Fix: add these to the list; make `batch/probe-p14` the base of T9's pull request; re-tag T11's build with a probe version and remove that tag; delete a Release that T12 creates; say "closed" for pull requests.
3. **spec.md:345 (T14) against :42, :288, :305.** T14 has the owner read the installed apps, but D-4 and the two Delivery rows describe the owner's one visit as the rulesets and the Environment only. Fix: add "and reads the installed GitHub Apps (T14)" to all three.
4. **spec.md:99 (the CI check for T15).** No file, Task or test shows that the check can fail, and "names it", read literally, misses `environment: ${{ inputs.env }}`. Fix: the check fails on any `environment:` key in a workflow file other than `release.yml`, shown failing on a fixture, as part of Task 5.
5. **spec.md:73 (the pruning).** "It never deletes a version-tagged image" is what keeps a rollback target, and no test covers it. Fix: in P2 or P6, "the pruning keeps every version-tagged image, shown on a fixture listing (or on the action's settings)", and say it runs in the build job.
6. **spec.md:77, :322 (`docs/RELEASES.md`).** A rolled-back or paused Release also gets a row. Fix: an outcome column: live, rolled back or paused.
7. **spec.md:345 ("shown").** T9 and T13 have no named expected refusal ("head branch was modified"; a 403 "Resource not accessible by integration"), and "found unchanged" cannot hold literally. Fix: name the two refusals, and say "unchanged apart from the probe and positive-control refs".

### Nits

- spec.md:345, T6 "refuses on the pattern check": line 84 fixes only "the actor checks run first". Say "a non-actor check (the pattern check)", or fix the order.
- spec.md:333 (P2): name the probe Batch Branch's run as Milestone 1's evidence.
- spec.md:43, :77 say the `docs/RELEASES.md` row is added "after Release Reporting", :320 within it. Line 45 says later Releases follow Release as written, although D-5 holds for every Release. Line 35 traces every departure to the deploy-target Friction Report, which D-5 is not.
- spec.md:309 (Pre-launch item 3) leaves out the Release Engineer's T17 verification, which line 290 puts there.
- For information: the probe runs leave `production` deployment records and public run logs. Neither is secret; deleting the deployment records could join the removal step.

### For the trust table

1. Another dispatchable workflow at an approved tag that sets `environment: ${{ inputs.<x> }}`, dispatched by a token with `production`. T15's CI check must refuse any `environment:` key outside `release.yml`.
2. A token creates an unprotected branch named exactly like the version, for example `v1.0.0`; a dispatch with the short ref may then resolve to the branch. The Environment refuses it, so it costs availability only. Close: every dispatch passes `ref: refs/tags/<version>`.
