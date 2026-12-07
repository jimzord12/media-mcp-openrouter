---
id: TASK-23.7
title: >-
  The token-path experiment shows each tried row of the trust table refused and
  leaves nothing behind
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:17Z'
updated_date: '2026-12-07T22:47:13Z'
labels: []
dependencies: []
parent_task_id: TASK-23
ordinal: 32000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 7 of Milestone 1 (TASK-23). Spec 6, P14, and the trust table of 4.1; the live evidence for P2. Waits for the owner's one Delivery visit (the rulesets, the production Environment without secrets, RELEASE_ACTORS, the installed apps). Files: the scratch workflow and the experiment's record under docs/specs/v1-shared-service/p14/. Writes outside the checkout: exactly those the spec's P14 lists, approved by the Manager in the brief (decision 20).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Before the experiment: no ref exists under refs/tags/v, and the two rulesets, the Environment's rule and RELEASE_ACTORS, read through the API, are as the spec says, with no secret in the Environment. Proof: the reads, in the experiment's record
- [ ] #2 The probe Batch Branch's push run shows the checks passing before the build of build-<SHA> and the attestation verified by Task 4's command; or the record says why the attestation cannot work and the fallback is taken. Proof: the run, in the record
- [ ] #3 Each row the spec says is tried (T1 to T7, T9 to T15, T18, T19) is tried as the spec's P14 says, and its expected refusal is captured with no identifier; each write path has its positive control, which succeeds. Proof: the record, one entry per row
- [ ] #4 The state read through the API after the experiment is unchanged apart from the probe and positive-control refs. Proof: the reads before and after, in the record
- [ ] #5 Everything the experiment made is removed in the same Task, batch/probe-p14 first; pull requests are closed; the list of refs under refs/tags/v is read again and is empty; the removal is recorded. Proof: the reads after the removal, in the record
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 no (it adds no interface; it leaves no code in the product). 2 no (it changes no permission: it tries the ones the earlier Tasks and the owner set, and records the refusals). 3 no. 4 no (each criterion is what GitHub answers, which no test can check before the attempt is made). 5 yes (an experiment whose scratch workflow is thrown away). Task Way: Build then Test, looser than the default: signals 1 to 3 are no and signal 5 is yes. The Team lead runs the experiment itself, as the spec says, with the writes the brief approves.

Task start: commit e18b3d864e7ecbe1bb55deaa0c6d1b9405f72b3a of task-23-release-workflow, 2026-12-07T22:47Z. Before the owner's visit only this is done: finding out which of the experiment's writes this cloud session's GitHub access allows, with one throwaway branch and one throwaway tag, both of the kind P14 lists.
<!-- SECTION:NOTES:END -->
