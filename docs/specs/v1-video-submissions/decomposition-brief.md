# Decomposition brief: Release Batch v1-video-submissions

Written by the batch's Manager on 11 December 2026, for the same Solutions Architect session that wrote the spec. Everything in [the Solutions Architect brief](solutions-architect-brief.md) still holds: the experiment, where you work, how you reach the Manager, and the Response Layout.

## Your input

The Approved Spec, [spec.md](spec.md), approved by the Manager on the owner's behalf ([decision 18](manager-decisions.md)). First, write that yes into it:
- Line 3: **Status:** Approved Spec.
- Line 5: **Approval:** yes, given by the Manager on the owner's behalf (experiment) on 11 December 2026, after Round 3 and its Draft Spec Examination ([decision 18](manager-decisions.md)); the owner approved that package in the Manager's session.

## What you run

[Decomposition](../../../jz-software-factory/phases/decomposition.md) as the factory says: the Spec and Code Survey (you may start Scouts), then Milestone Slicing, into `milestone-map.md` in this folder. Every success criterion belongs to exactly one Milestone. Watch the Milestone Task Limit in [Delivery's Tunable values](../../../jz-software-factory/phases/delivery.md#tunable-values).

The Manager's view on order, which is yours to weigh, not a decision:
- The two Release-path bugs (DRAFT-15 and DRAFT-16) are small, independent, and block every Release. They fit well as Milestone 1.
- Pit Stop 4, a Catch-up with a long Repair, follows Milestone 1, so a small first Milestone gets it started early.
- `video-admission`, then `video-tools`, as section 3 says. V22 goes in whichever of `video-admission` and `migration-rights` lands second.
- The one real OpenRouter call (section 6) sits in the Task that builds the real `submitVideo`.

## Milestone Map Approval

When the Draft Milestone Map is pushed, tell the Manager with the commit. The Manager starts each Round's fresh Reviewer, examines the map, and is the approver under the experiment; you correct the map from the findings and write the yes on it as the Manager's, on the owner's behalf. Then run Milestone Recording: one backlog entry per Milestone, in the map's order, with its spec links (`backlog task create`, with the labels the conventions give for a Milestone), pushed to the Batch Branch. Then send the Manager your final report and stop.
