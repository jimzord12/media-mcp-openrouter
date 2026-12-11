# The Manager merged a Milestone's pull request before the Team lead's Close records

- **State:** Open
- **Written by:** Manager, Release of batch v1-deploy-fix (v1.0.1), 2026-12-11

## What happened

After Examine of TASK-64, the Manager merged pull request #102 into the Batch Branch at once. Close puts two Team-lead Steps before Pull Request Merge: Evaluation Case Recording and Result Recording. The Release Engineer found TASK-64 not marked Done at Release Candidate Cut. The records came after, in pull request #103.

## What it cost

One extra pull request, a few minutes of the Release, and Evaluation Cases written after the merge they measure up to.

## What would have prevented it

Examine ending with the instruction "send the approval; the Team lead commits the Close records; merge after", stated where the Manager acts on the approval. Or a check in Pull Request Merge's own wording that the last commit marks the Milestone done, which the Manager reads before it merges.
