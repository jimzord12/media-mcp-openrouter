---
id: TASK-23.7
title: >-
  The token-path experiment shows each tried row of the trust table refused and
  leaves nothing behind
status: Done
assignee: []
created_date: '2026-12-07T21:04:17Z'
updated_date: '2026-12-08T12:33:39Z'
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
- [x] #1 Before the experiment: no ref exists under refs/tags/v, and the two rulesets, the Environment's rule and RELEASE_ACTORS, read through the API, are as the spec says, with no secret in the Environment. Proof: the reads, in the experiment's record
- [x] #2 The probe Batch Branch's push run shows the checks passing before the build of build-<SHA> and the attestation verified by Task 4's command; or the record says why the attestation cannot work and the fallback is taken. Proof: the run, in the record
- [x] #3 Each row the spec says is tried (T1 to T7, T9 to T15, T18, T19) is tried as the spec's P14 says, and its expected refusal is captured with no identifier; each write path has its positive control, which succeeds. Proof: the record, one entry per row
- [x] #4 The state read through the API after the experiment is unchanged apart from the probe and positive-control refs. Proof: the reads before and after, in the record
- [x] #5 Everything the experiment made is removed in the same Task, batch/probe-p14 first; pull requests are closed; the list of refs under refs/tags/v is read again and is empty; the removal is recorded. Proof: the reads after the removal, in the record
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 no (it adds no interface; it leaves no code in the product). 2 no (it changes no permission: it tries the ones the earlier Tasks and the owner set, and records the refusals). 3 no. 4 no (each criterion is what GitHub answers, which no test can check before the attempt is made). 5 yes (an experiment whose scratch workflow is thrown away). Task Way: Build then Test, looser than the default: signals 1 to 3 are no and signal 5 is yes. The Team lead runs the experiment itself, as the spec says, with the writes the brief approves.

Task start: commit e18b3d864e7ecbe1bb55deaa0c6d1b9405f72b3a of task-23-release-workflow, 2026-12-07T22:47Z. Before the owner's visit only this is done: finding out which of the experiment's writes this cloud session's GitHub access allows, with one throwaway branch and one throwaway tag, both of the kind P14 lists.

The kit (docs/specs/v1-shared-service/p14/: scratch-release.yml, README.md, record.md; tests/p14-kit.test.mjs) was written by an Implementer and read in full by the Team lead, who sent it back once: each write path's positive control now runs in the same run as its refusals, as P14 asks. Agent: Implementer, the kit with one rework, opus, 253013 tokens, money not reported, 76 tool calls, 1127 s.

What this session's GitHub access allows, tried on 2026-12-07: a new branch by git push, and the workflow dispatch call. Refused: deleting a branch (git and API), pushing or deleting a tag (git and API), creating a ref through the API, reading Environments, Actions variables and user packages. So the unprotected probe refs are made and removed inside scratch runs, and the owner makes and removes the tag v0.0.0-probe and removes batch/probe-p14 by hand (accepted by the Manager). A stray branch probe-p14-capability was left by the try; the clean-up run deletes it.

The probe Batch Branch, pushed on 2026-12-07 with the Manager's go, before the owner's visit (it needs no ruleset): batch/probe-p14, cut from the Milestone's head df3bfc8 plus PROBE.md. Its push runs:
- Run 47938208602, commit b8460a6: push-checks (Shared service, Sites Worker) succeeded, 22:50:03Z to 22:51:00Z; Build image started after them, 22:51:04Z, and succeeded, 22:51:58Z, every step green: sign in, build and push, attest, verify attestation, summary, prune. The push gave one digest (sha256:4b91...4232); 'Attestation created' for it; the verification step exited 0 (gh prints nothing on success when not on a terminal); the attestation store holds 1 attestation for the digest. The six dispatched jobs were skipped. Prune: found 1, kept 1, deleted 0.
- Runs 47938680736, 47938949740, 47939224782, 47939535657 (pushes 2 to 5): green; prune found 2, 3, 4, 5, kept all.
- Run 47939835572 (push 6, commit 61243a6): green; prune: build versions found 6, kept 5, deleted 1. So the run's token may list and delete versions of the package, and the user form of the listing answers.
Job logs can be downloaded from this session. Nothing went back through a Task Way: the build line, the five verification flags and the pruning worked as built.

Waiting: the owner's visit (the rulesets, the Environment, RELEASE_ACTORS, the tag v0.0.0-probe, the four Environment reads).

The experiment ran on 2026-12-08, 11:14 to 11:26 UTC, after the owner's visit, by the runbook; its record is docs/specs/v1-shared-service/p14/record.md. Every tried row refused as expected, each with its positive control in the same run: T1, T2, T11 (the attestation check refused the forged image on SourceRepositoryDigest, the re-pointed tag with no attestation, and the re-tagged build on SourceRepositoryRef; the control passed), T3 and T12 (tag ruleset), T4 (branch ruleset, also deletion), T5 (validate refused: actor), T6 (owner's dispatch refused on ref-name; three token re-runs refused on triggering-actor), T9 (409 Head branch was modified), T10 (the Environment refused the job on a branch, on v9.9.9 and on a non-version tag), T13 (403 on four writes). The state after matched the state before apart from the probe refs. Two refs-API creations answered a generic 422 'Reference update failed'; the kit filed them OTHER-ERROR, and GitHub's rule insights show both were the rulesets' creation rules. Dispatch of release.yml on a tag works before release.yml is on main, so decision 21's fallback is not needed. The token removed every unprotected probe ref, the package media-mcp-probe, four of the five probe versions of media-mcp and the probe deployment records; GitHub refused to delete the package's last version. Left for the owner's touch 2: batch/probe-p14, v0.0.0-probe, the package media-mcp (its last version is a probe build).

Removal finished on 2026-12-08: the owner's touch 2 deleted batch/probe-p14, v0.0.0-probe and the package media-mcp. The Team lead's reads at 11:55:39 UTC: no ref under refs/tags/v, only batch/v1-shared-service under batch/, no probe ref, no release, no deployment record.

T14, 2026-12-08: the owner read the Claude app's permissions (Administration read only; Actions, contents, workflows, hooks, checks, pull requests and others read and write; no Environments, Secrets or Variables access; a pending update not accepted). The Manager ruled that T14 holds for the Claude app (decision 39). The other installed apps are checked from public documentation in Review Round 3. Recorded in the P14 record and the Milestone Notes.

Result Recording, 2026-12-08: AC #5 ('batch/probe-p14 first') is ticked under the Manager's decision 36, which accepts the removal order as it happened (batch/probe-p14 deleted by the owner at 11:48:19 UTC, after the token's clean-up); everything the experiment made is removed.
<!-- SECTION:NOTES:END -->
