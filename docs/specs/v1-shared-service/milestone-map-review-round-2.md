# Milestone Map Review, Round 2: Release Batch v1-shared-service

The report of Round 2's fresh Reviewer on [the Draft Milestone Map](milestone-map.md), as read at commit a88875b on 7 December 2026, with the Manager's notes. The findings end the Round.

## The Manager's notes

The two core checks pass again. The four Required findings are in lines the last correction wrote, and each comes with its wording: take all four as worded, and the three Optional findings. Round 3 reads the diff and makes the two core checks once more.

On R2-2, the Manager agrees with the Reviewer and decides it now (decision 26 in [the decision log](manager-decisions.md)): a Size Score is not changed in Delivery, and no Spec Correction is run for a Task count. If a Team lead's cut of Milestone 2 gives nine Tasks, the Milestone is delivered as the two parts the map names in advance.

## The Reviewer's report

VERDICT: CHANGES NEEDED
REVIEWED: docs/specs/v1-shared-service/milestone-map.md (batch/v1-shared-service @ a88875b)   ROUND: 2
CHECKS RUN: none (Milestone Map Review). Read the map and its diff from 4bc1d7d, spec.md, decomposition.md, the relevant parts of delivery.md and planning.md, roles/manager.md, roles/team-lead.md and the decision rights.

### Round 1's findings

R1, R2, R5 fixed. R3 not fully fixed (R2-4). R4 partly fixed: the table is added, but its new rule contradicts the spec (R2-1). Optional 1, 3, 4 and the Nit fixed. Optional 2 partly: the new contingency text for Milestone 2 is wrong (R2-2), and the split of Milestone 3 assigns no criteria (R2-3).

### Each success criterion and its one Milestone

| Milestone | Criteria |
|---|---|
| 1 Release workflow | P1, P2, P5, P6, P7, P10, P14 (P6 and P10 checked again in Milestone 2's Review) |
| 2 Deploy script | P3, P4, P8, P9, P11, P12, P13 |
| 3 Live service | L1 to L10 |

As mapped, every criterion is in exactly one Milestone. The exception is Milestone 3's named split into 3a and 3b (R2-3), where L1 to L10 have no Milestone. Section 5 and `docs/RELEASES.md` are correctly Release's.

**Cycles:** none. Milestone 1 depends on nothing, 2 on 1, 3 on 1 and 2. Nothing a Milestone must prove in Delivery needs a later Milestone's output: Milestone 2's smoke step calls a script that does not exist until Milestone 3 merges, but nothing runs that step before Release.

### Required findings

**R2-1. milestone-map.md:47. "A Milestone's Reviewer marks a criterion proven when its Delivery part is shown" makes the Release-only criteria count as proven in Delivery.**
- spec.md:329 says "R: proven in Release, by the run or step named", and P9, L6, L7, L8 and L10 are marked R only. Under line 47, L8, whose Delivery part is "None", is proven by nothing at Milestone 3's Review, and its backlog criterion is ticked before any live evidence exists. delivery.md:569 says a criterion with no proof "is listed as not proven, with the reason".
- Fix: "The Reviewer marks the Delivery part proven. A criterion the spec marks R (P9, L6, L7, L8, L10) is listed in the Milestone's evidence as not proven in Delivery, to be proven in Release by the step named, and its backlog criterion stays open until then. For a D,R criterion, only its Delivery part is marked."

**R2-2. milestone-map.md:65. The path for a Milestone 2 cut into 9 Tasks contradicts the factory.**
- A third Milestone for DRAFT-11 is more work than the Size Score 4 anchor, so a re-score would give 5, the Split Size Score, whatever the sum. A Spec Correction cannot carry this: it "only corrects", and once Planning has ended "nothing joins or leaves a Release Batch without a new spec". The factory's path is that the Team lead tells the Manager before Build and the Manager decides.
- Fix: delete the Spec Correction and re-score sentence. Name the split in advance, as for Milestone 3: 2a and 2b, with their criteria and dependencies. The owner's approval of the map then covers it. Size Scores are not changed in Delivery; the mismatch is a data point for the scale.

**R2-3. milestone-map.md:66, :68. The pre-named split of Milestone 3 into 3a and 3b assigns L1 to L10 to neither part and gives no dependencies.**
- If the split happens, every L criterion belongs to a Milestone that no longer exists. L10's Delivery part straddles the two, and 3b needs 3a (the smoke script asserts `upload_storage` and `/readyz`).
- Fix: add "3a: L1, L2, L3, L4, L9; depends on Milestones 1 and 2. 3b: L5, L6, L7, L8, L10; depends on 3a."

**R2-4. milestone-map.md:39, :43. Round 1's R3 is only partly fixed.**
- Milestone 3's Review compares the invocation's variables and arguments, but not the exit status or the output lines that the contract also names. Those decide whether a failed smoke check fails the deploy run (spec.md:113, :181-182).
- Fix: in line 39, after "the variables and arguments `release.yml`'s smoke step passes", add "and asserts the exit status and the output lines the smoke step and the deploy summary read". Make the Review sentence "Milestone 3's Review compares them with `release.yml` and the deploy script".

### Optional findings

1. **milestone-map.md:72.** "Tasks 1 to 5" and "when Task 5 is committed" assume the spec's numbering; the Team lead cuts its Tasks in its own order. Fix: "every Task but P14's goes on meanwhile; if the visit has not happened when every other Task is committed, the Milestone waits".
2. **milestone-map.md:41-43.** A third hand-over has no contract line: the runbook copies names from Milestones 1 and 2 (the Environment's secret names, `RELEASE_ACTORS`, the dispatch inputs, `rollback`'s exact verification command). Fix: a bullet saying Milestones 1 and 2 own these names in `release.yml`, `docs/DEPLOY.md` uses them verbatim, and Milestone 3's Review compares them.
3. **milestone-map.md:70-76.** The spec's rule that every merge in this batch passes the examined head SHA is the Manager's work from Milestone 1's merge on, and the map never mentions it. Fix: one line saying the Manager merges every Milestone that way.
