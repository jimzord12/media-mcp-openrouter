# An Urgent Bug Batch must wait for a Pit Stop, even a Catch-up

- **State:** Open
- **Written by:** Manager, Release of batch v1-deploy-fix (v1.0.1), 2026-12-11

## What happened

Release Candidate Cut needs the Pit Stop after each Milestone to have ended. `v1-deploy-fix` was an Urgent Bug Batch of one Milestone, and its Pit Stop would have been Pit Stop 4, a Catch-up: every open Friction Report (about 18) a Triage Card for the owner, then a Repair of several hours. Planning exempts an Urgent Bug Batch only from the Batch Size Check. The Release Engineer rightly held the Cut. The owner set the rule aside for this batch, and Pit Stop 4 moved to after the next batch's first Milestone.

## What it cost

A stop in the Release, an owner decision outside the factory's rules, and a Pit Stop now owed by another batch.

## What would have prevented it

A rule for an Urgent Bug Batch's Pit Stop: for example, that it runs after the Release instead of before it, or with the next batch's first Pit Stop, so that the urgent fix is not held by the Machinery's own queue.
