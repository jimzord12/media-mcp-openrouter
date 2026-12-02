---
id: TASK-9
title: Reserve video submissions atomically
status: To Do
assignee: []
created_date: '2026-12-02T13:26:38Z'
updated_date: '2026-12-02T14:41:10Z'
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Health review 2026-12-02, deferred to this task: (1) add db/errors.ts with one pgErrorCode helper that walks DrizzleQueryError.cause, replacing the hand casts in users/service.ts and logger.ts; (2) let services accept a transaction executor so admission can be atomic; (3) decide how status enums are stored (text plus CHECK recommended) before the job table; (4) report refusals by throwing exposed AppError, as users and fixture jobs now do.
<!-- SECTION:NOTES:END -->
