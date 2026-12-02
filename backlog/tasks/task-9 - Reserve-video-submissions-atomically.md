---
id: TASK-9
title: Reserve video submissions atomically
status: To Do
assignee: []
created_date: '2026-12-02T13:26:38Z'
labels: []
dependencies:
  - TASK-2
  - TASK-6
  - TASK-7
  - TASK-8
documentation:
  - docs/V1-SPEC.md
type: feature
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Persist request identity and reserve generation slots in PostgreSQL before issuing any provider request.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 One per user and five total are configurable and atomic. Concurrent duplicate requests converge and differing payloads conflict.
- [ ] #2 Fake submissions cover text, frames, references and held reservations after lost responses. Restarts and retries never duplicate a possible provider charge.
- [ ] #3 OpenRouter alone decides spending. There is no app spending cap, daily generation quota or queue.
<!-- AC:END -->
