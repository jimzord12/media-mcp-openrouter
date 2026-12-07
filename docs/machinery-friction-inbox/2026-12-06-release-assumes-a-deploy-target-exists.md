# Release assumes a live deploy target exists

- **State:** Open
- **Written by:** Manager, from the Product Analyst's report, Planning of batch v1-shared-service, 2026-12-06

## What happened

[Release](../../jz-software-factory/phases/release.md#deploy-and-verify) deploys every batch to the live service. In this project the shared service has never been deployed: its pipeline and its first deploy are Work Requests themselves (DRAFT-11 and DRAFT-12). The Batch Size Check had to weigh that fact, which the factory does not mention, when choosing which Work Requests stay in the batch.

## What it cost

An extra fact to bring to the owner at the Batch Size Check, and an open question about how Release runs for a batch that creates its own deploy target.

## What would have prevented it

A rule in Release, or in Planning Intake, for a batch that builds the deploy target or the pipeline itself: for example, its Release deploys through what the batch built, or the batch carries a first-deploy flag.
