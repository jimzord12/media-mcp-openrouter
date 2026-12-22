---
id: TASK-67
title: >-
  Milestone 3 of v1-video-submissions: Image requests, the real provider, and
  the live checks
status: In Progress
assignee: []
created_date: '2026-12-11T19:48:38Z'
updated_date: '2026-12-22T10:31:34Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-66
documentation:
  - docs/specs/v1-video-submissions/spec.md
  - docs/specs/v1-video-submissions/milestone-map.md
ordinal: 129000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Milestone 3 of 3 of Release Batch v1-video-submissions (DRAFT-7), from the approved Milestone Map (docs/specs/v1-video-submissions/milestone-map.md, decision 19). Spec sections delivered: 4.2 (step 2's re-lookup, steps 5 and 8 with images, the one-transaction release, the real submitVideo), 4.3 (generate_video images, list_video_models with TOOL_NAMES 11, smoke checks 12 to 17, the deploy's run summary), 4.4's runbook text for the smoke user's key sentence and the phone check, 6 (the one real call), 7 (U4, U5) (docs/specs/v1-video-submissions/spec.md). Proof idea: the local service with the S3 double: an uploaded PNG as first_frame is read back, reaches the fake with its bytes, and its upload is consumed; a failing read gives rejected (input_unavailable) and consumes it too; list_video_models lists the offered models; the live smoke script runs checks 1 to 17 locally and all pass; the deploy script's summary, fed those lines, shows 17 rows. The one real call's model, settings and cost are in the Task's notes. The shared and root suites pass; V17's mocked fetch cases and V21 fail before and pass after. Risks: U4 and U5 (the real call may change the real client's Contract); the real call uses the proxy-injected test key on the media-mcp-openrouter cloud environment for openrouter.ai (hard limit 5 USD, expires 18 December 2026; decision 19), runs in a cloud session there before the expiry, at most 5 US cents, or goes back to the Manager; the upload release inside the job's transaction; smoke timing; a large deploy test file. Depends on: Milestone 2 (TASK-66). Expected Tasks: about five. Open after Delivery, proven in Release: V20.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V1 (spec §5): text, frames and references reach the fake with the right roles and bytes; unsupported requests are refused before any reservation
- [ ] #2 V4 (spec §5): concurrent identical requests, with and without images, converge on one job; a reused ID with other inputs is refused
- [ ] #3 V15 (spec §5): uploads are claimed, read back, and released in the same transaction as the job's final state; an unreadable upload sends nothing
- [ ] #4 V17 (spec §5): the real submitVideo sends exactly the documented request and maps each answer as section 4.2 says
- [ ] #5 V18 (spec §5): list_video_models lists the offered models with their options and defaults, and refuses an unknown model
- [ ] #6 V19 (spec §5): both tools are listed; smoke checks 12 to 17 pass locally and each fails when its behaviour breaks
- [ ] #7 V20 (spec §5, proven in Release): live, from the phone, a fake request is accepted and a retry returns the same job
- [ ] #8 V21 (spec §5): a full deploy run's summary lists checks 1 to 17, and a failing check shows as failed
<!-- AC:END -->
