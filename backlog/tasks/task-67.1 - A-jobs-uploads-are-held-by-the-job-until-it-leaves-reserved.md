---
id: TASK-67.1
title: A job's uploads are held by the job until it leaves reserved
status: To Do
assignee: []
created_date: '2026-12-22T10:31:34Z'
updated_date: '2026-12-22T10:32:08Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-67
ordinal: 184000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 1 of Milestone 3 (TASK-67), spec section 4.2: step 4.7's claim, steps 5 and 8, and the one-transaction rule, in the video job service (shared/src/videos/video-jobs.ts), with images in the fingerprint and the fake's byte check. The reservation takes the job's upload references, claims each with the job's ID inside its transaction, and stores each reference with its role in settings. start reads each claimed upload back from storage before the key read, hands the images to submitVideo, and every move out of reserved (settle) sets the state and releases the job's uploads as consumed in one transaction. The tool still passes no images: 67.2 adds them.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the reservation's input, the stored settings and the fingerprint are interfaces 67.2's tool and DRAFT-8 use. 2 yes: it is the paid-submission path, and it releases users' uploads for deletion. 3 yes: an unreadable upload ends as a rejected job the caller sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Claimed with the reservation (V15, spec 4.2 step 4.7): a reserved job's uploads carry the job's ID as their claim, in the reservation's transaction; a reservation that is refused or returns an existing job claims nothing; an upload that is not the user's own, unclaimed and unexpired refuses the reservation with no row. Proof: integration against PostgreSQL 18 with the S3 double
- [ ] #2 Read back and sent (V15, the service half of V1): each claimed upload's bytes are read from storage and reach submitVideo with the upload's role, content type, recorded length and bytes, in the order given; the fake accepts only when each image has the bytes the upload recorded. Proof: integration, asserting what a recording fake received; unit for the fake's byte check
- [ ] #3 An unreadable upload sends nothing (V15, step 5): a failing read leaves the job rejected with input_unavailable, no submitVideo call, and the job's uploads consumed (cleanup_after set), as after an accepted job. Proof: integration with the S3 double failing the read
- [ ] #4 One transaction (V15, spec 4.2): every write that moves a job out of reserved (steps 5, 6, 7, and the completer's interrupted) sets the state and releases its uploads as consumed together; a test-only fault between the state write and the release, injected at each of the four, leaves the job reserved with its uploads claimed. Proof: integration, one case per step
- [ ] #5 The fingerprint holds the upload references in the order given, only when there are any, so a text request's fingerprint is unchanged and another order or another image is a conflict. Proof: unit (video-fingerprint.spec.ts) and one integration conflict case
<!-- AC:END -->
