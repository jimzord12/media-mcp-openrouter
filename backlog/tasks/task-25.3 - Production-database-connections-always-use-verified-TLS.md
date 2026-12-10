---
id: TASK-25.3
title: Production database connections always use verified TLS
status: In Progress
assignee: []
created_date: '2026-12-10T23:08:55Z'
updated_date: '2026-12-10T23:26:09Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 101000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 3 (TASK-25). Spec 4.2 'Deployment hardening', row 'TLS-only database in production'. Criterion L1. Files: shared/src/config.ts, shared/src/db/client.ts, shared/compose.yaml; tests: a new shared/tests/unit/database-tls.spec.ts, and existing callers of connectDatabase kept green. Trap: node-postgres lets a parsed URL's ssl* parameters override explicit ssl, so they are removed from the URL.
Way: Contract First. Way Signals: 1 yes (new env names DATABASE_CA_CERT and DATABASE_ALLOW_PLAINTEXT in the base config, and the pool options builder used by the service, the migration entry point and Task 4); 2 yes, unsure (it guards the database credentials in transit), so taken as yes; 3 no; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 In production the pool options builder returns a connectionString with every ssl* query parameter removed (sslmode=disable, sslrootcert and the rest) and ssl { rejectUnauthorized: true }, plus ca when DATABASE_CA_CERT is set. Proof: shared/tests/unit/database-tls.spec.ts
- [ ] #2 Only DATABASE_ALLOW_PLAINTEXT=true turns the rule off; outside production the URL is used as it is. Proof: the same spec
- [ ] #3 Both loadConfig and loadMigrationConfig carry the TLS settings, and connectDatabase builds its pool from the builder. Proof: the same spec, both loaders and a captured pg.Pool config
- [ ] #4 compose.yaml sets DATABASE_ALLOW_PLAINTEXT=true on the migrate and app services. Proof: the same spec reads compose.yaml; pnpm run smoke:compose on the owner's machine
- [ ] #5 No config error echoes the URL or the CA. Proof: the same spec, marker strings in both values
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit b305c982a9b6aef55a0152a447f0e02c7b0bf4cc, 2026-12-10T23:26Z (UTC).
<!-- SECTION:NOTES:END -->
