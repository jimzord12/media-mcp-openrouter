# The Pre-launch connection check proves the connection, not the migration's rights

- **State:** Open
- **Written by:** Manager, Release of batch v1-deploy-fix (v1.0.1), 2026-12-11

## What happened

The runbook's connection check (`node dist/db/migrate.js --check`) passed on the production database with `connected` and `0 applied`. Minutes later the deploy's migration run failed at Drizzle's first statement, `CREATE SCHEMA IF NOT EXISTS "drizzle"`: the connection string's user may connect and read, but may not create a schema (DRAFT-16). The Pre-launch Checklist's item passed on a database the deploy could not migrate.

## What it cost

A second rolled-back Release, a new Bug Report, and a second version tag with nothing live.

## What would have prevented it

A check that proves what the deploy will do, not only that it can connect: for a migration, that the user holds the rights the first migration needs (create a schema and tables), shown without writing. The Release phase could say that a Pre-launch check proves the deploy's own operations, read-only, wherever it can.
