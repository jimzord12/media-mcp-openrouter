---
id: TASK-65.2
title: The migration job runs with its own database user
status: In Progress
assignee: []
created_date: '2026-12-11T19:52:07Z'
updated_date: '2026-12-11T20:16:24Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-65
ordinal: 131000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 2 of Milestone 1 (TASK-65), spec section 4.4 (DRAFT-16), The migration user and The grants. The migrator connects with MIGRATION_DATABASE_URL when set, DATABASE_URL otherwise; after the migrations, when the two user names differ, it grants the service's user use of the schemas, tables, sequences and the journal in one transaction, again on every run; a failed grant prints only migration grants failed and exits 1. Files: shared/src/config.ts, shared/src/db/migrate.ts, shared/src/db/client.ts, at most one new file under shared/src/db/; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: a new environment variable the deployment and Task 3 use, and the grants are what Milestone 2's V22 rests on. 2 yes: it grants database permissions. 3 yes: M5's failed grant is what the job's run shows. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 M1 (spec 5): with a migration role that owns the database and a restricted role with only CONNECT, the migrations apply as the migration role; the service on the restricted role is ready, has SELECT, INSERT, UPDATE, DELETE on every table in public, writes and reads a user and an upload, and cannot CREATE TABLE (42501). Proof: a new integration test file against PostgreSQL 18
- [ ] #2 M2 (spec 5), the migrator's half: without MIGRATION_DATABASE_URL, or with the same user in both, the migrator behaves as today and no GRANT runs. Proof: the existing migration-run integration tests pass unchanged; a test asserts no GRANT ran
- [ ] #3 M5 (spec 5): the grants run again on a second run and cover a table added since; a failed grant prints only migration grants failed, exits 1, leaves the migrations applied, and the next run applies nothing, grants and exits 0. Proof: integration test with a test-only migration folder and a dropped service role
- [ ] #4 M6 (spec 5): MIGRATION_DATABASE_URL is validated as DATABASE_URL is, and its value never appears in output. Proof: unit tests in shared/tests/unit: the DATABASE_URL config cases repeated for it; a malformed value gives config_invalid naming the variable, not its value
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 6399859 on task-65-release-path-holds, 2026-12-11T20:16:23Z.
<!-- SECTION:NOTES:END -->
