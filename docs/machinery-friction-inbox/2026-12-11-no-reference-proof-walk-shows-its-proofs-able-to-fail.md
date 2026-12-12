# No reference Proof Walk shows how its proofs are shown able to fail

- **State:** Closed, fixed (Proven by Observation): no Friction Report from Milestone 2 of v1-video-submissions (TASK-66) shows the friction came back; settled in Inbox Reading of the Pit Stop after that Milestone, 12 December 2026. Before that: Watching: Machinery Improvement Order TASK-77 is done, in Repair Milestone 3 of Pit Stop 4 (TASK-86, pull request #115), Proven by Observation; the next Pit Stop's Inbox Reading settles it. Before that: Ordered: the Manager decided Fix Now on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026); Machinery Improvement Order TASK-77
- **Written by:** Team lead, from the Edge-case Tester's report, Milestone 1 of batch v1-deploy-fix (TASK-64), 2026-12-11
- **Ratings (Pit Stop after Milestone 1 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 10 of 16; the Manager recommends Fix Now

## What happened

The brief pointed the Edge-case Tester at `docs/specs/v1-shared-service/proof-walk-milestone-2/walk.mjs` as the approach to reuse. That walk runs the real command against local stand-ins, but it does not show its proofs able to fail, which [Proof Walk Run](../../jz-software-factory/phases/delivery.md#proof-walk-run) requires. The agent designed the broken-copy part itself: it copies the script into a temporary folder, applies named text breaks, and counts a section green only when every check holds on the real script and goes red on a broken copy (`docs/specs/v1-deploy-fix/proof-walk-milestone-1/walk.mjs`).

## What it cost

Extra design time in Harden; the agent spent about 25 minutes on Harden in all.

## What would have prevented it

A reference walk, or a test support module, that already shows a proof able to fail. The new walk of TASK-64 could serve as that reference once merged.
