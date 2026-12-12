---
id: TASK-66.4
title: A key change waits for the user's active jobs
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:45Z'
updated_date: '2026-12-12T01:48:14Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-66.2
parent_task_id: TASK-66
ordinal: 165000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 4 of Milestone 2 (TASK-66), spec section 4.2, The key-revision lock. noActiveJobs is replaced by a query over the user's active jobs, by the same active predicate the limits use, inside the key change's transaction after its users row lock, in both providers. A test-only hook holds a key change after its row lock. Files: shared/src/openrouter/key-store.ts, shared/src/service.ts, the video_jobs service under shared/src/videos/; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: it changes what the key store is built with, and the predicate the video_jobs service gives it. 2 yes: it decides when a user's stored credential may change. 3 yes: the active_jobs refusal is what the settings page's caller sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V11 (spec 5), the states: a set, a replace and a clear are each refused with active_jobs while the user has a job reserved, submitted or submit_unknown, in both providers, and allowed once a fake job was submitted 5 or more seconds ago. Proof: a new integration test file against PostgreSQL 18, with jobs seeded in each state and the injected clock
- [ ] #2 V11 (spec 5), the concurrency: a concurrent reservation and key change serialize, in both orders, each forced by a test-only hook released once the other side is seen waiting on a lock (pg_stat_activity): the reservation held after its row lock ends with the job under the old revision and the change refused; the key change held after its row lock ends with the change applied and the job under the new revision. Proof: the same file; run once with the key change's lock removed, where it must fail, and that run recorded in the Task's entry
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit da2e1e3 on task-66-fake-text-video-jobs, 2026-12-12T01:48:14Z.
<!-- SECTION:NOTES:END -->
