---
id: TASK-66.5
title: The fixture completer ends fake jobs
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:46Z'
updated_date: '2026-12-12T02:09:53Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-66.3
parent_task_id: TASK-66
ordinal: 166000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 5 of Milestone 2 (TASK-66), spec section 4.2, The fixture completer. In fake mode only, inside the reservation before the count and on each job read: a fake job submitted 5 or more seconds ago becomes completed; a fake job still reserved more than 60 seconds after it was created becomes rejected with interrupted, and its uploads are released as consumed in the same transaction, so releaseConsumed takes a transaction. The times are the row's own against the injected clock, which createService takes. It never touches an openrouter job. Files: the video_jobs service under shared/src/videos/, shared/src/uploads/service.ts, shared/src/service.ts; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: releaseConsumed's signature, which Milestone 3 uses for steps 5 to 8, and what createService takes and returns. 2 yes: it ends jobs and releases their uploads for deletion, and it frees the slot that gates a submission. 3 no. 4 yes, but 1 and 2 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V13 (spec 5), completion: a fake job is completed 5 seconds after acceptance, which frees the slot. Proof: integration with the injected clock at 4.9 seconds (still submitted, a new request at capacity) and at 5.0 seconds (completed with finished_at, a new request reserved)
- [ ] #2 V13 (spec 5), interruption: a fake job reserved over 60 seconds is rejected with interrupted, and its uploads are released as consumed in the same transaction. Proof: integration with a seeded fake reserved job that holds a claimed upload, the clock at 60 seconds (unchanged) and at 60.1 seconds (rejected, finished_at set, the upload consumed with cleanup_after set)
- [ ] #3 V13 (spec 5), real jobs: an openrouter job is never moved. Proof: integration: openrouter jobs seeded submitted and reserved stay so, whatever the clock
- [ ] #4 V14 (spec 5): a fake job accepted before a restart is completed after it, and the slot freed. Proof: integration: build the service with createService, accept a job, close it, build it again on the same database with the clock moved 5 seconds; the job is completed and a new request is accepted
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit ac2c2e6 on task-66-fake-text-video-jobs, 2026-12-12T02:09:53Z.
<!-- SECTION:NOTES:END -->
