---
id: TASK-65.1
title: Build images are kept for at least 30 days
status: In Progress
assignee: []
created_date: '2026-12-11T19:52:07Z'
updated_date: '2026-12-11T19:54:53Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-65
ordinal: 130000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 1 of Milestone 1 (TASK-65), spec section 4.1 (DRAFT-15) and section 6's created_at lookup (U6), which comes before the Contract is fixed. The prune deletes a build-<SHA> version only when it is beyond the newest five and its created_at is more than 30 days before the run's time; the output line gains the count young; the comments in release.yml and the script's header, and docs/DEPLOY.md (The service's image; Verify the Release Candidate's image), say so. Files: scripts/prune-build-images.mjs, .github/workflows/release.yml (comments only), docs/DEPLOY.md; tests in tests/prune-build-images.test.mjs, tests/deploy-runbook.test.mjs and a new root test file for the comment check.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: selectForDeletion's signature, pruneBuildImages' result and the printed line change, and tests and the workflow log read them. 2 yes: the script deletes package versions. 3 yes: a non-finite run time must stop the run with a failure line. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 R1 (spec 5): beyond the newest five, a version more than 30 days old is picked; one exactly 30 days old or younger is not. Proof: tests/prune-build-images.test.mjs, selectForDeletion with a fixed run time on versions 31, exactly 30 and 29 days old; fails on the Batch Branch's commit
- [ ] #2 R2 (spec 5): the newest five are never picked, however old. Proof: same file, seven versions a year old, only the two oldest picked
- [ ] #3 R3 (spec 5): a version-tagged version is never picked nor counted, a bad listing or a non-finite run time deletes nothing, and the output line counts the young versions kept. Proof: same file: today's version-tag and bad-listing tests still pass, a NaN run time ends with no deletion call, the output-line test asserts the young count and no other new text
- [ ] #4 R4 (spec 5): the runbook states the 30-day keep, what to do past it and the check of other open Batch Branches; the comments match the rule. Proof: tests/deploy-runbook.test.mjs (the 30-day sentence; the open-branch check with never by merging main alone); a root test that joins consecutive comment lines of release.yml and scripts/prune-build-images.mjs and finds no beyond the newest five without older than 30 days; fails on the Batch Branch's commit
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 01ef741 on task-65-release-path-holds, 2026-12-11T19:55:00Z.

Section 6's lookup (U6), before the Contract: read by the Manager via Supadata, 2026-12-11, from docs.github.com/en/rest/packages/packages (apiVersion 2022-11-28 page). The page gives no description of a package version's created_at and nothing says it changes on a re-tag or re-push; its example responses show "created_at": "2020-08-31T15:22:11Z", "updated_at": "2020-08-31T15:22:12Z" (ISO 8601 UTC, whole seconds); it says nothing about the listing's order. U6 stands (the Manager's decision 20). Two more facts from the page, recorded and changing nothing in this Task (the Manager confirmed, decisions 20 to 22): the users form of the listing documents no query parameters while the authenticated-user and org forms document page, per_page and state; and a public package's version with more than 5,000 downloads cannot be deleted. The script keeps the users and orgs forms, which GITHUB_TOKEN can call, reads every page and sorts by created_at itself; a delete that does not answer 204 still stops the run, as TASK-23.5's contract says.
<!-- SECTION:NOTES:END -->
