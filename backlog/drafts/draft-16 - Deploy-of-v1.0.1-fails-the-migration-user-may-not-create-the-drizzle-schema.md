---
id: DRAFT-16
title: 'Deploy of v1.0.1 fails: the migration user may not create the drizzle schema'
status: Draft
assignee: []
created_date: '2026-12-11T18:56:23Z'
updated_date: '2026-12-11T18:58:46Z'
labels:
  - work-request
  - batch:v1-video-submissions
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Bug Report. Request Source: Release, when a Release fails (Release Batch v1-deploy-fix, version v1.0.1, 11 December 2026). No Size Score yet: Planning gives it one, as the factory's Rollback says.

**What the spec says.** `mode: deploy` runs the migration job on the new digest before the service changes, applying the shared service's migrations to the production database (the `v1-shared-service` spec, section 4.1, `mode: deploy`; `scripts/northflank-deploy.mjs`). The runbook (`docs/DEPLOY.md`, "Database and secrets, on both the service and the job") links the PostgreSQL addon's connection string, unedited, as `DATABASE_URL` on the job and the service. The connection check (`node dist/db/migrate.js --check`) passed on that string with `connected` and `0 applied`.

**What happened.** Release workflow run 48852067243 on `refs/tags/v1.0.1` (commit `7ad9d3eafae006920b73b5b1d906912128ca8516`), job 150221234929, step "Deploy to Northflank":

```text
northflank-deploy: read service: HTTP 200, deployment paused
northflank-deploy: read job: HTTP 200
northflank-deploy: read job runs: HTTP 200, pages 1, runs 3, active 0
northflank-deploy: migration run started: HTTP 200
northflank-deploy: migration run: FAILED, 10 s
northflank-deploy: failed: migration (FAILED); service not changed
```

`Validate the run`, `checks` and `Build release image` passed. DRAFT-14's fix held: the first read took the paused service.

**Cause, read from the migration run's log on Northflank** (the job's run at 18:54:47 UTC, exit code 1). The migrator's first statement failed:

- query `CREATE SCHEMA IF NOT EXISTS "drizzle"`;
- PostgreSQL error `42501`, "permission denied for database <the addon's database>".

The database user in the addon's linked connection string may connect and read, which is all the connection check does, but may not create a schema in its database. `shared/src/db/client.ts` keeps Drizzle's migration journal in its own schema, `drizzle` (`migrationsSchema`), which Drizzle creates before any migration. Nothing was applied: the failure came before the migrations' transaction.

**What the fix must decide** (for Planning; not settled here):
- Which database user runs the migrations: the addon's admin connection string on the job only, with the service keeping the ordinary one; or the ordinary user given the rights it needs; or the journal kept in a schema that user may write.
- Whether the ordinary user may then use the tables the migrations create (the owner of the tables and the grants), so the service can read and write them.
- That the connection check proves the rights the migration needs, not only the connection, so a Pre-launch Checklist catches this before the yes.

**The rollback.** By the batch's rollback plan, `mode: pause` on `v1.0.1`, run 48852597597: passed at 18:55:53 UTC. `/healthz` answered 503 before the pause; the pause call answered HTTP 409, the service already paused; `/healthz` answered 503 twice in a row. A read of the service at 18:56:06 UTC: `status` `{}`, `instances` `0`, image path unchanged (`v1.0.0`'s release digest).

**State left.** The service is still paused, never resumed, on `v1.0.0`'s release image. The database still has no migration (`0 applied`). The `production` Environment's secrets, the Northflank job, role and token all stay. The tags `v1.0.0` and `v1.0.1` exist, and `main` holds `v1.0.1`'s commit, so `main` is ahead of the live version, of which there is none. `v1.0.1`'s release image (`sha256:2548b00b…`) has a version tag, so the build-image prune keeps it.
<!-- SECTION:DESCRIPTION:END -->
