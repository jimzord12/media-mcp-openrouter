---
id: TASK-66
title: 'Milestone 2 of v1-video-submissions: Fake text video jobs, admitted safely'
status: Done
assignee: []
created_date: '2026-12-11T19:48:29Z'
updated_date: '2026-12-12T06:44:57Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-65
documentation:
  - docs/specs/v1-video-submissions/spec.md
  - docs/specs/v1-video-submissions/milestone-map.md
ordinal: 128000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Milestone 2 of 3 of Release Batch v1-video-submissions (DRAFT-7), from the approved Milestone Map (docs/specs/v1-video-submissions/milestone-map.md, decision 19). Spec sections delivered: 4.2 (settings, the job, states, fingerprint, steps 1 to 4, 6, 7 and 9 for text requests, the key-revision lock, the fixture completer, the fake submitVideo and the real client's placeholder, code health) and 4.3 (generate_video for text, its replies, the price confirmation, generate_video in check 5's tool list: TOOL_NAMES 10 and app.spec.ts) (docs/specs/v1-video-submissions/spec.md). Proof idea: a local fake-mode service driven through MCP with two users: a text generate_video is accepted; the same request ID returns the same job; a second request is refused as at capacity, naming the limit; a key change is refused while the job is active; 5 seconds later the job is completed, the slot is free and the key change goes through; a request without a duration returns the options and stores nothing; a restart with a pending job completes it after. The shared suite passes, with V2 and V11 run once with the locks removed and failing (recorded in the evidence); tests also cover the text cases of V1 and V4 (held by Milestone 3), and a request while the provider is openrouter is refused before any reservation. Risks: the reservation's and the key change's concurrency; the active predicate shared by limits, key lock and completer; the additive migration; releaseConsumed gains a transaction. Depends on: Milestone 1 (TASK-65), for V22 only. Expected Tasks: about six.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 V2 (spec §5): one per user and five in total hold under forced concurrency
- [x] #2 V3 (spec §5): the limits are configurable and checked at start
- [x] #3 V5 (spec §5): a retry never sends again, in every state, and returns that state's reply
- [x] #4 V6 (spec §5): a lost answer leaves submit_unknown, holding the slot, never resubmitted
- [x] #5 V7 (spec §5): a provider refusal leaves rejected, frees the slot, and says the provider did not accept it
- [x] #6 V8 (spec §5): a crash after the reservation leaves reserved, active, never resubmitted
- [x] #7 V9 (spec §5): missing duration or resolution reserves nothing and returns the options; a model with no resolutions is refused
- [x] #8 V10 (spec §5): the audio warning appears exactly when audio is not requested and the audio flag is not false
- [x] #9 V11 (spec §5): a key change is refused while a job is active, allowed after a fake job's 5 s, and serializes with a reservation
- [x] #10 V12 (spec §5): no stored key, no reservation (no key row; cleared key)
- [x] #11 V13 (spec §5): a fake job completes at 5 s; a fake reserved job is interrupted after 60 s; a real job is never moved
- [x] #12 V14 (spec §5): a fake job accepted before a restart completes after it and frees the slot
- [x] #13 V16 (spec §5): a user sees only their own jobs
- [x] #14 V22 (spec §5): the restricted database user can write and read video_jobs after a migration run as the migration user
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Delivered in pull request #116, with the evidence in docs/specs/v1-video-submissions/milestone-2-evidence.md: the video_jobs table, the two limits, the reservation and the one submission to the fake provider, the key change that waits for active jobs, the fixture completer, and the generate_video tool for text requests. On the final code: shared unit 1072 of 1072, integration 450 of 450, root 2260, and the Proof Walk 14 of 14 PASS.

The Manager's Examine, 12 December 2026: APPROVED. The Manager read the migration, video-jobs.ts (reserve, start, settle) and commit 913cdac, and found both changes made after the Review right: the service's fake keeps no key, and U+0000 is refused before the reservation. It reran the Proof Walk on a fresh PostgreSQL 18.7 at 30ec46f: exit 0, 14 of 14 PASS. Two breaks in a scratch copy (the per-user limit disabled; settle's guard on 'reserved' removed) turned V2, V3, V6, V8 and V13 red. On what is still open: the walk counting submissions through a copy of createService's wiring is accepted for this Milestone, and Milestone 3's Team lead will be asked to give createService a provider-client option and point the walk at it; README's generate_video text goes to Milestone 3; the image build and the Compose smoke test are checked by the Build image job after the merge.
<!-- SECTION:FINAL_SUMMARY:END -->
