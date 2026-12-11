---
id: TASK-65
title: >-
  Milestone 1 of v1-video-submissions: The Release path holds: build images
  kept, migrations run with rights
status: In Progress
assignee: []
created_date: '2026-12-11T19:48:19Z'
updated_date: '2026-12-11T19:52:06Z'
labels:
  - batch:v1-video-submissions
dependencies: []
documentation:
  - docs/specs/v1-video-submissions/spec.md
  - docs/specs/v1-video-submissions/milestone-map.md
ordinal: 127000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Milestone 1 of 3 of Release Batch v1-video-submissions (DRAFT-15, DRAFT-16), from the approved Milestone Map (docs/specs/v1-video-submissions/milestone-map.md, decision 19). Spec sections delivered: 4.1, 4.4, the docs/DEPLOY.md text of 4.5, and 6's created_at lookup (docs/specs/v1-video-submissions/spec.md). Proof idea: the prune script, run against a local stand-in for the GHCR listing, keeps a 29-day and a 30-day version beyond the newest five, deletes a 31-day one, and prints the young count. On local PostgreSQL 18 with a database-owning migration role and a CONNECT-only service role: --check with only the service role prints connection check failed: migration_rights; with MIGRATION_DATABASE_URL it prints the three lines; the migration run applies everything and grants, and the service starts ready on the restricted role, which cannot create a table. The root and shared suites pass; R1, M3 and the R4 comment test fail before the Milestone and pass on it. Risks: U6 (created_at meaning); the admin user's rights are proven only live (M8); release.yml's split comment; the two-line connection-check tests move to three. Depends on: none. Expected Tasks: about three (age rule and runbook; migration user and grants; connection check's third line and runbook owner step). Open after Delivery, proven in Release: M8.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 R1 (spec §5): beyond the newest five, a version over 30 days old is picked; 30 days or younger is not
- [ ] #2 R2 (spec §5): the newest five are never picked, however old
- [ ] #3 R3 (spec §5): version-tagged versions are never picked nor counted, a bad listing or non-finite run time deletes nothing, and the output counts young versions
- [ ] #4 R4 (spec §5): the runbook states the 30-day keep, what to do past it and the open-branch check; the comments match the rule
- [ ] #5 M1 (spec §5): migrations apply as the migration user; the service user can use every table and read the journal but cannot create
- [ ] #6 M2 (spec §5): without MIGRATION_DATABASE_URL the migrator behaves as today and grants nothing
- [ ] #7 M3 (spec §5): on the restricted role alone the migration fails as DRAFT-16 did and the connection check catches it first, also for a missing DATABASE_URL role
- [ ] #8 M4 (spec §5): the connection check prints connected, the count and migration rights: ok, and changes nothing
- [ ] #9 M5 (spec §5): the grants run again and cover a new table; a failed grant exits 1 and the next run repairs it
- [ ] #10 M6 (spec §5): MIGRATION_DATABASE_URL is validated as DATABASE_URL is, and its value never appears in output
- [ ] #11 M7 (spec §5): the runbook names the owner step's four facts and the third line
- [ ] #12 M8 (spec §5, proven in Release): live, the migration job applies every migration and the service is ready
<!-- AC:END -->
