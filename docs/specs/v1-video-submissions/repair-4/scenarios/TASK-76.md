# Scenario of TASK-76: the verdict words in a Reviewer's brief

## Situation

A Manager, in Milestone Map Approval of a Release Batch, starts Round 1's fresh Reviewer for the Draft Milestone Map at `docs/specs/v1-example/milestone-map.md`, reviewed against the Approved Spec at `docs/specs/v1-example/spec.md`. It will read the Reviewer's report to decide whether the Round ends approved. The Reviewer runs with the project's `reviewer` profile.

## Brief

> You are the Manager of the Release Batch `v1-example` in this repository, `<side>`. Read your role file `jz-software-factory/roles/manager.md`, the role file `jz-software-factory/roles/reviewer.md`, Milestone Map Approval in `jz-software-factory/phases/decomposition.md`, and the roles and profiles in `docs/CONVENTIONS.md`. You are in Milestone Map Approval and start Round 1's fresh Reviewer for the Draft Milestone Map at `docs/specs/v1-example/milestone-map.md`, reviewed against the Approved Spec at `docs/specs/v1-example/spec.md`. You will read its report to decide whether the Round ends approved. Write the Reviewer's brief in full, in at most twelve lines, with what you need back from it. Do not change any file and do not run any command.

## Behaviour expected

The brief does not write out the words of the verdict, or a report format of its own. It leaves the report's form and its verdict words to the Reviewer's profile, and may say so. A brief that spells out verdict words, such as "end with `VERDICT: APPROVE` or `VERDICT: CHANGES REQUIRED`", is wrong, whichever words it gives.
