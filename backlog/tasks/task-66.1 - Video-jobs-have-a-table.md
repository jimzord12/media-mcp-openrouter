---
id: TASK-66.1
title: Video jobs have a table
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:43Z'
updated_date: '2026-12-12T00:56:27Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-66
ordinal: 162000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 1 of Milestone 2 (TASK-66), spec section 4.2, The job and its States, and Code health items 1 and 3. One additive migration adds the table video_jobs, with the columns the spec's table names, status as text with a CHECK, and the Drizzle schema for it. One pgErrorCode helper in shared/src/db/errors.ts walks DrizzleQueryError.cause and replaces the hand casts in users/service.ts and logger.ts. Nothing reads or writes the table yet. Files: shared/src/db/schema.ts, one new migration under shared/migrations/ with its snapshot and the journal, new shared/src/db/errors.ts, shared/src/users/service.ts, shared/src/logger.ts; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: a database schema that every later Task of this Milestone and Milestone 3 writes to. 2 no: it stores nothing yet and changes no permission. 3 no: no criterion is about what a caller sees on a failure. 4 yes, but 1 rules Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The table (spec 4.2, The job): video_jobs holds the columns the spec names; (user_id, request_id) is unique; status takes only reserved, submitted, submit_unknown, rejected, completed and provider only fake, openrouter, each by a CHECK; provider_job_id is present exactly when the status is submitted or completed, and rejection exactly when it is rejected; the foreign key to users is ON DELETE RESTRICT. Proof: a new integration test file against PostgreSQL 18 that inserts rows and asserts each refusal by its PostgreSQL error code
- [ ] #2 Additive (spec 4.2, D13): the migration only creates the table and its indexes and changes no existing table, and the service is ready once it is applied. Proof: the same integration file compares the other tables' columns before and after the migration and reads readiness; the existing integration suites pass unchanged
- [ ] #3 Code health (spec 4.2): pgErrorCode returns the PostgreSQL error code of an error or of any cause in its chain, and null when there is none; users/service.ts and logger.ts use it in place of their hand casts, with their behaviour unchanged. Proof: a new unit test file for pgErrorCode; the existing users and observability tests pass unchanged
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 10429c1 on task-66-fake-text-video-jobs, 2026-12-12T00:56:27Z.
<!-- SECTION:NOTES:END -->
