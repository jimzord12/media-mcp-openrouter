---
id: DRAFT-7
title: Reserve video submissions atomically
status: Draft
assignee: []
created_date: '2026-12-06T17:59:05Z'
updated_date: '2026-12-11T18:50:35Z'
labels:
  - work-request
  - batch:v1-video-submissions
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Remaining V1 work, already planned as TASK-9 in the backlog, against the approved V1 specification (docs/V1-SPEC.md). Source: the owner. Read TASK-9 for its description, acceptance criteria and notes; the task stays as the record of earlier planning until Decomposition maps the batch's Milestones.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Planning Intake, 2026-12-06, Product Analyst. Planning Input Kind: Feature Request (the shared service has no generation tool or job admission yet). Request Source: the owner. Duplicates: none in the batch or the Work Request Pool. Size Score: 4 (two Milestones: the OpenRouter video client with the job schema and the atomic reservation, idempotency and key-revision lock; then the generate_video and list_video_models tools on top, consuming uploads and confirming the price-driving options). Planning Path of batch v1-shared-service: Feature Request (Intent Interview in full, Option Shaping, a new spec or a new section of one, the owner approves). Every Work Request of the batch is a Feature Request.

Planning Intake of Release Batch v1-video-submissions, 11 December 2026, Product Analyst. Planning Input Kind: Feature Request (unchanged). Request Source: the owner (unchanged). Duplicates: none. Size Score: 4, confirmed (Spec Review Round 2 of v1-shared-service, F14, found 4 defensible; two Milestones: the video client, job schema, atomic reservation, idempotency and key-revision lock; then generate_video and list_video_models). Owner-approved Spec carried out: docs/V1-SPEC.md, Decisions 4 (key changes blocked while jobs need the key), 6 (limits and duplicate requests), 9 (video capabilities), 10 (model selection), 13 (no paid generation in tests or release), and section 5 slices 3 and 4 (generation evidence, atomic concurrency and idempotency). Batch Planning Path: Feature Request. Full record: docs/specs/v1-video-submissions/planning-intake.md.
<!-- SECTION:NOTES:END -->
