# No Planning Path for work whose spec the owner already approved

- **State:** Closed, fixed by Repair Milestone 6 of the second Pit Stop (TASK-55, PR #91): its Behaviour Check proved the change
- **Written by:** Manager, from the Product Analyst's report, Planning of batch v1-shared-service, 2026-12-06
- **Ratings (Pit Stop after Milestone 1):** Impact Major, Complexity Medium, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 8 of 18; the Manager recommends Schedule

## What happened

Every Work Request of batch v1-shared-service (DRAFT-7, 11 and 12) carries out part of the approved [V1 specification](../V1-SPEC.md). Planning Path Selection in [Planning](../../jz-software-factory/phases/planning.md#planning) offers no path for that case, so the batch took the Feature Request path: the full Intent Interview and Option Shaping, for intent the V1 spec already records. The Product Analyst kept the interview to the 3 questions the V1 spec leaves open, and the Statement of Intent marks which lines come from the spec.

## What it cost

An interview and a round of product options with the owner, mostly restating decisions the owner had already approved.

## What would have prevented it

A Planning Path, or a rule in the Feature Request path, for a Work Request that carries out an Approved Spec: the Intent Interview asks only what that spec leaves open, and Option Shaping covers only those gaps.
