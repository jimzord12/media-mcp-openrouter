---
id: TASK-65.3
title: The connection check proves the migration user's rights
status: In Progress
assignee: []
created_date: '2026-12-11T19:52:08Z'
updated_date: '2026-12-11T20:43:40Z'
labels:
  - batch:v1-video-submissions
dependencies: []
parent_task_id: TASK-65
ordinal: 132000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 1 (TASK-65), spec section 4.4 (The connection check, The runbook's owner step, Connection check text) and the docs/DEPLOY.md text of 4.5. --check connects as the migration user, keeps connected and <n> applied, and adds migration rights: ok when that user has CREATE on the database and on public and DATABASE_URL's user exists as a role; otherwise only connection check failed: migration_rights, exit 1. docs/DEPLOY.md gains the owner step (media-mcp-migrate-admin), the three lines, the migration_rights class, both variables in the config_invalid and authentication_failed rows, and the Release Engineer's per-run override. Not this Task: the smoke user's key sentence and the phone check (Milestone 3). Files: shared/src/db/check.ts, shared/src/db/migrate.ts if needed, docs/DEPLOY.md; tests in shared/tests/integration/migrate-check.spec.ts, database-tls-handshake.spec.ts, a new integration file for the rights cases, tests/deploy-runbook.test.mjs. Depends on Task 2 (the migration user).
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the check's printed lines and failure classes are read by the Release Engineer and compared by the runbook test. 2 yes: it checks database permissions before a deploy. 3 yes: migration_rights is an error shown across the job's boundary. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 M3 (spec 5): on the restricted role alone the migration run exits 1 with nothing applied, --check prints only connection check failed: migration_rights and exits 1, and so does --check with a migration role that may create and a DATABASE_URL naming a missing role. Proof: integration against PostgreSQL 18; the check's test fails on the Batch Branch's commit, which prints two lines and passes
- [ ] #2 M4 (spec 5), with M2's other half: the check prints connected, the count and migration rights: ok with a migration user that may create, and changes nothing; the existing two-line connection-check tests move to three lines. Proof: integration on a fresh database, the schema list the same before and after; migrate-check.spec.ts and database-tls-handshake.spec.ts
- [ ] #3 M7 (spec 5): the runbook names the owner step's four facts (a separate secret group, only the _ADMIN string, the alias MIGRATION_DATABASE_URL, the job alone) and the third line. Proof: tests/deploy-runbook.test.mjs asserts each, and the classes table still matches check.ts
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit fe79137 on task-65-release-path-holds, 2026-12-11T20:43:40Z.
<!-- SECTION:NOTES:END -->
