# Rollback plan: Release Batch v1-video-submissions

Written by the Release Engineer on 22 December 2026, in [Rollback Plan Writing](../../../../jz-software-factory/phases/release.md#rollback-plan-writing), from [the runbook](../../../DEPLOY.md#what-the-release-engineer-dispatches). It follows [`v1.0.1`'s plan](../../v1-deploy-fix/release/rollback-plan.md), which ran on 11 December 2026 and passed (run 48852597597). The deploy's yes for `v1.1.0` covers this plan, so the Release Engineer runs it without asking again.

## The version to go back to

**None.** No version has ever been live. Going back means **restoring the state before the Release: nothing is served.** The service `media-mcp` is paused today (read on 22 December 2026 at 14:37 UTC), and the rollback pauses it again.

This covers `v1.0.0`'s and `v1.0.1`'s content too, since `v1.1.0` carries both. `mode: rollback` is not used: it needs a last live version.

## What triggers a rollback

Any one of these:

1. **The deploy fails:** run 1 of [the release notes' runs](release-notes.md#every-run-the-deploys-yes-covers) ends in anything but success. For example: a migration run that fails, failed grants included; a rollout that does not reach `COMPLETED` in 10 minutes; a failed basic smoke check.
2. **A proof of the smoke Proof Walk fails:** run 2, 3 or 4, or any part of the owner's phone check.
3. **The log watch finds an error the new version causes:** run 5 ends `errors found`.

Two endings are not triggers and go to the Manager: `watch could not run` from run 5, and a dispatch that `Validate the run` refuses before any job touches Northflank.

When unsure whether something is a failure of the Release, it is one. A deploy that stops before it changes the service still triggers the plan: the pause then finds the service paused and passes.

## The steps, in order

1. **Tell the Manager at once,** with the trigger. The Manager tells the owner. Run nothing more of the Proof Walk or the log watch.
2. **Dispatch the pause** on the failed version's tag:

   ```sh
   gh api --method POST repos/<owner>/<repo>/actions/workflows/release.yml/dispatches -f ref=refs/tags/v1.1.0 -f 'inputs[mode]=pause' -f 'inputs[expected_commit]=<tagged commit>'
   ```

   It waits for a run of `release.yml` still going. Cancel that run first if it should not finish. A rollout still under way is paused all the same.
3. **Wait for the run's end.** It passes once two `/healthz` checks in a row, 5 seconds apart, are not answered 200, within 2 minutes.
4. **Read the service once** on Northflank: it must settle to `status` `{}` and `instances` `0`. That took about 15 seconds in earlier pauses of a service that had run.
5. **Write the Bug Report** with Release as its Request Source and the failed run, proof or error times as its evidence: no log text, address or secret. Open a pull request into `main` that holds only its entry. The Manager merges it.
6. **Tell the Manager** it is done, with the pause run's ID and result.

## What happens to the data

**This is the first Release whose migrations can really be applied to the production database.** `v1.0.1`'s tried and applied nothing.

| Where the Release stops | What the database holds | The next connection check prints |
|---|---|---|
| Before the migration run, or a migration fails | No migration: all seven apply in one transaction. The migrator's own empty bookkeeping schema and table may remain | `0 applied` |
| The migrations pass and the grants fail | All seven applied, with no grants. The deploy stops before the service changes. The next migration run applies nothing and grants again | `7 applied` |
| After the migration run passed | All seven applied, with the grants, and any rows written since | `7 applied` |

- **The schema stays.** No down migrations exist, and a paused service reads nothing. The next Release applies only newer migrations. `7 applied` is then the right count: the runbook's `0 applied` holds only for an empty database.
- **The tables belong to the admin user.** Later migrations must run as that user too, so the link of `MIGRATION_DATABASE_URL` stays on the job.
- **The rows stay:** the owner's user and the smoke user if created, each with a fake key; the fixture jobs, the fixture video jobs and the upload records. No live users' data exists. A fixture job left active by the pause is ended by the next live version.
- **B2 keeps the test uploads,** a few small images, until a later live version's cleanup removes them.
- **Secrets and settings stay,** `SMOKE_MCP_TOKEN` included if it was entered. If the failure suggests that the admin string leaked, or reached the service, that goes to the Manager at once: the owner unlinks it.
- **The service's image path stays `v1.1.0`'s** if the deploy changed it. A version-tagged image is never pruned.

## How to tell the rollback worked

- The `Pause` job ends `success`: from outside, `/healthz` stopped answering.
- On Northflank the service reads paused, `instances` `0`.
- The Bug Report is in the Work Request Pool.

`main` then holds `v1.1.0` and is ahead of the live version, which is none.

## When the rollback itself fails

A `Pause` run that fails or cannot start goes to the Manager at once, which takes it to the owner.

The Release Engineer may then pause the service through the Northflank API with the operator token, as [the owner's rule](../../../OWNER-PREFERENCES.md#operations-agents-do-on-their-own) allows, and confirm it by a read. If that fails too, the owner pauses `media-mcp` in the Northflank dashboard and decides what happens next.
