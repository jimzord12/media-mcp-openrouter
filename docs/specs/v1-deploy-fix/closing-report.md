# Closing report: Release Batch v1-deploy-fix

Written by the Manager on 11 December 2026, in [Release Reporting](../../../jz-software-factory/phases/release.md#release-reporting), from what the Release Engineer recorded in [release/](release/).

## Live or rolled back

**Rolled back.** `v1.0.1` (tag on `7ad9d3e`) went to production on the Manager's yes, given on the owner's delegation for this batch ([release notes, "Deploy Decision"](release/release-notes.md#deploy-decision)). Run 1 (`mode: deploy`, run 48852067243) stopped before the service changed. The rollback (`mode: pause`, run 48852597597) passed at 18:55:53 UTC. The service stays paused on `v1.0.0`'s release image, as before the Release. No version of the shared service has ever been live.

## What the release notes hold

- DRAFT-14 (TASK-64): the deploy reads Northflank's service answer as it really is: paused, waiting, one of the four deployment statuses, or unknown. Every first read and both polls use one reading.
- First shipped with it: everything `v1.0.0` held (DRAFT-11, the gated release workflow, and DRAFT-12, the shared service in fixture mode), since `v1.0.0` was never live.

## The smoke Proof Walk

Not run. Run 1 failed before the service changed, so the rollback rule applied, and D-1, smoke runs 2 to 4 and the Log Watch were not run.

What run 1 did prove: its first read printed `read service: HTTP 200, deployment paused` on the paused service (S1). That is DRAFT-14's fix working live, where `v1.0.0`'s deploy had stopped.

## The Bug Report, and `main`

- **DRAFT-16**, in records-only pull request [#108](https://github.com/jimzord12/media-mcp-openrouter/pull/108). The migration job failed at Drizzle's first statement, `CREATE SCHEMA IF NOT EXISTS "drizzle"`, with PostgreSQL `42501`, permission denied for the database. The addon's linked connection string may connect and read, which is why the Pre-launch connection check passed, but may not create a schema. Nothing was applied, and the database still shows `0 applied`.
- **`main` is ahead of the live version.** `main` holds `v1.0.1` (merged by [#107](https://github.com/jimzord12/media-mcp-openrouter/pull/107)), and nothing is live.
- **Spend (L8):** the service never ran; only short job runs. Billing read with the operator token: no invoice in the team.

## Decisions taken on the owner's behalf

See [manager-decisions.md](manager-decisions.md). The owner's delegation of 11 December 2026, about 18:15 UTC, covered the Pit Stop and the Deploy Decision for this batch.

## Every other open Release Batch

- **`v1-video-submissions`** (Batch Branch `batch/v1-video-submissions`), with its own Manager, started on 11 December 2026. Told at about 19:00 UTC of the rollback and of DRAFT-16, and that any release of its batch hits the same failure until DRAFT-16 is fixed. Its Manager merges `main` into its Batch Branch, as [the rule on the main branch](../../../jz-software-factory/phases/release.md#release) says.
- No other Batch Branch exists: `batch/v1-shared-service` and `batch/v1-deploy-fix` are gone, both merged into `main`.

## Friction met in Release

Written as Friction Reports in `docs/machinery-friction-inbox/`, dated 2026-12-11, in the same pull request as this report.
