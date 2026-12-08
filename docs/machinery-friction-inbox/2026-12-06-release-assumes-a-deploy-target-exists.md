# Release assumes a live deploy target exists

- **State:** Closed, declined by the owner (Pit Stop after Milestone 1): a first deploy that builds its own target is rare, and this batch handles it through the spec's departures D-1 to D-4. It opens again when the friction is seen again
- **Written by:** Manager, from the Product Analyst's report, Planning of batch v1-shared-service, 2026-12-06
- **Seen again:** 2026-12-07, Manager, Spec Approval of batch v1-shared-service. The Draft Spec had to record three departures from Release for this batch's first Release (spec section 1, D-1 to D-3): the owner is part of the smoke Proof Walk (creates the users, enters the smoke user's token, runs the phone check, reads the spend); the smoke Proof Walk is four runs of the release workflow, not one script run; and the rollback has no last live version to go back to, so it pauses the service. A fourth, D-4, was added after Round 4: in the Pre-launch Checklist the owner does more than set a value (creates the Northflank service and job, the GitHub Environment, the rulesets and the package's visibility, and runs the connection check). Two Spec Review Rounds went mostly to making a first Release fit Steps written for a later one.
- **Ratings (Pit Stop after Milestone 1):** Impact Major, Complexity Medium, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 9 of 18; the Manager recommends Decline

## What happened

[Release](../../jz-software-factory/phases/release.md#deploy-and-verify) deploys every batch to the live service. In this project the shared service has never been deployed: its pipeline and its first deploy are Work Requests themselves (DRAFT-11 and DRAFT-12). The Batch Size Check had to weigh that fact, which the factory does not mention, when choosing which Work Requests stay in the batch.

## What it cost

An extra fact to bring to the owner at the Batch Size Check, and an open question about how Release runs for a batch that creates its own deploy target.

## What would have prevented it

A rule in Release, or in Planning Intake, for a batch that builds the deploy target or the pipeline itself: for example, its Release deploys through what the batch built, or the batch carries a first-deploy flag.
