---
id: TASK-67
title: >-
  Milestone 3 of v1-video-submissions: Image requests, the real provider, and
  the live checks
status: Done
assignee: []
created_date: '2026-12-11T19:48:38Z'
updated_date: '2026-12-22T14:28:12Z'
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
- [x] #1 V1 (spec §5): text, frames and references reach the fake with the right roles and bytes; unsupported requests are refused before any reservation
- [x] #2 V4 (spec §5): concurrent identical requests, with and without images, converge on one job; a reused ID with other inputs is refused
- [x] #3 V15 (spec §5): uploads are claimed, read back, and released in the same transaction as the job's final state; an unreadable upload sends nothing
- [x] #4 V17 (spec §5): the real submitVideo sends exactly the documented request and maps each answer as section 4.2 says
- [x] #5 V18 (spec §5): list_video_models lists the offered models with their options and defaults, and refuses an unknown model
- [x] #6 V19 (spec §5): both tools are listed; smoke checks 12 to 17 pass locally and each fails when its behaviour breaks
- [ ] #7 V20 (spec §5, proven in Release): live, from the phone, a fake request is accepted and a retry returns the same job
- [x] #8 V21 (spec §5): a full deploy run's summary lists checks 1 to 17, and a failing check shows as failed
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidence so far (Team lead, 2026-12-22, at the end of Build; kept here so a successor or a restarted machine has it)

Build ended at aeb53e5. Task Ways and Referee Rounds: 67.1 Contract First, 1; 67.2 Contract First, 1; 67.3 Contract First, 1; 67.4 Contract First, 1; 67.5 Contract First, 1; 67.6 Test First, 1; 67.7 Build then Test, none. Every Referee verdict was GREEN in Round 1.

The test database: mirror.gcr.io/library/postgres:18@sha256:5bf055c7e002b432aea71501b03b09c53097f68e4456a87529efb48637fae579 (Docker Hub refused the pull), PostgreSQL 18.7 (Debian 18.7-1.pgdg13+5) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit.

Counts at aeb53e5: shared unit 1217, shared integration 575, root 2273 (at the Milestone's start: 1137, 450, 2260).

Cost of each agent (model: the profile's; money not reported):

| Role | For | Tokens | Tool calls | Duration | Brief |
|---|---|---|---|---|---|
| Implementer | TASK-67.1 contract | 150,326 | 25 | 211 s | 8.2 KB |
| Implementer | TASK-67.1 code | 119,697 | 40 | 205 s | 4.4 KB |
| Tester | TASK-67.1 blind tests | 181,596 | 52 | 386 s | 4.4 KB |
| Referee | TASK-67.1 Round 1 | 69,606 | 14 | 126 s | 2.3 KB |
| Implementer | TASK-67.2 contract | 171,714 | 26 | 299 s | 8.9 KB |
| Implementer | TASK-67.2 code | 128,292 | 40 | 194 s | 4.6 KB |
| Tester | TASK-67.2 blind tests | 176,191 | 55 | 302 s | 4.9 KB |
| Referee | TASK-67.2 Round 1 | 68,811 | 12 | 129 s | 2.2 KB |
| Implementer | TASK-67.3 contract | 201,242 | 36 | 298 s | 9.4 KB |
| Implementer | TASK-67.3 code | 104,797 | 31 | 210 s | 5.4 KB |
| Tester | TASK-67.3 blind tests | 258,335 | 56 | 410 s | 5.4 KB |
| Referee | TASK-67.3 Round 1 | 92,142 | 16 | 138 s | 3.0 KB |
| Implementer | TASK-67.4 contract | 127,383 | 19 | 249 s | 8.7 KB |
| Tester | TASK-67.4 blind tests | 143,228 | 31 | 163 s | 4.8 KB |
| Implementer | TASK-67.4 code | 91,853 | 24 | 177 s | 4.8 KB |
| Referee | TASK-67.4 Round 1 | 74,477 | 21 | 177 s | 2.7 KB |
| Implementer | TASK-67.5 contract | 221,978 | 35 | 393 s | 11.2 KB |
| web-fetch | TASK-67.5 Examination: GitHub's contexts page (failed: the host did not resolve) | 9,391 | 1 | 4 s | 0.8 KB |
| Implementer | TASK-67.5 code | 135,835 | 39 | 572 s | 6.1 KB |
| Tester | TASK-67.5 blind tests | 269,548 | 75 | 892 s | 5.9 KB |
| Referee | TASK-67.5 Round 1 | 118,606 | 21 | 419 s | 3.3 KB |
| Implementer | TASK-67.6 code | 75,076 | 16 | 130 s | 4.8 KB |
| Tester | TASK-67.6 blind tests | 97,098 | 35 | 166 s | 5.4 KB |
| Referee | TASK-67.6 Round 1 | 37,697 | 7 | 51 s | 4.3 KB |
| Implementer | TASK-67.7 text and tests | 138,937 | 40 | 154 s | 9.4 KB |
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The Manager's summary, at its approval of pull request #126 at 5435a7f on 22 December 2026: Milestone 3 delivers generate_video with images (up to 18 upload references, held by the job and released with its final state), the real OpenRouter submit (one POST, never resent, seven refusal statuses, everything else unknown), list_video_models as the eleventh tool, live smoke checks 12 to 17, the deploy summary of 17 checks, and the runbook and README text. The live service stays in fake mode. Open: V20, for Release. Before real mode is enabled: following a real job to its end (DRAFT-8) and the memory one large image request needs.

Criterion 7 (V20) stays unticked: it is proven in Release. The milestone evidence is docs/specs/v1-video-submissions/milestone-3-evidence.md; the Evaluation Cases are docs/evaluation-cases/TASK-67.1.md to TASK-67.7.md.
<!-- SECTION:FINAL_SUMMARY:END -->
