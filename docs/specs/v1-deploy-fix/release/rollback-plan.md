# Rollback plan: Release Batch v1-deploy-fix

Written by the Release Engineer on 11 December 2026, in [Rollback Plan Writing](../../../../jz-software-factory/phases/release.md#rollback-plan-writing), from [spec section 6](../spec.md#6-the-release-of-v101) (D-3) and [the runbook](../../../DEPLOY.md#what-the-release-engineer-dispatches). It follows [`v1.0.0`'s rollback plan](../../v1-shared-service/release/rollback-plan.md), which ran once, on 11 December 2026 (run 48801230665, passed). The deploy's yes for `v1.0.1` covers this plan, so the Release Engineer runs it without asking again.

## The version to go back to

**None.** No version has ever been live: `v1.0.0`'s deploy stopped at its first read and was paused (DRAFT-14). So there is no image to roll back to.

Going back therefore means **restoring the state before the Release: nothing is served.** That is D-3 of [the approved spec](../../v1-shared-service/spec.md#1-where-this-comes-from), kept by [this batch's spec](../spec.md#6-the-release-of-v101). Before the deploy the service `media-mcp` is paused (S1, read on 11 December 2026 at 18:08 UTC). The rollback pauses it again.

`mode: rollback` is not used in this Release. It needs a last live version. It is used from the first Release after one has passed.

## What triggers a rollback

Any one of these, listed by the Release Engineer:

1. **The deploy fails:** run 1 of [the release notes' runs](release-notes.md#every-run-the-deploys-yes-covers), `mode: deploy`, ends in anything but success. That includes a first read that does not print `deployment paused`, a failed migration, a rollout that does not reach `COMPLETED` within its 10 minutes, a failed basic smoke check, or a summary with a fact missing.
2. **A proof of the smoke Proof Walk fails:**
   - run 2, 3 or 4 fails (the two full smoke runs and the restart), or
   - the owner's phone check (L7) fails in any part.
3. **The log watch finds an error the new version causes:** run 5, `mode: logs`, ends `errors found`.

Two endings are not triggers, and go to the Manager instead:

- `watch could not run` from run 5.
- A dispatch that `Validate the run` refuses before any job touches Northflank. For example, a refusal on `actor`: then the owner dispatches the same run.

A deploy that stops at its first read, before it changes anything (`…; service not changed`), still triggers the rollback: the pause then answers 409 and passes on `/healthz`, as `v1.0.0`'s did. When unsure whether something is a failure of the Release, it is one: a rollback costs less than a broken live version.

## The steps, in order

1. **Tell the Manager at once** that the rollback starts, with the trigger. The Manager tells the owner. Run no further step of the smoke Proof Walk or the log watch.
2. **Dispatch the pause** on the failed version's tag, with its `expected_commit`, the tagged commit:

   ```sh
   gh api --method POST repos/<owner>/<repo>/actions/workflows/release.yml/dispatches -f ref=refs/tags/v1.0.1 -f 'inputs[mode]=pause' -f 'inputs[expected_commit]=<tagged commit>'
   ```

   If no other run of `release.yml` is going, it starts at once. Otherwise it waits for the one before it, or that run is cancelled first. A rollout still under way when a run failed (for example a `rollout (timeout)`) is paused all the same: the pause call does not read the service first.
3. **Wait for the run's end.** The `Pause` job:
   - pauses the service with no Northflank read before it;
   - passes once two `/healthz` checks in a row, 5 seconds apart, are not answered 200, within 2 minutes of the pause answer.

   A service that is already paused also passes (HTTP 409), for example after a deploy that stopped before resuming it.
4. **Read the service once** with the cloud environment's Northflank token: it must settle to S1 (`status` `{}`, `instances` `0`) within about 15 seconds, through S3 (`PENDING`, `SCALING`). Record the shapes seen in the provider notes, dated.
5. **Write the Bug Report** with Release as its Request Source and the failed run, the failing proof or the error times as its evidence, with no log text, URL or secret. Open a pull request into `main` that holds only its entry. The Manager merges it.
6. **Tell the Manager** that the rollback is done, with the pause run's ID and its result.

## What happens to the data

**This is the first Release whose deploy migrates the production database.** Until now it holds no migration (`0 applied`, the connection check of the Pre-launch Checklist).

- **The migration the deploy runs:** the six migrations `shared/migrations/0000_fixture_jobs.sql` to `0005_upload_storage_namespace.sql`, applied by the job `media-mcp-migrate` before the service changes. They create the service's tables in the empty database. No live users' data exists to migrate or rewrite.
- **On a rollback the schema stays.** The six migrations are not undone: no down migrations exist, and the paused service reads nothing. The next Release's migration job finds them applied and applies only newer ones.
- **A migration that fails partway** fails the deploy before the service changes (`migration (FAILED)`; the image is not changed and the service not resumed). The migration runner (Drizzle's PostgreSQL migrator) applies all pending migrations in one transaction, so a failure leaves none of the six applied. Only the migrator's own bookkeeping schema and table, created before that transaction, may remain, empty. The next Release's connection check then shows `0 applied` again.
- **The rows stay:** the owner's user and the smoke user, if they were created; the synthetic smoke data, that is the `smoke-persist-v1_0_1` and `smoke-run-<run ID>` fixture jobs and the smoke upload's record. No live users' data exists.
- **B2 keeps the smoke upload,** a synthetic PNG of a few bytes, until the service's cleanup pass removes it in a later live version.
- **The secrets and settings stay** on Northflank and in the `production` Environment, `SMOKE_MCP_TOKEN` included if it was entered. The paused service serves nothing with them.
- **The service's image path stays `v1.0.1`'s release digest** if the deploy changed it. That image has a version tag in GHCR, so the build-image prune never deletes it.
- **For the next Release:** the database is no longer empty. Once the deploy's migration has passed, its connection check prints `connected` and `6 applied`, not `0 applied`, and its Pre-launch Checklist must expect that count.

## How to tell the rollback worked

- **The `Pause` job ends `success`.** That means its own check saw `/healthz` stop answering 200 twice in a row, from outside the service.
- **Check again:** the Release Engineer reads that run's conclusion with `gh api repos/<owner>/<repo>/actions/runs/<run id>/jobs`, and the `Pause` job's log line that reports the check, which holds no URL.
- **And on Northflank:** the service reads S1, `instances` `0` (step 4).

The rollback is done when the pause passed, the service reads paused, and the Bug Report is in the Work Request Pool.

## When the rollback itself fails

A `Pause` run that fails, or cannot start, goes to the Manager at once, which takes it to the owner as an escalation. Examples:

- The Northflank token or the service ID in the Environment is wrong.
- `/healthz` keeps answering 200.
- `Validate the run` refuses.

The Release Engineer may then pause the service through the Northflank API with the cloud environment's token, as [the owner's rule](../../../OWNER-PREFERENCES.md#operations-agents-do-on-their-own) allows, and confirm S1 by a read. If that also fails, the owner pauses the service `media-mcp` in the Northflank dashboard, and the owner decides what happens next.
