# A Batch Branch was merged into main while Planning ran

- **State:** Watching: Repair Milestone 2 of the second Pit Stop (TASK-51, PR #87) added the guard and its workflow, and Repair Milestone 4 (TASK-53, PR #89) its lines in the conventions. The owner's ruleset that makes the check binding is Proven by Observation: it is created once a pull request into `main` after the Release shows the check on its head commit (Manager decision 65), and that pull request settles it
- **Written by:** Manager, Planning of batch v1-shared-service, 2026-12-07
- **Ratings (Pit Stop after Milestone 1):** Impact Critical, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 2 of 18; the Manager recommends Schedule

## What happened

GitHub offered a pull request from `batch/v1-shared-service` into `main` (PR #63), and the owner merged it by mistake, with the pull requests that were meant to be merged. It put the batch's Planning files on `main`, which holds released work only. On the owner's decision it was reverted (PR #66), and the Manager merged `main` into the Batch Branch keeping the branch's files. In the same hour a change to the skills (PR #62) was merged without the agent docs review, also by hand on GitHub.

## What it cost

A revert, a merge to reconcile the two branches, and the owner's attention.

## What would have prevented it

A branch protection rule or a required check on `main` that refuses a pull request whose head is a `batch/` branch unless it carries the Release's mark. And agents merging the pull requests the owner has pre-approved, so that the owner seldom merges by hand: the permission rule of PR #61 now allows that in a cloud session.
