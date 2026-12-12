---
id: TASK-66.2
title: A text request is reserved atomically against the limits
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:44Z'
updated_date: '2026-12-12T01:10:51Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-66.1
parent_task_id: TASK-66
ordinal: 163000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 2 of Milestone 2 (TASK-66), spec section 4.2: Settings, The fingerprint, and steps 1 and 4 of What generate_video does (text requests, so no upload is claimed). A new video_jobs service in shared/src/videos/ looks a request ID up, and reserves in one transaction: the users row lock, the advisory lock, the second look-up, the key row, the count of active jobs by the one active predicate (with the injected clock), the insert as reserved with the key revision. It refuses, before any reservation, a request while MEDIA_PROVIDER is openrouter (decision 19, MR1-2). Nothing is sent yet: a new job stays reserved. Test-only hooks hold a reservation after its row lock and after its count. Files: shared/src/config.ts, new files under shared/src/videos/, shared/src/errors.ts if a new code is needed; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the service interface every later Task builds on, and two new environment variables the deployment uses. 2 yes: the limits and the key requirement are what stands between a request and a provider charge. 3 yes: at capacity, conflict and no key are what the caller sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V2 (spec 5): of 10 concurrent requests by 10 users exactly 5 are reserved, and of 3 by one user exactly 1, with the interleaving forced by the test-only hook and pg_stat_activity, and no deadlock. Proof: a new integration test file against PostgreSQL 18, settings at their defaults; run once with the locks removed, where it must fail, and that run recorded in the Task's entry
- [ ] #2 V3 (spec 5): GENERATION_LIMIT_PER_USER (default 1) and GENERATION_LIMIT_TOTAL (default 5) are configurable and checked at start. Proof: unit tests: 2 and 3 accepted; per-user greater than total, or 0, refused as config_invalid naming the variable
- [ ] #3 V12 (spec 5): no stored key, no reservation. Proof: integration, two cases: a user with no key row, and a user whose key was cleared; each is refused with set your OpenRouter key first, and no video_jobs row
- [ ] #4 V16 (spec 5): a user sees only their own jobs. Proof: integration with two users and one request ID: each gets a job of their own, and neither is returned the other's
- [ ] #5 The text case of V4 and the provider gate (the Milestone Map, row 2): 5 concurrent calls with one request ID and one input give one row; another prompt under that ID is refused as a conflict; a request while the provider is openrouter is refused before any reservation, with no row. Proof: integration, in the same files
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 56869a3 on task-66-fake-text-video-jobs, 2026-12-12T01:10:50Z.
<!-- SECTION:NOTES:END -->
