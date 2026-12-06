---
id: DRAFT-8
title: Process video completion in the background
status: Draft
assignee: []
created_date: '2026-12-06T17:59:06Z'
updated_date: '2026-12-06T18:12:36Z'
labels:
  - work-request
  - batch:v1-shared-service
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Remaining V1 work, already planned as TASK-10 in the backlog, against the approved V1 specification (docs/V1-SPEC.md). Source: the owner. Read TASK-10 for its description, acceptance criteria and notes; the task stays as the record of earlier planning until Decomposition maps the batch's Milestones.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Planning Intake, 2026-12-06, Product Analyst. Planning Input Kind: Feature Request (the shared service has no background poller). Request Source: the owner. Duplicates: none in the batch or the Work Request Pool. Size Score: 3 (one Milestone: the poller with leases and bounded retries, the bounded copy to private storage, durable status tools, the ordered shutdown and the user-scoped event bus). Planning Path of batch v1-shared-service: Feature Request (Intent Interview in full, Option Shaping, a new spec or a new section of one, the owner approves). Every Work Request of the batch is a Feature Request.
<!-- SECTION:NOTES:END -->
