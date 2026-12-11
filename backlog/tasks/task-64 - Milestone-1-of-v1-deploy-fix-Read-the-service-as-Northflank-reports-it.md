---
id: TASK-64
title: 'Milestone 1 of v1-deploy-fix: Read the service as Northflank reports it'
status: Done
assignee: []
created_date: '2026-12-11T16:53:55Z'
updated_date: '2026-12-11T18:09:41Z'
labels:
  - batch:v1-deploy-fix
dependencies: []
documentation:
  - docs/specs/v1-deploy-fix/spec.md
  - docs/specs/v1-deploy-fix/milestone-map.md
ordinal: 123000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Milestone 1 of 1 of Release Batch v1-deploy-fix (DRAFT-14), from the approved Milestone Map. Spec sections delivered: 3, 4, 5 (docs/specs/v1-deploy-fix/spec.md). Proof idea: the Proof Walk runs deploy, rollback and restart as the real command (node scripts/northflank-deploy.mjs <mode>) against a local stand-in for the Northflank API answering the live shapes S1 to S5: deploy and rollback pass from S1 and S3 (deployment paused); restart refuses them with service-state (paused); both polls go on through waiting and paused rounds and pass only on COMPLETED with an instance; every unknown answer stops as before, and a missing or invalid instances now stops too. npm test at the root passes; the tests the spec marks failing on today's code (C1; C2; C3's S1 and S3 tests; C7's COMPLETED with instances 0 case; every missing, negative or non-integer instances case of C4 to C7) fail on the Batch Branch's commit before the Milestone and pass on it; the diff of the two test files changes no assertion outside C10's list. Risks: the fixture change touches many existing tests (C10); the two poll endings for unknown answers must stay as today; COMPLETED is first seen in Release. Depends on: none. Expected Tasks: two or three (the one reading and the first reads, giving SERVICE(), ROLL and serviceBody instances: 1; the two polls; the provider notes); the final split is the Team lead's in Research. Open after Delivery, proven in Release: the v1.0.1 deploy run passing from S1, the smoke Proof Walk's restart run, the running shapes added to the provider notes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 C1 (spec §5): deploy on S1 reads the service as paused, runs the migration and the rollout, and passes
- [x] #2 C2 (spec §5): deploy on S3 reads it as paused, not as a rollout PENDING, and passes
- [x] #3 C3 (spec §5): rollback on S1 and on S3 reads it as paused and passes
- [x] #4 C4 (spec §5): an unknown state, and S2, still stop deploy and rollback at the first read, before any write call
- [x] #5 C5 (spec §5): restart refuses a paused service with service-state (paused), and still refuses what it refused
- [x] #6 C6 (spec §5): the rollout poll reads waiting and paused as not yet, and nothing else changes in it
- [x] #7 C7 (spec §5): the restart poll reads waiting and paused as not yet
- [x] #8 C8 (spec §5): nothing from the body is printed
- [x] #9 C9 (spec §5): docs/NORTHFLANK-AND-B2.md records the shapes seen, dated, and the GHCR finding, with no identifier
- [x] #10 C10 (spec §5): the existing tests still hold, changed only where the fix asks
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Milestone evidence: docs/specs/v1-deploy-fix/milestone-1-evidence.md (also the pull request's description).

Manager's summary: Approved 11 Dec 2026. One reading of Northflank's service answer (paused, waiting, the four statuses, unknown) used by every first read and both polls; 76 new tests (2231 pass), a Proof Walk whose every check is shown able to fail, 35 mutants with no bug found. Review Round 1 approved with one optional nit (readState's key deploymentStatus may hold 'paused'), not taken because K4 fixes that shape. Merged early by the Manager before these records; they follow in their own PR. Open for Release: the v1.0.1 deploy from S1, the restart smoke run, COMPLETED first seen.
<!-- SECTION:NOTES:END -->
