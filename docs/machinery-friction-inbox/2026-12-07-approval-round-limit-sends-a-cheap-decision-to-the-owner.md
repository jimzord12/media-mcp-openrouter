# The Approval Round Limit sends a cheap decision to the owner

- **State:** Closed, fixed by Repair Milestone 3 of the first Pit Stop (TASK-44, PR #81): its Behaviour Check proved the change
- **Written by:** Manager, Spec Approval of batch v1-shared-service, 2026-12-07
- **Seen again:** 2026-12-07, Manager, after Round 4. The owner told the Solutions Architect to raise the limit to 10 and to work unattended. The Approval Round Limit is a Tunable Value of the Factory Core, not a row of the Project Choices, so the Manager applied it under the working rule (decisions 13 and 16 of the batch's decision log) and changed no file. Round 4 also showed why the Rounds did not end: with no stated line for how far a pipeline must defend against its own repository, each fresh Reviewer found a deeper path. The Manager stated the line (decision 14).
- **Ratings (Pit Stop after Milestone 1):** Impact Major, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 5 of 18; the Manager recommends Fix Now

## What happened

Spec Approval's third Round ended on 4 Required findings, after 16 and 14. [Planning](../../jz-software-factory/phases/planning.md#spec-approval) says that at the Approval Round Limit "the Manager takes what is still open to the owner, and the owner says how the Stage goes on, including how many more Rounds it gets". The same day the owner had set a working rule ([the owner preferences](../OWNER-PREFERENCES.md#what-reaches-the-owner)): the Manager takes every decision that is not out of its control, or very big and very hard to reverse. One more Round is neither. The Manager gave the Stage a fourth Round and logged it (decision 8 in `docs/specs/v1-shared-service/manager-decisions.md`), which the factory's wording does not allow.

## What it cost

Nothing yet. It is a place where the factory and the owner's rule give different answers, and the Manager had to choose one.

## What would have prevented it

The limit naming who decides by what is still open: the Manager grants further Rounds while the findings fall and none reopens an owner's decision, and goes to the owner when a Round does not converge or a finding needs the owner's answer. DRAFT-13 in the backlog holds the wider question of which owner gates stay.
