---
id: TASK-65
title: >-
  Milestone 1 of v1-video-submissions: The Release path holds: build images
  kept, migrations run with rights
status: Done
assignee: []
created_date: '2026-12-11T19:48:19Z'
updated_date: '2026-12-11T22:22:02Z'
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
- [x] #1 R1 (spec §5): beyond the newest five, a version over 30 days old is picked; 30 days or younger is not
- [x] #2 R2 (spec §5): the newest five are never picked, however old
- [x] #3 R3 (spec §5): version-tagged versions are never picked nor counted, a bad listing or non-finite run time deletes nothing, and the output counts young versions
- [x] #4 R4 (spec §5): the runbook states the 30-day keep, what to do past it and the open-branch check; the comments match the rule
- [x] #5 M1 (spec §5): migrations apply as the migration user; the service user can use every table and read the journal but cannot create
- [x] #6 M2 (spec §5): without MIGRATION_DATABASE_URL the migrator behaves as today and grants nothing
- [x] #7 M3 (spec §5): on the restricted role alone the migration fails as DRAFT-16 did and the connection check catches it first, also for a missing DATABASE_URL role
- [x] #8 M4 (spec §5): the connection check prints connected, the count and migration rights: ok, and changes nothing
- [x] #9 M5 (spec §5): the grants run again and cover a new table; a failed grant exits 1 and the next run repairs it
- [x] #10 M6 (spec §5): MIGRATION_DATABASE_URL is validated as DATABASE_URL is, and its value never appears in output
- [x] #11 M7 (spec §5): the runbook names the owner step's four facts and the third line
- [ ] #12 M8 (spec §5, proven in Release): live, the migration job applies every migration and the service is ready
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Done in Delivery, pull request #111. Criteria #1 to #11 (R1 to R4, M1 to M7) are proven; #12 (M8) is left unticked: it is live Release evidence, proven in Release.

The Manager's Examine, 11 December 2026: APPROVED. The Manager read the product diff (the prune script and the workflow comments, config.ts, client.ts, grants.ts, migrate.ts, check.ts, DEPLOY.md) and found it right. The refusal of the user name public, found in Harden, is agreed and recorded as a Manager decision. The Reviewer's optional finding, that the two URLs could name different databases, is not taken: the owner's step links the _ADMIN string of the same addon, which holds this one database, and the connection check's 0 applied shows the job points at the empty database; it is a known limit for the release notes, with no Work Request. One addition was asked for and made as a docs-only commit (b5d442d): DEPLOY.md's section on the Northflank role and token names the operator token of the role media-mcp-operator.

The evidence: docs/specs/v1-video-submissions/milestone-1-evidence.md.
<!-- SECTION:FINAL_SUMMARY:END -->
