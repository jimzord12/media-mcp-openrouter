---
id: TASK-23
title: 'Milestone 1 of v1-shared-service: Release workflow'
status: In Progress
assignee: []
created_date: '2026-12-07T20:56:05Z'
updated_date: '2026-12-07T21:04:17Z'
labels: []
dependencies: []
documentation:
  - docs/specs/v1-shared-service/spec.md
  - docs/specs/v1-shared-service/milestone-map.md
type: feature
ordinal: 23000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Milestone 1 of 3 of Release Batch v1-shared-service (DRAFT-11, TASK-13), from the approved Milestone Map. Spec sections delivered: 4.1 triggers, validate, the security bar and trust table, attestation, CI coexistence, permissions. Proof idea: a push to the probe Batch Branch shows the checks running before the build of build-<SHA>, and the attestation verified by the command rollback will use; node --test of release-validate.mjs refuses a branch ref, a moved tag (expected_commit), an actor or triggering actor not on RELEASE_ACTORS, and each bad input; the workflow file shows every dispatched job but the CI caller checking on its own first steps; the token-path experiment shows each row the spec says is tried refused, then cleaned up. Risks: GitHub's tag-ref Environments, triggering_actor, single-job re-runs, ruleset bypass and attestation flags are known only from documentation until P14; the probe dispatch may be refused before release.yml is on main (decision 21 fallback). Depends on: none. Contract it fixes: the attestation verification command and its flags (Milestone 2's rollback uses it verbatim). Owner's one Delivery visit: the Manager asks at this Milestone's Briefing (rulesets, secret-less production Environment with RELEASE_ACTORS, installed GitHub Apps); every Task but P14's goes on meanwhile. Expected Tasks (cut by the Team lead): 6, at most 8. Merged by the Manager passing the head SHA it last read.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 P1 (spec §6): no push or pull request reaches production; only a validated dispatch on a version tag runs past validate; workflow tokens cannot create, move or delete version tags or push to main or a Batch Branch. Delivery: the workflow file, node --test and P14. Release (open): the API reads in Pre-launch and the Release Candidate Cut activity read
- [ ] #2 P2 (spec §6): the image is built only after the checks pass on the tag's commit, carries its revision label and a provenance attestation verified before any Northflank call, and is deployed by digest. Delivery: the workflow file and the probe Batch Branch's push run. Release (open): the deploy run's verification
- [ ] #3 P5 (spec §6): two production runs never run at once, a running one is never cancelled, and build runs and called checks never share a group with production or CI runs
- [ ] #4 P6 (spec §6): least privilege, the build cache rule, pruning keeps version-tagged images, the two rulesets and RELEASE_ACTORS as specified. Delivery: the workflow file and P14. Release (open): the API reads in Pre-launch
- [ ] #5 P7 (spec §6): no step can make a paid OpenRouter call. Delivery: the workflow holds no OpenRouter key. Release (open): smoke check 6 live
- [ ] #6 P10 (spec §6): inputs only through env:; an invalid ref, commit, input or actor stops the run before any image is pushed or secret used, on every attempt including a single-job re-run
- [ ] #7 P14 (spec §6): the security bar holds against a workflow token, by experiment, before production holds any secret; every probe is removed in the same Task
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Tasks, in the order they are built: 1 ci.yml callable (TASK-23.1); 2 release-validate.mjs (TASK-23.2); 3 the environment-key check (TASK-23.3); 4 the push build (TASK-23.4); 5 the pruning (TASK-23.5); 6 the dispatched jobs (TASK-23.6); 7 the token-path experiment, P14 (TASK-23.7). Milestone Notes: docs/specs/v1-shared-service/milestone-1-notes.md.
<!-- SECTION:PLAN:END -->
