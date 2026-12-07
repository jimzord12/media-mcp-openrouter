# Milestone Map Review, Round 4: Release Batch v1-shared-service

The report of Round 4's fresh Reviewer on the diff of [the Draft Milestone Map](milestone-map.md) between dceee06 and 04045fa, read on 7 December 2026, with the Manager's Milestone Map Examination.

## The Manager's Milestone Map Examination

Written by the Manager on 7 December 2026. **The Manager examined the Draft Milestone Map and has nothing to send back.**

- Round 4's verdict is APPROVE, with no Critical and no Required finding. The Manager read the same diff itself: R3-1 is fixed as worded.
- Across four Rounds (Required findings: 5, 4, 1, 0) the Manager read each report against the map and decided what each left open (decisions 26 and 28 of [the decision log](manager-decisions.md)).
- The map holds three Milestones, run one at a time: the release workflow, the deploy script, the live service. Every success criterion of the Approved Spec is in exactly one of them, in each of the four cases the map names (no split; Milestone 2 in two parts; Milestone 3 in two parts; both), and the order has no cycle.
- The Optional finding and the Nit of this Round are wording. The Solutions Architect applies them as the Reviewer worded them, and the Manager reads that diff. They start no new Round.

## The Reviewer's report

VERDICT: APPROVE
REVIEWED: docs/specs/v1-shared-service/milestone-map.md (batch/v1-shared-service @ 04045fa; diff dceee06..04045fa)   ROUND: 4
CHECKS RUN: none (Milestone Map Review). Read the Round 3 report and decision 28, the diff, the whole map, spec section 6, decisions 26 to 28, delivery.md (Milestone Briefing, Task Cutting, Result Recording) and release.md (the main-branch rule, Release Reporting).

### Round 3's findings

R3-1, Optional 1 to 4 and the Nit: each fixed as worded.

### The two core checks

| Criterion | No split | 2 split | 3 split | Both |
|---|---|---|---|---|
| P1, P2, P5, P6, P7, P10, P14 | 1 | 1 | 1 | 1 |
| P3, P4, P9 | 2 | 2a | 2 | 2a |
| P8, P11, P12, P13 | 2 | 2b | 2 | 2b |
| L1, L2, L3, L4, L9 | 3 | 3 | 3a | 3a |
| L5, L6, L7, L8, L10 | 3 | 3 | 3b | 3b |

14 P criteria and 10 L criteria; none is in no Milestone or in two. No cycle: 1 → 2 → 3, or 1 → 2a → 2b → 3 (or 3a → 3b). The contracts named for the parts follow the order.

### Findings

None Critical or Required.

- **Optional. milestone-map.md:48.** "The Manager ticks it at Release Reporting, from the closing report" does not say how the tick reaches the backlog. By then the Batch Branch is merged and deleted, the backlog entries are on `main`, and nothing reaches `main` except through a records-only pull request. The line also does not say what happens after a rollback. Fix: append "in a records-only pull request into the main branch, the one that carries the Release's Friction Report when there is one; after a rollback, a criterion the closing report does not show proven stays open."
- **Nit. milestone-map.md:67.** "The backlog entries are handled as for Milestone 2" covers only the last part of decision 28's rule. Fix: "the split is run, and the backlog entries handled, as for Milestone 2."

None of the five changed lines contradicts another line of the map, spec section 6, decision 26 or 28, or the factory's Step names.
