# A Form Check's fixes kept opening new findings until the pass limit

- **State:** Closed, fixed by Repair Milestone 2 of the third Pit Stop (TASK-62, PR #94): its Behaviour Check proved the change
- **Ratings (Pit Stop after Milestone 3):** Impact Major, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 3):** card 4 of 5; the Manager recommends Fix Now
- **Written by:** Team lead, Repair Milestone 6 of the second Pit Stop of batch v1-shared-service (TASK-55), 2026-12-10, in the Form Check of TASK-33

## What happened

Repair Milestone 6 changed `jz-software-factory/phases/planning.md` and a few files around it: one Task, one principle, not a large change. Its Form Check ran all 5 passes of the Repair Form Check Pass Limit, each ending FINDINGS (material findings 2, 3, 3, 2, 1, after a blocking one in pass 1), and the Manager settled the last three (decision 80). From pass 3 on, every material finding sat in text the fix before had added, mostly a rule pass 3 asked for ("the latest Owner-approved Spec that decides a point is the one recorded") and the cases it opened. Every fix brief asked the Implementer to check the fix against the other files the fixed rule touches, as the Form Check now says, and every report named them; the late findings were in cases a cross-file check does not reach: a reader in a later batch, or on another path.

The [report on the nine-round review of a large change](2026-12-06-form-check-of-a-large-change-took-nine-rounds.md), fixed by Repair Milestone 4, describes the same pattern for a large change; this one shows it in a small one.

## What it cost

Five Reviewer passes and four fix Assignments, about 400k tokens of Reviewers alone, for a change whose first form already met the order: its Behaviour Check was green, and the old side red, on the first attempt.

## What would have prevented it

A rule, in the Form Check, that a fix which adds a new rule rather than correcting the text found wrong is a decision for the Team lead to weigh against the order before it is made: a finding that asks for a new mechanism beyond what the order asks may be left open with its reason, as findings beyond an order's scope are, instead of fixed by default.
