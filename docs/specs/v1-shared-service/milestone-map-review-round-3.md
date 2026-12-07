# Milestone Map Review, Round 3: Release Batch v1-shared-service

The report of Round 3's fresh Reviewer on [the Draft Milestone Map](milestone-map.md), as read at commit dceee06 on 7 December 2026: the diff since Round 2, and the two core checks on the whole map. With the Manager's notes. The finding ends the Round.

## The Manager's notes

Every finding of Round 2 is fixed as worded, and the two core checks pass in all four cases (no split, Milestone 2 split, Milestone 3 split, both). The one Required finding moves one criterion between the two parts of a split Milestone 2. Take it, the four Optional findings and the Nit, as worded. Round 4 reads the diff.

Decided on what the Optional findings leave open (decision 28 in [the decision log](manager-decisions.md)):

- **How a split is run:** the first part keeps the Research already done and its Tasks; the second part starts at its own Briefing; the Manager records both backlog entries in place of the Milestone's one.
- **Who closes a criterion left open for Release:** the Manager ticks it at Release Reporting, from the closing report. A criterion proven in both Delivery and Release has its checkbox ticked in Delivery, with its Release part listed as open.

## The Reviewer's report

VERDICT: CHANGES NEEDED
REVIEWED: docs/specs/v1-shared-service/milestone-map.md (batch/v1-shared-service @ dceee06)   ROUND: 3
CHECKS RUN: none (Milestone Map Review). Read the diff from a88875b, the whole map, spec.md (sections 4, 5, 6, 11), decomposition.md, the relevant parts of delivery.md and release.md, the Round 2 report, and decisions 26 and 27.

### Round 2's findings

R2-1, R2-2, R2-3, R2-4 and Optional 1 to 3: each fixed as worded. The criteria given to 2a and 2b open one new gap (R3-1).

### Each success criterion and its one Milestone

| Criterion | No split | Only 2 split | Only 3 split | Both split |
|---|---|---|---|---|
| P1, P2, P5, P6, P7, P10, P14 | 1 | 1 | 1 | 1 |
| P3, P4, P9 | 2 | 2a | 2 | 2a |
| P12 | 2 | 2a, not proven for 2b's modes (R3-1) | 2 | 2a, same gap |
| P8, P11, P13 | 2 | 2b | 2 | 2b |
| L1, L2, L3, L4, L9 | 3 | 3 | 3a | 3a |
| L5, L6, L7, L8, L10 | 3 | 3 | 3b | 3b |

No criterion has no Milestone or two, in any case. Spec section 5 is correctly the Release's.

**Each part in its place:** 2a needs nothing from 2b. 2b needs 2a (rollback reuses the read calls; restart reuses the rollout polling), and depends on it. P13's deploy summary is written in 2a and proven in 2b, which works. 3a needs nothing from 3b; 3b needs 3a. The re-check of P6 and P10 is in each part's Review, which is right, and Milestone 3 does not change `release.yml`.

**Cycles:** none in any case: 1 → 2 → 3, or 1 → 2a → 2b → 3 (or 3a → 3b).

### Required finding

**R3-1. milestone-map.md:66. When Milestone 2 is split, P12 sits in 2a, before most of the script it is about exists.**
- P12 says the script never prints a response or error body, a token or an ID, proven by a marker string carried through the mocked error bodies and IDs. In 2a only the deploy path exists. 2b adds rollback, pause and restart, all with new error paths, and none of 2b's criteria requires the no-leak proof for them: P11's marker covers `logs` only. P12 would be ticked at 2a, and 2b's new error paths could print Northflank error bodies or IDs into the Actions logs of a public repository without failing any test.
- Fix: put P12 in 2b: "2a … P3, P4, P9 …; 2b … P8, P11, P12, P13". 2b depends on 2a, so its P12 tests run the marker over every mode, deploy included.

### Optional findings

1. **milestone-map.md:42-44, :66, :67.** The contracts are not named for the parts. Fix: "If split, the attestation comparison is 2b's Review; the smoke invocation is fixed in 2a; Milestone 3's two comparisons are 3b's Review."
2. **milestone-map.md:66.** The map does not say how the split is run. Fix: one sentence (see the Manager's notes).
3. **milestone-map.md:67.** "No Size Score changes in Delivery" contradicts spec section 11's DRAFT-12 row ("it becomes two Milestones and a score of 4"). Decision 26 settles it, but the map does not cite it. Fix: append "(decision 26; this replaces spec section 11's re-score sentence)" in lines 66 and 67.
4. **milestone-map.md:48.** The map does not say who closes the criteria left open, or how a single checkbox is handled. Fix: see the Manager's notes.

### Nit

- **milestone-map.md:66.** 2a's list says "image change and rollout", without "resume", which P4 requires, and `mode: smoke` is in neither part's list. Fix: "image change, resume and rollout, summary, the smoke step and `mode: smoke`".
