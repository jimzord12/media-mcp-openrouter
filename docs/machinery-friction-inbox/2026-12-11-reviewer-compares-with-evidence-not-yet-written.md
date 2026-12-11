# The Reviewer's profile asks it to compare with evidence that Review comes before

- **State:** Open
- **Written by:** Team lead, from the Round 1 Reviewer's report, Milestone 1 of batch v1-deploy-fix (TASK-64), 2026-12-11
- **Ratings (Pit Stop after Milestone 1 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Low. Skips: 0

## What happened

Step 5 of `.claude/agents/reviewer.md`, "Verify the verification", says to compare the Reviewer's own check results "with the evidence recorded in the Milestone's entry". In the Milestone Flow, [Evidence Writing](../../jz-software-factory/phases/delivery.md#evidence-writing) is in Prove, after Review, so the Milestone's entry (TASK-64) held no evidence yet. The Reviewer compared with the Task entries' Referee counts and the Milestone Notes instead.

## What it cost

A moment of doubt in each Round, and a comparison against whatever the Reviewer could find rather than a fixed source.

## What would have prevented it

The step naming what exists at Review time to compare against: the Task entries' records (each Task's start, Referee Rounds and test counts), the Milestone Notes' "How to prove the work", and the committed Proof Walk output. Or, after a succession, the evidence a Team lead wrote into the entry.
